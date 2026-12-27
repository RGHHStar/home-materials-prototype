(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const dialog = $('auth-dialog');
  const config = window.EVERDWELL_AUTH_CONFIG || {};
  // Capture OAuth failures before the site's hash router normalizes the URL.
  const callbackParams = new URLSearchParams(location.search);
  const callbackHash = new URLSearchParams(location.hash.slice(1));
  const words = {
    en: {
      signIn:'Sign in',account:'My account',welcome:'Sign in to EverDwell',welcomeBack:'You’re signed in',intro:'Sign in or create an account with your email. No password to remember.',signedInIntro:'Welcome to your EverDwell account.',email:'Email address',emailHelp:'Personal and school email addresses are welcome.',code:'Verification code',send:'Send code',resend:'Resend code',verify:'Sign in',or:'or continue with',google:'Sign in with Google',schoolNote:'School-managed Google accounts may need your school’s approval. Email codes also depend on your school’s mail settings.',sharedDevice:'Using a shared computer? Sign out when you’re finished.',continue:'Continue exploring',signOut:'Sign out',close:'Close',accountNote:'Your account is signed in. Saving assessments and plans is not available yet.',sending:'Sending…',verifying:'Verifying…',connecting:'Connecting…',emailInvalid:'Enter a valid email address, such as you@example.com.',codeInvalid:'Enter the 6-digit code from your email.',sendFirst:'Send a code to this email address first.',sent:'Code requested for {email}. Check your inbox and spam folder. If no email arrives, your school may be filtering it.',unavailable:'Account sign-in is not available yet. The website owner still needs to connect the authentication service.',emailUnavailable:'Email sign-in is not available yet. The website owner still needs to finish setting up the email sender.',googleUnavailable:'Google sign-in is not available yet. The website owner still needs to finish connecting Google.',network:'Unable to connect to the login service. Check your connection and try again.',rate:'Too many attempts. Please wait a few minutes before trying again.',expired:'This code is incorrect or has expired. Check your code or request a new one.',failed:'Sign-in could not be completed. Please try again.',redirectFailed:'Google sign-in was cancelled or could not be completed. If this is a school account, your administrator may need to approve the app.',signedOut:'You have signed out.',signOutFailed:'Unable to sign out. Check your connection and try again.',https:'Open the hosted website or its local preview to use sign-in.',emailChanged:'Email changed. Please send a new code to this address.'
    },
    fr: {
      signIn:'Connexion',account:'Mon compte',welcome:'Connexion à EverDwell',welcomeBack:'Connexion établie',intro:'Connectez-vous ou créez un compte avec votre adresse courriel. Aucun mot de passe à retenir.',signedInIntro:'Bienvenue dans votre compte EverDwell.',email:'Adresse courriel',emailHelp:'Les adresses personnelles et scolaires sont acceptées.',code:'Code de vérification',send:'Envoyer le code',resend:'Renvoyer le code',verify:'Se connecter',or:'ou continuer avec',google:'Se connecter avec Google',schoolNote:'Un compte Google géré par une école peut nécessiter l’autorisation de celle-ci. La réception des codes par courriel dépend aussi des paramètres de messagerie de l’école.',sharedDevice:'Vous utilisez un ordinateur partagé? Déconnectez-vous à la fin.',continue:'Poursuivre la visite',signOut:'Se déconnecter',close:'Fermer',accountNote:'Votre connexion est établie. L’enregistrement des bilans et des projets n’est pas encore offert.',sending:'Envoi…',verifying:'Vérification…',connecting:'Connexion…',emailInvalid:'Saisissez une adresse courriel valide, comme vous@exemple.ca.',codeInvalid:'Saisissez le code à 6 chiffres reçu par courriel.',sendFirst:'Envoyez d’abord un code à cette adresse.',sent:'Code demandé pour {email}. Vérifiez votre boîte de réception et vos pourriels. Si vous ne recevez rien, votre école filtre peut-être les messages.',unavailable:'La connexion n’est pas encore offerte. Le propriétaire du site doit d’abord connecter le service d’authentification.',emailUnavailable:'La connexion par courriel n’est pas encore offerte. Le propriétaire du site doit d’abord configurer le service d’envoi.',googleUnavailable:'La connexion avec Google n’est pas encore offerte. Le propriétaire du site doit d’abord terminer la configuration de Google.',network:'Impossible de joindre le service de connexion. Vérifiez votre connexion Internet et réessayez.',rate:'Trop de tentatives. Attendez quelques minutes avant de réessayer.',expired:'Ce code est incorrect ou a expiré. Vérifiez-le ou demandez-en un nouveau.',failed:'La connexion a échoué. Veuillez réessayer.',redirectFailed:'La connexion Google a été annulée ou a échoué. Pour un compte scolaire, une autorisation de l’administrateur peut être nécessaire.',signedOut:'Vous avez fermé votre session.',signOutFailed:'Impossible de vous déconnecter. Vérifiez votre connexion et réessayez.',https:'Ouvrez le site hébergé ou son aperçu local pour vous connecter.',emailChanged:'Adresse modifiée. Envoyez un nouveau code à cette adresse.'
    }
  };
  Object.assign(words.en, {draftNote:'Use an email code with the same account to keep your draft. Continuing with Google leaves this page and discards your unsent feedback.',feedbackTitle:'Sign in to share your feedback',feedbackIntro:'Please sign in before writing and submitting your feedback. You’ll return to your feedback when you’re signed in.'});
  Object.assign(words.fr, {draftNote:'Pour garder votre brouillon, utilisez un code par courriel avec le même compte. Si vous continuez avec Google, vous quitterez cette page et vos commentaires non envoyés seront effacés.',feedbackTitle:'Connectez-vous pour donner votre avis',feedbackIntro:'Veuillez vous connecter avant d’écrire et d’envoyer vos commentaires. Vous reviendrez ensuite au formulaire.'});
  Object.assign(words.en,{surveyTitle:'Sign in to take the survey',surveyIntro:'Use your email or Google account. Administrators will see your verified email with your answers. You can submit once and cannot edit your response.'});
  Object.assign(words.fr,{surveyTitle:'Connectez-vous pour répondre',surveyIntro:'Utilisez votre adresse courriel ou votre compte Google. Les administrateurs verront votre courriel vérifié avec vos réponses. Vous ne pouvez répondre qu’une seule fois, sans modification possible.'});
  let clientPromise, user = null, busy = '', authRevision = 0;
  let authContext = '', returnFocus = null;
  let notice = null;
  let otpEmail = '', resendAt = 0;
  const t = key => EverDwellI18n.pick(words.en, words.fr)[key];
  const read = key => { try { return sessionStorage.getItem(key); } catch { return null; } };
  const write = (key,value) => { try { value === null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key,value); } catch {} };
  const callbackCode=callbackParams.get('code');
  const callbackError=callbackParams.has('error') || callbackHash.has('error');
  const hasCallback=callbackParams.has('code') || callbackError;
  const journeyKey='everdwell-auth-journey';
  const journeyLifetime=10*60*1000;
  let captureProgress, reauthenticating=false;
  function clearJourney(){
    for(const key of [journeyKey,'everdwell-auth-return','everdwell-auth-context'])write(key,null);
  }
  function consumeJourney(){
    try{
      if(!hasCallback)return null;
      // Support a callback started immediately before this version was installed.
      const raw=read(journeyKey);
      if(!raw)return {hash:read('everdwell-auth-return'),context:read('everdwell-auth-context')};
      const saved=JSON.parse(raw);
      const remaining=saved?.expires-Date.now();
      if(remaining>0 && remaining<=journeyLifetime)return saved;
    }catch{}finally{clearJourney();}
    return null;
  }
  if(hasCallback){
    // Never leave a one-time code or provider error in the URL while loading the SDK.
    const clean=new URL(location.href);
    for(const key of ['code','error','error_description','error_code'])clean.searchParams.delete(key);
    if(callbackHash.has('error'))clean.hash='';
    history.replaceState(history.state,'',clean.href);
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)clearJourney();});
  let journey=consumeJourney();
  const surveyReturn=journey?.context==='survey';
  let resumeSurvey=false;
  function takeSurveyReturn(){const pending=resumeSurvey;resumeSurvey=false;return pending;}
  const feedbackReturn=journey?.context==='feedback' && journey.hash==='#feedback';
  function connectJourney(capture){
    captureProgress=capture;
    const saved=journey;
    journey=null;
    return saved;
  }
  function clearOtp(){
    otpEmail='';resendAt=0;
    $('auth-code').value='';$('auth-email').value='';
    write('everdwell-auth-otp',null);
  }
  try{
    const saved=JSON.parse(read('everdwell-auth-otp') || 'null');
    if(saved && typeof saved.email==='string' && saved.expires>Date.now()){
      otpEmail=saved.email;resendAt=Number(saved.resendAt)||0;
      $('auth-email').value=otpEmail;
    }else if(saved)write('everdwell-auth-otp',null);
  }catch{write('everdwell-auth-otp',null);}
  function showNotice(key, kind='info', values={}) { notice={key,kind,values}; renderNotice(); }
  function renderNotice() {
    $('auth-status').hidden=!notice;
    if (!notice) return;
    $('auth-status').dataset.kind=notice.kind;
    $('auth-status').textContent=Object.entries(notice.values).reduce((text,[key,value])=>text.replace('{'+key+'}',value),t(notice.key));
  }
  function render() {
    document.querySelectorAll('[data-auth-copy]').forEach(node=>node.textContent=t(node.dataset.authCopy));
    $('auth-open').querySelector('span').textContent=t(user?'account':'signIn');
    const showAccount=user && !reauthenticating;
    $('auth-title').textContent=t(showAccount?'welcomeBack':authContext==='survey'?'surveyTitle':authContext==='feedback'?'feedbackTitle':'welcome');
    $('auth-intro').textContent=t(showAccount?'signedInIntro':authContext==='survey'?'surveyIntro':authContext==='feedback'?'feedbackIntro':'intro');
    $('auth-close').setAttribute('aria-label',t('close'));
    $('auth-login-panel').hidden=!!showAccount;
    $('auth-account-panel').hidden=!showAccount;
    $('auth-account-email').textContent=user?.email || '';
    const remaining=Math.max(0,Math.ceil((resendAt-Date.now())/1000));
    $('auth-send').disabled=!!busy || remaining>0;
    $('auth-send').textContent=busy==='send'?t('sending'):remaining?`${remaining}s`:t(otpEmail?'resend':'send');
    $('auth-submit').disabled=!!busy;
    $('auth-submit').textContent=t(busy==='verify'?'verifying':'verify');
    $('auth-google').disabled=!!busy;
    $('auth-draft-note').hidden=!(reauthenticating && $('feedback-message')?.value.trim());
    if($('auth-draft-note').hidden)$('auth-google').removeAttribute('aria-describedby');
    else $('auth-google').setAttribute('aria-describedby','auth-draft-note');
    if(busy==='google') $('auth-google').querySelector('span').textContent=t('connecting');
    $('auth-email').disabled=!!busy;
    $('auth-code').disabled=!!busy;
    $('auth-signout').disabled=!!busy;
    renderNotice();
  }
  function open(options = {}) {
    if(isConfigured()&&!clientPromise)getClient().catch(error=>report(error,'network'));
    reauthenticating=!!options.reauthenticate;
    authContext=['survey','feedback','saves'].includes(options.context)?options.context:'';
    returnFocus=options.returnFocus instanceof HTMLElement ? options.returnFocus : $('auth-open');
    render(); if(!dialog.open)dialog.showModal(); if(!user || reauthenticating)$('auth-email').focus();
  }
  function notifyAuth(accountChanged=false) {
    window.dispatchEvent(new CustomEvent('everdwell:auth-change',{detail:{signedIn:!!user,accountChanged}}));
  }
  // Only access tokens leave this module; the feedback server verifies them independently.
  async function getAccessToken(){
    const owner=user?.id;
    const client=await getClient();
    const {data,error}=await client.auth.getSession();
    if(error)throw error;
    if(!owner || user?.id!==owner || data.session?.user?.id!==owner)return null;
    return data.session.access_token || null;
  }
  window.EverDwellAuth=Object.freeze({isSignedIn:()=>!!user,open,getAccessToken,connectJourney,takeSurveyReturn});
  function isConfigured() {
    return /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(config.supabaseUrl || '') && typeof config.publishableKey==='string' && config.publishableKey.startsWith('sb_publishable_');
  }
  async function getClient() {
    if(!['https:','http:'].includes(location.protocol)) throw {uiKey:'https'};
    if(!isConfigured()) throw {uiKey:'unavailable'};
    if(!clientPromise) clientPromise=(async()=>{
      const {createClient}=await import('./auth-client.js');
      const client=createClient(config.supabaseUrl,config.publishableKey,{auth:{flowType:'pkce',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true}});
      client.auth.onAuthStateChange((event,session)=>{
        if(event==='SIGNED_OUT'){authRevision++;user=null;clearJourney();clearOtp();render();notifyAuth();}
        // Do not await another Supabase call inside its auth-state callback.
        else if(session){
          if(event==='SIGNED_IN')authRevision++;
          if(user && session.user?.id && session.user.id!==user.id){
            user=null;render();notifyAuth(true);
          }
          const revision=authRevision;
          setTimeout(()=>{
            if(revision!==authRevision || session.user?.id && session.user.id===user?.id && event!=='USER_UPDATED')return;
            refreshUser(client).catch(error=>report(error,'network'));
          },0);
        }
      });
      return client;
    })().catch(error=>{clientPromise=null;throw error;});
    return clientPromise;
  }
  async function refreshUser(client) {
    const revision=authRevision;
    const {data,error}=await client.auth.getUser();
    if(revision!==authRevision)return;
    const previous=user;
    user=!error ? data.user : null;
    if(user){clearOtp();reauthenticating=false;notice=null;}
    render();
    if(user && authContext==='survey'){
      authContext='';resumeSurvey=true;
      if(dialog.open)dialog.close();
    }
    if(user && authContext==='saves'){authContext='';if(dialog.open)dialog.close();}
    notifyAuth(!!previous && previous.id!==user?.id);
    if(user && authContext==='feedback'){
      const target=returnFocus || $('feedback-message');
      if(dialog.open)dialog.close();
      authContext='';
      requestAnimationFrame(()=>{target?.scrollIntoView({block:'center',behavior:'instant'});target?.focus({preventScroll:true});});
    }
  }
  function report(error,fallback='failed') {
    let key=error?.uiKey;
    if(!key){
      if(error?.status===429 || /rate_limit|over_.*limit/.test(error?.code||''))key='rate';
      else if(/otp_expired|otp_disabled/.test(error?.code||''))key='expired';
      else if(error instanceof TypeError || /fetch|network/i.test(error?.message||''))key='network';
      else key=fallback;
    }
    showNotice(key,'error');
  }
  function validEmail() {
    $('auth-email').value=$('auth-email').value.trim();
    const valid=$('auth-email').checkValidity();
    $('auth-email').setAttribute('aria-invalid',String(!valid));
    if(!valid){showNotice('emailInvalid','error');$('auth-email').focus();}
    return valid;
  }
  $('auth-open').addEventListener('click',()=>open());
  $('auth-close').addEventListener('click',()=>dialog.close());
  $('auth-continue').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    $('auth-code').value='';authContext='';reauthenticating=false;
    const target=returnFocus || $('auth-open');returnFocus=null;
    target.focus({preventScroll:true});
  });
  $('auth-email').addEventListener('input',()=>{
    $('auth-email').removeAttribute('aria-invalid');
    if(otpEmail && $('auth-email').value.trim()!==otpEmail){otpEmail='';$('auth-code').value='';write('everdwell-auth-otp',null);showNotice('emailChanged');}
    render();
  });
  $('auth-code').addEventListener('input',()=>{$('auth-code').value=$('auth-code').value.replace(/\D/g,'').slice(0,6);$('auth-code').removeAttribute('aria-invalid');});
  $('auth-send').addEventListener('click',async()=>{
    if(busy || Date.now()<resendAt || !validEmail())return;
    busy='send';notice=null;render();
    try{
      const client=await getClient();
      if(!config.emailOtpEnabled)throw {uiKey:'emailUnavailable'};
      const email=$('auth-email').value;
      const {error}=await client.auth.signInWithOtp({email,options:{shouldCreateUser:true}});
      if(error)throw error;
      otpEmail=email;resendAt=Date.now()+60000;
      write('everdwell-auth-otp',JSON.stringify({email,resendAt,expires:Date.now()+10*60*1000}));
      showNotice('sent','info',{email});
    }catch(error){report(error);}finally{busy='';render();if(otpEmail)$('auth-code').focus();}
  });
  $('auth-form').addEventListener('submit',async event=>{
    event.preventDefault();if(busy || !validEmail())return;
    if(otpEmail!==$('auth-email').value){showNotice('sendFirst','error');return;}
    if(!/^\d{6}$/.test($('auth-code').value)){showNotice('codeInvalid','error');$('auth-code').setAttribute('aria-invalid','true');$('auth-code').focus();return;}
    busy='verify';notice=null;render();
    try{
      const client=await getClient();
      const {error}=await client.auth.verifyOtp({email:otpEmail,token:$('auth-code').value,type:'email'});
      if(error)throw error;
      await refreshUser(client);
      if(!user)throw {uiKey:'failed'};
    }catch(error){report(error);}finally{busy='';render();}
  });
  $('auth-google').addEventListener('click',async()=>{
    if(busy)return;busy='google';notice=null;render();
    try{
      const client=await getClient();if(!config.googleEnabled)throw {uiKey:'googleUnavailable'};
      clearJourney();
      const progress=captureProgress?.();
      write(journeyKey,JSON.stringify({
        expires:Date.now()+journeyLifetime,hash:progress?.page,
        context:authContext,progress
      }));
      const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'},scopes:'openid email profile'}});
      if(error)throw error;
    }catch(error){clearJourney();report(error);}finally{busy='';render();}
  });
  $('auth-signout').addEventListener('click',async()=>{
    if(busy)return;busy='signout';render();
    try{const client=await getClient();const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;authRevision++;user=null;clearJourney();clearOtp();showNotice('signedOut');}
    catch(error){report(error,'signOutFailed');}finally{busy='';render();notifyAuth();}
  });
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  setInterval(()=>{if(dialog.open && !user)render();},1000);
  render();
  async function initialize(){
    if(surveyReturn)authContext='survey';
    if(feedbackReturn){authContext='feedback';returnFocus=$('feedback-message');}
    if(!hasCallback && !isConfigured())return;
    try{
      if(callbackError || (hasCallback && !callbackCode))throw {uiKey:'redirectFailed'};
      const client=await getClient();
      if(hasCallback){
        const {error}=await client.auth.exchangeCodeForSession(callbackCode);if(error)throw error;
        await refreshUser(client);
        if(!user)throw {uiKey:'redirectFailed'};
        if(!feedbackReturn&&!surveyReturn)open();
      }else{
        const {data}=await client.auth.getSession();
        if(data.session)await refreshUser(client);
      }
    }catch(error){
      report(error,hasCallback?'redirectFailed':'network');
      if(hasCallback)open(surveyReturn?{context:'survey'}:feedbackReturn?{context:'feedback',returnFocus:$('feedback-message')}:{});
    }
  }
  // Restore the page before opening or focusing a sign-in dialog.
  if(hasCallback && document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});
  else if(hasCallback)initialize();
  else if(isConfigured()){
    // Keep the SDK's current storage key. Only the SDK reads the session value.
    const sessionKey='sb-'+new URL(config.supabaseUrl).hostname.split('.')[0]+'-auth-token';
    const restoreIfPresent=()=>{
      if(clientPromise)return;
      try{if(!(sessionKey in localStorage))return}catch{return}
      initialize();
    };
    window.addEventListener('storage',event=>{if(event.key===sessionKey)restoreIfPresent()});
    window.addEventListener('pageshow',event=>{if(event.persisted)restoreIfPresent()});
    restoreIfPresent();
  }
})();
