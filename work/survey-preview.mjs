// Isolated local preview: no cloud credentials, no email, no production writes.
import http from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {adminSurveys,publicSurveys} from '../functions/_surveys/core.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
await mkdir(path.join(root,'.wrangler'),{recursive:true});
const database=new DatabaseSync(path.join(root,'.wrangler/survey-preview.sqlite'));
database.exec(await readFile(path.join(root,'migrations/0004_surveys.sql'),'utf8'));
const DB={async query(sql,params){return database.prepare(sql).all(...params)}};
const port=4192,origin=`http://127.0.0.1:${port}`;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
http.createServer(async(req,res)=>{
 try{
  if(req.headers.host!==`127.0.0.1:${port}`||(req.headers.origin&&req.headers.origin!==origin)){res.writeHead(403).end();return}
  const url=new URL(req.url,origin);
  if(['/api/local-surveys','/api/surveys'].includes(url.pathname)){
   const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>32000){res.writeHead(413).end();return}chunks.push(chunk)}
   const request=new Request(url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});
   const result=url.pathname==='/api/local-surveys'?await adminSurveys(request,{DB,ALLOW_REMOTE_WRITES:true}):await publicSurveys(request,DB);
   res.writeHead(result.status,Object.fromEntries(result.headers)).end(await result.text());return;
  }
  if(url.pathname==='/api/local-user-stats'){
   try{const value=await readFile(path.join(root,'../.local-backups/admin-users-snapshot.json'));res.writeHead(200,{'Content-Type':'application/json'}).end(value)}catch{res.writeHead(503).end('{}')}return;
  }
  if(url.pathname.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'}).end('{"error":"preview_only"}');return}
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
  const relative=decodeURIComponent(url.pathname).replace(/^\/+/,''),parts=relative.split(/[\\/]/);
  if(parts.some(p=>p.startsWith('.'))||['functions','migrations','work','node_modules','exports'].includes(parts[0])){res.writeHead(403).end();return}
  const file=path.resolve(root,relative.endsWith('/')?relative+'index.html':relative||'index.html');
  if(!file.startsWith(root+path.sep)||!types[path.extname(file)]){res.writeHead(403).end();return}
  const content=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'}).end(req.method==='HEAD'?undefined:content);
 }catch{res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>console.log(`Survey preview: ${origin}/admin/?demo=1#surveys | ${origin}/`));
