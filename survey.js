(() => {
 'use strict';
 const words={en:{entry:'Survey',eyebrow:'YOUR EXPERIENCE MATTERS',submit:'Send my answers',sending:'Sending…',optional:'optional',required:'required',hintTitle:'You can come back later',hint:'You can find this survey in “Survey” at the bottom of the website.',close:'Got it, close',back:'Continue answering',thanks:'Thank you for sharing.',received:'Your answers have been saved.',done:'Continue exploring',failed:'Your answers could not be saved. Please try again; your answers are still here.',closed:'This survey is no longer accepting answers.',privacy:'Answers are sent privately to the EverDwell team. Please leave out personal or sensitive information.',closeLabel:'Close survey',rating:'out of 5'},fr:{entry:'Questionnaire',eyebrow:'VOTRE AVIS COMPTE',submit:'Envoyer mes réponses',sending:'Envoi…',optional:'facultatif',required:'obligatoire',hintTitle:'Vous pouvez revenir plus tard',hint:'Vous trouverez ce questionnaire sous « Questionnaire », au bas du site.',close:'J’ai compris, fermer',back:'Continuer à répondre',thanks:'Merci de votre participation.',received:'Vos réponses ont été enregistrées.',done:'Poursuivre la visite',failed:'Vos réponses n’ont pas pu être enregistrées. Réessayez; elles sont conservées ici.',closed:'Ce questionnaire n’accepte plus de réponses.',privacy:'Vos réponses sont transmises en privé à l’équipe EverDwell. N’inscrivez aucun renseignement personnel ou sensible.',closeLabel:'Fermer le questionnaire',rating:'sur 5'}};
 Object.assign(words.en,{
  previous:'You’ve already answered this survey.',returnInvite:'Back to invitation',signIn:'Sign in to take the survey',loading:'Checking your account…',retry:'Try again',unavailable:'Unable to load this survey. Please try again.',
  privacy:'Administrators will see your verified email and answers. One response per account. Once submitted, answers cannot be changed.',
  duplicate:'This account has already submitted a response. The original answers have not changed.',
  rate:'Too many submissions from this network. Your answers are still here. Please try again later.',
  tooLarge:'The response is too large. Please shorten your answers and try again.',
  blank:'Please enter a response.',
  failed:'We could not confirm your submission. Your answers are still here. Please try again.'
 });
 Object.assign(words.fr,{
  previous:'Vous avez déjà répondu à ce questionnaire.',returnInvite:'Retour à l’invitation',signIn:'Se connecter pour répondre',loading:'Vérification de votre compte…',retry:'Réessayer',unavailable:'Impossible de charger ce questionnaire. Veuillez réessayer.',
  privacy:'Les administrateurs verront votre courriel vérifié et vos réponses. Un seul envoi par compte. Les réponses ne peuvent plus être modifiées après l’envoi.',
  duplicate:'Une réponse a déjà été envoyée avec ce compte. Les réponses initiales restent inchangées.',
  rate:'Trop de réponses ont été envoyées à partir de ce réseau. Vos réponses sont toujours ici. Réessayez plus tard.',
  tooLarge:'La réponse est trop longue. Raccourcissez vos réponses et réessayez.',
  blank:'Veuillez saisir une réponse.',
  failed:'Impossible de confirmer l’envoi. Vos réponses sont toujours ici. Réessayez.'
 });
 const locale=()=>document.documentElement.lang.startsWith('fr')?'fr':'en',t=k=>EverDwellI18n.pick(words.en,words.fr)[k];
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const auth=window.EverDwellAuth;
 let revision=0,invitation,returnView='invite';
 const dialog=document.createElement('dialog');dialog.id='ed-survey';dialog.setAttribute('aria-labelledby','ed-survey-title');
 dialog.innerHTML='<button class="survey-close" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-close"/></svg></button><div class="survey-shell"><div class="survey-kicker">EVERDWELL</div><h2 id="ed-survey-title" tabindex="-1"></h2><p class="survey-description"></p><form id="survey-form"></form><section id="survey-notice" hidden></section><p class="survey-status" role="status"></p></div>';
 document.body.append(dialog);
 const entry=document.createElement('button');entry.id='survey-entry';entry.type='button';entry.hidden=true;(document.querySelector('body > footer')||document.querySelector('footer')).append(entry);
 const form=dialog.querySelector('form'),title=dialog.querySelector('h2'),description=dialog.querySelector('.survey-description'),notice=dialog.querySelector('#survey-notice'),status=dialog.querySelector('.survey-status'),close=dialog.querySelector('.survey-close');
 let survey=null,busy=false,view='form',previousFocus,requestId=crypto.randomUUID(),oldOverflow='',errorKey='';
 function element(tag,className,value){const e=document.createElement(tag);if(className)e.className=className;if(value!==undefined)e.textContent=value;return e}
 function button(text,fn,style='survey-primary'){const b=element('button',style,text);b.type='button';b.addEventListener('click',fn);return b}
 function render(){
  entry.textContent=t('entry');close.setAttribute('aria-label',t('closeLabel'));close.disabled=busy;
  if(!survey)return;
  title.textContent=view==='hint'?t('hintTitle'):view==='thanks'?t('thanks'):view==='previous'?t('previous'):survey.title;
  description.textContent=({form:survey.description,hint:t('hint'),thanks:t('received'),previous:t('duplicate'),invite:t('privacy'),loading:t('loading'),retry:t('unavailable'),closed:t('closed')})[view];
  form.hidden=view!=='form';notice.hidden=view==='form';notice.replaceChildren();
  if(view==='invite')notice.append(button(t('signIn'),login));
  if(view==='retry')notice.append(button(t('retry'),loadQuestions));
  if(view==='closed')notice.append(button(t('done'),dismiss));
  if(view==='hint')notice.append(button(t('close'),()=>{put('ed-survey-hint','1');dismiss()}),button(t(returnView==='invite'?'returnInvite':'back'),()=>{view=returnView;render()},'survey-secondary'));
  if(view==='thanks'||view==='previous')notice.append(button(t('done'),dismiss));
  notice.className='survey-actions';status.textContent=errorKey?t(errorKey):'';
  const locked=busy||errorKey==='closed'||errorKey==='duplicate';
  form.querySelectorAll('input,textarea').forEach(input=>input.disabled=locked);
  form.querySelectorAll('legend').forEach((legend,index)=>{
   const q=survey.questions[index];
   legend.textContent=q.label+' ('+t(q.required?'required':'optional')+')';
  });
  form.querySelectorAll('.survey-star input').forEach(input=>input.setAttribute('aria-label',input.value+' '+t('rating')));
  const submit=form.querySelector('[type=submit]');if(submit){submit.disabled=locked;submit.textContent=t(busy?'sending':'submit')}
  const footnote=form.querySelector('.survey-footnote');if(footnote)footnote.textContent=t('privacy');
 }
 function build(){
  form.replaceChildren();
  for(const q of survey.questions){
   const field=element('fieldset','survey-question'),legend=element('legend','',q.label+` (${t(q.required?'required':'optional')})`);field.append(legend);
   if(q.type==='text'){const input=element('textarea');input.name=q.id;input.maxLength=2000;input.required=q.required;input.setAttribute('aria-label',q.label);input.addEventListener('input',()=>input.setCustomValidity(''));field.append(input)}
   else {const options=element('div',q.type==='rating'?'survey-stars':'survey-options');
    for(const value of q.type==='rating'?[1,2,3,4,5]:q.options){const label=element('label',q.type==='rating'?'survey-star':'survey-option'),input=element('input');input.type=q.type==='multiple'?'checkbox':'radio';input.name=q.id;input.value=value;if(q.type!=='multiple')input.required=q.required;if(q.type==='rating')input.setAttribute('aria-label',`${value} ${t('rating')}`);const visual=element('span','',q.type==='rating'?'':value);if(q.type==='rating')visual.innerHTML="<svg class=\"ui-icon\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z\"/></svg>";label.append(input,visual);options.append(label)}
    field.append(options);
   }
   field.addEventListener('change',()=>field.querySelectorAll('input').forEach(input=>input.setCustomValidity('')));
   form.append(field);
  }
  const actions=element('div','survey-actions'),submit=element('button','survey-primary',t('submit'));submit.type='submit';actions.append(submit);form.prepend(element('p','survey-footnote',t('privacy')));form.append(actions);render();
 }
 // The account, not only this browser, remembers that it has been shown a survey.
 async function account(method,body){
  const token=await auth?.getAccessToken();
  if(!token)return null;
  const r=await fetch('/api/surveys',{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(10000)});
  return r.ok?r.json():null;
 }
 const remember=()=>account('PUT',{surveyId:invitation.id}).catch(()=>{});
 // A returning visitor's session takes a moment to restore after the page loads.
 const restored=()=>new Promise(done=>{
  let saved=false;try{saved=Object.keys(localStorage).some(key=>/^sb-.+-auth-token$/.test(key))}catch{}
  if(auth?.isSignedIn()||!saved)return done();
  window.addEventListener('everdwell:auth-change',done,{once:true});setTimeout(done,4000);
 });
 async function shownElsewhere(){
  await restored();
  try{const own=(await account('GET'))?.survey;return !!own&&own.id===invitation.id&&(own.seen||own.answered)}catch{return false}
 }
 function login(){
  dismiss();
  auth.open({context:'survey',returnFocus:entry,reauthenticate:auth.isSignedIn()});
 }
 async function loadQuestions(){
  const seq=++revision;
  view='loading';errorKey='';render();
  try{
   const token=await auth.getAccessToken();
   if(seq!==revision)return;
   if(!token){view='invite';render();return}
   const res=await fetch('/api/surveys',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)});
   const data=await res.json();
   if(seq!==revision)return;
   if(res.status===401)view='invite';
   else if(!res.ok)view='retry';
   else if(data.survey?.id!==invitation.id)view='closed';
   else if(data.survey.answered)view='previous';
   else{survey=data.survey;view='form';build()}
  }catch{if(seq===revision)view='retry'}
  if(seq===revision){render();if(dialog.open)title.focus()}
 }
 function open(){
  if(dialog.open)return;
  previousFocus=document.activeElement;oldOverflow=document.documentElement.style.overflow;
  document.documentElement.style.overflow='hidden';
  if(!survey.questions)view='invite';else if(view==='hint')view='form';
  render();dialog.showModal();title.focus();put('ed-survey-seen-'+survey.id,'1');
  if(auth?.isSignedIn()){remember();if(!survey.questions)loadQuestions()}
 }
 function dismiss(){dialog.close()}
 function requestClose(){if(busy)return;if(['form','invite'].includes(view)&&!get('ed-survey-hint')){returnView=view;view='hint';render();title.focus()}else {if(view==='hint')put('ed-survey-hint','1');dismiss()}}
 close.addEventListener('click',requestClose);dialog.addEventListener('cancel',e=>{e.preventDefault();requestClose()});
 dialog.addEventListener('close',()=>{document.documentElement.style.overflow=oldOverflow;if(previousFocus?.isConnected&&!document.querySelector('dialog[open]'))previousFocus.focus({preventScroll:true})});
 entry.addEventListener('click',open);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(view!=='form'||busy||errorKey==='closed'||errorKey==='duplicate')return;
  for(const input of form.querySelectorAll('textarea[required]')){
   input.setCustomValidity(input.value.trim()?'':t('blank'));
   if(!input.reportValidity())return;
  }
  const values=new FormData(form),answers={};
  for(const q of survey.questions){const value=q.type==='multiple'?values.getAll(q.id):values.get(q.id);if(q.type==='multiple'&&q.required&&!value.length){const input=form.elements.namedItem(q.id);const target=input instanceof RadioNodeList?input[0]:input;target.setCustomValidity(EverDwellI18n.pick('Choose at least one option.','Choisissez au moins une option.'));target.reportValidity();target.addEventListener('change',()=>target.setCustomValidity(''),{once:true});return}answers[q.id]=q.type==='rating'&&value?Number(value):value;}
  const body=JSON.stringify({surveyId:survey.id,requestId,answers,locale:locale()});
  if(new TextEncoder().encode(body).length>192*1024){errorKey='tooLarge';render();return}
  const seq=revision;
  busy=true;errorKey='';render();
  try{
   const token=await auth.getAccessToken();
   if(seq!==revision)return;
   if(!token){busy=false;render();login();return}
   const r=await fetch('/api/surveys',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body,signal:AbortSignal.timeout(15000)});
   const result=await r.json().catch(()=>({}));
   if(seq!==revision)return;
   if(r.status===401){login();return}
   if(!r.ok||result.ok!==true){
    if(result.error==='already_answered')errorKey='duplicate';
    else if(result.error==='survey_closed')errorKey='closed';
    else if(r.status===429)errorKey='rate';
    else if(r.status===413)errorKey='tooLarge';
    else {errorKey='failed';if(result.error==='request_conflict')requestId=crypto.randomUUID()}
    return;
   }
   form.replaceChildren();survey=invitation;view='thanks';
  }catch{if(seq===revision)errorKey='failed'}
  finally{
   if(seq!==revision)return;
   busy=false;render();
   if(view==='thanks')title.focus();
   else status.scrollIntoView({block:'nearest'});
  }
 });
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 function syncAccount(event){
  if(!invitation)return;
  if(!auth?.isSignedIn()||event?.detail?.accountChanged){
   revision++;busy=false;requestId=crypto.randomUUID();errorKey='';
   form.replaceChildren();survey=invitation;view='invite';render();
  }
  if(auth?.isSignedIn()&&auth.takeSurveyReturn?.()){
   if(dialog.open){remember();loadQuestions()}else open();
  }else if(dialog.open&&view==='invite'&&auth?.isSignedIn())loadQuestions();
 }
 window.addEventListener('everdwell:auth-change',syncAccount);
 // One public invitation check. Only a signed-in user receives questions.
 async function start(){try{const r=await fetch('/api/surveys',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)return;const data=await r.json();if(!data.survey)return;invitation=survey=data.survey;view='invite';render();entry.hidden=false;syncAccount();
  if(!dialog.open&&!get('ed-survey-seen-'+survey.id)&&!await shownElsewhere()){
   const showWhenFree=()=>{if(document.querySelector('dialog[open]')||document.visibilityState!=='visible')return;observer.disconnect();document.removeEventListener('visibilitychange',showWhenFree);open()};
   const observer=new MutationObserver(showWhenFree);observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});document.addEventListener('visibilitychange',showWhenFree);showWhenFree();
  }}catch{/* Survey availability must never block the main site. */}}
 render();if(document.readyState==='complete')start();else window.addEventListener('load',start,{once:true});
})();
