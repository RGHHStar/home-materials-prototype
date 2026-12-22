import {test,beforeEach,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleAdmin,ADMIN_USERS} from '../functions/_admin/core.mjs';
const [[ownerId,owner],[mentorId,mentor],[supportId,support]] = ADMIN_USERS;
let sql,env,email,confirmed,anonymous,authDown;
const originalFetch=globalThis.fetch,uid=ownerId;
beforeEach(()=>{
 email=owner;confirmed=true;anonymous=false;authDown=false;
 sql=new DatabaseSync(':memory:');sql.exec('CREATE TABLE feedback(id INTEGER PRIMARY KEY,user_id TEXT,category TEXT,section TEXT,message TEXT,locale TEXT,created_at INTEGER)');
 sql.prepare('INSERT INTO feedback VALUES(1,?,?,?,?,?,?)').run(uid,'suggestion','general','A real-shaped feedback example','en',1750000000);
 sql.exec(readFileSync(new URL('../migrations/0002_admin_state.sql',import.meta.url),'utf8'));
 env={DB:{async query(query,params){return sql.prepare(query).all(...params)}},SUPABASE_SECRET_KEY:'sb_secret_test',ALLOW_REMOTE_WRITES:true};
 globalThis.fetch=async url=>{if(String(url).includes('/admin/users/'))return Response.json({id:uid,email:'customer@example.com'});if(authDown)return new Response('',{status:503});return Response.json({id:email===support?supportId:email===mentor?mentorId:uid,email,email_confirmed_at:confirmed?'2026-09-28':null,is_anonymous:anonymous})};
});
afterEach(()=>{sql.close();globalThis.fetch=originalFetch});
const call=(path='me',method='GET',body,headers={})=>handleAdmin(new Request('http://127.0.0.1:4191/api/admin/'+path,{method,headers:{Authorization:'Bearer test-token','Content-Type':'application/json',...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})}),env);
test('all three approved users have the same full role',async()=>{for(const e of [owner,mentor,support]){email=e;const r=await call();assert.equal(r.status,200);assert.equal((await r.json()).user.role,'owner')}});
test('missing token rejected; no anonymous or unconfirmed admin',async()=>{assert.equal((await call('me','GET',undefined,{Authorization:''})).status,401);confirmed=false;assert.equal((await call()).status,403);confirmed=true;anonymous=true;assert.equal((await call()).status,403)});
test('non-admin rejected on every route',async()=>{email='customer@example.com';for(const [p,m,b]of [['me','GET'],['feedback','GET'],['surveys','GET'],['users/list','GET'],['users/stats','GET'],['status','PATCH',{id:1,status:'done',version:0}],['reply','POST',{}]])assert.equal((await call(p,m,b)).status,403)});
test('official account must be confirmed and match its pinned identity',async()=>{email=support;confirmed=false;assert.equal((await call()).status,403);confirmed=true;globalThis.fetch=async()=>Response.json({id:uid,email,email_confirmed_at:'2026-09-28'});assert.equal((await call()).status,403)});
test('frontend cannot claim admin by request fields or metadata',async()=>{email='customer@example.com';assert.equal((await call('status','PATCH',{email:owner,role:'owner',id:1,status:'done',version:0})).status,403)});
test('same email with a different identity is not authorized',async()=>{globalThis.fetch=async()=>Response.json({id:'10000000-0000-4000-8000-000000000001',email:owner,email_confirmed_at:'2026-09-28'});assert.equal((await call()).status,403)});
test('cross-origin request rejected',async()=>assert.equal((await call('me','GET',undefined,{Origin:'https://malicious.example'})).status,403));
test('auth service outages fail closed',async()=>{authDown=true;assert.equal((await call()).status,503)});
test('join live feedback with verified directory email',async()=>{const r=await call('feedback');assert.equal(r.status,200);const data=await r.json();assert.equal(data.items[0].email,'customer@example.com');assert.equal(data.items[0].status,'pending');assert.equal(data.stateReady,true)});
test('missing state schema still permits read-only listing',async()=>{sql.exec('DROP TABLE feedback_admin_state');const data=await(await call('feedback')).json();assert.equal(data.stateReady,false);assert.equal(data.items[0].status,'pending')});
test('missing credentials explicit, never replaced with samples',async()=>{delete env.DB;assert.equal((await(await call('feedback')).json()).error,'database_not_configured');env.DB={};delete env.SUPABASE_SECRET_KEY;assert.equal((await(await call('feedback')).json()).error,'directory_not_configured')});
test('keyset pagination validates input',async()=>{assert.equal((await call('feedback?before=bad')).status,400);assert.equal((await(await call('feedback?before=1')).json()).items.length,0)});
test('status create, update and conflict use actual SQLite',async()=>{const first=await call('status','PATCH',{id:1,status:'done',version:0});assert.equal(first.status,200);assert.equal((await first.json()).version,1);assert.equal((await call('status','PATCH',{id:1,status:'pending',version:0})).status,409);const second=await call('status','PATCH',{id:1,status:'pending',version:1});assert.equal(second.status,200);assert.equal((await second.json()).version,2);assert.equal(sql.prepare('SELECT status FROM feedback_admin_state').get().status,'pending')});
test('write guard and validation',async()=>{env.ALLOW_REMOTE_WRITES=false;assert.equal((await call('status','PATCH',{id:1,status:'done',version:0})).status,503);env.ALLOW_REMOTE_WRITES=true;assert.equal((await call('status','PATCH',{id:1,status:'deleted',version:0})).status,400);assert.equal((await call('status','PATCH',{id:99,status:'done',version:0})).status,404)});
test('oversized request rejected',async()=>assert.equal((await call('status','PATCH',{text:'a'.repeat(3000)})).status,400));
test('replies cannot pretend to send while mail is unconfigured',async()=>{assert.equal((await call('reply','POST',{})).status,503);assert.equal(sql.prepare('SELECT count(*) n FROM feedback_admin_state').get().n,0)});

const searchFeedback=body=>call('feedback/search','POST',body);
const readPage=async body=>{
 const response=await searchFeedback(body);
 assert.equal(response.status,200);
 return response.json();
};
function seedFeedback(){
 const insert=sql.prepare('INSERT INTO feedback VALUES(?,?,?,?,?,?,?)');
 const handled=sql.prepare("INSERT INTO feedback_admin_state VALUES(?,'done',1,?,unixepoch())");
 const other=crypto.randomUUID();
 for(let n=2;n<=125;n++){
  insert.run(n,n===2?other:uid,'issue','general',n===2?'Unique old 100%_ idea':'Regular feedback '+n,'en',1750000000+n);
  if(n%2===0)handled.run(n,uid);
 }
 return other;
}
test('global feedback counts include every page; search filters before pagination',async()=>{
 seedFeedback();
 const first=await readPage({});
 assert.deepEqual(first.counts,{total:125,pending:63,done:62});
 assert.equal(first.matched,125);
 assert.equal(first.items.length,25);
 const filtered=await readPage({status:'done',q:'100%_'});
 assert.deepEqual(filtered.counts,first.counts);
 assert.equal(filtered.matched,1);
 assert.deepEqual(filtered.items.map(i=>i.id),[2]);
 assert.equal((await readPage({status:'pending',q:'Unique'})).matched,0);
 assert.equal((await readPage({from:1750000002,until:1750000003})).items[0].id,2);
 assert.equal((await readPage({from:1750000002,until:1750000003})).matched,1);
 const ids=[];
 let before;
 do{
  const next=await readPage({before,status:'done'});
  assert.equal(next.matched,62);
  ids.push(...next.items.map(i=>i.id));before=next.nextCursor;
  assert(ids.length<=62);
 }while(before);
 assert.deepEqual(ids,Array.from({length:62},(_,i)=>124-2*i));
 assert.deepEqual((await(await call('feedback')).json()).counts,first.counts);
});
test('summary and content search do not enumerate users; email search resolves only matching accounts',async()=>{
 const other=seedFeedback(),authenticate=globalThis.fetch;
 let scans=0,lookups=0;
 globalThis.fetch=async url=>{
  if(String(url).includes('/admin/users?')){
   scans++;return Response.json({users:[
    {id:other,email:'old.mailbox@example.com',user_metadata:{private:'hidden'}},
    {id:uid,email:'another@example.com'}
   ]});
  }
  if(String(url).includes('/admin/users/'))lookups++;
  return authenticate(url);
 };
 const summary=await call('feedback/summary');
 assert.deepEqual((await summary.json()).counts,{total:125,pending:63,done:62});
 assert.equal(lookups,0);
 await readPage({q:'regular'});
 assert.equal(lookups,1);
 assert.equal(scans,0);
 const data=await readPage({mode:'email',q:'OLD.mailbox'});
 assert.equal(data.matched,1);
 assert.equal(data.items[0].id,2);
 assert.equal(data.items[0].email,'old.mailbox@example.com');
 assert(!JSON.stringify(data).includes('hidden'));
 assert.equal(scans,1);
 assert.equal(lookups,1);
});
test('filtered feedback rejects invalid filters, handles read-only databases and protects new routes',async()=>{
 for(const body of [null,[],{before:'-1'},{before:'1.5'},{status:'missing'},{q:1},{q:'x'.repeat(255)},{from:'2026'},{until:1,from:1},{mode:'missing'}]){
  assert.equal((await searchFeedback(body)).status,400);
 }
 sql.exec('DROP TABLE feedback_admin_state');
 const data=await readPage({status:'pending'});
 assert.equal(data.stateReady,false);
 assert.deepEqual(data.counts,{total:1,pending:1,done:0});
 assert.equal((await readPage({status:'done'})).matched,0);
 email='visitor@example.com';
 assert.equal((await searchFeedback({})).status,403);
 assert.equal((await call('feedback/summary')).status,403);
});
