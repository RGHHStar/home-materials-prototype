import {publicSurveys} from '../_surveys/core.mjs';
export async function onRequest({request,env}){
 const session=env.FEEDBACK_DB?.withSession('first-primary');
 const DB=session?{async query(sql,params){const result=await session.prepare(sql).bind(...params).all();if(!result.success)throw Error();return result.results;}}:null;
 return publicSurveys(request,DB);
}
