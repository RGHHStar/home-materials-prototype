/* Mobile navigation and visual-viewport sizing; no user data or API changes. */
(() => {
  const root = document.documentElement;
  const menu = document.getElementById('mobile-menu');
  const toggle = document.getElementById('mobile-menu-toggle');
  const close = document.getElementById('mobile-menu-close');
  const panel = document.getElementById('ed-agent-panel');
  const compact = matchMedia('(max-width: 700px), (max-width: 1000px) and (max-height: 500px) and (pointer: coarse)');
  const navigation = matchMedia('(max-width: 1180px)');
  const words = {
    en: {open:'Open navigation',close:'Close navigation',title:'Explore EverDwell',home:'Home',explore:'Explore',design:'Design',check:'Check',quickNav:'Quick navigation',eyebrow:'A lighter footprint starts at home',heroTitle:'Better choices.\nBetter homes.',heroDescription:'Discover what your home is made of — and what you can do better.',heroAction:'Check my home',toolsEyebrow:'Your next step',toolsTitle:'Make it your own',checkTitle:'Home check',checkDescription:'Understand your impact',materialsTitle:'Materials',materialsDescription:'Compare your options',designTitle:'Home design',designDescription:'Bring your choices together',learnTitle:'Learn',learnDescription:'Small reads. Bigger ideas.'},
    fr: {open:'Ouvrir la navigation',close:'Fermer la navigation',title:'Explorer EverDwell',home:'Accueil',explore:'Matériaux',design:'Concevoir',check:'Bilan',quickNav:'Navigation rapide',eyebrow:'Une empreinte plus légère commence chez soi',heroTitle:'Mieux choisir.\nMieux habiter.',heroDescription:'Découvrez les matériaux de votre maison et les choix qui peuvent faire la différence.',heroAction:'Évaluer ma maison',toolsEyebrow:'Votre prochaine étape',toolsTitle:'À vous de choisir',checkTitle:'Bilan du logement',checkDescription:'Comprendre votre impact',materialsTitle:'Matériaux',materialsDescription:'Comparer vos options',designTitle:'Conception',designDescription:'Réunir vos choix',learnTitle:'Comprendre',learnDescription:'Des lectures pour aller plus loin.'}
  };
  const copy = () => EverDwellI18n.pick(words.en, words.fr);
  function translate() {
    const c=copy(); toggle.setAttribute('aria-label',c.open);close.setAttribute('aria-label',c.close);
    document.getElementById('mobile-menu-title').textContent=c.title;
    document.querySelectorAll('[data-mobile-copy]').forEach(element=>{element.textContent=c[element.dataset.mobileCopy];});
    document.getElementById('mobile-bottom-nav').setAttribute('aria-label',c.quickNav);
  }
  translate();
  new MutationObserver(translate).observe(root,{attributes:true,attributeFilter:['lang']});
  toggle.addEventListener('click',()=>{menu.showModal();toggle.setAttribute('aria-expanded','true');});
  close.addEventListener('click',()=>menu.close());
  menu.addEventListener('close',()=>toggle.setAttribute('aria-expanded','false'));
  menu.addEventListener('click',event=>{
    const route=event.target.closest('[data-route]');
    if(!route)return;
    menu.close();
    // The existing route handler runs after this event bubbles to document.
    requestAnimationFrame(()=>{
      const target=document.getElementById(route.dataset.mobileSection||'app');
      if(route.dataset.mobileSection)target?.scrollIntoView({block:'start'});
      document.getElementById('app').focus({preventScroll:true});
    });
  });
  navigation.addEventListener('change',()=>{if(!navigation.matches&&menu.open)menu.close();});
  document.addEventListener('click',event=>{
    const link=event.target.closest('.mobile-home [data-mobile-section]');
    if(link)requestAnimationFrame(()=>document.getElementById(link.dataset.mobileSection)?.scrollIntoView({block:'start'}));
  });
  function updateNavigation() {
    const current=document.querySelector('.view.active')?.dataset.view;
    document.querySelectorAll('.mobile-bottom-nav [data-route]').forEach(button=>{
      if(button.dataset.route===current)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
    });
  }
  new MutationObserver(updateNavigation).observe(document.getElementById('app'),{subtree:true,attributes:true,attributeFilter:['class']});
  updateNavigation();

  function updateViewport() {
    const viewport=window.visualViewport;
    // Do not counteract deliberate pinch zoom; never disable user scaling.
    if(viewport && Math.abs(viewport.scale-1)>.05)return;
    root.style.setProperty('--visual-height',`${viewport?.height||window.innerHeight}px`);
    root.style.setProperty('--visual-top',`${viewport?.offsetTop||0}px`);
  }
  let frame;
  const scheduleViewport=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(updateViewport);};
  window.visualViewport?.addEventListener('resize',scheduleViewport);
  window.visualViewport?.addEventListener('scroll',scheduleViewport);
  window.addEventListener('resize',scheduleViewport);
  updateViewport();

  const background = [...document.querySelectorAll('body > header, body > main, body > footer, .mobile-bottom-nav')];
  const previousInert = new Map();
  function syncAdvisor() {
    const modal=compact.matches&&!panel.hidden;
    root.classList.toggle('mobile-advisor-open',modal);
    panel.setAttribute('aria-modal',String(modal));
    for(const element of background){
      if(modal){if(!previousInert.has(element))previousInert.set(element,element.inert);element.inert=true;}
      else if(previousInert.has(element)){element.inert=previousInert.get(element);previousInert.delete(element);}
    }
    scheduleViewport();
  }
  new MutationObserver(syncAdvisor).observe(panel,{attributes:true,attributeFilter:['hidden']});
  compact.addEventListener('change',syncAdvisor);
  panel.addEventListener('keydown',event=>{
    if(event.key!=='Tab'||!compact.matches||panel.hidden)return;
    const focusable=[...panel.querySelectorAll('button:not(:disabled),textarea,a[href]')].filter(el=>el.getClientRects().length);
    const first=focusable[0],last=focusable.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  });
  syncAdvisor();
})();
