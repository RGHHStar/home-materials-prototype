import {verifyAccount,deleteIdentity} from './_account.mjs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply=(status,body,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const feedback='SELECT id FROM feedback WHERE user_id=?';
// Rows that point at feedback go first. Everything here belongs to one verified account.
export const deletions=[
 `DELETE FROM feedback_mail WHERE feedback_id IN (${feedback})`,
 `DELETE FROM feedback_admin_state WHERE feedback_id IN (${feedback})`,
 'DELETE FROM feedback WHERE user_id=?',
 'DELETE FROM survey_responses WHERE user_id=?',
 'DELETE FROM survey_seen WHERE user_id=?',
 'DELETE FROM home_assessments WHERE user_id=?',
 'DELETE FROM home_designs WHERE user_id=?',
];
export async function deleteAccount(request,DB,verify=verifyAccount,removeIdentity=deleteIdentity){
 if(request.method!=='DELETE')return reply(405,{error:'method_not_allowed'},{Allow:'DELETE'});
 const origin=request.headers.get('Origin');
 if(origin&&origin!==new URL(request.url).origin)return reply(403,{error:'forbidden_origin'});
 const auth=request.headers.get('Authorization')||'';
 if(auth.length>8192||!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return reply(401,{error:'sign_in_required'});
 if(!DB)return reply(503,{error:'database_not_configured'});
 let user;
 try{user=await verify(auth)}catch{return reply(503,{error:'login_service_unavailable'})}
 if(!uuid.test(user?.id||'')||user.is_anonymous)return reply(401,{error:'sign_in_required'});
 try{
  // Data first: if removing the sign-in fails, the person can still sign in and try again.
  await DB.batch(deletions,[user.id]);
  await removeIdentity(auth);
  return reply(200,{deleted:true});
 }catch{return reply(503,{error:'deletion_not_confirmed'})}
}
