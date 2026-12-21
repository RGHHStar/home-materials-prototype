import {publicSurveys} from '../_surveys/core.mjs';
export async function onRequest({request,env}){
 if(request.method==='POST'&&!request.headers.get('CF-Connecting-IP'))return Response.json({error:'client_address_unavailable'},{status:503});
 const session=env.FEEDBACK_DB?.withSession('first-primary');
 const DB=session?{async query(sql,params){const result=await session.prepare(sql).bind(...params).all();if(!result.success)throw Error();return result.results;}}:null;
 return publicSurveys(request,DB);
}
