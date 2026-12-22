// Synthetic CPU measurement. No remote calls or user data.
import assert from 'node:assert/strict';
import {summarizeUsers} from '../functions/_admin/user-stats.mjs';
const now=new Date('2026-12-10T04:00:00Z');
const users=Array.from({length:5000},(_,i)=>({
 id:'fixture-'+i,email_confirmed_at:new Date(now-i*3600000).toISOString()
}));
const times=[];
for(let n=0;n<5;n++){
 const start=performance.now();
 const result=summarizeUsers(users,[],now);
 times.push(Math.round((performance.now()-start)*10)/10);
 assert.deepEqual([result.total,result.today,result.last7],[5000,24,168]);
}
console.log('5,000 synthetic accounts, CPU only. Times in ms',times,'median',times.toSorted((a,b)=>a-b)[2]);
