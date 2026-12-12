(() => {
 'use strict';
 const main=document.getElementById('feedback');
 const feedback=document.createElement('div');feedback.id='feedback-content';
 while(main.firstChild)feedback.append(main.firstChild);
 main.append(feedback);
 const panel=document.createElement('section');panel.id='user-overview';panel.setAttribute('aria-labelledby','users-title');
 panel.innerHTML=`<div class="users-heading"><div><p class="eyebrow">EVERDWELL / PEOPLE</p><h1 id="users-title" data-user-copy="title"></h1><p class="subtitle" data-user-copy="intro"></p></div><button type="button" id="users-refresh" class="secondary" data-user-copy="refresh"></button></div>
 <div id="users-source" class="users-source" role="status"></div>
 <div class="stats user-stats"><article class="stat"><div><span data-user-copy="total"></span><span class="stat-symbol" aria-hidden="true">♙</span></div><strong id="users-total">—</strong><p data-user-copy="totalNote"></p></article><article class="stat"><div><span data-user-copy="today"></span><span class="stat-symbol" aria-hidden="true">＋</span></div><strong id="users-today">—</strong><p data-user-copy="todayNote"></p></article><article class="stat"><div><span data-user-copy="week"></span><span class="stat-symbol" aria-hidden="true">↗</span></div><strong id="users-week">—</strong><p data-user-copy="weekNote"></p></article></div>
 <section class="users-chart-panel" aria-labelledby="users-chart-title"><div class="users-chart-heading"><div><h2 id="users-chart-title" data-user-copy="chart"></h2><p id="users-range-label"></p></div><div class="users-period" role="group" aria-label="Date range"><button type="button" data-user-days="7" aria-pressed="false">7</button><button type="button" data-user-days="30" aria-pressed="true">30</button></div></div><div class="users-chart-legend"><span></span><span data-user-copy="newUsers"></span></div><div id="users-chart" class="users-chart"></div><p id="users-chart-note" role="status"></p><details class="users-table"><summary data-user-copy="table"></summary><table><thead><tr><th data-user-copy="date"></th><th data-user-copy="newUsers"></th></tr></thead><tbody id="users-daily"></tbody></table></details></section>
 <div class="users-definition"><strong data-user-copy="definitionTitle"></strong><p data-user-copy="definition"></p></div>`;
 main.prepend(panel);
 const tabs=document.createElement('div');tabs.className='users-tabs';tabs.innerHTML='<a href="#users" data-user-copy="title"></a><a href="#feedback" data-user-copy="feedback"></a>';main.prepend(tabs);
 const nav=document.querySelector('.sidebar nav'),link=document.createElement('a');link.href='#users';link.className='nav-item';link.innerHTML='<span aria-hidden="true">▥</span><span data-user-copy="title"></span>';nav.prepend(link);
 const words={zh:{title:'用户概览',intro:'看见每一次加入，了解网站的注册增长。',refresh:'重新读取',total:'累计注册用户',totalNote:'当前已验证的非管理员账号',today:'今日新增',todayNote:'今天完成验证的账号',week:'近 7 天新增',weekNote:'包含今天的最近 7 个自然日',chart:'每日新增注册',newUsers:'新增用户',table:'查看每日数据',date:'日期',definitionTitle:'这些数字如何计算？',definition:'一个账号完成邮箱验证后计为一位用户，重复登录不重复计数。排除 3 个管理员账号、未验证及已删除账号；其他测试账号尚未单独排除。按多伦多时间和首次邮箱验证日期统计，累计数不包含已删除的历史账号。',feedback:'用户反馈',loading:'正在读取用户数据…',error:'暂时无法获取用户数据。请重试；当前未显示数字，避免把连接失败当作 0 人。',snapshot:'真实数据快照 · 非实时',live:'已连接账号系统',asOf:'数据读取时间',zone:'多伦多时间',empty:'这段时间没有新增注册，图表按实际数据显示为 0。',days:'天',summary:'这段时间新增',people:'人'},en:{title:'User overview',intro:'See who is joining and follow registration growth.',refresh:'Reload data',total:'Registered users',totalNote:'Current verified, non-admin accounts',today:'New today',todayNote:'Accounts verified today',week:'New in 7 days',weekNote:'Seven calendar days, including today',chart:'Daily registrations',newUsers:'New users',table:'View daily data',date:'Date',definitionTitle:'How are these numbers calculated?',definition:'Each email-verified account counts once. Repeat sign-ins do not add users. Three administrator accounts, unverified and deleted accounts are excluded; other test accounts have not been separately excluded. Dates use Toronto time and first email verification. The total excludes deleted historical accounts.',feedback:'User feedback',loading:'Loading user data…',error:'User data is unavailable. Retry; no numbers are shown rather than reporting a connection failure as zero.',snapshot:'Real data snapshot · not live',live:'Connected to account service',asOf:'Data retrieved',zone:'Toronto time',empty:'No new registrations in this period. The chart accurately shows zero.',days:'days',summary:'New in this period',people:'users'}};
 const $=id=>document.getElementById(id),lang=()=>document.documentElement.lang.startsWith('zh')?'zh':'en',t=k=>words[lang()][k];
 const local=['127.0.0.1','localhost'].includes(location.hostname),demo=local&&new URLSearchParams(location.search).get('demo')==='1';
 let data=null,busy=false,failed=false,days=30,revision=0;
 function route(){const overview=location.hash!=='#feedback';panel.hidden=!overview;feedback.hidden=overview;const crumb=document.querySelector('.breadcrumb strong');crumb.removeAttribute('data-i18n');crumb.textContent=t(overview?'title':'feedback');document.title='EverDwell · '+t(overview?'title':'feedback');document.querySelectorAll('.sidebar nav a,.users-tabs a').forEach(a=>{const active=a.hash===(overview?'#users':'#feedback');a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});}
 function valid(d){return d&&['total','today','last7'].every(k=>Number.isSafeInteger(d[k])&&d[k]>=0)&&Array.isArray(d.daily)&&d.daily.length===30&&d.daily.every(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isSafeInteger(x.count)&&x.count>=0)&&Number.isFinite(Date.parse(d.fetched_at));}
 function draw(){
  document.querySelectorAll('[data-user-copy]').forEach(e=>e.textContent=t(e.dataset.userCopy));
  route();
  $('users-refresh').disabled=busy;
  document.querySelectorAll('[data-user-days]').forEach(b=>{b.textContent=b.dataset.userDays+' '+t('days');b.setAttribute('aria-pressed',String(Number(b.dataset.userDays)===days))});
  ['total','today','week'].forEach((k,i)=>$('users-'+k).textContent=data?data[['total','today','last7'][i]].toLocaleString(lang()==='zh'?'zh-CN':'en-CA'):'—');
  $('users-source').classList.toggle('is-error',failed);
  $('users-source').textContent=busy?t('loading'):failed?t('error'):data?`${t(data.source==='snapshot'?'snapshot':'live')} · ${t('asOf')} ${new Intl.DateTimeFormat(lang()==='zh'?'zh-CN':'en-CA',{timeZone:'America/Toronto',dateStyle:'medium',timeStyle:'short'}).format(new Date(data.fetched_at))} (${t('zone')})`:'';
  $('users-chart').replaceChildren();$('users-daily').replaceChildren();$('users-range-label').textContent='';$('users-chart-note').textContent='';
  if(!data)return;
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
 window.addEventListener('hashchange',()=>{route();draw()});
 let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(draw,100)});
 window.addEventListener('admin-session-change',e=>{revision++;data=null;busy=false;failed=false;draw();if(e.detail&&!demo)load()});
 draw();route();if(demo||window.AdminSession?.current())load();
})();
