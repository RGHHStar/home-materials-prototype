import assert from 'node:assert/strict';
import {withPreview,capture} from './local-browser.mjs';

await withPreview(async({base,open})=>{
 const adminUrl=base+'/admin/?demo=1#surveys';
 const api=base+'/api/local-surveys';
 const send=async data=>{
  const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  assert.equal(r.status,200);
  return r.json();
 };
 const draft={title:'A short survey',description:'Share your experience.',questions:[{type:'rating',id:crypto.randomUUID(),label:'How useful was this guide?',required:true}]};
 const create=async title=>{
  const id=crypto.randomUUID();
  await send({action:'save',version:0,id,draft:{...draft,title}});
  return id;
 };
 const oldest=await create('Oldest questionnaire');
 for(let i=1;i<=24;i++)await create('Draft '+i);
 const admin=await open();
 await admin.goto(adminUrl);
 await admin.locator('.survey-admin-item').first().waitFor();
 assert.equal(await admin.locator('.survey-admin-item').count(),20);
 await admin.locator('#survey-admin-list').getByText('加载更多',{exact:true}).click();
 await admin.getByText('Oldest questionnaire').click();
 const title=admin.getByLabel('问卷标题',{exact:true});
 await title.fill('Edited locally');
 const search=admin.getByPlaceholder('搜索问卷标题');
 await search.fill('Oldest');
 await admin.waitForFunction(()=>document.querySelectorAll('.survey-admin-item').length===1);
 assert.equal(await title.inputValue(),'Edited locally');

 // Another administrator edits the draft between save and publish.
 let intervened=false;
 await admin.route('**/api/local-surveys',async route=>{
  const body=route.request().postDataJSON();
  if(body.action!=='save'||intervened)return route.continue();
  intervened=true;
  const saved=await route.fetch();
  const data=await saved.json();
  await send({action:'save',version:data.version,id:oldest,draft:{...draft,title:'Other editor'}});
  await route.fulfill({response:saved});
 });
 await admin.getByText('发布问卷',{exact:true}).click();
 await admin.getByText(/其他管理员已更新/).waitFor();
 assert.equal((await (await fetch(base+'/api/surveys')).json()).survey,null);
 assert.equal(await title.inputValue(),'Edited locally');
 await admin.getByText('复制为新草稿',{exact:true}).click();
 await title.fill('Help improve EverDwell');
 await search.fill('');
 await admin.getByText('发布问卷',{exact:true}).click();
 await admin.getByText(/已发布。下次/).waitFor();
 await admin.locator('.survey-state.live').waitFor();
 await capture(admin,'survey-admin');
 await admin.getByLabel('问卷状态').selectOption('active');
 await admin.locator('.survey-state.live').waitFor();
 assert.equal(await admin.locator('.survey-admin-item').count(),1);

 const mobile=await open(390);
 await mobile.goto(adminUrl);
 await mobile.locator('.survey-admin-item').first().click();
 await mobile.getByText('结束收集',{exact:true}).waitFor();
 await capture(mobile,'survey-admin-mobile',true);
 await mobile.setViewportSize({width:320,height:700});
 await capture(mobile,'survey-admin-small');
 const user=await open(390);
 await user.route('**/auth-client.js',r=>r.fulfill({path:'work/preview-account.mjs',contentType:'text/javascript'}));
 await user.goto(base);
 await user.locator('#ed-survey[open]').waitFor();
 assert.equal(await user.locator('#survey-form input').count(),0);
 await capture(user,'survey-invitation');
 await user.click('.survey-close');
 await user.locator('#survey-notice button').first().click();
 await user.click('#language-toggle');
 await user.locator('[data-lang="fr"]').click();
 await user.locator('#survey-entry').click();
 await user.click('#survey-notice button');
 await user.waitForSelector('#auth-dialog[open]');
 await capture(user,'survey-login');
 await user.click('#auth-send');
 await user.waitForSelector('#auth-status:not([hidden])');
 await user.fill('#auth-code','123456');
 await user.click('#auth-submit');
 await user.locator('legend').filter({hasText:'obligatoire'}).waitFor();
 assert.equal(await user.locator('.survey-star input').last().getAttribute('aria-label'),'5 sur 5');

 // First write succeeds; the browser misses the confirmation, changes a response and resubmits.
 let lost=false;
 await user.route('**/api/surveys',async route=>{
  if(lost)return route.continue();
  const res=await route.fetch();
  assert.equal(res.status(),200);lost=true;
  await route.abort();
 });
 await user.locator('.survey-star').first().click();
 await user.click('#ed-survey [type=submit]');
 await user.getByText(/Impossible de confirmer/).waitFor();
 await user.locator('.survey-star').last().click();
 await user.click('#ed-survey [type=submit]');
 await user.getByText(/réponses initiales/).waitFor();
 assert(await user.locator('#ed-survey [type=submit]').isDisabled());
 assert.equal(await user.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('ed-survey-done-'))),false);
 await capture(user,'survey-duplicate-fr');
 // A different browser signs in with the same account via a simulated Google callback.
 const again=await open();
 await again.route('**/auth-client.js',r=>r.fulfill({contentType:'text/javascript',body:`
 export function createClient(){
  let session;
  return {auth:{
   onAuthStateChange(){},
   async getSession(){return {data:{session}}},
   async getUser(){return {data:{user:session?.user}}},
   async signInWithOAuth(){window.requested=true;return {error:null}},
   async exchangeCodeForSession(){
    session={user:{id:'00000000-0000-4000-8000-000000000001',email:'demo@example.invalid'},access_token:'local-demo'};
    return {error:null};
   }
  }};
 }`}));
 await again.goto(base+'/#house');
 await again.click('#survey-notice button');
 await again.click('#auth-google');
 await again.waitForFunction(()=>window.requested);
 await again.goto(base+'/?code=fixture');
 await again.getByText('You’ve already answered this survey.',{exact:true}).waitFor();
 assert.equal(new URL(again.url()).hash,'#house');
 assert.equal(await again.locator('#survey-form input').count(),0);
 await capture(again,'survey-already-answered');
 await admin.getByText('查看回答',{exact:true}).click();
 await admin.getByText('1 / 5 星').waitFor();
 await admin.locator('.survey-response strong').filter({hasText:'demo@example.invalid'}).waitFor();
 await admin.locator('.survey-response').scrollIntoViewIfNeeded();
 await capture(admin,'survey-respondent');
 await admin.setViewportSize({width:360,height:800});
 await admin.locator('.survey-response').scrollIntoViewIfNeeded();
 await capture(admin,'survey-respondent-mobile');
 await admin.setViewportSize({width:1440,height:950});
 assert.equal(await admin.locator('.survey-response').count(),1);
 await admin.getByText(/1 份已提交/).waitFor();
 await admin.getByText('结束收集',{exact:true}).click();
 await admin.getByText(/已结束收集/).waitFor();
 assert.equal((await (await fetch(base+'/api/surveys')).json()).survey,null);
 await admin.getByLabel('问卷状态').selectOption('closed');
 await admin.locator('.survey-admin-item').first().click();
 await admin.getByText(/1 份已提交/).waitFor();
 console.log('PASS survey list, search, pagination, concurrent edits, duplicate, localization and close');
});
