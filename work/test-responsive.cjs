const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit,devices}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4173';
const output=path.resolve(__dirname,'../.wrangler/mobile-qa');fs.mkdirSync(output,{recursive:true});
const sizes=[['small-phone',320,640],['iphone-se',375,667],['iphone',390,844],['iphone-large',430,932],['phone-landscape',844,390],['ipad-mini',768,1024],['ipad-air',820,1180],['ipad-pro',1024,1366],['ipad-landscape',1194,834],['ipad-pro-landscape',1366,1024]];
const routes=['home','assessment','house','build','identify','feedback','carbon-article','sustainable-housing'];
async function fits(page,label){
 const m=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,viewport:innerWidth}));
 const size=page.viewportSize();assert.ok(m.scroll<=size.width+2&&m.viewport<=size.width+2,`${label}: horizontal overflow ${JSON.stringify(m)}`);
}
async function route(page,name){await page.evaluate(name=>{location.hash=name},name);await page.locator(`[data-view="${name}"]`).waitFor({state:'visible'});}
(async()=>{
 for(const engine of ['chromium','webkit']){
  const browser=engine==='webkit'?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  try{
   for(const [device,width,height] of sizes.filter(([name])=>!process.env.DEVICES||process.env.DEVICES.split(',').includes(name))){
    const phoneLayout=width<=700||(width<=1000&&height<=500);
    const page=await browser.newPage({...devices['iPhone 13'],viewport:{width,height},deviceScaleFactor:1});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    // Avoid external authentication traffic. No login or email is submitted.
    await page.route('**/auth-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.EVERDWELL_AUTH_CONFIG={};'}));
    await page.goto(base);
    for(const language of ['en','fr']){
     await page.locator(`[data-lang="${language}"]`).click();
     for(const name of routes){await route(page,name);await fits(page,`${engine}/${device}/${language}/${name}`);}
    }
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).zoom),'1');
    if(phoneLayout){
     await route(page,'home');
     assert.ok(await page.locator('.mobile-home').isVisible());
     assert.equal(await page.locator('.home-intro').isVisible(),false);
     await page.locator('.mobile-bottom-nav [data-route="house"]').click();
     await page.waitForFunction(()=>document.querySelector('.mobile-bottom-nav [data-route="house"]').getAttribute('aria-current')==='page');
     await page.locator('.mobile-bottom-nav [data-route="home"]').click();
     await page.locator('.mobile-tool[data-mobile-section]').click();
     await page.waitForFunction(()=>{const r=document.getElementById('home-learning-title').getBoundingClientRect();return r.top>=65&&r.top<200;});
     await page.locator('.mobile-bottom-nav [data-route="assessment"]').click();
     await page.locator('[data-view="assessment"]').waitFor({state:'visible'});
     await page.locator('.assessment-options label').first().click();
     await page.locator('#assessment-next').click();
     assert.ok(await page.evaluate(()=>state.assessmentStep>0));
    }
    if(width<=1180){
     await page.locator('#mobile-menu-toggle').click();
     assert.ok(await page.locator('#mobile-menu').isVisible());
     assert.match(await page.locator('#mobile-menu-title').innerText(),/Explorer/);
     await page.locator('#mobile-menu [data-route="build"]').click();
     assert.equal(await page.locator('#mobile-menu').isVisible(),false);
     await page.locator('[data-view="build"]').waitFor({state:'visible'});
     await page.waitForFunction(()=>document.getElementById('mobile-menu-toggle').getAttribute('aria-expanded')==='false');
    }
    await route(page,'build');
    await page.locator('.plan-system-card').first().click();await page.locator('.plan-item-card').first().click();
    assert.ok(await page.locator('#detail-modal').isVisible());
    const sheet=await page.locator('#detail-modal .modal-sheet').boundingBox();
    assert.ok(sheet.x>=-1&&sheet.x+sheet.width<=width+1&&sheet.y>=-1&&sheet.y+sheet.height<=height+1,`${device}: detail bounds ${JSON.stringify(sheet)}`);
    await page.locator('#detail-modal [data-close-modal]').click();
    await page.locator('#auth-open').click();
    const auth=await page.locator('#auth-dialog').boundingBox();
    assert.ok(auth.x>=-1&&auth.x+auth.width<=width+1&&auth.height<=height,`${device}: login bounds`);
    assert.ok(Number.parseFloat(await page.locator('#auth-email').evaluate(e=>getComputedStyle(e).fontSize))>=16);
    await page.locator('#auth-close').click();
    await route(page,'house');
    if(phoneLayout){
     const workspace=await page.locator('.builder-workspace').boundingBox(),profile=await page.locator('.builder-live-panel').boundingBox();
     assert.ok(workspace.y<profile.y);
     assert.ok(await page.locator('#builder-tabs').evaluate(e=>e.scrollWidth>e.clientWidth));
     await page.locator('.builder-system-card').last().click();
     assert.ok(await page.locator('.builder-system-card').last().evaluate(e=>e.classList.contains('active')));
    }
    await page.locator('.builder-material-card').first().click();
    assert.ok(await page.locator('.builder-material-card').first().evaluate(e=>e.classList.contains('active')));
    await page.locator('#ed-agent-launcher').click();
    assert.equal(await page.evaluate(()=>document.activeElement.id),'ed-agent-close');
    assert.ok(Number.parseFloat(await page.locator('#ed-agent-input').evaluate(e=>getComputedStyle(e).fontSize))>=16);
    let panel=await page.locator('#ed-agent-panel').boundingBox();
    assert.ok(panel.x>=-1&&panel.y>=-1&&panel.x+panel.width<=width+1&&panel.y+panel.height<=height+1,`${engine}/${device}: advisor bounds ${JSON.stringify(panel)}`);
    if(phoneLayout){
     assert.equal(await page.locator('#app').evaluate(e=>e.inert),true);
     await page.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,value:350});Object.defineProperty(visualViewport,'offsetTop',{configurable:true,value:25});visualViewport.dispatchEvent(new Event('resize'));});
     await page.waitForFunction(()=>document.documentElement.style.getPropertyValue('--visual-height')==='350px');
     panel=await page.locator('#ed-agent-panel').boundingBox();
     assert.ok(panel.y>=24&&panel.y+panel.height<=376,`${device}: keyboard viewport`);
     await page.evaluate(()=>{delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event('resize'));});
    }
    await page.locator('#ed-agent-close').click();
    await page.waitForFunction(()=>!document.getElementById('app').inert);
    if(['iphone','ipad-air'].includes(device)){
     await route(page,'home');
     if(width>700)await page.waitForFunction(()=>getComputedStyle(document.querySelector('.home-intro h2 span')).opacity==='1');
     await page.screenshot({path:path.join(output,`${engine}-${device}-home-fr.png`),fullPage:true,animations:'disabled'});
     await page.screenshot({path:path.join(output,`${engine}-${device}-screen-fr.png`),animations:'disabled'});
     await route(page,'house');await page.screenshot({path:path.join(output,`${engine}-${device}-builder-fr.png`),fullPage:true,animations:'disabled'});
     await page.locator('#ed-agent-launcher').click();
     await page.screenshot({path:path.join(output,`${engine}-${device}-chat-fr.png`)});
     await page.locator('#ed-agent-close').click();
    }
    assert.deepEqual(errors,[],`${engine}/${device} browser exceptions`);
    console.log(`PASS ${engine} ${device}: EN/FR eight routes, navigation, material and auth dialogs, builder, advisor`);
    await page.close();
   }
   const desktop=await browser.newPage({viewport:{width:1440,height:1000}});await desktop.goto(base);
   assert.equal(await desktop.locator('#mobile-menu-toggle').isVisible(),false);
   assert.equal(await desktop.locator('.top-nav').isVisible(),true);
   await desktop.close();
  }finally{await browser.close();}
 }
 console.log('PASS responsive checks on Chromium and WebKit. Keyboard geometry simulated; physical iOS hardware not tested.');
})().catch(error=>{console.error(error);process.exitCode=1;});
