// Exercise the real pages and the provider boundary with fake identities only.
import assert from 'node:assert/strict';
import {withPreview,capture} from './local-browser.mjs';

const provider=`export function createClient(){
 let session=null;
 const handlers=[];
 function signIn(id){
  session={access_token:'fake-token-'+id,user:{id,email:id+'@example.invalid'}};
  handlers.forEach(handler=>handler('SIGNED_IN',session));
 }
 window.testSignIn=signIn;
 window.testSwap=()=>{session={...session,user:{...session.user,id:'other'}}};
 return {auth:{
  onAuthStateChange(handler){handlers.push(handler)},
  async signInWithOAuth(args){window.testProvider=args;return {error:window.rejectStart?{code:'blocked'}:null}},
  async exchangeCodeForSession(code){
   if(code!=='mock')return {error:{code:'invalid'}};
   signIn('first');
   return {error:null};
  },
  async getSession(){if(window.holdSession)await new Promise(resolve=>window.releaseSession=resolve);return {data:{session}}},
  async getUser(){return {data:{user:session?.user||null},error:null}}
 }};
}`;
await withPreview(async({open,base})=>{
 async function setup(width){
  const p=await open(width);
  await p.route('**/auth-client.js',r=>r.fulfill({contentType:'text/javascript',body:provider}));
  return p;
 }
 async function start(p){
  await p.click('#auth-open');
  await p.click('#auth-google');
  await p.waitForFunction(()=>window.testProvider);
  assert.equal(await p.evaluate(()=>window.testProvider.options.redirectTo),base+'/');
 }
 async function finish(p){
  await p.goto(base+'/?source=local&code=mock');
  await p.waitForFunction(()=>window.EverDwellAuth?.isSignedIn());
  assert.equal(new URL(p.url()).search,'?source=local');
  await p.click('#auth-continue');
  assert.deepEqual(await p.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('everdwell-auth-'))),[]);
 }
 const page=await setup();
 await page.goto(base+'/#indoor-air');
 await page.locator('#indoor-air-content h1').waitFor();
 await page.evaluate(()=>window.scrollTo({top:580,behavior:'instant'}));
 await start(page);
 const previousY=await page.evaluate(()=>scrollY);
 assert(previousY>200);
 await finish(page);
 assert.equal(new URL(page.url()).hash,'#indoor-air');
 await page.waitForFunction(y=>Math.abs(scrollY-y)<5,previousY);
 await capture(page,'auth-article');
 await page.close();

 const journey=await setup();
 await journey.goto(base+'/#assessment');
 await journey.click('#language-toggle');
 await journey.click('[data-lang="fr"]:visible');
 await journey.locator('#assessment-questions label:has(input[type="radio"]), #assessment-questions [data-slider-choice]').first().click();
 await journey.click('#assessment-next');
 const step=await journey.innerText('#assessment-step-label');
 await journey.goto(base+'/#house');
 await journey.locator('[data-builder-system]').nth(1).click();
 await journey.locator('[data-builder-material]').nth(1).click();
 const selection=await journey.innerText('#builder-current-selection');
 await journey.goto(base+'/#build');
 await journey.locator('[data-plan-system]').nth(2).click();
 const hash=new URL(journey.url()).hash;
 assert.match(hash,/^#build\//);
 await journey.evaluate(()=>document.getElementById('feedback-message').value='Private feedback that must never be stored');
 await start(journey);
 const storage=await journey.evaluate(()=>JSON.stringify(sessionStorage));
 assert.doesNotMatch(storage,/Private feedback|@example|token-/);
 await finish(journey);
 assert.equal(new URL(journey.url()).hash,hash);
 assert.equal(await journey.locator('html').getAttribute('lang'),'fr-CA');
 await journey.locator('#plan-items-view').waitFor();
 await journey.goto(base+'/?source=local#assessment');
 assert.equal(await journey.innerText('#assessment-step-label'),step);
 await journey.click('#assessment-back');
 assert(await journey.isEnabled('#assessment-next'));
 await journey.goto(base+'/?source=local#house');
 assert.equal(await journey.innerText('#builder-current-selection'),selection);
 assert.equal(await journey.locator('[data-builder-system].configured').count(),1);
 await capture(journey,'auth-builder');
 await journey.close();

 const mobile=await setup(390);
 await mobile.goto(base+'/#sustainable-materials');
 await start(mobile);
 await mobile.goto(base+'/?error=access_denied&error_description=example#wrong');
 await mobile.locator('#auth-status[data-kind=error]').waitFor();
 assert.equal(mobile.url(),base+'/#sustainable-materials');
 await capture(mobile,'auth-cancel-mobile');
 await mobile.click('#auth-close');
 await start(mobile);
 await mobile.route('**/auth-client.js',r=>r.abort());
 await mobile.goto(base+'/?code=private');
 await mobile.waitForSelector('#auth-status[data-kind=error]');
 assert.equal(mobile.url(),base+'/#sustainable-materials');
 assert.equal(await mobile.evaluate(()=>sessionStorage.length),0);
 await mobile.close();

 const invalid=await setup();
 await invalid.goto(base+'/#house');
 await invalid.evaluate(()=>{window.rejectStart=true});
 await start(invalid);
 await invalid.locator('#auth-status[data-kind=error]').waitFor();
 assert.equal(await invalid.evaluate(()=>sessionStorage.length),0);
 await invalid.evaluate(()=>sessionStorage.setItem('everdwell-auth-journey',JSON.stringify({expires:1,hash:'#house'})));
 await finish(invalid);
 assert.equal(invalid.url(),base+'/?source=local#home');
 await invalid.evaluate(()=>sessionStorage.setItem('everdwell-auth-journey',JSON.stringify({expires:Date.now()+50000,hash:'https://invalid.invalid/',progress:{assessmentStep:10000,assessmentComplete:true,builderPart:'invalid',builderSelections:{structural:'not-material'}}})));
 await finish(invalid);
 assert.equal(invalid.url(),base+'/?source=local#home');
 assert.equal(await invalid.locator('[data-builder-system].configured').count(),0);
 await invalid.close();

 const locked=await setup(390);
 await locked.addInitScript(()=>{
  for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{get(){throw new DOMException('Storage disabled','SecurityError')}});
 });
 await locked.goto(base+'/#build');
 await locked.locator('[data-plan-system]').first().waitFor();
 await locked.locator('[data-plan-view="list"]').first().click();
 assert(await locked.locator('#plan-system-grid.list-view').isVisible());
 await locked.close();

 const feedback=await setup();
 let posts=0;
 await feedback.route('**/api/feedback',r=>{posts++;return r.abort()});
 await feedback.goto(base+'/#feedback');
 await feedback.click('#feedback-message');
 await feedback.click('#auth-google');
 await feedback.waitForFunction(()=>window.testProvider);
 await feedback.goto(base+'/?code=mock');
 await feedback.waitForFunction(()=>document.activeElement.id==='feedback-message'&&!document.activeElement.readOnly);
 await feedback.fill('#feedback-message','First draft stays with the first account');
 await feedback.evaluate(()=>window.testSwap());
 await feedback.click('#feedback-form button[type=submit]');
 await feedback.waitForFunction(()=>document.getElementById('feedback-form').getAttribute('aria-busy')==='false');
 assert.equal(posts,0);
 await feedback.locator('#auth-login-panel').waitFor();
 await feedback.locator('#auth-draft-note').waitFor();
 await capture(feedback,'auth-draft-warning');
 await feedback.evaluate(()=>window.testSignIn('other'));
 await feedback.waitForFunction(()=>!document.getElementById('feedback-message').value&&!document.getElementById('feedback-message').readOnly);
 await feedback.fill('#feedback-message','Second draft cannot move to another account');
 await feedback.evaluate(()=>{window.holdSession=true});
 await feedback.click('#feedback-form button[type=submit]');
 await feedback.waitForFunction(()=>window.releaseSession);
 await feedback.evaluate(()=>{window.testSignIn('first');window.releaseSession()});
 await feedback.waitForFunction(()=>!document.getElementById('feedback-message').value);
 assert.equal(posts,0);
 console.log('PASS: restored language, nested page, scroll, assessment and builder. Checked cancel, network, blocked storage, account switch and private draft handling. No live sign-in or mail.');
},2);
