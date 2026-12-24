(() => {
 'use strict';
 const main=document.getElementById('feedback');
 const feedback=document.createElement('div');feedback.id='feedback-content';
 while(main.firstChild)feedback.append(main.firstChild);
 main.append(feedback);
 const panel=document.createElement('section');panel.id='user-overview';panel.setAttribute('aria-labelledby','users-title');
 panel.innerHTML=`<div class="users-heading"><div><p class="eyebrow">EverDwell / People</p><h1 id="users-title" data-user-copy="title"></h1><p class="subtitle" data-user-copy="intro"></p></div><button type="button" id="users-refresh" class="secondary" data-user-copy="refresh"></button></div>
 <div id="users-source" class="users-source" role="status"></div>
 <div class="stats user-stats"><article class="stat"><div><span data-user-copy="total"></span><span class="stat-symbol" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="7" r="4"/><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M17 4a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87"/></svg></span></div><strong id="users-total">—</strong><p data-user-copy="totalNote"></p></article><article class="stat"><div><span data-user-copy="today"></span><span class="stat-symbol" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg></span></div><strong id="users-today">—</strong><p data-user-copy="todayNote"></p></article><article class="stat"><div><span data-user-copy="week"></span><span class="stat-symbol" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></span></div><strong id="users-week">—</strong><p data-user-copy="weekNote"></p></article></div>
 <section class="users-chart-panel" aria-labelledby="users-chart-title"><div class="users-chart-heading"><div><h2 id="users-chart-title" data-user-copy="chart"></h2><p id="users-range-label"></p></div><div class="users-period" role="group" aria-label="Date range"><button type="button" data-user-days="7" aria-pressed="false">7</button><button type="button" data-user-days="30" aria-pressed="true">30</button></div></div><div class="users-chart-legend"><span></span><span data-user-copy="newUsers"></span></div><div id="users-chart" class="users-chart"></div><p id="users-chart-note" role="status"></p><details class="users-table"><summary data-user-copy="table"></summary><table><thead><tr><th data-user-copy="date"></th><th data-user-copy="newUsers"></th></tr></thead><tbody id="users-daily"></tbody></table></details></section>
 <div class="users-definition"><strong data-user-copy="definitionTitle"></strong><p data-user-copy="definition"></p></div>`;
 main.prepend(panel);
 const tabs=document.createElement('div');tabs.className='users-tabs';tabs.innerHTML='<a href="#users" data-user-copy="title"></a><a href="#feedback" data-user-copy="feedback"></a>';main.prepend(tabs);
 const nav=document.querySelector('.sidebar nav'),link=document.createElement('button');link.type='button';link.className='nav-item users-nav-parent';link.setAttribute('aria-expanded','false');link.setAttribute('aria-controls','users-subnav');link.innerHTML='<span aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 3v17h17M8 15v-4M13 15V7M18 15v-6"/></svg></span><span data-user-copy="title"></span><span class="users-nav-chevron" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" focusable="false"><path d="m7 10 5 5 5-5" /></svg></span>';
 const submenu=document.createElement('div');submenu.id='users-subnav';submenu.className='users-subnav';submenu.hidden=true;submenu.innerHTML='<a href="#user-list" class="nav-item" data-user-copy="directory"></a>';nav.prepend(link,submenu);
 const mobileDirectory=document.createElement('a');mobileDirectory.href='#user-list';mobileDirectory.dataset.userCopy='directory';mobileDirectory.className='users-mobile-directory';tabs.append(mobileDirectory);
 link.addEventListener('click',()=>{const expanded=location.hash==='#users'?link.getAttribute('aria-expanded')!=='true':true;link.setAttribute('aria-expanded',String(expanded));submenu.hidden=!expanded;if(location.hash!=='#users')location.hash='users';});
 const words={zh:{title:'用户概览',intro:'看见每一次加入，了解网站的注册增长。',refresh:'重新读取',total:'累计注册用户',totalNote:'当前已验证的非管理员账号',today:'今日新增',todayNote:'今天完成验证的账号',week:'近 7 天新增',weekNote:'包含今天的最近 7 个自然日',chart:'每日新增注册',newUsers:'新增用户',table:'查看每日数据',date:'日期',definitionTitle:'这些数字如何计算？',definition:'一个账号完成邮箱验证后计为一位用户，重复登录不重复计数。排除 3 个管理员账号、未验证及已删除账号；其他测试账号尚未单独排除。按多伦多时间和首次邮箱验证日期统计，累计数不包含已删除的历史账号。',feedback:'用户反馈',directory:'用户清单',loading:'正在读取用户数据…',error:'暂时无法获取用户数据。请重试；当前未显示数字，避免把连接失败当作 0 人。',snapshot:'真实数据快照 · 非实时',live:'已连接账号系统',asOf:'数据读取时间',zone:'多伦多时间',empty:'这段时间没有新增注册，图表按实际数据显示为 0。',days:'天',summary:'这段时间新增',people:'人'},en:{title:'User overview',intro:'See who is joining and follow registration growth.',refresh:'Reload data',total:'Registered users',totalNote:'Current verified, non-admin accounts',today:'New today',todayNote:'Accounts verified today',week:'New in 7 days',weekNote:'Seven calendar days, including today',chart:'Daily registrations',newUsers:'New users',table:'View daily data',date:'Date',definitionTitle:'How are these numbers calculated?',definition:'Each email-verified account counts once. Repeat sign-ins do not add users. Three administrator accounts, unverified and deleted accounts are excluded; other test accounts have not been separately excluded. Dates use Toronto time and first email verification. The total excludes deleted historical accounts.',feedback:'User feedback',directory:'User directory',loading:'Loading user data…',error:'User data is unavailable. Retry; no numbers are shown rather than reporting a connection failure as zero.',snapshot:'Real data snapshot · not live',live:'Connected to account service',asOf:'Data retrieved',zone:'Toronto time',empty:'No new registrations in this period. The chart accurately shows zero.',days:'days',summary:'New in this period',people:'users'}};
 const $=id=>document.getElementById(id),lang=()=>document.documentElement.lang.startsWith('zh')?'zh':'en',t=k=>words[lang()][k];
 const local=['127.0.0.1','localhost'].includes(location.hostname),demo=local&&new URLSearchParams(location.search).get('demo')==='1';
 let data=null,busy=false,failed=false,days=30,revision=0;
 function route(){
  const survey=location.hash==='#surveys',listing=location.hash==='#user-list',overview=location.hash!=='#feedback'&&!listing&&!survey;
  panel.hidden=!overview;feedback.hidden=overview||listing||survey;
  const directory=document.getElementById('user-directory');if(directory)directory.hidden=!listing;
  if(listing){link.setAttribute('aria-expanded','true');submenu.hidden=false;}
  link.classList.toggle('active',overview||listing);if(overview)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  const crumb=document.querySelector('.breadcrumb strong');crumb.removeAttribute('data-i18n');crumb.textContent=survey?'调查问卷':listing?t('title')+' / '+t('directory'):t(overview?'title':'feedback');document.title='EverDwell · '+(survey?'调查问卷':t(listing?'directory':overview?'title':'feedback'));
  document.querySelectorAll('.sidebar nav a,.users-tabs a').forEach(a=>{const active=a.hash===(survey?'#surveys':listing?'#user-list':overview?'#users':'#feedback');a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 }
 function valid(d){return d&&['total','today','last7'].every(k=>Number.isSafeInteger(d[k])&&d[k]>=0)&&Array.isArray(d.daily)&&d.daily.length===30&&d.daily.every(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isSafeInteger(x.count)&&x.count>=0)&&Number.isFinite(Date.parse(d.fetched_at));}
 function draw(){
  document.querySelectorAll('[data-user-copy]').forEach(e=>e.textContent=t(e.dataset.userCopy));
  route();
  $('users-refresh').disabled=busy;
  document.querySelectorAll('[data-user-days]').forEach(b=>{b.textContent=b.dataset.userDays+' '+t('days');b.setAttribute('aria-pressed',String(Number(b.dataset.userDays)===days))});
  ['total','today','week'].forEach((k,i)=>$('users-'+k).textContent=data?data[['total','today','last7'][i]].toLocaleString(lang()==='zh'?'zh-CN':'en-CA'):'—');
  $('users-source').classList.toggle('is-error',failed);
  $('users-source').textContent=busy?t('loading'):failed?t('error'):data?`${demo?(lang()==='zh'?'本地示例数据，未连接正式账号':'Local example data, offline'):t(data.source==='snapshot'?'snapshot':'live')} · ${t('asOf')} ${new Intl.DateTimeFormat(lang()==='zh'?'zh-CN':'en-CA',{timeZone:'America/Toronto',dateStyle:'medium',timeStyle:'short'}).format(new Date(data.fetched_at))} (${t('zone')})`:'';
  $('users-chart').replaceChildren();$('users-daily').replaceChildren();$('users-range-label').textContent='';$('users-chart-note').textContent='';
  if(!data||panel.hidden)return;
  const values=data.daily.slice(-days),sum=values.reduce((a,d)=>a+d.count,0),max=Math.max(4,...values.map(d=>d.count));
  $('users-range-label').textContent=values[0].date+' — '+values.at(-1).date+' · '+t('zone');
  $('users-chart-note').textContent=sum?`${t('summary')}: ${sum} ${t('people')}`:t('empty');
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');const width=Math.max(360,Math.min(900,$('users-chart').clientWidth));svg.setAttribute('viewBox',`0 0 ${width} 280`);svg.setAttribute('role','img');svg.setAttribute('aria-label',`${t('chart')}: ${sum} ${t('people')}`);
  function shape(tag,attrs,text){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(text!==undefined)e.textContent=text;svg.append(e);return e;}
  const step=Math.ceil(max/4),ceiling=step*4;
  for(let i=0;i<=4;i++){const y=230-i*50;shape('line',{x1:42,x2:width-20,y1:y,y2:y,stroke:'#e2e8dd'});shape('text',{x:28,y:y+4,'text-anchor':'end',fill:'#66765e','font-size':12},i*step);}
  if(sum===0)shape('line',{x1:48,x2:width-22,y1:230,y2:230,stroke:'#477855','stroke-width':2});
  const slot=(width-70)/values.length;
  values.forEach((d,i)=>{const x=48+i*slot,h=d.count/ceiling*200;const rect=shape('rect',{x:x+slot*.18,y:230-h,width:slot*.64,height:h,rx:3,fill:'#477855'});const title=document.createElementNS(ns,'title');title.textContent=d.date+': '+d.count;rect.append(title);if(i===0||i===values.length-1||i%Math.ceil(values.length/5)===0)shape('text',{x:x+slot/2,y:257,'text-anchor':'middle',fill:'#66765e','font-size':12},d.date.slice(5));const row=document.createElement('tr');for(const value of [d.date,d.count]){const cell=document.createElement('td');cell.textContent=value;row.append(cell)}$('users-daily').append(row);});
  $('users-chart').append(svg);
 }
 async function load(){const version=++revision;busy=true;failed=false;data=null;draw();try{let result;if(demo){const r=await fetch('/api/local-user-stats',{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();result=await r.json();}else result=await window.AdminSession.api('users/stats');if(!valid(result))throw Error();if(version!==revision)return;data=result;}catch{if(version!==revision)return;failed=true;}finally{if(version===revision){busy=false;draw()}}}
 $('users-refresh').addEventListener('click',load);
 document.querySelectorAll('[data-user-days]').forEach(b=>b.addEventListener('click',()=>{days=Number(b.dataset.userDays);draw()}));
 new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 function showOverview(){
  draw();
  if(!panel.hidden&&!data&&!busy&&(demo||window.AdminSession?.current()))load();
 }
 window.addEventListener('hashchange',showOverview);
 let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);if(!panel.hidden)resizeTimer=setTimeout(draw,100)});
 window.addEventListener('admin-session-change',()=>{
  revision++;data=null;busy=false;failed=false;
  showOverview();
 });
 showOverview();
})();

// Protected live directory; fictional examples are restricted to local demo mode.
(() => {
 const root=document.getElementById('user-overview');if(!root)return;
 const demo=['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).get('demo')==='1';
 const section=document.createElement('section');section.className='directory-panel';section.setAttribute('aria-labelledby','directory-title');
 section.innerHTML=`<header class="directory-heading"><div><h2 id="directory-title"></h2><p id="directory-note"></p></div><span class="directory-demo" id="directory-badge"></span></header><div class="directory-controls"><label><span id="directory-search-label"></span><input id="directory-search" type="search" autocomplete="off"></label><label><span id="directory-status-label"></span><select id="directory-status"><option value="all"></option><option value="verified"></option><option value="pending"></option></select></label><label><span id="directory-sort-label"></span><select id="directory-sort"><option value="new"></option><option value="old"></option></select></label></div><div class="directory-scroll" tabindex="0" role="region" aria-labelledby="directory-title"><table><thead><tr><th id="directory-user-head" scope="col"></th><th id="directory-date-head" scope="col"></th><th id="directory-status-head" scope="col"></th><th id="directory-login-head" scope="col"></th></tr></thead><tbody id="directory-body"></tbody></table></div><p id="directory-empty" class="directory-empty" hidden></p><footer class="directory-footer"><span id="directory-count" role="status"></span><div><button id="directory-prev" type="button" class="secondary"></button><span id="directory-page"></span><button id="directory-next" type="button" class="secondary"></button></div></footer>`;
 section.id='user-directory';section.hidden=location.hash!=='#user-list';root.parentNode.append(section);
 const copy={zh:{title:'用户清单',note:'以下为虚构示例，仅展示列表样式，不计入上方注册统计。最近登录不代表当前在线。',unconnected:'真实用户清单尚未接入。',badge:'示例数据 · 未接入',search:'搜索用户',placeholder:'搜索昵称或邮箱',status:'账号状态',sort:'注册时间排序',all:'全部状态',verified:'已验证',pending:'未验证',new:'最新注册优先',old:'最早注册优先',user:'用户 / 邮箱',date:'注册时间',login:'最近登录',never:'尚未登录',empty:'没有匹配的示例用户，请调整搜索或筛选。',prev:'上一页',next:'下一页',count:n=>`共 ${n} 位示例用户`,page:(n,total)=>`第 ${n} / ${total} 页`,sample:'示例用户'},en:{title:'User directory',note:'Fictional examples only. These do not contribute to the registration totals above. Last sign-in does not mean currently online.',unconnected:'The real user directory is not connected yet.',badge:'Demo data · not connected',search:'Search users',placeholder:'Search name or email',status:'Account status',sort:'Registration order',all:'All statuses',verified:'Verified',pending:'Unverified',new:'Newest first',old:'Oldest first',user:'User / email',date:'Registered',login:'Last sign-in',never:'Not signed in',empty:'No matching demo users. Try another search or filter.',prev:'Previous',next:'Next',count:n=>`${n} demo users`,page:(n,total)=>`Page ${n} of ${total}`,sample:'Demo user'}};
 const rows=demo?Array.from({length:8},(_,i)=>({name:['Alex','Morgan','Casey','Taylor','Jordan','Riley','Sam','Jamie'][i],email:`demo.user${i+1}@example.com`,date:`2026-12-${String(12-i).padStart(2,'0')}`,status:i%3===2?'pending':'verified',login:i%3===2?null:`2026-12-${String(12-Math.floor(i/2)).padStart(2,'0')}`})):[];
 const $=id=>document.getElementById('directory-'+id);let page=1;const pageSize=5;
 let remote=null,loading=false,failed=false,revision=0,timer;
 const refresh=document.createElement('button');refresh.type='button';refresh.className='secondary';refresh.id='directory-refresh';section.querySelector('.directory-heading').append(refresh);
 const liveWords={zh:{note:'来自账号系统，排除管理员。未验证账号不计入概览总数。日期按多伦多时间显示；最近登录不代表当前在线。',badge:'真实账号数据',loading:'正在读取用户清单…',error:'无法读取真实用户清单，请重试。',empty:'没有符合条件的用户。',count:n=>'共 '+n+' 位用户',refresh:'刷新列表',waiting:'等待管理员登录'},en:{note:'From the account service, excluding administrators. Unverified accounts are not counted in the overview. Toronto time; last sign-in does not mean currently online.',badge:'Live account data',loading:'Loading user directory…',error:'Unable to load real users. Please retry.',empty:'No matching users.',count:n=>n+' users',refresh:'Refresh list',waiting:'Waiting for administrator sign-in'}};
 async function load(){if(demo){render();return}if(section.hidden||!window.AdminSession?.current())return;const version=++revision;loading=true;failed=false;remote=null;render();try{const query=new URLSearchParams({page:String(page),q:$('search').value.trim(),status:$('status').value,sort:$('sort').value});const result=await window.AdminSession.api('users/list?'+query);if(!Array.isArray(result.items)||!Number.isSafeInteger(result.total)||!Number.isSafeInteger(result.pages)||!Number.isSafeInteger(result.page))throw Error();if(version!==revision)return;remote=result;page=result.page;}catch{if(version!==revision)return;failed=true;}finally{if(version===revision){loading=false;render()}}}
 function changed(){clearTimeout(timer);timer=null;page=1;if(demo)render();else load();}
 refresh.addEventListener('click',()=>{clearTimeout(timer);timer=null;load()});
 function showDirectory(){
  if(section.hidden){
   if(timer){clearTimeout(timer);timer=null;loading=false;}
   return;
  }
  if(!demo&&!remote&&!loading&&window.AdminSession?.current())load();
 }
 window.addEventListener('hashchange',showDirectory);
 window.addEventListener('admin-session-change',()=>{
  clearTimeout(timer);timer=null;revision++;remote=null;loading=false;failed=false;page=1;
  $('search').value='';$('status').value='all';$('sort').value='new';
  render();showDirectory();
 });
 function render(){
  const language=document.documentElement.lang.startsWith('zh')?'zh':'en',t=copy[language],live=liveWords[language];
  for(const [id,key] of Object.entries({'title':'title','badge':'badge','search-label':'search','status-label':'status','sort-label':'sort','user-head':'user','date-head':'date','status-head':'status','login-head':'login','prev':'prev','next':'next'}))$(id).textContent=t[key];
  $('note').textContent=demo?t.note:live.note;$('badge').textContent=demo?t.badge:loading?live.loading:failed?live.error:remote?live.badge:live.waiting;refresh.textContent=live.refresh;refresh.disabled=loading||(!demo&&!window.AdminSession?.current());$('search').placeholder=t.placeholder;
  for(const option of $('status').options)option.textContent=t[option.value];for(const option of $('sort').options)option.textContent=t[option.value];
  const query=$('search').value.trim().toLowerCase(),status=$('status').value;
  const selected=demo?rows.filter(r=>(status==='all'||r.status===status)&&`${r.name} ${r.email}`.toLowerCase().includes(query)).sort((a,b)=>$('sort').value==='new'?b.date.localeCompare(a.date):a.date.localeCompare(b.date)):(remote?.items||[]);
  const pages=demo?Math.max(1,Math.ceil(selected.length/pageSize)):(remote?.pages||1);if(demo||remote)page=Math.min(page,pages);$('body').replaceChildren();
  for(const row of (demo?selected.slice((page-1)*pageSize,page*pageSize):selected)){
   const tr=document.createElement('tr'),identity=document.createElement('td'),name=document.createElement('strong'),email=document.createElement('small');name.textContent=demo?`${row.name} · ${t.sample}`:row.name||row.email;email.textContent=row.email;identity.append(name,email);tr.append(identity);
   const date=value=>value&&Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat(language==='zh'?'zh-CN':'en-CA',{timeZone:'America/Toronto',dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'—';
   for(const value of [demo?row.date:date(row.date),t[row.status],row.login?(demo?row.login:date(row.login)):t.never]){const td=document.createElement('td');td.textContent=value;tr.append(td)}
   tr.children[2].className='directory-status '+row.status;$('body').append(tr);
  }
  $('empty').hidden=selected.length>0;$('empty').textContent=demo?t.empty:loading?live.loading:failed?live.error:remote?live.empty:live.waiting;$('count').textContent=demo?t.count(selected.length):remote?live.count(remote.total):'—';$('page').textContent=t.page(page,pages);$('prev').disabled=loading||page<=1;$('next').disabled=loading||page>=pages;
 }
 $('search').maxLength=200;$('search').addEventListener('input',()=>{clearTimeout(timer);if(demo)changed();else{revision++;remote=null;loading=true;render();timer=setTimeout(changed,300)}});for(const id of ['status','sort'])$(id).addEventListener('change',()=>{clearTimeout(timer);changed()});$('prev').addEventListener('click',()=>{page--;demo?render():load()});$('next').addEventListener('click',()=>{page++;demo?render():load()});
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});render();showDirectory();
})();
