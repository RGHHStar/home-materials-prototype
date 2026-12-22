import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../functions/api/feedback.js',import.meta.url),'utf8').replace("'../_account.mjs'",JSON.stringify(new URL('../functions/_account.mjs',import.meta.url).href)).replace("'../_mail/mail-core.mjs'",JSON.stringify(new URL('../functions/_mail/mail-core.mjs',import.meta.url).href)).replace("import {gmailSender} from '../_mail/gmail.mjs';","const gmailSender=()=>async job=>globalThis.testMailSender(job);");
const {onRequest}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('public feedback saves, acknowledgement sends once, duplicate submission is idempotent',async()=>{
 const original=globalThis.fetch,sql=new DatabaseSync(':memory:');let count=0;
 sql.exec(readFileSync(new URL('../migrations/0001_feedback.sql',import.meta.url),'utf8'));
 sql.exec(readFileSync(new URL('../migrations/0002_admin_state.sql',import.meta.url),'utf8'));
 sql.exec(readFileSync(new URL('../migrations/0003_feedback_mail.sql',import.meta.url),'utf8'));
 globalThis.fetch=async()=>Response.json({id:'9f373a9b-edac-42f4-b1fe-d79d11fbb833',email:'recipient@example.com',email_confirmed_at:'2026-09-28'});globalThis.testMailSender=async()=>{count++};
 const db={prepare(query){return {bind(...params){return{async first(){return sql.prepare(query).get(...params)||null},async run(){return{meta:sql.prepare(query).run(...params)}},async all(){return{success:true,results:sql.prepare(query).all(...params)}}}}}}};
 const env={FEEDBACK_DB:{withSession(){return db}},GMAIL_APP_PASSWORD:'test'},tasks=[];
 const request=()=>new Request('https://example.test/api/feedback',{method:'POST',headers:{Authorization:'Bearer test','Content-Type':'application/json'},body:JSON.stringify({requestId:'10000000-0000-4000-8000-000000000001',category:'suggestion',section:'general',locale:'en',message:'Please keep improving the site.'})});
 try{
  assert.equal((await onRequest({request:request(),env,waitUntil:p=>tasks.push(p)})).status,201);await Promise.all(tasks);
  assert.equal(count,1);assert.equal((await onRequest({request:request(),env,waitUntil:p=>tasks.push(p)})).status,200);await Promise.all(tasks);assert.equal(count,1);
  assert.equal(sql.prepare('SELECT count(*) n FROM feedback').get().n,1);assert.equal(sql.prepare('SELECT status FROM feedback_mail').get().status,'accepted');assert.equal(sql.prepare('SELECT count(*) n FROM feedback_admin_state').get().n,0);
  sql.exec('DROP TRIGGER feedback_reply_accepted; DROP TABLE feedback_mail');assert.equal((await onRequest({request:request(),env})).status,200);
 }finally{globalThis.fetch=original;delete globalThis.testMailSender;sql.close()}
});
