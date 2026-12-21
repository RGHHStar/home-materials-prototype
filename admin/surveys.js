(() => {
 'use strict';
 const local=['127.0.0.1','localhost'].includes(location.hostname),demo=local&&new URLSearchParams(location.search).get('demo')==='1';
 const main=document.getElementById('feedback'),panel=document.createElement('section');panel.id='survey-admin';panel.hidden=true;
 panel.innerHTML='<div class="survey-admin-heading"><div><p class="eyebrow">EVERDWELL / LISTEN</p><h1>调查问卷</h1><p class="subtitle">从一个问题开始，了解用户的真实体验。</p></div><button class="primary" id="survey-new" type="button"><svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg> 新建问卷</button></div><p class="survey-admin-note">发布后，用户下次打开网站时看到问卷。已打开的页面不会被打断。同一浏览器对每份问卷只自动弹出一次。固定入口暂设在前台页脚。</p><p class="survey-admin-status" id="survey-admin-status" role="status"></p><div class="survey-admin-layout"><aside class="survey-admin-list" aria-label="问卷列表" id="survey-admin-list"></aside><div class="survey-editor" id="survey-editor"></div></div>';
 main.append(panel);
 const nav=document.createElement('a');nav.href='#surveys';nav.className='nav-item';nav.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 5H5v16h14V5h-3M8 3h8v4H8zM8 12h8M8 16h5"/></svg><span>调查问卷</span>';document.querySelector('.sidebar nav').append(nav);
 const mobile=nav.cloneNode(true);mobile.className='';document.querySelector('.users-tabs')?.append(mobile);
 const list=document.getElementById('survey-admin-list'),editor=document.getElementById('survey-editor'),status=document.getElementById('survey-admin-status');
 let items=[],selected=null,busy=false,dirty=false,revision=0;
 const el=(tag,value,className)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(className)e.className=className;return e};
 function message(value,error=false){status.textContent=value;status.dataset.error=String(error)}
 function route(){panel.hidden=location.hash!=='#surveys';if(!panel.hidden){document.querySelector('.breadcrumb strong').textContent='调查问卷';document.title='EverDwell · 调查问卷'}nav.classList.toggle('active',!panel.hidden);mobile.classList.toggle('active',!panel.hidden)}
 async function api(options={},suffix=''){
  if(!demo)return window.AdminSession.api('surveys'+suffix,options);
  const r=await fetch('/api/local-surveys'+suffix,{...options,headers:{'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(15000)});const result=await r.json();if(!r.ok)throw result;return result;
 }
 const fresh=()=>({id:crypto.randomUUID(),version:0,active:0,published:null,responses:0,draft:{title:'',description:'',questions:[{id:crypto.randomUUID(),label:'',type:'rating',required:true}]}});
 function drawList(){list.replaceChildren();if(!items.length)list.append(el('p','还没有问卷。新建第一份问卷吧。','survey-admin-note'));for(const row of items){const b=el('button',undefined,'survey-admin-item'+(selected?.id===row.id?' active':''));b.type='button';b.disabled=busy;b.append(el('strong',row.draft.title),el('small',`${row.active?'已发布':row.published?'已结束':'草稿'} · ${row.responses} 份回答`));b.addEventListener('click',()=>{if(dirty&&!confirm('尚有未保存的修改，放弃这些修改？'))return;selected=structuredClone(row);dirty=false;draw()});list.append(b)}}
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
  editor.append(actions);
  if(locked){const results=el('section',undefined,'survey-results');results.append(el('h2','用户回答'),el('p',`${selected.responses} 份已提交`,'survey-results-summary'),el('p','匿名回答；不将浏览器标识当作注册用户身份。','survey-admin-note'));const container=el('div'),more=action('查看回答',async()=>{more.disabled=true;try{const id=selected.id;const data=await api({},'?id='+id+(more.dataset.cursor?'&before='+more.dataset.cursor:''));if(selected?.id!==id)return;for(const r of data.items){const card=el('article',undefined,'survey-response');card.append(el('time',new Date(r.created_at*1000).toLocaleString()));for(const q of selected.published.questions){const value=r.answers[q.id];card.append(el('h4',q.label),el('p',value==null?'未回答':q.type==='rating'?`${value} / 5 星`:Array.isArray(value)?value.join('、'):value))}container.append(card)}if(!data.items.length&&!more.dataset.cursor)container.append(el('p','还没有回答。'));more.dataset.cursor=data.nextCursor||'';more.hidden=!data.nextCursor;more.textContent='加载更多'}catch{message('无法读取回答，请重试。',true)}finally{more.disabled=false}});results.append(container,more);editor.append(results)}
 }
 function validate(){const d=selected.draft;if(!d.title.trim())return '请填写问卷标题。';for(const q of d.questions){if(!q.label.trim())return '请填写每道题的问题。';if(q.options&&(q.options.length<2||q.options.length>10||q.options.some(x=>!x.trim()||x.length>120)||new Set(q.options.map(x=>x.trim())).size!==q.options.length))return '每道选择题需要 2–10 个非空且不重复的选项，每项不超过 120 字。'}return ''}
 async function refresh(id){const version=revision;const data=await api();if(version!==revision)return;items=data.items;selected=id?structuredClone(items.find(x=>x.id===id)):selected;draw()}
 async function mutate(kind){
  if(busy)return;if(kind!=='close'){const invalid=validate();if(invalid){message(invalid,true);return}}
  if(kind==='publish'&&!confirm('发布这份问卷？用户下次打开网站时会看到它，发布后题目将锁定。'))return;
  if(kind==='close'&&!confirm('结束收集？尚未提交的用户将不能再提交，已有回答会保留。'))return;
  busy=true;draw();const id=selected.id,run=revision;message('正在保存…');
  try{
   if(kind==='save'||kind==='publish'){await api({method:'POST',body:JSON.stringify({action:'save',id,version:selected.version,draft:selected.draft})});if(run!==revision)return;dirty=false;await refresh(id)}
   if(kind!=='save'){await api({method:'POST',body:JSON.stringify({action:kind,id,version:selected.version})});if(run!==revision)return;await refresh(id)}
   message(kind==='publish'?'已发布。下次打开前台页面即可看到问卷。':kind==='close'?'已结束收集，历史回答已保留。':'草稿已保存，前台不会显示。');
  }catch(e){message((e.error||e.code)==='active_survey_exists'?'请先结束当前已发布问卷，再发布新问卷。':'保存未完成。请检查内容或重新读取列表后重试；可能有其他管理员修改了版本。',true)}finally{if(run===revision){busy=false;draw()}}
 }
 async function load(){try{await refresh(selected?.id);message(demo?'本地测试环境：问卷和回答只保存到这台电脑，不影响线上网站。':'')}catch{message('问卷服务暂不可用。请确认后台连接及问卷数据库已配置。',true)}}
 document.getElementById('survey-new').addEventListener('click',()=>{if(dirty&&!confirm('放弃未保存的修改？'))return;selected=fresh();dirty=true;draw();editor.querySelector('input')?.focus()});
 window.addEventListener('hashchange',route);window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 window.addEventListener('admin-session-change',e=>{revision++;items=[];selected=null;dirty=false;busy=false;draw();if(e.detail)load()});
 new MutationObserver(route).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});route();draw();if(demo||window.AdminSession?.current())load();
})();
