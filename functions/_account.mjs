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
// The database function deletes only the caller's own sign-in; see supabase/delete_own_account.sql.
export async function deleteIdentity(authorization){
 const res=await fetch(AUTH_URL+'/rest/v1/rpc/delete_own_account',{
  method:'POST',headers:{apikey:AUTH_KEY,Authorization:authorization,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(10000)
 });
 if(!res.ok)throw Error('identity_not_deleted');
}
