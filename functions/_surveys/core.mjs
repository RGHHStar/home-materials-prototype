import {verifyAccount} from '../_account.mjs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function fail(){throw Error('invalid_request')}
function text(value,max,required=false){if(typeof value!=='string'||value.length>max||value.includes('\0')||(required&&!value.trim()))fail();return value.trim()}
export function validateSurvey(input){
 if(!input||!Array.isArray(input.questions)||input.questions.length<1||input.questions.length>15)fail();
 const ids=new Set();
 const questions=input.questions.map(q=>{
  if(!q||!uuid.test(q.id)||ids.has(q.id)||!['rating','single','multiple','text'].includes(q.type)||typeof q.required!=='boolean')fail();ids.add(q.id);
  const result={id:q.id,type:q.type,label:text(q.label,240,true),required:q.required};
  if(['single','multiple'].includes(q.type)){
   if(!Array.isArray(q.options)||q.options.length<2||q.options.length>10)fail();
   result.options=q.options.map(v=>text(v,120,true));if(new Set(result.options).size!==result.options.length)fail();
  }
  return result;
 });
 return {title:text(input.title,120,true),description:text(input.description,1200),questions};
}
export function validateAnswers(survey,answers){
 if(!answers||typeof answers!=='object'||Array.isArray(answers)||Object.keys(answers).some(id=>!survey.questions.some(q=>q.id===id)))fail();
 const result={};
 for(const q of survey.questions){const value=answers[q.id];const empty=value==null||value===''||(Array.isArray(value)&&!value.length);
  if(empty){if(q.required)fail();continue;}
  if(q.type==='rating'){if(!Number.isInteger(value)||value<1||value>5)fail();result[q.id]=value;}
  if(q.type==='text')result[q.id]=text(value,2000,q.required);
  if(q.type==='single'){if(!q.options.includes(value))fail();result[q.id]=value;}
  if(q.type==='multiple'){if(!Array.isArray(value)||value.length>q.options.length||new Set(value).size!==value.length||value.some(x=>!q.options.includes(x)))fail();result[q.id]=value;}
 }
 return result;
}
// 15 text fields × 2,000 UTF-16 units, even at 6 JSON bytes per unit, plus IDs.
export const SURVEY_MAX_BYTES=192*1024;
class BodyTooLarge extends Error {}
function bodyError(error){
 return error instanceof BodyTooLarge?reply(413,{error:'payload_too_large'}):reply(400,{error:'invalid_request'});
}
export async function readBody(request){
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail();
 if(!request.body)fail();const reader=request.body.getReader(),decoder=new TextDecoder();let size=0,value='';
 while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>SURVEY_MAX_BYTES){await reader.cancel();throw new BodyTooLarge()}value+=decoder.decode(part.value,{stream:true})}
 return JSON.parse(value+decoder.decode());
}
// A network retry must match BOTH the original request and the validated content.
// Only the verified account for this survey is queried. Never return another answer.
async function previousSubmission(DB,input,encoded){
 const [saved]=await DB.query('SELECT id,answers FROM survey_responses WHERE survey_id=? AND user_id=?',[input.surveyId,input.userId]);
 if(!saved)return null;
 if(saved.id===input.requestId&&saved.answers===encoded)return reply(200,{ok:true});
 return reply(409,{error:'already_answered'});
}
export async function publicSurveys(request,DB,verify=verifyAccount){
 const url=new URL(request.url),origin=request.headers.get('Origin');
 if(origin&&origin!==url.origin)return reply(403,{error:'forbidden_origin'});
 if(!DB)return reply(503,{error:'database_not_configured'});
 try{
  const auth=request.headers.get('Authorization');
  if(!['GET','POST','PUT'].includes(request.method))return reply(405,{error:'method_not_allowed'});
  if(request.method==='GET'&&!auth){
   const [row]=await DB.query("SELECT id,json_extract(published,'$.title') AS title,published_at AS publishedAt FROM surveys WHERE active=1",[]);
   return reply(200,{survey:row||null});
  }
  const denied=()=>reply(401,{error:'sign_in_required'});
  if(!auth||auth.length>8192||!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return denied();
  let user;
  try{user=await verify(auth)}catch{return reply(503,{error:'login_service_unavailable'})}
  if(!uuid.test(user?.id||'')||user.is_anonymous||!user.email_confirmed_at||typeof user.email!=='string'||!user.email.trim())return denied();
  if(request.method==='GET'){
   const [row]=await DB.query('SELECT id,published,published_at FROM surveys WHERE active=1',[]);
   if(!row)return reply(200,{survey:null});
   const [saved]=await DB.query('SELECT 1 FROM survey_responses WHERE survey_id=? AND user_id=?',[row.id,user.id]);
   const [shown]=await DB.query('SELECT 1 FROM survey_seen WHERE survey_id=? AND user_id=?',[row.id,user.id]);
   const {title,...fields}=JSON.parse(row.published);
   return reply(200,{survey:{id:row.id,title,publishedAt:row.published_at,answered:!!saved,seen:!!saved||!!shown,...(saved?{}:fields)}});
  }
  if(request.method==='PUT'){
   let shown;try{shown=await readBody(request);if(!uuid.test(shown?.surveyId))fail()}catch(error){return bodyError(error)}
   await DB.query('INSERT INTO survey_seen(survey_id,user_id) SELECT id,? FROM surveys WHERE id=? AND active=1 ON CONFLICT DO NOTHING',[user.id,shown.surveyId]);
   return reply(200,{ok:true});
  }
  let input;try{input=await readBody(request);if(!uuid.test(input?.surveyId)||!uuid.test(input?.requestId)||!['en','fr'].includes(input.locale))fail()}catch(error){return bodyError(error)}
  input.userId=user.id;
  const row=(await DB.query('SELECT published FROM surveys WHERE id=? AND active=1',[input.surveyId]))[0];
  if(!row)return reply(409,{error:'survey_closed'});
  let answers;try{answers=validateAnswers(JSON.parse(row.published),input.answers)}catch{return reply(400,{error:'invalid_answers'})}
  const encoded=JSON.stringify(answers);
  const previous=await previousSubmission(DB,input,encoded);
  if(previous)return previous;
  const address=request.headers.get('CF-Connecting-IP');
  if(address){
   const hour=Math.floor(Date.now()/3600000);
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${hour}:${address}`));
   const key=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
   // Atomic shared-network allowance; raw IP addresses are never stored.
   const allowed=await DB.query('INSERT INTO survey_rate_limits(key,hits,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 WHERE hits<30 RETURNING hits',[key,(hour+2)*3600]);
   if(!allowed.length)return reply(429,{error:'too_many_requests'});
   await DB.query('DELETE FROM survey_rate_limits WHERE expires_at < unixepoch()',[]);
  }
  const inserted=await DB.query(
   `INSERT INTO survey_responses(id,survey_id,visitor_id,answers,locale,user_id,respondent_email)
    SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM surveys WHERE id=? AND active=1)
    ON CONFLICT DO NOTHING RETURNING id`,
   [input.requestId,input.surveyId,crypto.randomUUID(),encoded,input.locale,user.id,user.email,input.surveyId]);
  if(inserted.length)return reply(200,{ok:true});
  // Another submission or a close may have committed during validation.
  const concurrent=await previousSubmission(DB,input,encoded);
  if(concurrent)return concurrent;
  const [open]=await DB.query('SELECT 1 FROM surveys WHERE id=? AND active=1',[input.surveyId]);
  return reply(409,{error:open?'request_conflict':'survey_closed'});
 }catch{return reply(503,{error:'data_unavailable'})}
}
function surveyItem(row){
 return {...row,draft:JSON.parse(row.draft),published:row.published?JSON.parse(row.published):null};
}
const responseCount='(SELECT COUNT(*) FROM survey_responses r WHERE r.survey_id=s.id) AS responses';
const validCursor=value=>value===null||(/^[1-9]\d*$/.test(value)&&Number.isSafeInteger(Number(value)));
async function surveyList(DB,params){
 const before=params.get('before');
 const status=params.get('status')??'all';
 const q=(params.get('q')??'').trim();
 if(!validCursor(before)||!['all','draft','active','closed'].includes(status)||q.length>120||q.includes('\0')){
  return reply(400,{error:'invalid_request'});
 }
 const clauses=[],values=[];
 if(status==='active')clauses.push('s.active=1');
 if(status==='draft')clauses.push('s.published IS NULL');
 if(status==='closed')clauses.push('s.active=0 AND s.published IS NOT NULL');
 if(q){
  clauses.push("instr(lower(json_extract(s.draft,'$.title')),lower(?))>0");
  values.push(q);
 }
 // An older active row is pinned only on page 1. The cursor follows ordinary rows.
 if(before){clauses.push('s.active=0 AND s.rowid<?');values.push(Number(before))}
 const where=clauses.length?'WHERE '+clauses.join(' AND '):'';
 const rows=await DB.query(
  `SELECT s.rowid AS cursor,s.id,s.active,s.published_at,json_extract(s.draft,'$.title') AS title,
          ${responseCount} FROM surveys s ${where} ORDER BY s.active DESC,s.rowid DESC LIMIT 21`,values);
 return reply(200,{items:rows.slice(0,20),nextCursor:rows.length>20?rows[19].cursor:null});
}
// Called only AFTER existing administrator authentication. Never expose this handler directly.
export async function adminSurveys(request,env){
 const DB=env.DB,url=new URL(request.url);
 if(!DB)return reply(503,{error:'database_not_configured'});
 try{
  if(request.method==='GET'){
   if(url.searchParams.get('view')==='list')return await surveyList(DB,url.searchParams);
   if(url.searchParams.has('detail')){
    const id=url.searchParams.get('detail');
    if(!uuid.test(id))return reply(400,{error:'invalid_request'});
    const [row]=await DB.query(`SELECT s.*, ${responseCount} FROM surveys s WHERE s.id=?`,[id]);
    return row?reply(200,{item:surveyItem(row)}):reply(404,{error:'not_found'});
   }
   const id=url.searchParams.get('id');
   if(id){
    if(!uuid.test(id))return reply(400,{error:'invalid_request'});
    const cursor=url.searchParams.get('before');if(!validCursor(cursor))return reply(400,{error:'invalid_request'});
    const items=await DB.query(`SELECT rowid AS cursor,id,answers,locale,created_at,user_id,respondent_email FROM survey_responses WHERE survey_id=? ${cursor?'AND rowid < ?':''} ORDER BY rowid DESC LIMIT 51`,cursor?[id,Number(cursor)]:[id]);
    const total=cursor?undefined:items.length<=50?items.length:
     (await DB.query('SELECT COUNT(*) AS n FROM survey_responses WHERE survey_id=?',[id]))[0].n;
    return reply(200,{items:items.slice(0,50).map(r=>({...r,answers:JSON.parse(r.answers)})),nextCursor:items.length>50?items[49].cursor:null,total});
   }
   // Older open editors still expect complete records.
   const rows=await DB.query(`SELECT s.*, ${responseCount} FROM surveys s ORDER BY active DESC,rowid DESC LIMIT 100`,[]);
   return reply(200,{items:rows.map(surveyItem)});
  }
  if(request.method!=='POST')return reply(405,{error:'method_not_allowed'});
  if(env.ALLOW_REMOTE_WRITES!==true)return reply(503,{error:'writes_disabled'});
  let input;try{input=await readBody(request);if(!['save','publish','close'].includes(input?.action)||!uuid.test(input.id)||!Number.isSafeInteger(input.version)||input.version<0)fail()}catch(error){return bodyError(error)}
  let changed;
  if(input.action==='save'){
   let draft;try{draft=validateSurvey(input.draft)}catch{return reply(400,{error:'invalid_request'})}
   // Published questions are immutable; use a new survey for a new questionnaire.
   changed=input.version===0
    ?await DB.query('INSERT INTO surveys(id,draft) VALUES(?,?) ON CONFLICT DO NOTHING RETURNING version',[input.id,JSON.stringify(draft)])
    :await DB.query('UPDATE surveys SET draft=?,version=version+1 WHERE id=? AND version=? AND published IS NULL RETURNING version',[JSON.stringify(draft),input.id,input.version]);
  }else if(input.action==='publish'){
   changed=await DB.query(
    `UPDATE surveys SET published=draft,active=1,published_at=unixepoch(),version=version+1
     WHERE id=? AND version=? AND published IS NULL
     AND NOT EXISTS (SELECT 1 FROM surveys WHERE active=1) RETURNING version`,[input.id,input.version]);
   if(!changed.length&&(await DB.query('SELECT 1 FROM surveys WHERE active=1',[])).length){
    return reply(409,{error:'active_survey_exists'});
   }
  }else{
   changed=await DB.query('UPDATE surveys SET active=0,version=version+1 WHERE id=? AND version=? AND active=1 RETURNING version',[input.id,input.version]);
  }
  return changed.length?reply(200,{ok:true,version:changed[0].version}):reply(409,{error:'version_conflict'});
 }catch{return reply(503,{error:'data_unavailable'})}
}
