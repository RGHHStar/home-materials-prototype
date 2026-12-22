// Run after a build. The optional baseline uses a frozen copy of the previous dist.
import {withPreview} from './local-browser.mjs';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const before=process.argv.includes('--baseline');
const label=before?'before':'after',dir='exports/phase3';
mkdirSync(dir,{recursive:true});
const results=[];
await withPreview(async({base,open})=>{
 for(const width of [1440,390]){
  const page=await open(width);
  if(before)await page.route(base+'/**',route=>{
   const path=new URL(route.request().url()).pathname;
   const file=dir+'/baseline'+(path==='/'?'/index.html':path);
   return !path.startsWith('/api/')&&existsSync(file)?route.fulfill({path:file}):route.fallback();
  });
  await page.addInitScript(()=>{
   window.vitals={lcp:null,cls:0};
   new PerformanceObserver(list=>{for(const e of list.getEntries())window.vitals.lcp=Math.round(e.startTime)}).observe({type:'largest-contentful-paint',buffered:true});
   new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.vitals.cls+=e.value}).observe({type:'layout-shift',buffered:true});
  });
  await page.goto(base+'/#home',{waitUntil:'networkidle'});
  const measure=()=>page.evaluate(()=>{
   const resources=performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin+'/')&&x.decodedBodySize);
   const sum=re=>resources.filter(x=>re.test(x.name)).reduce((s,e)=>s+e.decodedBodySize,0);
   return {
    js:sum(/\.js$/),images:sum(/\.(png|jpg|webp)$/),requests:resources.length,nodes:document.querySelectorAll('*').length,
    hiddenArticles:document.querySelectorAll('.learning-article-view h1').length,
    builderTabs:document.querySelectorAll('[data-builder-system]').length,
    ...window.vitals,assets:resources.map(x=>x.name.slice(location.origin.length)).sort()
   };
  });
  const initial=await measure();
  const screen=async name=>page.screenshot({path:dir+'/'+label+'-'+name+'-'+width+'.png',animations:'disabled'});
  await screen('home');
  for(const key of ['home-impact','home-assessment-feature','home-tools']){
   const section=page.locator('.'+key);
   if(!await section.isVisible())continue;
   await section.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await section.evaluate(el=>Promise.all([...el.querySelectorAll('img')].filter(i=>i.clientWidth).map(i=>i.decode())));
   await screen(key);
  }
  const full=await measure();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  results.push({width,initial,full});
  console.log(width,'initial JS',initial.js,'images',initial.images,'full images',full.images,'nodes',initial.nodes,'requests',initial.requests,'LCP',initial.lcp,'CLS',initial.cls);
  await page.close();
 }
},5);
writeFileSync(dir+'/'+label+'.json',JSON.stringify(results,null,2));
