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
export async function readBody(request){
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail();
 if(!request.body)fail();const reader=request.body.getReader(),decoder=new TextDecoder();let size=0,value='';
 while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>32000){await reader.cancel();fail()}value+=decoder.decode(part.value,{stream:true})}
 return JSON.parse(value+decoder.decode());
}
export async function publicSurveys(request,DB){
 const url=new URL(request.url),origin=request.headers.get('Origin');
 if(origin&&origin!==url.origin)return reply(403,{error:'forbidden_origin'});
 if(!DB)return reply(503,{error:'database_not_configured'});
 try{
  if(request.method==='GET'){
   const row=(await DB.query('SELECT id,published,published_at FROM surveys WHERE active=1',[]))[0];
   return reply(200,{survey:row?{id:row.id,...JSON.parse(row.published),publishedAt:row.published_at}:null});
  }
  if(request.method!=='POST')return reply(405,{error:'method_not_allowed'});
  let input;try{input=await readBody(request);if(!uuid.test(input?.surveyId)||!uuid.test(input?.visitorId)||!uuid.test(input?.requestId)||!['en','fr'].includes(input.locale))fail()}catch{return reply(400,{error:'invalid_request'})}
  const row=(await DB.query('SELECT published FROM surveys WHERE id=? AND active=1',[input.surveyId]))[0];
  if(!row)return reply(409,{error:'survey_closed'});
  let answers;try{answers=validateAnswers(JSON.parse(row.published),input.answers)}catch{return reply(400,{error:'invalid_answers'})}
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
  // Anonymous browser identifier is only a duplicate guard, never proof of an account identity.
  await DB.query('INSERT INTO survey_responses(id,survey_id,visitor_id,answers,locale) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM surveys WHERE id=? AND active=1) ON CONFLICT DO NOTHING RETURNING id',[input.requestId,input.surveyId,input.visitorId,JSON.stringify(answers),input.locale,input.surveyId]);
  const saved=(await DB.query('SELECT id FROM survey_responses WHERE survey_id=? AND visitor_id=?',[input.surveyId,input.visitorId]))[0];
  return saved?reply(200,{ok:true}):reply(409,{error:'survey_closed'});
 }catch{return reply(503,{error:'data_unavailable'})}
}
// Called only AFTER existing administrator authentication. Never expose this handler directly.
export async function adminSurveys(request,env){
 const DB=env.DB,url=new URL(request.url);
 if(!DB)return reply(503,{error:'database_not_configured'});
 try{
  if(request.method==='GET'){
   const id=url.searchParams.get('id');
   if(id){
    if(!uuid.test(id))return reply(400,{error:'invalid_request'});
    const cursor=url.searchParams.get('before');if(cursor&&!/^\d+$/.test(cursor))return reply(400,{error:'invalid_request'});
    const items=await DB.query(`SELECT rowid AS cursor,id,answers,locale,created_at FROM survey_responses WHERE survey_id=? ${cursor?'AND rowid < ?':''} ORDER BY rowid DESC LIMIT 51`,cursor?[id,Number(cursor)]:[id]);
    return reply(200,{items:items.slice(0,50).map(r=>({...r,answers:JSON.parse(r.answers)})),nextCursor:items.length>50?items[49].cursor:null});
   }
   const rows=await DB.query('SELECT s.*, (SELECT COUNT(*) FROM survey_responses r WHERE r.survey_id=s.id) AS responses FROM surveys s ORDER BY created_at DESC,rowid DESC LIMIT 100',[]);
   return reply(200,{items:rows.map(r=>({...r,draft:JSON.parse(r.draft),published:r.published?JSON.parse(r.published):null}))});
  }
  if(request.method!=='POST')return reply(405,{error:'method_not_allowed'});
  if(env.ALLOW_REMOTE_WRITES!==true)return reply(503,{error:'writes_disabled'});
  let input;try{input=await readBody(request);if(!['save','publish','close'].includes(input?.action)||!uuid.test(input.id)||!Number.isInteger(input.version)||input.version<0)fail()}catch{return reply(400,{error:'invalid_request'})}
  let changed;
  if(input.action==='save'){
   let draft;try{draft=validateSurvey(input.draft)}catch{return reply(400,{error:'invalid_request'})}
   // Published questions are immutable; use a new survey for a new questionnaire.
   changed=input.version===0?await DB.query('INSERT INTO surveys(id,draft) VALUES(?,?) ON CONFLICT DO NOTHING RETURNING id',[input.id,JSON.stringify(draft)]):await DB.query('UPDATE surveys SET draft=?,version=version+1 WHERE id=? AND version=? AND published IS NULL RETURNING id',[JSON.stringify(draft),input.id,input.version]);
  }else if(input.action==='publish'){
   const active=await DB.query('SELECT id FROM surveys WHERE active=1',[]);if(active.length)return reply(409,{error:'active_survey_exists'});
   changed=await DB.query('UPDATE surveys SET published=draft,active=1,published_at=unixepoch(),version=version+1 WHERE id=? AND version=? AND published IS NULL RETURNING id',[input.id,input.version]);
  }else changed=await DB.query('UPDATE surveys SET active=0,version=version+1 WHERE id=? AND version=? AND active=1 RETURNING id',[input.id,input.version]);
  return changed.length?reply(200,{ok:true}):reply(409,{error:'version_conflict'});
 }catch{return reply(503,{error:'data_unavailable'})}
}
