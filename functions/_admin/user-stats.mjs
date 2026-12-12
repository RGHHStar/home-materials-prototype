// Server only. Return aggregates, never account records, emails or credentials.
export const TIME_ZONE='America/Toronto';
const dateKey=value=>new Intl.DateTimeFormat('en-CA',{timeZone:TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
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
export async function fetchUserStats(url,key,excludedIds,fetcher=fetch){
 if(!key)throw new Error('directory_not_configured');
 const headers={apikey:key};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 const users=[];
 // Fail rather than silently show partial counts when the safety cap is reached.
 for(let page=1;page<=100;page++){
  const r=await fetcher(`${url}/auth/v1/admin/users?page=${page}&per_page=100`,{headers,signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new Error('directory_unavailable');
  const data=await r.json();if(!Array.isArray(data.users))throw new Error('invalid_directory');
  users.push(...data.users);
  if(data.users.length<100)return summarizeUsers(users,excludedIds);
 }
 throw new Error('directory_limit');
}
