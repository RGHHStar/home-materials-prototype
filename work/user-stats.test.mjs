import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeUsers,fetchUserStats} from '../functions/_admin/user-stats.mjs';
test('verified accounts deduplicate and use Toronto calendar boundaries',()=>{
 const user=(id,at,extra={})=>({id,email_confirmed_at:at,...extra});
 const now=new Date('2026-12-12T18:00:00Z');
 const a=user('a','2026-12-12T04:59:59Z'),b=user('b','2026-12-12T05:00:00Z');
 const result=summarizeUsers([a,a,b,user('old','2026-09-01'),user('admin','2026-12-12T05:00Z'),user('deleted','2026-12-12T05:00Z',{deleted_at:'2026-12-12'}),user('anon','2026-12-12T05:00Z',{is_anonymous:true}),{id:'pending'},user('future','2027-01-01')],['admin'],now);
 assert.equal(result.total,3);assert.equal(result.today,1);assert.equal(result.last7,2);assert.equal(result.daily.length,30);assert.equal(result.daily.at(-2).count,1);assert(!JSON.stringify(result).includes('email_confirmed_at'));
});
test('seven-day range includes today and six preceding dates; DST does not duplicate days',()=>{
 const result=summarizeUsers([{id:'in',email_confirmed_at:'2026-03-02T05:00Z'},{id:'out',email_confirmed_at:'2026-03-02T04:59Z'}],[],new Date('2026-03-08T18:00Z'));
 assert.equal(result.last7,1);assert.equal(new Set(result.daily.map(x=>x.date)).size,30);
});
test('directory pagination is complete and failures never become zero',async()=>{
 let calls=0;const users=Array.from({length:100},(_,i)=>({id:String(i),email_confirmed_at:'2026-01-01'}));
 const result=await fetchUserStats('https://example.test','sb_secret_test',[],async url=>{calls++;assert(url.includes('page='+calls));return Response.json({users:calls===1?users:[{id:'last',email_confirmed_at:'2026-01-01'}]})});
 assert.equal(result.total,101);assert.equal(calls,2);
 await assert.rejects(()=>fetchUserStats('https://example.test','key',[],async()=>new Response('',{status:503})));
 await assert.rejects(()=>fetchUserStats('https://example.test','',[]));
});
