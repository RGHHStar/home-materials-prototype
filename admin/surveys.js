(() => {
 'use strict';
 const local=['127.0.0.1','localhost'].includes(location.hostname),demo=local&&new URLSearchParams(location.search).get('demo')==='1';
 const main=document.getElementById('feedback'),panel=document.createElement('section');panel.id='survey-admin';panel.hidden=true;
 panel.innerHTML='<div class="survey-admin-heading"><div><p class="eyebrow">EVERDWELL / LISTEN</p><h1>调查问卷</h1><p class="subtitle">从一个问题开始，了解用户的真实体验。</p></div><button class="primary" id="survey-new" type="button"><svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg> 新建问卷</button></div><p class="survey-admin-note">发布后，用户下次打开网站时看到问卷。已打开的页面不会被打断。同一浏览器对每份问卷只自动弹出一次。固定入口暂设在前台页脚。</p><p class="survey-admin-status" id="survey-admin-status" role="status"></p><div class="survey-admin-layout"><aside class="survey-admin-list" aria-label="问卷列表" id="survey-admin-list"></aside><div class="survey-editor" id="survey-editor"></div></div>';
 main.append(panel);
 const nav=document.createElement('a');nav.href='#surveys';nav.className='nav-item';nav.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 5H5v16h14V5h-3M8 3h8v4H8zM8 12h8M8 16h5"/></svg><span>调查问卷</span>';document.querySelector('.sidebar nav').append(nav);
 const mobile=nav.cloneNode(true);mobile.className='';document.querySelector('.users-tabs')?.append(mobile);
 const list=document.getElementById('survey-admin-list'),editor=document.getElementById('survey-editor'),status=document.getElementById('survey-admin-status');
 let items=[],selected=null,busy=false,dirty=false,revision=0,loaded=false;
 const el=(tag,value,className)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(className)e.className=className;return e};
 function message(value,error=false){status.textContent=value;status.dataset.error=String(error)}
 function route(){panel.hidden=location.hash!=='#surveys';if(!panel.hidden){if(!loaded&&(demo||window.AdminSession?.current()))load();document.querySelector('.breadcrumb strong').textContent='调查问卷';document.title='EverDwell · 调查问卷'}nav.classList.toggle('active',!panel.hidden);mobile.classList.toggle('active',!panel.hidden)}
 async function api(options={},suffix=''){
  if(!demo)return window.AdminSession.api('surveys'+suffix,options);
  const r=await fetch('/api/local-surveys'+suffix,{...options,headers:{'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(15000)});const result=await r.json();if(!r.ok)throw result;return result;
 }
 const fresh=()=>({id:crypto.randomUUID(),version:0,active:0,published:null,responses:0,draft:{title:'',description:'',questions:[{id:crypto.randomUUID(),label:'',type:'rating',required:true}]}});
 const listTools=el('div',undefined,'survey-list-tools');
 const search=el('input');
 search.type='search';search.placeholder='搜索问卷标题';search.maxLength=120;
 search.setAttribute('aria-label',search.placeholder);
 const scope=el('select');
 scope.setAttribute('aria-label','问卷状态');
 for(const [value,name] of [['all','全部状态'],['active','已发布'],['draft','草稿'],['closed','已结束']]){
  const option=el('option',name);option.value=value;scope.append(option);
 }
 const refresh=action('刷新',()=>loadList());
 const listBody=el('div',undefined,'survey-list-body');
 const listNote=el('p','','survey-list-note');listNote.setAttribute('role','status');
 const loadMore=action('加载更多',()=>loadList(true));
 listTools.append(search,scope,refresh);
 list.append(listTools,listBody,listNote,loadMore);
 let listRevision=0,loadingList=false,cursor=null,searchTimer;
 function drawList(){
  listBody.replaceChildren();
  search.disabled=scope.disabled=busy;
  refresh.disabled=busy||loadingList;
  loadMore.hidden=!cursor;loadMore.disabled=busy||loadingList;
  for(const row of items){
   const b=action('',()=>selectSurvey(row.id),'survey-admin-item');
   b.classList.toggle('active',selected?.id===row.id);
   if(selected?.id===row.id)b.setAttribute('aria-current','true');
   const badge=el('span',row.active?'已发布':row.published_at?'已结束':'草稿','survey-state');
   if(row.active)badge.classList.add('live');
   const meta=el('small');
   meta.append(badge,el('span',row.responses+' 份回答'));
   b.append(el('strong',row.title),meta);listBody.append(b);
  }
 }
 function searchList(){
  clearTimeout(searchTimer);
  ++listRevision;cursor=null;items=[];loadingList=true;drawList();
  listNote.textContent='正在查找…';
  searchTimer=setTimeout(()=>loadList(),280);
 }
 search.addEventListener('input',searchList);
 scope.addEventListener('change',()=>loadList());
 async function loadList(append=false){
  clearTimeout(searchTimer);
  const run=++listRevision;
  const params=new URLSearchParams({view:'list',status:scope.value,q:search.value.trim()});
  if(append&&cursor)params.set('before',cursor);
  else{items=[];cursor=null}
  loadingList=true;listNote.textContent='正在读取…';drawList();
  try{
   const data=await api({},'?'+params);
   if(run!==listRevision)return;
   const known=new Set(items.map(row=>row.id));
   items.push(...data.items.filter(row=>!known.has(row.id)));
   cursor=data.nextCursor;
   listNote.textContent=items.length?'':search.value.trim()||scope.value!=='all'?'没有符合条件的问卷。':'还没有问卷。新建第一份问卷吧。';
   if(!append)listBody.scrollTop=0;
  }catch{
   if(run===listRevision)listNote.textContent='问卷列表读取失败，请刷新重试。';
  }finally{
   if(run===listRevision){loadingList=false;drawList()}
  }
 }
 async function selectSurvey(id){
  if(busy||dirty&&!confirm('尚有未保存的修改，放弃这些修改？'))return;
  const run=revision;
  busy=true;draw();message('正在读取问卷…');
  try{
   const data=await api({},'?detail='+encodeURIComponent(id));
   if(run!==revision)return;
   selected=data.item;dirty=false;
   message(demo?localNote:'');
  }catch{
   if(run===revision)message('读取失败，已保留当前内容。请重试。',true);
  }finally{
   if(run===revision){busy=false;draw()}
  }
 }
 function field(label,value,tag='input') {const id='survey-field-'+crypto.randomUUID(),l=el('label',label),input=el(tag);input.id=id;l.htmlFor=id;if(tag==='input')input.type='text';input.value=value;return {l,input}}
 function action(label,fn,className='secondary'){const b=el('button',label,className);b.type='button';b.disabled=busy;b.addEventListener('click',fn);return b}
 function draw(){
  drawList();editor.replaceChildren();document.getElementById('survey-new').disabled=busy;
  if(!selected){editor.append(el('p','选择一份问卷，或点击“新建问卷”。'));return}
  const locked=!!selected.published,draft=selected.draft;
  for(const [key,label,tag,max] of [['title','问卷标题','input',120],['description','问卷介绍（选填）','textarea',1200]]){const f=field(label,draft[key],tag);f.input.maxLength=max;f.input.disabled=locked||busy;f.input.addEventListener('input',()=>{draft[key]=f.input.value;dirty=true});editor.append(f.l,f.input)}
  if(locked)editor.append(el('p','已发布的题目已锁定，以保留回答含义。需要修改时，复制成一份新问卷。','survey-admin-note'));
  draft.questions.forEach((q,index)=>{
   const box=el('section',undefined,'survey-edit-question'),top=el('div',undefined,'survey-edit-top');top.append(el('strong',String(index+1).padStart(2,'0')));
   const select=el('select');select.setAttribute('aria-label',`第 ${index+1} 题类型`);for(const [value,label] of [['rating','一到五星评分'],['single','单选题'],['multiple','多选题'],['text','文字回答']]){const o=el('option',label);o.value=value;select.append(o)}select.value=q.type;select.disabled=locked||busy;select.addEventListener('change',()=>{q.type=select.value;if(['single','multiple'].includes(q.type))q.options=q.options||['',''];else delete q.options;dirty=true;draw()});top.append(select);
   if(!locked){const remove=action('删除',()=>{draft.questions.splice(index,1);dirty=true;draw()},'text-button');remove.disabled=busy||draft.questions.length===1;top.append(remove)}box.append(top);
   const label=field('问题',q.label);label.input.maxLength=240;label.input.disabled=locked||busy;label.input.addEventListener('input',()=>{q.label=label.input.value;dirty=true});box.append(label.l,label.input);
   if(q.options){const options=field('选项（每行一个，2–10 个，不可重复）',q.options.join('\n'),'textarea');options.input.disabled=locked||busy;options.input.maxLength=1210;options.input.addEventListener('input',()=>{q.options=options.input.value.split('\n');dirty=true});box.append(options.l,options.input)}
   const required=el('label',undefined,'survey-required'),check=el('input');check.type='checkbox';check.checked=q.required;check.disabled=locked||busy;check.addEventListener('change',()=>{q.required=check.checked;dirty=true});required.append(check,el('span','必答'));box.append(required);editor.append(box);
  });
  const actions=el('div',undefined,'survey-editor-actions');
  if(!locked){const add=action('添加问题',()=>{draft.questions.push({id:crypto.randomUUID(),type:'text',label:'',required:false});dirty=true;draw()});add.disabled=busy||draft.questions.length>=15;actions.append(add,action('保存草稿',()=>mutate('save'),'primary'),action('发布问卷',()=>mutate('publish'),'primary'))}
  else{actions.append(action('复制为新问卷',()=>{selected={...fresh(),draft:structuredClone(draft)};dirty=true;draw()}));if(selected.active)actions.append(action('结束收集',()=>mutate('close')))}
  if(!locked&&selected.version>0)actions.append(action('复制为新草稿',()=>{
   selected={...fresh(),draft:structuredClone(draft)};dirty=true;draw();
   message('已复制到新问卷，原草稿不变。请修改标题后保存。');
  }));
  editor.append(actions);
  if(locked){const results=el('section',undefined,'survey-results');results.append(el('h2','用户回答'),el('p',`${selected.responses} 份已提交`,'survey-results-summary'),el('p','每个账号仅可提交一次，提交后不可修改。邮箱为提交时的已验证邮箱。旧版匿名回答无法追溯身份。','survey-admin-note'));const container=el('div'),more=action('查看回答',async()=>{more.disabled=true;try{const id=selected.id;const data=await api({},'?id='+id+(more.dataset.cursor?'&before='+more.dataset.cursor:''));if(selected?.id!==id||!container.isConnected)return;
    if(Number.isSafeInteger(data.total)){
     selected.responses=data.total;
     results.querySelector('.survey-results-summary').textContent=data.total+' 份已提交';
     const summary=items.find(item=>item.id===id);
     if(summary){summary.responses=data.total;drawList()}
    }
    for(const r of data.items){const card=el('article',undefined,'survey-response');card.append(el('strong',r.respondent_email||'历史匿名回答'),el('time',new Date(r.created_at*1000).toLocaleString()));if(r.user_id)card.append(el('small','账号 ID · '+r.user_id));for(const q of selected.published.questions){const value=r.answers[q.id];card.append(el('h4',q.label),el('p',value==null?'未回答':q.type==='rating'?`${value} / 5 星`:Array.isArray(value)?value.join('、'):value))}container.append(card)}if(!data.items.length&&!more.dataset.cursor)container.append(el('p','还没有回答。'));more.dataset.cursor=data.nextCursor||'';more.hidden=!data.nextCursor;more.textContent='加载更多'}catch{if(container.isConnected)message('无法读取回答，请重试。',true)}finally{more.disabled=false}});results.append(container,more);editor.append(results)}
 }
 function validate(){const d=selected.draft;if(!d.title.trim())return '请填写问卷标题。';for(const q of d.questions){if(!q.label.trim())return '请填写每道题的问题。';if(q.options&&(q.options.length<2||q.options.length>10||q.options.some(x=>!x.trim()||x.length>120)||new Set(q.options.map(x=>x.trim())).size!==q.options.length))return '每道选择题需要 2–10 个非空且不重复的选项，每项不超过 120 字。'}return ''}
 const localNote='本地测试环境：问卷和回答只保存到这台电脑，不影响线上网站。';
 async function write(payload){
  const body=JSON.stringify(payload);
  if(new TextEncoder().encode(body).length>192*1024)throw {error:'payload_too_large'};
  const result=await api({method:'POST',body});
  if(!result.ok||result.version!==payload.version+1)throw Error('unconfirmed');
  return result.version;
 }
 async function mutate(kind){
  if(busy)return;
  if(kind!=='close'){
   const invalid=validate();if(invalid){message(invalid,true);return}
  }
  if(kind==='publish'&&!confirm('发布这份问卷？用户下次打开网站时会看到它，发布后题目将锁定。'))return;
  if(kind==='close'&&!confirm('结束收集？尚未提交的用户将不能再提交，已有回答会保留。'))return;
  const {id,draft}=selected,run=revision;
  busy=true;draw();message('正在保存…');
  try{
   // Publish exactly the revision we just saved. A refetch here could adopt another editor's changes.
   if(kind!=='close'){
    const version=await write({action:'save',id,version:selected.version,draft});
    if(run!==revision)return;
    selected.version=version;dirty=false;
   }
   if(kind!=='save'){
    const version=await write({action:kind,id,version:selected.version});
    if(run!==revision)return;
    selected.version=version;
    selected.active=kind==='publish'?1:0;
    if(kind==='publish')selected.published=structuredClone(draft);
    if(kind==='close'){
     // Collection has already stopped. A failed read must not encourage a second write.
     try{const data=await api({},'?detail='+id);if(run!==revision)return;selected=data.item}
     catch{if(run===revision)message('已结束收集。请重新选择问卷以更新回答数。',true);return}
    }
   }
   message(kind==='publish'?'已发布。下次打开前台页面即可看到问卷。':kind==='close'?'已结束收集，历史回答已保留。':'草稿已保存，前台不会显示。');
  }catch(e){
   if(run!==revision)return;
   const problem=e.error||e.code;
   if(problem==='active_survey_exists')message('草稿已保存。请先结束当前已发布问卷，再发布新问卷。',true);
   else if(problem==='version_conflict'){
    dirty=kind!=='close';
    message('其他管理员已更新此问卷，操作未完成。你的内容已保留。可重新选择问卷读取最新版本，或先复制为新草稿。',true);
   }else if(problem==='payload_too_large')message('问卷过长，请缩短文字后重试。',true);
   else if(problem==='writes_disabled')message('当前后台只读，无法保存。',true);
   else message('暂时无法确认操作结果。内容已保留，请刷新列表核对后再操作。',true);
  }finally{
   if(run===revision){busy=false;draw();loadList()}
  }
 }
 function load(){loaded=true;message(demo?localNote:'');loadList()}
 document.getElementById('survey-new').addEventListener('click',()=>{if(dirty&&!confirm('放弃未保存的修改？'))return;selected=fresh();dirty=true;message(demo?localNote:'');draw();editor.querySelector('input')?.focus()});
 window.addEventListener('hashchange',route);window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 window.addEventListener('admin-session-change',e=>{revision++;listRevision++;clearTimeout(searchTimer);cursor=null;loadingList=false;
  items=[];selected=null;dirty=false;busy=false;search.value='';scope.value='all';listNote.textContent='';message('');loaded=false;draw();if(e.detail&&!panel.hidden)load()});
 new MutationObserver(route).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});route();draw();
})();
