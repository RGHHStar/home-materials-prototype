import {accountSaves} from '../functions/_saves.mjs';
// Isolated local preview: no cloud credentials, no email, no production writes.
import {summarizeUsers} from '../functions/_admin/user-stats.mjs';
import {onRequest} from '../functions/api/advisor.js';
import http from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {adminSurveys,publicSurveys,SURVEY_MAX_BYTES} from '../functions/_surveys/core.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
await mkdir(path.join(root,'.wrangler'),{recursive:true});
const database=new DatabaseSync(process.env.ISOLATED_TEST ? ':memory:' : path.join(root,'.wrangler/phase3-preview.sqlite'));
database.exec(await readFile(path.join(root,'migrations/0004_surveys.sql'),'utf8'));
if(!database.prepare("PRAGMA table_info(survey_responses)").all().some(c=>c.name==='user_id')){
 database.exec(await readFile(path.join(root,'migrations/0005_survey_accounts.sql'),'utf8'));
}
database.exec(await readFile(path.join(root,'migrations/0006_account_saves.sql'),'utf8'));
database.exec(await readFile(path.join(root,'migrations/0007_survey_seen.sql'),'utf8'));
const localAccount=async auth=>auth==='Bearer local-demo'?{
 id:'00000000-0000-4000-8000-000000000001',email:'demo@example.invalid',email_confirmed_at:'2026-01-01'
}:null;
const DB={async query(sql,params){return database.prepare(sql).all(...params)}};
const port=Number(process.env.PORT || 4195),origin=`http://127.0.0.1:${port}`;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
 try{
  if(req.headers.host!==`127.0.0.1:${port}`||(req.headers.origin&&req.headers.origin!==origin)){res.writeHead(403).end();return}
  const url=new URL(req.url,origin);
  if(url.pathname==='/api/local-user-stats'){
   const users=Array.from({length:12},(_,i)=>({id:'demo-'+i,email_confirmed_at:new Date(Date.now()-i*86400000).toISOString()}));
   res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(summarizeUsers(users)));return;
  }
  if(['/api/saves','/api/advisor','/api/local-surveys','/api/surveys'].includes(url.pathname)){
   const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>(url.pathname==='/api/advisor'?40000:SURVEY_MAX_BYTES)){res.writeHead(413).end();return}chunks.push(chunk)}
   const request=new Request(url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});
   const result=url.pathname==='/api/saves'?await accountSaves(request,DB,localAccount):url.pathname==='/api/advisor'?await onRequest({request,env:{}}):url.pathname==='/api/local-surveys'?await adminSurveys(request,{DB,ALLOW_REMOTE_WRITES:true}):await publicSurveys(request,DB,localAccount);
   res.writeHead(result.status,Object.fromEntries(result.headers)).end(await result.text());return;
  }
  if(url.pathname.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'}).end('{"error":"preview_only"}');return}
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
  const relative=decodeURIComponent(url.pathname).replace(/^\/+/,''),parts=relative.split(/[\\/]/);
  if(parts.some(p=>p.startsWith('.'))||['functions','migrations','work','node_modules','exports'].includes(parts[0])){res.writeHead(403).end();return}
  const base=path.join(root,process.env.ISOLATED_TEST==='before'?'exports/before':'dist');
  const file=path.resolve(base,relative.endsWith('/')?relative+'index.html':relative||'index.html');
  if(!file.startsWith(base+path.sep)||!types[path.extname(file)]){res.writeHead(403).end();return}
  if(!process.env.ISOLATED_TEST) res.setHeader('Content-Security-Policy', "connect-src 'self'; script-src 'self' 'unsafe-inline'");
  let content;
  if(!process.env.ISOLATED_TEST&&relative==='auth-client.js'){
   content=await readFile(path.join(root,'work/preview-account.mjs'));
  }else{
   content=await readFile(file);
  }
  res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'}).end(req.method==='HEAD'?undefined:content);
 }catch{res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>{console.log('Local preview at '+origin);process.send?.('ready')});
