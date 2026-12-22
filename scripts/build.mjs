import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {dirname,join,posix} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
import {ADMIN_USERS} from '../functions/_admin/core.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=join(root,'dist');
const files=new Set(JSON.parse(readFileSync(join(root,'scripts/public-files.json'))));
const privateFields=[...ADMIN_USERS].flat().filter(x=>x!=='everdwellsupport@gmail.com');
const secret=/sb_secret_|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[\w-]{20,}\.[\w-]+\.[\w-]+|(?:GMAIL_APP_PASSWORD|SUPABASE_SECRET_KEY)\s*[:=]/i;
function checkTree(dir,prefix=''){
  if(!existsSync(dir)) return;
  if(!lstatSync(dir).isDirectory()) throw Error('Unexpected directory '+dir);
  for(const entry of readdirSync(dir,{withFileTypes:true})){
    const name=prefix+entry.name;
    if(entry.isDirectory()) checkTree(join(dir,entry.name),name+'/');
    else if(!entry.isFile() || !files.has(name)) throw Error('Unexpected output: '+name+'; move dist aside and rebuild');
  }
}
checkTree(output);
const verified=new Map();
for(const name of files){
  if(!/^(?:_headers|_routes\.json|(?:admin\/)?(?:index\.html|[\w-]+\.(?:js|css))|assets\/(?:[\w-]+\/)*[\w-]+\.(?:jpg|png|webp)|assets\/plan\/(?:system-)?credits\.json)$/.test(name)) throw Error('Forbidden file '+name);
  let src=root;
  for(const part of name.split('/')){
    src=join(src,part);
    if(lstatSync(src).isSymbolicLink()) throw Error('Linked input '+name);
  }
  const bytes=readFileSync(src);
  if(!bytes.length) throw Error('Empty '+name);
  if(!/\.(jpg|png|webp)$/.test(name)){
    const text=bytes.toString();
    if(secret.test(text)||privateFields.some(x=>text.toLowerCase().includes(x))) throw Error('Private value in '+name);
    if(name.endsWith('.js')) new Script(text,{filename:name});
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
}
for(const name of ['index.html','admin/index.html','_headers','_routes.json']) if(!verified.has(name)) throw Error(name);
for(const [name,bytes] of verified){
  const dest=join(output,name);
  mkdirSync(dirname(dest),{recursive:true});
  if(existsSync(dest)&&lstatSync(dest).nlink!==1) throw Error('Linked output '+name);
  writeFileSync(dest,bytes);
}
console.log('Validated '+verified.size+' static files in dist');
