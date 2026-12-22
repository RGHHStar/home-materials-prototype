// Integration tests use an isolated loopback server. No real account, cloud API or email.
import {fork} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import tools from './browser.cjs';

export async function withPreview(test,offset=0){
 const port=Number(process.env.TEST_PORT||4397)+2+offset;
 const base='http://127.0.0.1:'+port;
 const server=fork('work/survey-preview.mjs',[],{
  env:{...process.env,PORT:String(port),ISOLATED_TEST:'after'}
 });
 const errors=[];
 let browser;
 try{
  await Promise.race([once(server,'message'),once(server,'exit').then(()=>{throw Error('Preview failed')})]);
  browser=await tools.chromium.launch(tools.launchOptions);
  async function open(width=1440,deviceScaleFactor=1){
   const page=await browser.newPage({deviceScaleFactor,viewport:{width,height:width<600?844:950}});
   page.setDefaultTimeout(6500);
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   page.on('dialog',d=>d.accept());
   await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
   return page;
  }
  await test({base,open});
  assert.deepEqual(errors,[]);
 }finally{
  server.kill();
  await browser?.close();
 }
}

export async function capture(page,name,fullPage=false){
 const folder=join(tools.output,'phase2');
 mkdirSync(folder,{recursive:true});
 await page.screenshot({path:join(folder,name+'.png'),animations:'disabled',fullPage});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' has horizontal overflow');
}
