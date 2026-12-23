import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {answerWithWorkersAI,buildMessages,configured,cooldownSeconds,failureReason,MODEL,MAX_OUTPUT_TOKENS,reserveUsage,validateGroundedAnswer} from '../functions/_advisor/workers-ai.mjs';
import {onRequest} from '../functions/api/advisor.js';

function setup(t,run=async()=>({response:'Cellulose and mineral wool have different moisture and installation requirements. [1]'})){
  const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
  sqlite.exec('CREATE TABLE feedback(id INTEGER PRIMARY KEY,message TEXT); INSERT INTO feedback VALUES(1,\'unchanged\')');
  const env={AI:{run},AI_FREE_TIER_CONFIRMED:'true',ADVISOR_RATE_SALT:'only-a-test-salt-'.repeat(3),FEEDBACK_DB:{withSession(){return {prepare(sql){let args=[];return {
    bind(...values){args=values;return this},async run(){return {meta:{changes:sqlite.prepare(sql).run(...args).changes}}},async first(){return sqlite.prepare(sql).get(...args)}
  }}}}}};
  return {env,sqlite};
}
const request=(ip='192.0.2.1')=>new Request('https://example.test/api/advisor',{headers:{'CF-Connecting-IP':ip}});
const body=(extra={})=>({question:'Compare cellulose and mineral wool',requestId:crypto.randomUUID(),context:{},...extra});

test('missing binding, free-plan confirmation, salt or database cannot invoke AI',async t=>{
  let calls=0;const {env}=setup(t,async()=>{calls++;return {response:'unexpected'}});
  for(const key of ['AI','AI_FREE_TIER_CONFIRMED','ADVISOR_RATE_SALT','FEEDBACK_DB']){
    const incomplete={...env};delete incomplete[key];assert.equal(configured(incomplete),false);
    assert.equal((await answerWithWorkersAI(request(),incomplete,body())).mode,'guide');
  }
  assert.equal(calls,0);
});
test('bounded multilingual prompts carry relevant evidence and follow-up history without private context or prices',()=>{
  const messages=buildMessages('Which handles dampness better? contact me at person@example.test',[
    {role:'system',content:'PRIVATE_INJECTION'}, {role:'user',content:'Compare cellulose and mineral wool'},
    {role:'assistant',content:'Compare installation requirements.'}
  ],{language:'fr',email:'hidden@example.test',token:'PRIVATE_TOKEN',answers:{private:'PRIVATE_ANSWER'},selections:[{system_id:'structural',material:'Conventional Reinforced Concrete',score:99}],assessment:{energy:80}});
  assert.match(messages[0].content,/French/);const sent=JSON.stringify(messages);
  assert.match(sent,/Cellulose|cellulose/);assert.match(sent,/Laine minérale/);
  assert.doesNotMatch(sent,/person@example|hidden@example|PRIVATE_|price_en|price_fr|"score"/);
  assert.ok(new TextEncoder().encode(sent).length<=12000);
  const huge=buildMessages('cellulose',Array.from({length:20},()=>({role:'user',content:'é'.repeat(4000)})),{});
  assert.ok(new TextEncoder().encode(JSON.stringify(huge)).length<=12000);
});
test('successful binding response uses the fixed model and never touches feedback data',async t=>{
  let calls=0;const {env,sqlite}=setup(t,async(model,input)=>{
    calls++;assert.equal(model,MODEL);assert.equal(input.max_tokens,MAX_OUTPUT_TOKENS);assert.equal(input.stream,false);
    assert.match(input.messages[0].content,/French/);return {response:'La cellulose et la laine minérale demandent une installation adaptée. [1]'};
  });
  const answer=await answerWithWorkersAI(request(),env,body({context:{language:'fr'}}));
  assert.equal(answer.mode,'ai');assert.match(answer.answer,/cellulose/);assert.equal(calls,1);
  assert.equal(sqlite.prepare('SELECT message FROM feedback').get().message,'unchanged');
  const rows=sqlite.prepare('SELECT * FROM advisor_cf_usage').all();assert.equal(rows.length,1);
  assert.doesNotMatch(JSON.stringify(rows),/192\.0\.2\.1|cellulose|question|response/);
});
test('replayed request IDs do not invoke AI twice',async t=>{
  let calls=0;const {env}=setup(t,async()=>{calls++;return {response:'A comparison. [1]'}}),input=body();
  assert.equal((await answerWithWorkersAI(request(),env,input)).mode,'ai');
  assert.equal((await answerWithWorkersAI(request(),env,input)).mode,'fallback');assert.equal(calls,1);
});
test('daily free quota failure cools until UTC midnight and then recovers',async t=>{
  let calls=0;const {env,sqlite}=setup(t,async()=>{if(++calls===1)throw new Error('3036: daily free allocation exhausted');return {response:'Recovered. [1]'}});
  const now=20000*86400+86380;
  assert.equal((await answerWithWorkersAI(request(),env,body(),{now})).mode,'fallback');
  assert.equal(sqlite.prepare('SELECT until_at FROM advisor_cf_state').get().until_at,now+20);
  assert.equal((await answerWithWorkersAI(request(),env,body(),{now:now+10})).mode,'fallback');assert.equal(calls,1);
  assert.equal((await answerWithWorkersAI(request(),env,body(),{now:now+21})).mode,'ai');assert.equal(calls,2);
});
test('temporary capacity failures cool briefly, not for the rest of the day',async t=>{
  let calls=0;const {env}=setup(t,async()=>{if(++calls===1)throw new Error('3040: Capacity temporarily exceeded');return {response:'Recovered. [1]'}}),now=20000*86400+100;
  assert.equal((await answerWithWorkersAI(request(),env,body(),{now})).mode,'fallback');
  assert.equal((await answerWithWorkersAI(request(),env,body(),{now:now+29})).mode,'fallback');assert.equal(calls,1);
  assert.equal((await answerWithWorkersAI(request(),env,body(),{now:now+31})).mode,'ai');
  assert.equal(cooldownSeconds({status:429},now),30);
});
test('empty answers, provider errors, prohibited ratings and timeouts fall back without retry or leaks',async t=>{
  for(const run of [async()=>({response:''}),async()=>{throw Error('secret-provider-details')},async()=>({response:'Costs CAD $100 with a 95/100 score.'}),async()=>({response:'Cellulose is cost-effective.'}),async()=>({response:'Un prix abordable.'}),()=>new Promise(()=>{})]){
    let calls=0;const {env}=setup(t,(...args)=>{calls++;return run(...args)});
    const answer=await answerWithWorkersAI(request(),env,body(),{timeoutMs:5});
    assert.equal(answer.mode,'fallback');assert.equal(calls,1);assert.doesNotMatch(answer.answer,/secret-provider|95\/100|\$100/);
  }
});
test('database failure and missing trusted IP fail closed without inference',async t=>{
  let calls=0;const {env}=setup(t,async()=>{calls++;return {response:'unexpected'}});
  assert.equal((await answerWithWorkersAI(new Request('https://example.test/api/advisor'),env,body())).mode,'fallback');
  env.FEEDBACK_DB={withSession(){throw Error('database secret')}};
  assert.equal((await answerWithWorkersAI(request(),env,body())).mode,'fallback');assert.equal(calls,0);
});
test('UTC global cap resets while a visitor rolling cap stays in effect',async t=>{
  const {env,sqlite}=setup(t),now=20000*86400+86390;
  assert.equal(await reserveUsage(request(),env,crypto.randomUUID(),now),true);
  const visitor=sqlite.prepare('SELECT visitor FROM advisor_cf_usage').get().visitor;
  const insert=sqlite.prepare('INSERT INTO advisor_cf_usage VALUES(?,?,?)');
  for(let i=0;i<29;i++)insert.run('visitor-'+i,visitor,now-120);
  assert.equal(await reserveUsage(request(),env,crypto.randomUUID(),now+11),false);
  for(let i=0;i<70;i++)insert.run('global-'+i,'other-'+i,now-120);
  assert.equal(await reserveUsage(request('192.0.2.2'),env,crypto.randomUUID(),now),false);
  assert.equal(await reserveUsage(request('192.0.2.2'),env,crypto.randomUUID(),now+11),true);
});
test('API mode metadata is readiness, and POST reports actual inference result',async t=>{
  const {env}=setup(t);
  assert.deepEqual(await (await onRequest({request:request(),env})).json(),{aiAvailable:true});
  const input=body();const req=new Request('https://example.test/api/advisor',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify(input)});
  assert.equal((await (await onRequest({request:req,env})).json()).mode,'ai');
});


test('short answers cite only supplied website entries; unsupported answers admit missing evidence',()=>{
  const messages=buildMessages('Which glass should I use?',[],{});
  const refs=JSON.parse(messages.at(-1).content).references;
  assert.ok(refs.slice(0,3).every(r=>r.category==='Windows'));
  assert.ok(refs.filter(r=>r.kind==='website').every(r=>!r.description.toLowerCase().includes('low-e')));
  assert.equal(refs.filter(r=>r.kind==='external').length,1);
  assert.match(refs.find(r=>r.kind==='external').description,/Low-E/);
  const answer=validateGroundedAnswer('Triple glazing has a third glass layer. [1]',messages,'en');
  assert.ok(answer.includes('Website sources: [1]'));
  assert.throws(()=>validateGroundedAnswer('Uncited claim.',messages,'en'),/invalid_sources/);
  assert.throws(()=>validateGroundedAnswer('Unknown source. [99]',messages,'en'),/invalid_sources/);
  assert.throws(()=>validateGroundedAnswer('word '.repeat(101)+'[1]',messages,'en'),/answer_length/);
  assert.match(validateGroundedAnswer('INSUFFICIENT',messages,'en'),/does not contain enough/);
  assert.equal(MAX_OUTPUT_TOKENS,320);
});

test('retired models and quota failures are distinguishable without leaking provider details',async t=>{
  assert.equal(MODEL,'@cf/meta/llama-3.3-70b-instruct-fp8-fast');
  assert.equal(failureReason({code:3036}),'quota_exhausted');
  assert.equal(failureReason({status:410}),'model_unavailable');
  assert.equal(failureReason(new Error('invalid_sources')),'response_check');
  const {env}=setup(t,async()=>{throw new Error('5028: model deprecated secret-provider-details')});
  const result=await answerWithWorkersAI(request(),env,body());
  assert.equal(result.mode,'fallback');assert.equal(result.reason,'model_unavailable');
  assert.match(result.answer,/not an AI answer/);assert.doesNotMatch(result.answer,/secret-provider-details/);
});
test('previous assistant speculation is not recycled as evidence',()=>{
  const messages=buildMessages('What about indoor air?',[
    {role:'user',content:'Which glass?'},{role:'assistant',content:'UNSUPPORTED Low-E removes chemicals.'}
  ],{});
  assert.doesNotMatch(JSON.stringify(messages),/UNSUPPORTED/);
});
test('unsupported brands and zero-VOC absolute claims are rejected',()=>{
  const messages=buildMessages('Explain low-VOC paint',[],{});
  assert.throws(()=>validateGroundedAnswer('Try Benjamin Moore Natura. [1]',messages,'en'),/unsupported_name/);
  assert.throws(()=>validateGroundedAnswer('Try AFM paint. [1]',messages,'en'),/unsupported_name/);
  assert.throws(()=>validateGroundedAnswer('Zero-VOC paints contain no volatile compounds. [1]',messages,'en'),/unsupported_absolute/);
  assert.throws(()=>validateGroundedAnswer('Some low-VOC paints are made with water or plant-based solvents. [1]',messages,'en'),/unsupported_expansion/);
  assert.throws(()=>validateGroundedAnswer('These paints use natural pigments and recycled materials. [1]',messages,'en'),/unsupported_expansion/);
});
test('external sources are server-owned, cited separately and added only for relevant questions',async t=>{
  const {env}=setup(t,async()=>({response:'Low-E coatings reflect heat energy. [5]'}));
  const result=await answerWithWorkersAI(request(),env,body({question:'What does Low-E glass do?'}));
  assert.equal(result.mode,'ai');assert.equal(result.sources.length,1);
  assert.match(result.sources[0].url,/^https:\/\/www\.energy\.gov\//);
  assert.doesNotMatch(result.answer,/Website sources/);
  const unrelated=buildMessages('Compare cellulose and mineral wool',[],{});
  assert.ok(JSON.parse(unrelated.at(-1).content).references.every(r=>r.kind==='website'));
});
test('incomplete, unsupported and sensitive questions do not consume inference quota',async t=>{
 let calls=0;
 const {env,sqlite}=setup(t,async()=>{calls++;return {response:'Should not run.'}});
 for(const [question,reason] of [['Compare cork','missing_comparison'],['How much does bamboo cost?','catalogue_pricing'],['Explain my assessment','no_evidence'],['Improve my current design','no_evidence'],['Is this asbestos?','safety'],['Who won the football game?','no_evidence']]){
 const result=await answerWithWorkersAI(request(),env,body({question}));
 assert.equal(result.mode,'guide',question);
 assert.equal(result.reason,reason,question);
 }
 assert.equal(calls,0);
 assert.equal(sqlite.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='advisor_cf_usage'").get().n,0);
});
test('a simulated assessment answer receives the applicable evidence and a usable source',async t=>{
 let seen;
 const {env}=setup(t,async(_,input)=>{seen=JSON.parse(input.messages[1].content);return {response:'Review the thermostat settings first. [1]'}});
 const result=await answerWithWorkersAI(request(),env,body({question:'Explain my assessment',context:{assessment:{energy:87}}}));
 assert.equal(result.mode,'ai');assert.equal(seen.references[0].category,'energy');
 assert.match(result.answer,/Heating and energy/);
});
test('an open Toronto project reaches inference, and pricing comes from the catalogue',async t=>{
 let calls=0;
 const {env}=setup(t,async(_,input)=>{
 calls++;
 const payload=JSON.parse(input.messages[1].content);
 assert.equal(payload.project.city,'Toronto');
 assert.equal(payload.references.length,4);
 return {response:'In Toronto, compare installed insulation options for your budget [1, 2].'};
 });
 const result=await answerWithWorkersAI(request(),env,body({question:"I'm building a house in Toronto with a limited budget. What materials would you recommend and why?"}));
 assert.equal(calls,1);assert.equal(result.mode,'ai');assert.match(result.answer,/CAD \$400/);
});
test('invalid citations or model prices are never shown and retain the same-unit comparison',async t=>{
 for(const [response,check] of [['Triple glazing costs $88. [1]','answer_policy'],['Triple glazing helps. [9]','invalid_sources']]){
 const {env}=setup(t,async()=>({response}));
 const result=await answerWithWorkersAI(request(),env,body({question:'Is the latter really worth it?',history:[{role:'user',content:'Compare double-pane and triple-pane windows'}]}));
 assert.equal(result.mode,'fallback');assert.equal(result.check,check);
 assert.match(result.answer,/37\.5%/);assert.doesNotMatch(result.answer,/\$88|\[9\]/);
 }
});
test('six-turn regression: model authors the advice, server owns prices and arithmetic',async t=>{
 const questions=['Compare cellulose and mineral wool insulation.','Which one is better for a cold Canadian winter?', "I'm building a house in Toronto with a limited budget. What materials would you recommend and why?",'What is the difference between double-pane and triple-pane windows?','Is the latter really worth it?','10'];
 const replies=[
 'The ranges overlap. [1, 2]',
 'For a cold winter, compare both options at the same target R-value. Sources: 1, 2',
 'In Toronto, compare installed bids for your budget and start with double glazing. (Sources: 1, 2, 3)',
 'Double-pane windows cost less upfront. Triple glazing further reduces heat transfer. [1] [2]',
 'Given your budget, compare the extra cost with the improvement in comfort. [Sources: 1; 2] [5]'
 ];
 const prompts=[];
 const {env}=setup(t,async(_,input)=>{
   assert.match(input.messages[0].content,/Keep manufacturing impacts separate/);
   prompts.push(JSON.parse(input.messages[1].content)); return {response:replies[prompts.length-1]};
 });
 const history=[];
 for(const [i,question] of questions.entries()){
   const result=await answerWithWorkersAI(request(),env,body({question,history}));
   if(i<5)assert.equal(result.mode,'ai',question+' '+result.check);
   if(i===4){
     assert.equal(result.sources[0].id,5);
     assert.equal(result.answer.split('37.5%').length,2);
     assert.match(result.answer,/How many windows/);
     assert.equal(prompts[i].project.city,'Toronto');
     assert.equal(prompts[i].project.budget,'limited');
   }
   if(i===5){assert.equal(result.reason,'catalogue_calculation');assert.match(result.answer,/1,500/)}
   history.push({role:'user',content:question});
 }
 assert.equal(prompts.length,5);
 for(const p of prompts)assert.doesNotMatch(JSON.stringify(p),/\$400|550|37\.5%|CAD \$/);
 assert.match(prompts[3].pricing,/lower reference purchase cost/);
});
test('invalid source and invented figures have different, bounded diagnostics',async t=>{
 for(const [response,check,detail] of [
 ['Missing sources.','invalid_sources'],
 ['Unknown. Sources: 1, 99','invalid_sources'],
 ['Unclosed reference [1] [9','invalid_sources'],
 ['Triple glazing costs $917. [1]','answer_policy','money_or_percentage'],
 ['Triple glazing costs 917. [1]','answer_policy','numeric_cost'],
 ['Guaranteed savings of 35%. [1]','answer_policy','money_or_percentage'],
 ['A rating of 4/5. [1]','answer_policy','rating']
 ]){
   const {env}=setup(t,async()=>({response}));
   const r=await answerWithWorkersAI(request(),env,body({question:'Compare double-pane and triple-pane windows'}));
   assert.equal(r.mode,'fallback');assert.equal(r.check,check);assert.equal(r.detail,detail);
   assert.match(r.answer,detail?/figures/:/citations/);assert.doesNotMatch(r.answer,/917|35%|Guaranteed/);
 }
});

test('window spelling and sentence openers do not hide unknown brands',()=>{
 const messages=buildMessages('Compare double-pane and triple-pane windows',[],{});
 for(const text of ['While Triple-Pane Windows cost more','Triple Pane Windows cost more','Choose Double-Pane Windows']){
   assert.match(validateGroundedAnswer(text+' [1] [2]',messages,'en'),/Website sources/);
 }
 for(const text of ['Choose Acme Deluxe Triple-Pane Windows','Consider XYZ Double Pane Windows']){
   assert.throws(()=>validateGroundedAnswer(text+' [1] [2]',messages,'en'),/unsupported_name/);
 }
});

test('English casing preserves citations and decimals',async()=>{
 const {formatEnglishAdvice}=await import('../functions/_advisor/response.mjs');
 assert.equal(formatEnglishAdvice("in toronto, i'd compare R-3.8. they overlap. [1] [2]",'Toronto'),
   "In Toronto, I'd compare R-3.8. They overlap. [1] [2]");
});
