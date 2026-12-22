import {fork} from 'node:child_process';
import {once} from 'node:events';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import tools from '../work/browser.cjs';
const {chromium,launchOptions,output}=tools;
const browser=await chromium.launch(launchOptions);
const servers=[],errors=[];
const port=Number(process.env.TEST_PORT||4397);
async function start(mode,port){
  const server=fork('work/survey-preview.mjs',[],{env:{...process.env,ISOLATED_TEST:mode,PORT:String(port)}});
  servers.push(server);
  await Promise.race([once(server,'message'),once(server,'exit').then(()=>{throw Error('Preview failed')})]);
  return 'http://127.0.0.1:'+port;
}
async function open(base,width=1440){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900}});
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  return page;
}
try{
 const current=await start('after',port);
 for(const test of ['auth','feedback']){
   const proc=fork('work/test-'+test+'.cjs',[],{env:{...process.env,PREVIEW_URL:current}});
   assert.equal((await once(proc,'exit'))[0],0,test);
 }
 const login=await open(current);
 await login.route('**/api/admin-config',r=>r.fulfill({json:{}}));
 await login.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'text/javascript',body:
   'export function createClient(){return {auth:{onAuthStateChange(){},async getSession(){return {data:{session:null}}},async signInWithOtp(args){window.sent=args;return {error:null}}}}}'}));
 await login.goto(current+'/admin/');
 await login.fill('#login-email','sample@example.com');
 await login.click('#login-send');
 await login.waitForFunction(()=>window.sent);
 assert.equal(await login.evaluate(()=>window.sent.options.shouldCreateUser),false);
 assert.equal(await login.locator('#feedback').isVisible(),false);
 await login.close();
 const variants={after:current};
 if(process.env.COMPARE_BASELINE && existsSync('exports/before/index.html')) variants.before=await start('before',port+1);
 for(const [mode,base] of Object.entries(variants)){
  for(const width of [1440,390]){
   for(const [name,path] of [['home','/#home'],['admin','/admin/?demo=1#surveys']]){
    const page=await open(base,width);
    await page.goto(base+path,{waitUntil:'networkidle'});
    await page.locator(name==='home'?'#auth-open':'#survey-new').waitFor({state:'attached'});
    await page.waitForTimeout(1700);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow '+width);
    await page.screenshot({path:output+'/'+mode+'-'+name+'-'+width+'.png',animations:'disabled'});
    await page.close();
   }
  }
 }
 for(const path of ['/work/test-auth.cjs','/functions/api/feedback.js','/AGENTS.md','/.env','/package.json','/migrations/0004_surveys.sql']){
   assert((await fetch(current+path)).status>=400,path);
 }
 assert.equal((await (await fetch(current+'/api/advisor')).json()).aiAvailable,false);
 const routes=await open(current);
 for(const [url,selector] of [['/#build','[data-plan-system]'],['/#house','[data-builder-system]'],['/admin/?demo=1#users','#user-overview'],['/admin/?demo=1#user-list','#directory-body tr']]){
   await routes.goto(current+url);
   await routes.locator(selector).first().waitFor();
   if(url.startsWith('/#')) assert.equal(await routes.locator(selector).count(),13);
 }
 await routes.close();
 const admin=await open(current);
 admin.on('dialog',d=>d.accept());
 await admin.goto(current+'/admin/?demo=1#surveys',{waitUntil:'networkidle'});
 await admin.click('#survey-new');
 await admin.getByLabel('问卷标题',{exact:true}).fill('How was your visit?');
 await admin.getByLabel('问题',{exact:true}).fill('How would you rate EverDwell?');
 await admin.getByText('保存草稿',{exact:true}).click();
 await admin.getByText(/草稿已保存/).waitFor();
 await admin.reload({waitUntil:'networkidle'});
 await admin.locator('.survey-admin-item').first().click();
 await admin.getByText('发布问卷',{exact:true}).click();
 await admin.getByText(/已发布。下次/).waitFor();
 const user=await open(current,390);
 await user.goto(current+'/#home');
 await user.waitForSelector('#ed-survey[open]');
 await user.screenshot({path:output+'/mobile-survey.png'});
 await user.click('.survey-close');
 await user.locator('#survey-notice button').first().click();
 await user.waitForSelector('#ed-survey',{state:'hidden'});
 const second=await open(current);
 await second.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:'work/preview-account.mjs',contentType:'text/javascript'}));
 await second.goto(current+'/#home');
 await second.click('#survey-notice button');
 await second.click('#auth-send');
 await second.waitForSelector('#auth-status:not([hidden])');
 await second.fill('#auth-code','123456');
 await second.click('#auth-submit');
 await second.locator('.survey-star').last().click();
 await second.click('#ed-survey [type=submit]');
 await second.getByText('Your answers have been saved.',{exact:true}).waitFor();
 await second.click('#survey-notice button');
 await second.click('#survey-entry');
 await second.getByText('You’ve already answered this survey.',{exact:true}).waitFor();
 assert.equal(await second.locator('#survey-form input').count(),0);
 await admin.reload({waitUntil:'networkidle'});
 await admin.locator('.survey-admin-item').first().click();
 await admin.getByText(/1 份已提交/).first().waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS desktop, mobile, private paths, AI offline, survey draft, publish, close, response and results');
}finally{
 for(const server of servers)server.kill();
 await browser.close();
}
