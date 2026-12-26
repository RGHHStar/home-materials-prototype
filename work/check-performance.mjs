import assert from 'node:assert/strict';
import {mkdirSync,existsSync} from 'node:fs';
import {withPreview} from './local-browser.mjs';

const routes=['carbon-article','indoor-air','sustainable-materials','sustainable-housing'];
const dir='exports/phase3';
mkdirSync(dir,{recursive:true});
await withPreview(async({base,open})=>{
 const articles=page=>page.locator('.learning-article-view h1');
 const p=await open();
 const requests=[];
 p.on('request',r=>requests.push(new URL(r.url()).pathname));
 await p.goto(base+'/#home',{waitUntil:'networkidle'});
 const initial=await p.evaluate(()=>{
  const resources=performance.getEntriesByType('resource');
  const sum=re=>resources.filter(e=>re.test(e.name)&&e.name.startsWith(location.origin+'/')).reduce((s,r)=>s+r.decodedBodySize,0);
  return {images:sum(/\.(jpg|png|webp)$/),js:sum(/\.js$/)};
 });
 assert(initial.images>0&&initial.images<800000,JSON.stringify(initial));
 assert(initial.js>0&&initial.js<216000,JSON.stringify(initial));
 assert(!requests.some(path=>path.endsWith('-article.js')||path.includes('/material-placeholders/')||path.includes('/assets/plan/')));
 await p.click('#language-toggle');
 await p.click('[data-lang=fr]:visible');
 assert.equal(await articles(p).count(),0);
 assert.equal(await p.locator('[data-builder-system],[data-plan-system],#assessment-questions fieldset').count(),0);
 await p.click('#language-toggle');
 await p.click('[data-lang=en]:visible');
 const first=routes[0];
 await p.click('.home-article-row[data-route="'+first+'"]');
 await p.waitForSelector('#'+first+'-content h1');
 assert.equal(await articles(p).count(),1);
 await p.goBack();
 await p.waitForSelector('.home-view.active');
 await p.goForward();
 await p.waitForSelector('#'+first+'-content h1');
 assert.equal(requests.filter(x=>x.endsWith('carbon-article.js')).length,1);
 await p.close();

 for(const [width,scale] of [[320,2],[390,3],[820,2]]){
  const screen=await open(width,scale);
  await screen.goto(base+'/#home',{waitUntil:'networkidle'});
  const pictures=await screen.evaluate(async()=>{
   const visible=[...document.querySelectorAll('.home-view img')].filter(i=>i.clientWidth>0);
   for(const image of visible){
    image.scrollIntoView({block:'center',behavior:'instant'});
    await image.decode();
   }
   return visible.map(image=>new URL(image.currentSrc).pathname);
  });
  assert(pictures.length&&pictures.every(name=>name.endsWith('.webp')),pictures.join(' '));
  assert(await screen.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
  if(width===390)assert(pictures.some(name=>name.includes('passive-house-1280.webp')));
  console.log('Responsive images',width,scale,pictures.map(name=>name.split('/').pop()).join(', '));
  await screen.close();
 }

 // Cold deep links must not depend on first visiting another article.
 for(const [i,route] of routes.entries()){
  const page=await open(i%2?390:1440);
  const url=base+'/#'+route,selector='#'+route+'-content';
  await page.goto(url);
  await page.waitForSelector(selector+' h1');
  assert.equal(await articles(page).count(),1);
  assert(await page.locator(selector+' p').count()>3);
  assert(await page.locator(selector+' a[href^="https://"]').count()>1);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflow');
  const en=await page.locator(selector).innerHTML();
  await page.screenshot({path:dir+'/'+route+'.png',animations:'disabled'});
  await page.click('#language-toggle');
  await page.click('[data-lang=fr]:visible');
  await page.waitForSelector(selector+'[data-rendered="fr"] h1');
  const fr=await page.locator(selector).innerHTML();
  await page.click('#language-toggle');
  await page.click('[data-lang=en]:visible');
  await page.waitForSelector(selector+'[data-rendered="en"] h1');
  assert((await page.locator(selector).innerHTML())===en,'EN switch '+route);
  if(process.env.COMPARE_PHASE3==='1'){
   const old=await open(i%2?390:1440);
   await old.route(base+'/**',r=>{
    const path=new URL(r.request().url()).pathname,file=dir+'/baseline'+(path==='/'?'/index.html':path);
    return !path.startsWith('/api/')&&existsSync(file)?r.fulfill({path:file}):r.fallback();
   });
   await old.goto(url);
   await old.waitForSelector(selector+' h1');
   assert((await old.locator(selector).innerHTML())===en,'EN changed '+route);
   await old.click('#language-toggle');
   await old.click('[data-lang=fr]:visible');
   assert((await old.locator(selector).innerHTML())===fr,'FR changed '+route);
   await old.close();
  }
  await page.close();
 }

 const retry=await open();
 await retry.route('**/learning-article.js',r=>r.abort(),{times:1});
 await retry.goto(base+'/#sustainable-housing');
 await retry.getByRole('button',{name:'Try again',exact:true}).click();
 await retry.waitForSelector('#sustainable-housing-content h1');
 await retry.close();
 const fast=await open();
 let release;
 const gate=new Promise(resolve=>{release=resolve});
 await fast.route('**/indoor-air-article.js',async r=>{await gate;await r.continue()});
 await fast.goto(base+'/#home');
 await fast.click('.home-article-row[data-route=indoor-air]');
 await fast.waitForSelector('#indoor-air-content[aria-busy=true]');
 await fast.click('[data-view=indoor-air] [data-route=home]');
 release();
 await fast.waitForSelector('#indoor-air-content:not([aria-busy])',{state:'attached'});
 assert.equal(await articles(fast).count(),0);
 await fast.click('.home-article-row[data-route=indoor-air]');
 await fast.waitForSelector('#indoor-air-content h1');
 await fast.close();
 console.log('PASS homepage budgets, four independent deep links, EN/FR, browser history, retry, rapid navigation',initial);
},4);
