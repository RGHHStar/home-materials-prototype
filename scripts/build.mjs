import {buildSync,transformSync} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {dirname,join,posix} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
import {spawnSync} from 'node:child_process';
import rtlcss from 'rtlcss';
import {ADMIN_USERS} from '../functions/_admin/core.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=join(root,'dist');
const files=new Set(JSON.parse(readFileSync(join(root,'scripts/public-files.json'))));
const privateFields=[...ADMIN_USERS].flat().filter(x=>x!=='everdwellsupport@gmail.com');
const secret=/sb_secret_|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[\w-]{20,}\.[\w-]+\.[\w-]+|(?:GMAIL_APP_PASSWORD|SUPABASE_SECRET_KEY)\s*[:=]/i;
// Languages read from right to left use a mirrored copy of each public stylesheet.
const mirrored=name=>/^[\w-]+\.css$/.test(name)?name.replace('.css','.rtl.css'):null;
const outputs=new Set([...files,...[...files].map(mirrored).filter(Boolean)]);
function checkTree(dir,prefix=''){
  if(!existsSync(dir)) return;
  if(!lstatSync(dir).isDirectory()) throw Error('Unexpected directory '+dir);
  for(const entry of readdirSync(dir,{withFileTypes:true})){
    const name=prefix+entry.name;
    if(entry.isDirectory()) checkTree(join(dir,entry.name),name+'/');
    else if(!entry.isFile() || !outputs.has(name)) throw Error('Unexpected output: '+name+'; move dist aside and rebuild');
  }
}
checkTree(output);
// Repackage only the pinned browser distribution, never source maps or server SDKs.
// Scope the UMD exports to this module so the library does not create a page global.
const authFile='auth-client.js';
function authBundle(){
  const library=join(root,'node_modules/@supabase/supabase-js');
  const spec=JSON.parse(readFileSync(join(root,'package.json'))).devDependencies['@supabase/supabase-js'];
  if(JSON.parse(readFileSync(join(library,'package.json'))).version!==spec)throw Error('Install dependencies from the lockfile');
  const license=readFileSync(join(library,'LICENSE'),'utf8');
  const code=readFileSync(join(library,'dist/umd/supabase.js'),'utf8');
  return Buffer.from(`/* @supabase/supabase-js ${spec}\n${license}\n*/\nconst module={exports:{}};const exports=module.exports;\n${code}\nexport const createClient=module.exports.createClient;\n`);
}
function browserBundle(src){
 return buildSync({entryPoints:[src],write:false,bundle:true,format:'iife',target:'es2020',charset:'utf8',minify:true,legalComments:'inline'}).outputFiles[0].text;
}
const verified=new Map();
for(const name of files){
  if(!/^(?:_headers|_routes\.json|(?:admin\/)?(?:index\.html|[\w-]+\.(?:js|css))|(?:privacy|terms)\.html|assets\/(?:[\w-]+\/)*[\w-]+\.(?:jpg|png|webp|woff2)|assets\/plan\/(?:system-)?credits\.json|i18n\/(?:articles\/)?[\w-]+\.json|i18n\/[\w-]+\.css)$/.test(name)) throw Error('Forbidden file '+name);
  let src=root;
  for(const part of name.split('/')){
    src=join(src,part);
    if(name!==authFile&&lstatSync(src).isSymbolicLink()) throw Error('Linked input '+name);
  }
  let bytes=name===authFile?authBundle():["app.js","admin/app.js","i18n.js"].includes(name)?Buffer.from(browserBundle(src)):readFileSync(src);
  if(name.endsWith('.html')){
    const icons=readFileSync(join(root,'shared/icons.svg'),'utf8');
    bytes=Buffer.from(bytes.toString().replace('<body>','<body>'+icons));
  }
  // Layout files are written left to right. Each serves one language, so only its own direction is built.
  const layout=name.match(/^i18n\/([\w-]+)\.css$/)?.[1];
  if(layout){
    const css=['ar','fa','ur'].includes(layout)?rtlcss.process(bytes.toString()):bytes.toString();
    bytes=Buffer.from(transformSync(css,{loader:'css',minify:true}).code||'/**/');
  }
  if(!bytes.length) throw Error('Empty '+name);
  if(!/\.(jpg|png|webp|woff2)$/.test(name)){
    const text=bytes.toString();
    if(secret.test(text)||privateFields.some(x=>text.toLowerCase().includes(x))) throw Error('Private value in '+name);
    if(name===authFile){
      const result=spawnSync(process.execPath,['--check','--input-type=module'],{input:text});
      if(result.status!==0)throw Error('Invalid browser authentication bundle');
    }else if(name.endsWith('.js')) new Script(text,{filename:name});
    if(name.endsWith('.json')) JSON.parse(text);
    if(name.endsWith('.html')){
      for(const [,set] of text.matchAll(/\bsrcset="([^"]+)"/g)){
        for(const entry of set.split(',')){
          const [asset,width]=entry.trim().split(/\s+/);
          if(!files.has(asset)||!/^\d+w$/.test(width))throw Error(name+' invalid responsive asset '+entry);
        }
      }
    }
    const refs=name.endsWith('.html')? /(?:src|href)=["']([^"'?#]+)["'?#]/gi :
      name.endsWith('.css')? /url\(["']?([^"')]+)["']?\)/gi : /["'](assets\/[\w./-]+)["']/g;
    for(const [,url] of text.matchAll(refs)){
      if(/^(?:[a-z]+:|#|\/\/)/i.test(url)) continue;
      const ref=posix.resolve('/',url.startsWith('assets/')?'':posix.dirname(name),url).slice(1);
      if(!files.has(ref)) throw Error(name+' missing '+ref);
    }
  }
  verified.set(name,bytes);
  if(mirrored(name))verified.set(mirrored(name),Buffer.from(rtlcss.process(bytes.toString())));
}
for(const name of ['index.html','admin/index.html',authFile,'_headers','_routes.json']) if(!verified.has(name)) throw Error(name);
for(const [name,bytes] of verified){
  const dest=join(output,name);
  mkdirSync(dirname(dest),{recursive:true});
  if(existsSync(dest)&&lstatSync(dest).nlink!==1) throw Error('Linked output '+name);
  writeFileSync(dest,bytes);
}
console.log('Validated '+verified.size+' static files in dist');
