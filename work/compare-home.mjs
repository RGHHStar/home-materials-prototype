// Local-only A/B sample. Same response path for both versions. Not a field performance score.
import {withPreview} from './local-browser.mjs';
import {existsSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const root='exports/phase3/';
assert(existsSync(root+'baseline/index.html'),'Provide the phase-2 dist snapshot under '+root+'baseline');
const results=[];
await withPreview(async({base,open})=>{
 for(const width of [1440,390]){
  for(let round=0;round<5;round++){
   for(const version of round%2?['after','before']:['before','after']){
    const folder=version==='before'?root+'baseline':'dist';
    const page=await open(width);
    await page.route(base+'/**',r=>{
     const path=new URL(r.request().url()).pathname,file=folder+(path==='/'?'/index.html':path);
     return path.startsWith('/api/')?r.fallback():r.fulfill({path:file});
    });
    await page.addInitScript(()=>{
     window.metric={lcp:0,shift:0};
     new PerformanceObserver(items=>{for(const e of items.getEntries())window.metric.lcp=Math.round(e.startTime)}).observe({type:'largest-contentful-paint',buffered:true});
     new PerformanceObserver(items=>{for(const e of items.getEntries())if(!e.hadRecentInput)window.metric.shift+=e.value}).observe({type:'layout-shift',buffered:true});
    });
    await page.goto(base+'/#home',{waitUntil:'networkidle'});
    // Sample an identical interval for the site's intentionally animated headline.
    await page.waitForFunction(()=>performance.now()>=2200);
    const metric=await page.evaluate(()=>({...window.metric,dom:Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)}));
    assert(metric.lcp>0);
    results.push({round,width,version,...metric});
    await page.close();
   }
  }
  for(const version of ['before','after']){
   const sample=results.filter(r=>r.version===version&&r.width===width);
   const median=k=>sample.map(v=>v[k]).sort((a,b)=>a-b)[2];
   console.log(width,version,'median LCP',median('lcp'),'ms, median DOM ready',median('dom'),'ms, max layout shift',Math.max(...sample.map(s=>s.shift)));
  }
 }
},7);
writeFileSync(root+'comparison.json',JSON.stringify(results,null,2));
