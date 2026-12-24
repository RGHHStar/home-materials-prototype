import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {adminSurveys,publicSurveys,validateSurvey,validateAnswers} from '../functions/_surveys/core.mjs';
const id=()=>crypto.randomUUID();
const verified=id=>({id,email:'member@example.invalid',email_confirmed_at:'2026-01-01'});
async function asAccount(req,db,account){
 // Tests assign the simulated provider identity independently of any request fields.
 req.headers.set('Authorization','Bearer fixture');
 return publicSurveys(req,db,async()=>verified(account||id()));
}
const draft=()=>({title:'Your experience',description:'A short survey',questions:[{id:id(),type:'rating',label:'Rate your visit',required:true},{id:id(),type:'multiple',label:'Useful tools',required:false,options:['Materials','Assessment']},{id:id(),type:'text',label:'Ideas',required:false}]});
function setup(){const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../migrations/0004_surveys.sql',import.meta.url),'utf8'));sqlite.exec(readFileSync('migrations/0005_survey_accounts.sql','utf8'));sqlite.exec(readFileSync('migrations/0007_survey_seen.sql','utf8'));sqlite.exec(readFileSync('migrations/0007_survey_seen.sql','utf8'));return {DB:{async query(sql,p){return sqlite.prepare(sql).all(...p)}},ALLOW_REMOTE_WRITES:true}}
const request=(body,path='/api/admin/surveys',method=body?'POST':'GET')=>new Request('https://example.test'+path,{method,headers:{'Content-Type':'application/json',Origin:'https://example.test'},...(body?{body:JSON.stringify(body)}:{})});
async function saved(env,d=draft()){const key=id();assert.equal((await adminSurveys(request({action:'save',id:key,version:0,draft:d}),env)).status,200);return {key,d}}
test('draft is private; publish snapshot is immutable; close retains answers',async()=>{
 const env=setup(),{key,d}=await saved(env);
 assert.equal((await (await asAccount(request(null,'/api/surveys'),env.DB)).json()).survey,null);
 assert.equal((await adminSurveys(request({action:'publish',id:key,version:1}),env)).status,200);
 const published=(await (await asAccount(request(null,'/api/surveys'),env.DB)).json()).survey;assert.equal(published.title,d.title);assert.equal(published.id,key);assert(!('draft' in published));
 assert.equal((await adminSurveys(request({action:'save',id:key,version:2,draft:{...d,title:'Wrong'}}),env)).status,409);
 const member=id();
 const body={surveyId:key,requestId:id(),answers:{[d.questions[0].id]:5},locale:'en'};
 assert.equal((await asAccount(request(body,'/api/surveys'),env.DB,member)).status,200);
 // A distinct request from this account is a duplicate, even when the rating happens to match.
 assert.equal((await asAccount(request({...body,requestId:id()},'/api/surveys'),env.DB,member)).status,409);
 const items=(await (await adminSurveys(request(null,'/api/admin/surveys?id='+key),env)).json()).items;assert.equal(items.length,1);assert(!('visitor_id' in items[0]));
 assert.equal((await adminSurveys(request({action:'close',id:key,version:2}),env)).status,200);
 assert.equal((await asAccount(request(body,'/api/surveys'),env.DB,member)).status,409);
 assert.equal((await (await adminSurveys(request(null,'/api/admin/surveys?id='+key),env)).json()).items.length,1);
});
test('only one published survey, stale updates rejected, write switch enforced',async()=>{
 const env=setup(),a=await saved(env),b=await saved(env);
 assert.equal((await adminSurveys(request({action:'save',id:a.key,version:5,draft:a.d}),env)).status,409);
 assert.equal((await adminSurveys(request({action:'publish',id:a.key,version:1}),{...env,ALLOW_REMOTE_WRITES:false})).status,503);
 assert.equal((await adminSurveys(request({action:'publish',id:a.key,version:1}),env)).status,200);
 const r=await adminSurveys(request({action:'publish',id:b.key,version:1}),env);assert.equal(r.status,409);assert.equal((await r.json()).error,'active_survey_exists');
});
test('invalid questions and untrusted answers rejected',()=>{
 const d=draft();assert.deepEqual(validateSurvey(d),d);
 assert.throws(()=>validateSurvey({...d,questions:[]}));assert.throws(()=>validateSurvey({...d,questions:[d.questions[0],d.questions[0]]}));
 for(const bad of [0,6,'5'])assert.throws(()=>validateAnswers(d,{[d.questions[0].id]:bad}));
 assert.throws(()=>validateAnswers(d,{}));assert.throws(()=>validateAnswers(d,{[d.questions[0].id]:3,unknown:'oops'}));
 assert.throws(()=>validateAnswers(d,{[d.questions[0].id]:3,[d.questions[1].id]:['Unknown']}));
 assert.throws(()=>validateAnswers(d,{[d.questions[0].id]:3,[d.questions[2].id]:'x'.repeat(2001)}));
});
test('public endpoint refuses cross-origin and oversized input, contains no private results',async()=>{
 const env=setup();const r=await asAccount(new Request('https://example.test/api/surveys',{headers:{Origin:'https://other.test'}}),env.DB);assert.equal(r.status,403);
 assert.equal((await asAccount(request({value:'x'.repeat(33000)},'/api/surveys'),env.DB)).status,400);
 assert.equal((await asAccount(request(null,'/api/surveys','DELETE'),env.DB)).status,405);
});
test('response pagination is bounded and does not repeat rows',async()=>{
 const env=setup(),{key,d}=await saved(env);await adminSurveys(request({action:'publish',id:key,version:1}),env);
 for(let n=0;n<52;n++)await asAccount(request({surveyId:key,requestId:id(),answers:{[d.questions[0].id]:4},locale:'fr'},'/api/surveys'),env.DB);
 const a=await (await adminSurveys(request(null,'/api/admin/surveys?id='+key),env)).json(),b=await (await adminSurveys(request(null,'/api/admin/surveys?id='+key+'&before='+a.nextCursor),env)).json();
 assert.equal(a.items.length,50);assert.equal(b.items.length,2);assert.equal(b.nextCursor,null);assert.equal(new Set([...a.items,...b.items].map(r=>r.id)).size,52);
});

test('public submission limit is atomic and isolated by network',async()=>{
 const env=setup(),{key,d}=await saved(env);
 await adminSurveys(request({action:'publish',id:key,version:1}),env);
 const send=ip=>{const r=request({surveyId:key,requestId:id(),answers:{[d.questions[0].id]:4},locale:'en'},'/api/surveys');r.headers.set('CF-Connecting-IP',ip);return asAccount(r,env.DB)};
 for(let i=0;i<30;i++)assert.equal((await send('192.0.2.1')).status,200);
 assert.equal((await send('192.0.2.1')).status,429);
 assert.equal((await send('192.0.2.2')).status,200);
 const rows=await env.DB.query('SELECT key FROM survey_rate_limits',[]);assert(rows.every(r=>!r.key.includes('192.0.2')));
});

async function publishedSurvey(env,form=draft()){
 const {key,d}=await saved(env,form);
 const result=await adminSurveys(request({action:'publish',id:key,version:1}),env);
 assert.equal(result.status,200);
 return {key,d};
}
const getAdmin=async(env,params)=>adminSurveys(request(null,'/api/admin/surveys?'+new URLSearchParams(params)),env);

test('changed answers never produce a false confirmation and same request retries are idempotent',async()=>{
 const env=setup(),{key,d}=await publishedSurvey(env);
 const rating=d.questions[0].id;
 const body={surveyId:key,requestId:id(),answers:{[rating]:1},locale:'en'};
 const member=id();
 const send=(input,who=member)=>asAccount(request(input,'/api/surveys'),env.DB,who);
 assert.equal((await send(body)).status,200);
 assert.equal((await send(body)).status,200);
 for(const extra of [{},{requestId:id()}]){
   const res=await send({...body,...extra,answers:{[rating]:5}});
   assert.equal(res.status,409);
   assert.deepEqual(await res.json(),{error:'already_answered'});
 }
 const collision=await send(body,id());
 assert.equal(collision.status,409);
 assert.equal((await collision.json()).error,'request_conflict');
 const {items}=await (await getAdmin(env,{id:key})).json();
 assert.equal(items.length,1);
 assert.deepEqual(items[0].answers,body.answers);
});

test('a retry at the network allowance boundary returns the saved result without another hit',async()=>{
 const env=setup(),{key,d}=await publishedSurvey(env);
 const send=body=>{const r=request(body,'/api/surveys');r.headers.set('CF-Connecting-IP','192.0.2.24');return asAccount(r,env.DB,body.requestId)};
 const form=()=>({surveyId:key,requestId:id(),answers:{[d.questions[0].id]:5},locale:'fr'});
 const first=form();
 assert.equal((await send(first)).status,200);
 for(let i=1;i<30;i++)assert.equal((await send(form())).status,200);
 assert.equal((await send(first)).status,200);
 assert.equal((await send(form())).status,429);
});

test('full-length multilingual drafts and responses fit; excessive raw payloads get 413',async()=>{
 const env=setup();
 const d={title:'测'.repeat(120),description:'测'.repeat(1200),questions:Array.from({length:15},()=>({
   id:id(),type:'multiple',label:'测'.repeat(240),required:true,options:Array.from({length:10},(_,i)=>'测'.repeat(119)+i)
 }))};
 const {key}=await publishedSurvey(env,d);
 const answers=Object.fromEntries(d.questions.map(q=>[q.id,q.options]));
 const result=await asAccount(request({surveyId:key,requestId:id(),answers,locale:'fr'},'/api/surveys'),env.DB);
 assert.equal(result.status,200);
 assert.deepEqual((await (await getAdmin(env,{id:key})).json()).items[0].answers,answers);
 const other=setup(),long={...d,questions:d.questions.map(({options,...q})=>({...q,type:'text'}))};
 const {key:second}=await publishedSurvey(other,long);
 const text=Object.fromEntries(long.questions.map(q=>[q.id,'汉'.repeat(2000)]));
 const response=await asAccount(request({surveyId:second,requestId:id(),answers:text,locale:'en'},'/api/surveys'),other.DB);
 assert.equal(response.status,200);
 const huge={data:'x'.repeat(200000)};
 assert.equal((await asAccount(request(huge,'/api/surveys'),env.DB)).status,413);
 assert.equal((await adminSurveys(request(huge),env)).status,413);
});

test('active survey stays first, older surveys remain reachable and summaries exclude questions',async()=>{
 const env=setup(),{key}=await publishedSurvey(env);
 const old=await saved(env,{...draft(),title:'Past %_ study'});
 for(let i=0;i<104;i++)await saved(env,{...draft(),title:'Draft '+i});
 const page=async params=>(await getAdmin(env,{view:'list',...params})).json();
 const all=await page({});
 assert.equal(all.items[0].id,key);
 assert.equal(all.items.length,20);
 assert.ok(!('draft' in all.items[0])&&!('published' in all.items[0]));
 assert.equal((await (await getAdmin(env,{})).json()).items[0].id,key);
 const ids=all.items.map(s=>s.id);
 let before=all.nextCursor;
 while(before){
   const next=await page({before});
   ids.push(...next.items.map(s=>s.id));
   assert(ids.length<=106);
   before=next.nextCursor;
 }
 assert.equal(new Set(ids).size,106);
 assert.equal((await page({status:'active'})).items.length,1);
 assert.equal((await page({status:'draft',q:'%_ STUDY'})).items[0].id,old.key);
 assert.equal((await page({status:'closed'})).items.length,0);
 assert.equal((await (await getAdmin(env,{detail:old.key})).json()).item.draft.title,old.d.title);
 assert.equal((await getAdmin(env,{detail:id()})).status,404);
 for(const invalid of [{status:'wrong'},{before:'abc'},{before:'-2'},{before:'9'.repeat(23)},{q:'x'.repeat(121)}]){
   assert.equal((await getAdmin(env,{view:'list',...invalid})).status,400);
 }
});

test('publishing uses the version returned to the editor; simultaneous publishers have a clear conflict',async()=>{
 const env=setup(),a=await saved(env);
 const update=async(version,title)=>adminSurveys(request({action:'save',id:a.key,version,draft:{...a.d,title}}),env);
 const first=await (await update(1,'First editor')).json();
 assert.equal(first.version,2);
 assert.equal((await update(2,'Second editor')).status,200);
 const stale=await adminSurveys(request({action:'publish',id:a.key,version:first.version}),env);
 assert.equal(stale.status,409);
 assert.equal((await (await asAccount(request(null,'/api/surveys'),env.DB)).json()).survey,null);
 const b=await saved(env);
 const simultaneous=await Promise.all([[a.key,3],[b.key,1]].map(([key,version])=>adminSurveys(request({action:'publish',id:key,version}),env)));
 assert.deepEqual(simultaneous.map(r=>r.status).sort(),[200,409]);
 assert.equal((await simultaneous.find(r=>r.status===409).json()).error,'active_survey_exists');
});

test('guests see an invitation only. Verified account owns the answer on every device',async()=>{
 const env=setup(),{key,d}=await publishedSurvey(env),who=id(),other=id();
 const api='/api/surveys';
 const body={surveyId:key,answers:{[d.questions[0].id]:4},requestId:id(),locale:'en',visitorId:id(),userId:other,email:'forged@example.invalid'};
 const guest=await (await publicSurveys(request(null,api),env.DB)).json();
 assert.equal(guest.survey.title,d.title);
 assert(!guest.survey.questions);
 assert.equal((await publicSurveys(request(body,api),env.DB)).status,401);
 for(const user of [null,{...verified(who),is_anonymous:true},{...verified(who),email_confirmed_at:null}]){
  const req=request(body,api);req.headers.set('Authorization','Bearer fake');
  assert.equal((await publicSurveys(req,env.DB,async()=>user)).status,401);
 }
 const responses=await Promise.all([body,{...body,visitorId:id(),requestId:id()}].map(b=>asAccount(request(b,api),env.DB,who)));
 assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
 const current=await (await asAccount(request(null,api),env.DB,who)).json();
 assert.equal(current.survey.answered,true);
 assert(!current.survey.questions);
 assert(!JSON.stringify(current).includes(who));
 assert.equal((await asAccount(request({...body,requestId:id()},api),env.DB,other)).status,200);
 const {items}=await (await getAdmin(env,{id:key})).json();
 assert.equal(items.length,2);
 assert.equal(items[1].user_id,who);
 assert.equal(items[1].respondent_email,'member@example.invalid');
 await assert.rejects(env.DB.query("UPDATE survey_responses SET answers='{}'",[]),/survey_response_final/);
});

test('migration preserves historical responses without inventing account links',()=>{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync('migrations/0004_surveys.sql','utf8'));
 db.exec("INSERT INTO surveys(id,draft) VALUES('old','{}'); INSERT INTO survey_responses(id,survey_id,visitor_id,answers,locale) VALUES('a','old','v','{}','en')");
 db.exec(readFileSync('migrations/0005_survey_accounts.sql','utf8'));
 const row=db.prepare('SELECT * FROM survey_responses').get();
 assert.equal(row.user_id,null);assert.equal(row.respondent_email,null);assert.equal(row.answers,'{}');
 assert.throws(()=>db.exec("INSERT INTO survey_responses(id,survey_id,visitor_id,answers,locale) VALUES('b','old','v2','{}','en')"),/survey_account_required/);
 db.close();
});

test('the normal survey handler verifies bearer credentials before releasing questions',async t=>{
 const env=setup(),{key}=await publishedSurvey(env),who=id();
 const call=()=>{
  const r=request(null,'/api/surveys');
  r.headers.set('Authorization','Bearer local-fixture');
  return publicSurveys(r,env.DB);
 };
 let status=401;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(new URL(url).pathname,'/auth/v1/user');
  assert.equal(options.headers.Authorization,'Bearer local-fixture');
  return Response.json(verified(who),{status});
 });
 assert.equal((await call()).status,401);
 status=503;
 assert.equal((await call()).status,503);
 status=200;
 const {survey}=await (await call()).json();
 assert.equal(survey.id,key);
 assert.equal(survey.questions.length,3);
 assert.equal(survey.answered,false);
});
