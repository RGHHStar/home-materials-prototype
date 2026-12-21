import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {adminSurveys,publicSurveys,validateSurvey,validateAnswers} from '../functions/_surveys/core.mjs';
const id=()=>crypto.randomUUID();
const draft=()=>({title:'Your experience',description:'A short survey',questions:[{id:id(),type:'rating',label:'Rate your visit',required:true},{id:id(),type:'multiple',label:'Useful tools',required:false,options:['Materials','Assessment']},{id:id(),type:'text',label:'Ideas',required:false}]});
function setup(){const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../migrations/0004_surveys.sql',import.meta.url),'utf8'));return {DB:{async query(sql,p){return sqlite.prepare(sql).all(...p)}},ALLOW_REMOTE_WRITES:true}}
const request=(body,path='/api/admin/surveys',method=body?'POST':'GET')=>new Request('https://example.test'+path,{method,headers:{'Content-Type':'application/json',Origin:'https://example.test'},...(body?{body:JSON.stringify(body)}:{})});
async function saved(env,d=draft()){const key=id();assert.equal((await adminSurveys(request({action:'save',id:key,version:0,draft:d}),env)).status,200);return {key,d}}
test('draft is private; publish snapshot is immutable; close retains answers',async()=>{
 const env=setup(),{key,d}=await saved(env);
 assert.equal((await (await publicSurveys(request(null,'/api/surveys'),env.DB)).json()).survey,null);
 assert.equal((await adminSurveys(request({action:'publish',id:key,version:1}),env)).status,200);
 const published=(await (await publicSurveys(request(null,'/api/surveys'),env.DB)).json()).survey;assert.equal(published.title,d.title);assert.equal(published.id,key);assert(!('draft' in published));
 assert.equal((await adminSurveys(request({action:'save',id:key,version:2,draft:{...d,title:'Wrong'}}),env)).status,409);
 const body={surveyId:key,visitorId:id(),requestId:id(),answers:{[d.questions[0].id]:5},locale:'en'};
 assert.equal((await publicSurveys(request(body,'/api/surveys'),env.DB)).status,200);
 assert.equal((await publicSurveys(request({...body,requestId:id()},'/api/surveys'),env.DB)).status,200);
 const items=(await (await adminSurveys(request(null,'/api/admin/surveys?id='+key),env)).json()).items;assert.equal(items.length,1);assert(!('visitor_id' in items[0]));
 assert.equal((await adminSurveys(request({action:'close',id:key,version:2}),env)).status,200);
 assert.equal((await publicSurveys(request(body,'/api/surveys'),env.DB)).status,409);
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
 const env=setup();const r=await publicSurveys(new Request('https://example.test/api/surveys',{headers:{Origin:'https://other.test'}}),env.DB);assert.equal(r.status,403);
 assert.equal((await publicSurveys(request({value:'x'.repeat(33000)},'/api/surveys'),env.DB)).status,400);
 assert.equal((await publicSurveys(request(null,'/api/surveys','DELETE'),env.DB)).status,405);
});
test('response pagination is bounded and does not repeat rows',async()=>{
 const env=setup(),{key,d}=await saved(env);await adminSurveys(request({action:'publish',id:key,version:1}),env);
 for(let n=0;n<52;n++)await publicSurveys(request({surveyId:key,visitorId:id(),requestId:id(),answers:{[d.questions[0].id]:4},locale:'fr'},'/api/surveys'),env.DB);
 const a=await (await adminSurveys(request(null,'/api/admin/surveys?id='+key),env)).json(),b=await (await adminSurveys(request(null,'/api/admin/surveys?id='+key+'&before='+a.nextCursor),env)).json();
 assert.equal(a.items.length,50);assert.equal(b.items.length,2);assert.equal(b.nextCursor,null);assert.equal(new Set([...a.items,...b.items].map(r=>r.id)).size,52);
});

test('public submission limit is atomic and isolated by network',async()=>{
 const env=setup(),{key,d}=await saved(env);
 await adminSurveys(request({action:'publish',id:key,version:1}),env);
 const send=ip=>{const r=request({surveyId:key,visitorId:id(),requestId:id(),answers:{[d.questions[0].id]:4},locale:'en'},'/api/surveys');r.headers.set('CF-Connecting-IP',ip);return publicSurveys(r,env.DB)};
 for(let i=0;i<30;i++)assert.equal((await send('192.0.2.1')).status,200);
 assert.equal((await send('192.0.2.1')).status,429);
 assert.equal((await send('192.0.2.2')).status,200);
 const rows=await env.DB.query('SELECT key FROM survey_rate_limits',[]);assert(rows.every(r=>!r.key.includes('192.0.2')));
});
