// Server only. Expose aggregates or the explicit directory projection; never raw records or credentials.
export const TIME_ZONE='America/Toronto';
const localDay=new Intl.DateTimeFormat('en-CA',{timeZone:TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
const dateKey=value=>localDay.format(value);
export function summarizeUsers(users,excludedIds=[],now=new Date()){
 const end=dateKey(now),anchor=new Date(end+'T12:00:00Z');
 const daily=Array.from({length:30},(_,i)=>({date:new Date(+anchor-(29-i)*86400000).toISOString().slice(0,10),count:0}));
 const byDay=new Map(daily.map(d=>[d.date,d])),excluded=new Set(excludedIds),seen=new Set();
 let total=0;
 for(const u of users){
  if(seen.has(u.id)||excluded.has(u.id)||u.is_anonymous||u.deleted_at||!u.email_confirmed_at)continue;
  const time=Date.parse(u.email_confirmed_at);if(!Number.isFinite(time)||time>+now)continue;
  seen.add(u.id);total++;const day=byDay.get(dateKey(time));if(day)day.count++;
 }
 return {total,today:daily.at(-1).count,last7:daily.slice(-7).reduce((sum,d)=>sum+d.count,0),daily,timezone:TIME_ZONE,fetched_at:now.toISOString(),source:'live',excludedAdministrators:excluded.size};
}
export async function fetchDirectory(url,key,fetcher=fetch){
 if(!key)throw new Error('directory_not_configured');
 const headers={apikey:key};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const users=[];
 // Fail rather than silently show partial counts when the safety cap is reached.
 for(let page=1;page<=100;page++){
  const r=await fetcher(`${url}/auth/v1/admin/users?page=${page}&per_page=100`,{headers,signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new Error('directory_unavailable');
  const data=await r.json();if(!Array.isArray(data.users))throw new Error('invalid_directory');
  users.push(...data.users);
  if(data.users.length<100)return users;
 }
 throw new Error('directory_limit');
}
export async function fetchUserStats(url,key,excludedIds,fetcher=fetch){return summarizeUsers(await fetchDirectory(url,key,fetcher),excludedIds);}
export function userList(users,excludedIds,params){
 const page=Number(params.get('page')||1),status=params.get('status')||'all',sort=params.get('sort')||'new',q=(params.get('q')||'').trim().toLowerCase();
 if(!Number.isSafeInteger(page)||page<1||page>2000||!['all','verified','pending'].includes(status)||!['new','old'].includes(sort)||q.length>200)throw new Error('invalid_request');
 const excluded=new Set(excludedIds),seen=new Set();
 const rows=users.filter(u=>{if(!u.id||seen.has(u.id)||excluded.has(u.id)||u.is_anonymous||u.deleted_at)return false;seen.add(u.id);return true}).map(u=>({
  name:typeof u.user_metadata?.full_name==='string'?u.user_metadata.full_name.slice(0,100):typeof u.user_metadata?.name==='string'?u.user_metadata.name.slice(0,100):'',
  email:typeof u.email==='string'?u.email:'',date:u.created_at||null,status:u.email_confirmed_at?'verified':'pending',login:u.last_sign_in_at||null
 })).filter(u=>(status==='all'||u.status===status)&&`${u.name} ${u.email}`.toLowerCase().includes(q)).sort((a,b)=>sort==='new'?String(b.date).localeCompare(String(a.date)):String(a.date).localeCompare(String(b.date)));
 const pages=Math.max(1,Math.ceil(rows.length/5)),current=Math.min(page,pages);
 return {items:rows.slice((current-1)*5,current*5),total:rows.length,page:current,pages,source:'live',fetched_at:new Date().toISOString()};
}
