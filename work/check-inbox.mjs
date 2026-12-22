// Runs real admin UI + API code on an in-memory SQLite database. No provider requests.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {handleAdmin,ADMIN_USERS,AUTH_URL} from '../functions/_admin/core.mjs';
import {withPreview,capture} from './local-browser.mjs';

await withPreview(async({base,open})=>{
 const db=new DatabaseSync(':memory:');
 for(const file of ['0001_feedback','0002_admin_state','0003_feedback_mail','0004_surveys']){
  db.exec(readFileSync('migrations/'+file+'.sql','utf8'));
 }
 const insert=db.prepare('INSERT INTO feedback(user_id,request_id,category,section,message,locale,created_at) VALUES(?,?,?,?,?,?,?)');
 const users=['alex','casey','jordan','morgan','sam','taylor'].map((name,n)=>({
  id:crypto.randomUUID(),email:name+'@example.com',created_at:'2026-10-01T09:00:00Z',email_confirmed_at:'2026-10-01T09:00:00Z'
 }));
 const owner={id:crypto.randomUUID(),email:'admin@example.com',email_confirmed_at:'2026-10-01T09:00:00Z'};
 ADMIN_USERS.set(owner.id,owner.email);
 for(let n=1;n<=65;n++){
  const text=n===1?'Please add more information on reclaimed wood.':
    ['How can I compare window materials?','Could you include a roof maintenance guide?','I found the energy assessment very helpful.'][n%3];
  insert.run(users[n===1?0:n%5+1].id,crypto.randomUUID(),n%2?'suggestion':'issue','materials',text,'en',Date.UTC(2026,9,n,12)/1000);
 }
 db.exec("INSERT INTO feedback_admin_state SELECT id,'done',1,'test',unixepoch() FROM feedback WHERE id%3=0");
 const calls=[],sent=[];
 const env={DB:{async query(sql,args){return db.prepare(sql).all(...args)}},SUPABASE_SECRET_KEY:'local-test',ALLOW_REMOTE_WRITES:true,
   MAIL_ENABLED:true,sendMail:async job=>{sent.push(job.id)}};
 const original=globalThis.fetch;
 globalThis.fetch=async url=>{
  if(url===AUTH_URL+'/auth/v1/user')return Response.json(owner);
  if(url.startsWith(AUTH_URL+'/auth/v1/admin/users?'))return Response.json({users});
  if(url.startsWith(AUTH_URL+'/auth/v1/admin/users/')){
   const user=users.find(u=>String(url).endsWith(u.id));
   return user?Response.json(user):new Response(null,{status:404});
  }
  throw Error('Unexpected request');
 };
 try{
  const page=await open();
  await page.route('**/api/admin-config',route=>route.fulfill({json:{}}));
  await page.route('https://cdn.jsdelivr.net/**',route=>route.fulfill({contentType:'text/javascript',
    body:"export function createClient(){return {auth:{onAuthStateChange(){},async getSession(){return {data:{session:{access_token:'test'}}}}}}}"}));
  await page.route('**/api/admin/**',async route=>{
   const r=route.request();
   const method=r.method();
   calls.push(new URL(r.url()).pathname);
   const res=await handleAdmin(new Request(r.url(),{headers:r.headers(),method,body:r.postData()}),env);
   await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const count=async(id,value)=>page.waitForFunction(([id,v])=>document.getElementById(id).textContent===v,[id,String(value)]);
  const rows=async n=>page.waitForFunction(n=>document.querySelectorAll('#feedback-rows tr').length===n,n);
  await page.goto(base+'/admin/#users');
  await count('nav-count',44);
  assert(!calls.includes('/api/admin/feedback/search'));
  await page.click('.sidebar a[href="#feedback"]');
  await rows(25);
  await count('total-count',65);
  await count('pending-count',44);
  await count('done-count',21);
  await capture(page,'inbox');
  await page.click('#load-more');
  await rows(50);
  await count('total-count',65);
  await page.selectOption('#feedback-rows tr[data-id="16"] select','done');
  await count('done-count',22);await rows(50);
  await page.selectOption('#feedback-rows tr[data-id="16"] select','pending');
  await count('done-count',21);
  await page.fill('#search','reclaimed');
  await page.press('#search','Enter');
  await rows(1);
  assert.equal(await page.locator('#feedback-rows tr').getAttribute('data-id'),'1');
  await page.selectOption('#feedback-rows select','done');
  await count('pending-count',43);
  await page.click('[data-filter=pending]');
  await page.locator('#empty').waitFor();
  await count('done-count',22);
  await page.click('#feedback-clear');
  await rows(25);
  await page.selectOption('#feedback-mode','email');
  await page.fill('#search','ALEX@');
  await page.click('#feedback-filters [type=submit]');
  await rows(1);
  await page.locator('#feedback-rows').getByText('alex@example.com',{exact:true}).waitFor();
  await page.fill('#feedback-from','2026-10-03');
  await page.fill('#feedback-to','2026-10-01');
  await page.locator('#filter-error').waitFor();
  await page.click('#feedback-clear');
  await rows(25);
  await page.fill('#feedback-from','2026-10-01');
  await page.fill('#feedback-to','2026-10-01');
  await rows(1);
  assert.equal(await page.locator('#feedback-rows tr').getAttribute('data-id'),'1');
  await page.click('#feedback-clear');await rows(25);
  await page.setViewportSize({width:390,height:844});
  await page.click('[data-lang=en]');
  await page.locator('.inbox').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await capture(page,'inbox-mobile');
  assert(await page.locator('.table-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.setViewportSize({width:320,height:760});
  await page.locator('.inbox').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await capture(page,'inbox-small');
  assert(await page.locator('.table-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.setViewportSize({width:1440,height:950});
  assert.deepEqual(sent,[]);
  console.log('PASS authenticated fixture, 65 records, global summary, pagination, filters, status, email and dates');
 }finally{
  ADMIN_USERS.delete(owner.id);globalThis.fetch=original;db.close();
 }
},1);
