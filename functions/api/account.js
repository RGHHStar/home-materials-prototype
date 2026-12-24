import {deleteAccount} from '../_account-delete.mjs';
export async function onRequest({request,env}){
 const session=env.FEEDBACK_DB?.withSession('first-primary');
 // D1 runs a batch as one transaction: either every row goes or none does.
 const DB=session?{batch:(statements,params)=>session.batch(statements.map(sql=>session.prepare(sql).bind(...params)))}:null;
 return deleteAccount(request,DB);
}
