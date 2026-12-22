// Exercise the shipped SDK with mock HTTP responses, without calling any real provider.
import assert from 'node:assert/strict';
import {withPreview} from './local-browser.mjs';
await withPreview(async({open,base})=>{
 const page=await open();
 const user={id:crypto.randomUUID(),email:'demo@example.invalid',email_confirmed_at:'2026-01-01T00:00:00Z'};
 const config={supabaseUrl:'https://demo-local.supabase.co',publishableKey:'sb_publishable_fixture',emailOtpEnabled:true,googleEnabled:true};
 const actions=[],external=[];
 let sdk=0;
 page.on('request',request=>{
  const u=new URL(request.url());
  if(u.origin===base&&u.pathname==='/auth-client.js')sdk++;
  if(![base,config.supabaseUrl].includes(u.origin))external.push(u.hostname);
 });
 await page.route('**/auth-config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.EVERDWELL_AUTH_CONFIG='+JSON.stringify(config)}));
 await page.route(config.supabaseUrl+'/**',async route=>{
  const req=route.request(),action=new URL(req.url()).pathname.split('/').at(-1);
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':base,'Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}});
  actions.push(action);
  const headers={'Access-Control-Allow-Origin':base};
  if(action==='otp'){
   assert.equal(req.postDataJSON().email,user.email);
   return route.fulfill({headers,json:{}});
  }
  if(action==='authorize'){
   const url=new URL(req.url());
   assert.equal(url.searchParams.get('provider'),'google');
   assert.equal(url.searchParams.get('redirect_to'),base+'/');
   return route.fulfill({status:302,headers:{location:base+'/?code=mock-return'}});
  }
  if(action==='verify'||action==='token')return route.fulfill({headers,json:{user,expires_in:3600,token_type:'bearer',access_token:'fixture-only',refresh_token:'fixture-refresh'}});
  if(action==='user')return route.fulfill({headers,json:user});
  if(action==='logout')return route.fulfill({headers,status:204});
  return route.abort();
 });
 await page.goto(base+'/#feedback',{waitUntil:'networkidle'});
 assert.equal(sdk,0,'guest visits must not fetch the authentication SDK');
 await page.click('#auth-open');
 await page.fill('#auth-email',user.email);
 await page.click('#auth-send');
 await page.getByText(/Code requested for/).waitFor();
 await page.fill('#auth-code','123456');
 await page.click('#auth-submit');
 await page.waitForSelector('#auth-account-panel');
 assert.equal(sdk,1);
 assert.equal(await page.innerText('#auth-account-email'),user.email);
 await page.reload();
 await page.waitForFunction(()=>window.EverDwellAuth?.isSignedIn());
 assert.equal(sdk,2,'stored sessions restore immediately');
 assert.equal(await page.evaluate(()=>window.supabase===undefined),true);
 await page.click('#auth-open');
 await page.click('#auth-signout');
 await page.waitForSelector('#auth-login-panel');
 await page.reload({waitUntil:'networkidle'});
 assert.equal(sdk,2,'signing out restores the lightweight guest path');
 assert(actions.includes('verify')&&actions.includes('user')&&actions.includes('logout'));
 await page.goto(base+'/#indoor-air');
 await page.waitForSelector('#indoor-air-content h1');
 await page.click('#auth-open');
 await page.click('#auth-google');
 await page.waitForSelector('#auth-account-panel');
 await page.waitForSelector('#indoor-air-content h1');
 assert(actions.includes('authorize')&&actions.includes('token'));
 assert.equal(page.url(),base+'/#indoor-air');
 // The site session must not automatically authorize the independent admin client.
 await page.route('**/api/admin-config',r=>r.fulfill({json:config}));
 await page.goto(base+'/admin/',{waitUntil:'networkidle'});
 await page.waitForSelector('#login-panel');
 assert(!(await page.isVisible('#admin-session')));
 assert.equal(sdk,5);
 assert.deepEqual(external,[]);
 console.log('PASS built Supabase client: guest, OTP, verified identity, refresh, sign out, simulated Google callback, admin isolation, no CDN');
},6);
