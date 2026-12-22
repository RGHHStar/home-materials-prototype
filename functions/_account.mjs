const AUTH_URL = 'https://bmyvzfxzrppajuntwfxg.supabase.co';
const AUTH_KEY = 'sb_publishable_3QXe2UKLqty40BY5SE4RQQ_7vcwwrz-';

export async function verifyAccount(authorization){
 const res=await fetch(AUTH_URL+'/auth/v1/user',{
  headers:{apikey:AUTH_KEY,Authorization:authorization},signal:AbortSignal.timeout(10000)
 });
 if([401,403].includes(res.status))return null;
 if(!res.ok)throw Error('login_service_unavailable');
 return res.json();
}
