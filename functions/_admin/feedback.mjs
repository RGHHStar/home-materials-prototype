import {mailSchemaReady,mailConfigured,displayStatus} from '../_mail/mail-core.mjs';

// Filters are separate from pagination. Counts always describe the whole inbox.
export function parseFeedbackFilters(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const {status='all',mode='content',q='',from=null,until=null,before=null}=input;
 if(!['all','pending','done'].includes(status)||!['content','email'].includes(mode))return null;
 if(typeof q!=='string'||q.includes('\0')||q.length>254)return null;
 if(before!==null&&(!['string','number'].includes(typeof before)||!(/^[1-9]\d{0,14}$/).test(before)))return null;
 for(const date of [from,until]){
  if(date!==null&&(!Number.isSafeInteger(date)||date<0||date>253402300800))return null;
 }
 if(from!==null&&until!==null&&from>=until)return null;
 return {status,mode,q:q.trim(),from,until,before:before===null?null:Number(before)};
}

async function inboxSource(db){
 const stateReady=(await db.query("SELECT name FROM sqlite_master WHERE type='table' AND name='feedback_admin_state'",[])).length>0;
 return {
  stateReady,
  source:stateReady?'feedback f LEFT JOIN feedback_admin_state s ON s.feedback_id=f.id':'feedback f',
  status:stateReady?"COALESCE(s.status,'pending')":"'pending'",
  version:stateReady?'COALESCE(s.version,0)':'0'
 };
}

async function totals(db,table,where='1',values=[]){
 const [row]=await db.query(
  `SELECT COUNT(*) AS total, COUNT(CASE WHEN ${table.status}='done' THEN 1 END) AS done,
          COUNT(CASE WHEN ${where} THEN 1 END) AS matched FROM ${table.source}`,values);
 return {counts:{total:row.total,pending:row.total-row.done,done:row.done},matched:row.matched};
}

export async function feedbackSummary(db){
 const {counts}=await totals(db,await inboxSource(db));
 return {counts};
}

export async function feedbackPage(env,filters,lookup,{legacy=false}={}){
 const {DB:db}=env;
 const table=await inboxSource(db);
 const clauses=[],values=[];
 const add=(clause,value)=>{clauses.push(clause);values.push(value)};
 if(filters.status!=='all')add(table.status+'=?',filters.status);
 if(filters.from!==null)add('f.created_at>=?',filters.from);
 if(filters.until!==null)add('f.created_at<?',filters.until);
 const emails=new Map();
 const byEmail=filters.q&&filters.mode==='email';
 if(byEmail){
  // A deliberate email search is the only case requiring a directory scan.
  // Keep emails out of URLs and SQL. Query with a single bound JSON array of IDs.
  const needle=filters.q.toLowerCase();
  for(const user of await lookup.directory()){
   if(user.id&&!user.deleted_at&&!user.is_anonymous&&typeof user.email==='string'&&user.email.toLowerCase().includes(needle)){
    emails.set(user.id,user.email);
   }
  }
  add('f.user_id IN (SELECT value FROM json_each(?))',JSON.stringify([...emails.keys()]));
 }else if(filters.q){
  add('instr(lower(f.message),lower(?))>0',filters.q);
 }
 const summary=await totals(db,table,clauses.join(' AND ')||'1',values);
 if(filters.before!==null)add('f.id<?',filters.before);
 const limit=legacy?50:25;
 const records=await db.query(
  `SELECT f.id, f.user_id, f.category, f.section, f.message, f.locale, f.created_at,
          ${table.status} AS status, ${table.version} AS version FROM ${table.source}
   ${clauses.length?'WHERE '+clauses.join(' AND '):''} ORDER BY f.id DESC LIMIT ?`,[...values,limit+1]);
 const items=records.slice(0,limit);
 if(!byEmail){
  const ids=[...new Set(items.map(row=>row.user_id))];
  for(let i=0;i<ids.length;i+=5){
   await Promise.all(ids.slice(i,i+5).map(async id=>emails.set(id,await lookup.email(id))));
  }
 }
 const mailReady=await mailSchemaReady(db);
 const counts=new Map();
 if(!legacy&&mailReady&&items.length){
  const groups=await db.query(
   `SELECT feedback_id,COUNT(*) AS n FROM feedback_mail WHERE kind='reply'
    AND feedback_id IN (${items.map(()=>'?').join(',')}) GROUP BY feedback_id`,items.map(r=>r.id));
  for(const group of groups)counts.set(group.feedback_id,group.n);
 }
 // Old open tabs still request embedded history. New clients fetch only a selected thread.
 const history=legacy&&mailReady&&items.length?await db.query(
  `SELECT id,feedback_id,kind,request_id,body,status,error_code,attempts,created_at,updated_at FROM feedback_mail
   WHERE feedback_id IN (${items.map(()=>'?').join(',')}) ORDER BY created_at DESC LIMIT 1000`,
  items.map(row=>row.id)):[];
 const byId=new Map();
 for(const mail of history){
  if(!byId.has(mail.feedback_id))byId.set(mail.feedback_id,[]);
  byId.get(mail.feedback_id).push(displayStatus(mail));
 }
 return {
  ...summary,stateReady:table.stateReady,mailReady:mailReady&&mailConfigured(env),
  nextCursor:records.length>limit?String(items.at(-1).id):null,
  items:items.map(row=>({...row,email:emails.get(row.user_id)||null,...(legacy?{mail:byId.get(row.id)||[]}:{replyCount:counts.get(row.id)||0})}))
 };
}
