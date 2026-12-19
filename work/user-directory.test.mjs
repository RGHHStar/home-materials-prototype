import test from 'node:test';
import assert from 'node:assert/strict';
import {userList} from '../functions/_admin/user-stats.mjs';
import {readFile} from 'node:fs/promises';
const source=(await readFile(new URL('../functions/api/admin/[[path]].js',import.meta.url),'utf8')).split('\n').filter(line=>!line.startsWith('import ')||!line.includes('_mail/')).join('\n').replace("'../../_admin/user-stats.mjs'",JSON.stringify(new URL('../functions/_admin/user-stats.mjs',import.meta.url).href));
const resolved=source.replace("'../../_surveys/core.mjs'",JSON.stringify(new URL('../functions/_surveys/core.mjs',import.meta.url).href));
const {handleAdmin,ADMIN_USERS}=await import('data:text/javascript;base64,'+Buffer.from(resolved).toString('base64'));
const users=Array.from({length:7},(_,i)=>({id:'u'+i,email:`user${i}@example.com`,created_at:`2026-12-0${i+1}T12:00:00Z`,email_confirmed_at:i%2?'2026-12-10':null,user_metadata:{name:'User '+i,secret:'private'},password:'private'}));
test('survey administration requires the same verified administrator identity',async()=>{
 const original=globalThis.fetch;
 try{
  assert.equal((await handleAdmin(new Request('https://site.test/api/admin/surveys'),{})).status,401);
  globalThis.fetch=async()=>Response.json({id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',email:'ordinary@example.com',email_confirmed_at:'2026-01-01'});
  assert.equal((await handleAdmin(new Request('https://site.test/api/admin/surveys',{headers:{Authorization:'Bearer test'}}),{})).status,403);
 }finally{globalThis.fetch=original}
});
test('directory excludes admins and private fields, filters and paginates',()=>{
 const list=userList([...users,users[0],{id:'admin'},{id:'anon',is_anonymous:true}],['admin'],new URLSearchParams('page=2'));
 assert.equal(list.total,7);assert.equal(list.items.length,2);assert.equal(list.page,2);assert.equal(list.items[0].email,'user1@example.com');assert.deepEqual(Object.keys(list.items[0]),['name','email','date','status','login']);
 assert.equal(userList(users,[],new URLSearchParams('status=verified')).total,3);
 assert.equal(userList(users,[],new URLSearchParams('q=USER6')).total,1);
 for(const q of ['page=-1','page=1.2','status=bad','sort=bad'])assert.throws(()=>userList(users,[],new URLSearchParams(q)));
});
test('directory endpoint requires verified allowlisted admin and fails closed',async()=>{
 const original=globalThis.fetch;let identity={id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',email:'ordinary@example.com',email_confirmed_at:'2026-01-01'};
 globalThis.fetch=async url=>url.endsWith('/auth/v1/user')?Response.json(identity):Response.json({users});
 try{
 const request=()=>new Request('https://site.test/api/admin/users/list',{headers:{Authorization:'Bearer test'}});
 assert.equal((await handleAdmin(new Request('https://site.test/api/admin/users/list'),{})).status,401);
 assert.equal((await handleAdmin(request(),{})).status,403);
 const [id,email]=[...ADMIN_USERS][0];identity={id,email,email_confirmed_at:'2026-01-01'};
 assert.equal((await handleAdmin(request(),{})).status,503);
 const r=await handleAdmin(request(),{SUPABASE_SECRET_KEY:'test'});assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');assert.equal((await r.json()).total,7);
 }finally{globalThis.fetch=original}
});
