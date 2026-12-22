import {handleAdmin} from '../../_admin/core.mjs';
// Cloudflare Pages adapter. Credentials are encrypted platform variables, not assets.
import {gmailSender} from '../../_mail/gmail.mjs';
export async function onRequest({request,env}){
 const database=env.FEEDBACK_DB?.withSession('first-primary');
 const DB=database?{async query(sql,params){
  const result=await database.prepare(sql).bind(...params).all();
  if(!result.success)throw new Error('database_unavailable');
  return result.results;
 }}:undefined;
 return handleAdmin(request,{DB,SUPABASE_SECRET_KEY:env.SUPABASE_SECRET_KEY,ALLOW_REMOTE_WRITES:env.ADMIN_WRITES_ENABLED==='true',MAIL_ENABLED:!!env.GMAIL_APP_PASSWORD,sendMail:gmailSender(env.GMAIL_APP_PASSWORD)});
}
