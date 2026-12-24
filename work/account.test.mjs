import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {deleteAccount} from '../functions/_account-delete.mjs';
import {publicSurveys} from '../functions/_surveys/core.mjs';
const mine='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',survey='00000000-0000-4000-8000-00000000000a';
const tables=['feedback','feedback_mail','feedback_admin_state','survey_responses','survey_seen','home_designs','home_assessments'];
function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec('PRAGMA foreign_keys=ON');
 for(const file of readdirSync('migrations').sort())db.exec(readFileSync('migrations/'+file,'utf8'));
 db.prepare('INSERT INTO surveys(id,draft,published,active) VALUES(?,?,?,1)').run(survey,'{}','{"title":"T","questions":[]}');
 [mine,other].forEach((id,i)=>{
  db.prepare("INSERT INTO feedback(id,user_id,request_id,category,section,message,locale) VALUES(?,?,'r','other','general','ten characters','en')").run(i+1,id);
  db.prepare("INSERT INTO feedback_mail(id,feedback_id,kind,request_id,recipient,subject,body,status) VALUES(?,?,'ack','r','x','s','b','pending')").run('m'+i,i+1);
  db.prepare("INSERT INTO feedback_admin_state(feedback_id,status,updated_by) VALUES(?,'done','a')").run(i+1);
  db.prepare("INSERT INTO survey_responses(id,survey_id,visitor_id,answers,locale,user_id,respondent_email) VALUES(?,?,?,'{}','en',?,'x')").run('s'+i,survey,'v'+i,id);
  db.prepare('INSERT INTO survey_seen(survey_id,user_id) VALUES(?,?)').run(survey,id);
  db.prepare("INSERT INTO home_designs VALUES(?,1,1,'{}','now')").run(id);
  db.prepare("INSERT INTO home_assessments(user_id,schema_version,answers,saved_at) VALUES(?,1,'{}','now')").run(id);
 });
 return {db,count:()=>tables.map(t=>db.prepare('SELECT count(*) n FROM '+t).get().n),
  query:async(sql,params)=>db.prepare(sql).all(...params),
  batch:async(statements,params)=>{db.exec('BEGIN');for(const sql of statements)db.prepare(sql).run(...params);db.exec('COMMIT')}};
}
const call=(method='DELETE',headers={})=>new Request('https://example.test/api/account',{method,headers:{Authorization:'Bearer fixture',...headers}});
const member=async()=>({id:mine,email:'a@example.invalid',email_confirmed_at:'2026-01-01'});
test('deletes only the signed-in account, data before identity',async()=>{
 const env=setup();let left;
 const res=await deleteAccount(call(),env,member,async()=>{left=env.count()});
 assert.deepEqual(await res.json(),{deleted:true});
 assert.deepEqual(left,tables.map(()=>1));
 assert.equal(env.db.prepare('SELECT user_id FROM feedback').get().user_id,other);
});
test('needs a verified account and never claims an unconfirmed deletion',async()=>{
 const env=setup(),before=env.count();
 assert.equal((await deleteAccount(call(),env,async()=>null)).status,401);
 assert.equal((await deleteAccount(call('GET'),env,member)).status,405);
 assert.equal((await deleteAccount(call('DELETE',{Origin:'https://evil.test'}),env,member)).status,403);
 assert.deepEqual(env.count(),before);
 const failed=await deleteAccount(call(),env,member,async()=>{throw Error()});
 assert.equal(failed.status,503);assert(!('deleted' in await failed.json()));
});
test('a survey shown on one device is known on the next',async()=>{
 const env=setup();env.db.exec('DELETE FROM survey_seen;DELETE FROM survey_responses');
 const ask=(method,body)=>publicSurveys(new Request('https://example.test/api/surveys',{method,headers:{Authorization:'Bearer fixture','Content-Type':'application/json'},body:body&&JSON.stringify(body)}),env,member);
 const read=async()=>(await (await ask('GET')).json()).survey;
 assert.equal((await read()).seen,false);
 for(let i=0;i<2;i++)assert.equal((await ask('PUT',{surveyId:survey})).status,200);
 const now=await read();assert.equal(now.seen,true);assert.equal(now.answered,false);
 assert.equal((await ask('PUT',{surveyId:'x'})).status,400);
});
