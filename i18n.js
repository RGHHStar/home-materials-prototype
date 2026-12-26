/* Languages, translations and the language menu. Loads before every script that shows text.
   English and French copy lives beside the code that uses it. Every other language is one file,
   i18n/<code>.json, that maps a short hash of the English text to its translation.
   Every language except English also has i18n/<code>.css, which fits the layout to that language.
   Text without a translation stays in English. See i18n/README.md. */
(() => {
  'use strict';
  const languages = [
    {code: 'en', name: 'English', locale: 'en-CA'},
    {code: 'fr', name: 'Français', locale: 'fr-CA'},
    {code: 'zh', name: '简体中文', locale: 'zh-Hans', short: '简'},
    {code: 'zh-Hant', name: '繁體中文', locale: 'zh-Hant', short: '繁'},
    {code: 'es', name: 'Español', locale: 'es'},
    {code: 'pt', name: 'Português', locale: 'pt-BR'},
    {code: 'de', name: 'Deutsch', locale: 'de'},
    {code: 'it', name: 'Italiano', locale: 'it'},
    {code: 'nl', name: 'Nederlands', locale: 'nl'},
    {code: 'pl', name: 'Polski', locale: 'pl'},
    {code: 'uk', name: 'Українська', locale: 'uk'},
    {code: 'ru', name: 'Русский', locale: 'ru'},
    {code: 'tr', name: 'Türkçe', locale: 'tr'},
    {code: 'ar', name: 'العربية', locale: 'ar', rtl: true},
    {code: 'fa', name: 'فارسی', locale: 'fa', rtl: true},
    {code: 'ur', name: 'اردو', locale: 'ur', rtl: true},
    {code: 'hi', name: 'हिन्दी', locale: 'hi'},
    {code: 'pa', name: 'ਪੰਜਾਬੀ', locale: 'pa'},
    {code: 'bn', name: 'বাংলা', locale: 'bn'},
    {code: 'ta', name: 'தமிழ்', locale: 'ta'},
    {code: 'ja', name: '日本語', locale: 'ja'},
    {code: 'ko', name: '한국어', locale: 'ko'},
    {code: 'vi', name: 'Tiếng Việt', locale: 'vi'},
    {code: 'fil', name: 'Filipino', locale: 'fil'},
    {code: 'id', name: 'Bahasa Indonesia', locale: 'id'},
  ];
  const find = code => languages.find(language => language.code === code);
  const root = document.documentElement;
  const files = new Map();
  const tables = new Map();
  let current = languages[0], cache = new WeakMap();

  // 32-bit FNV-1a in base 36. A test checks that no two texts share a key.
  function key(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(36);
  }
  // Template copy is written as "{0} options" so that translations can reorder the values.
  function format(template) {
    const fill = (...values) => template.replace(/\{(\d)\}/g, (_, i) => values[i]);
    fill.template = template;
    return fill;
  }
  const builtIn = code => code === 'en' || code === 'fr';
  function tr(text) {
    if (builtIn(current.code)) return text;
    const translated = tables.get(current.code)?.[key(text)];
    if (translated === undefined) window.everDwellMissingText?.add(text);
    return translated ?? text;
  }
  function localize(value) {
    if (typeof value === 'string') return tr(value);
    if (typeof value === 'function') return value.template ? format(tr(value.template)) : value;
    if (!value || typeof value !== 'object') return value;
    if (!cache.has(value)) cache.set(value, Array.isArray(value) ? value.map(localize)
      : Object.fromEntries(Object.entries(value).map(([name, item]) => [name, localize(item)])));
    return cache.get(value);
  }
  const pick = (en, fr) => current.code === 'fr' ? fr : current.code === 'en' ? en : localize(en);

  function loadFile(code, folder) {
    const url = `i18n/${folder}${code}.json`;
    if (!files.has(url)) files.set(url, fetch(url).then(response => {
      if (!response.ok) throw new Error(url);
      return response.json();
    }).then(table => { tables.set(code, {...tables.get(code), ...table}); cache = new WeakMap(); })
      .catch(error => { files.delete(url); throw error; }));
    return files.get(url);
  }
  // The site stays usable without the layout file, so a failed download does not stop the language.
  const layouts = new Map();
  function loadLayout(code) {
    if (!layouts.has(code)) layouts.set(code, new Promise(resolve => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `i18n/${code}.css`;
      link.dataset.layout = code;
      link.onload = () => { layouts.set(code, true); resolve(); };
      link.onerror = () => { link.remove(); layouts.delete(code); resolve(); };
      document.body.append(link);
    }));
    return layouts.get(code);
  }
  // Right-to-left languages swap every stylesheet for the mirrored copy that the build makes.
  let mirrored;
  function loadMirrored() {
    mirrored ||= Promise.all([...document.querySelectorAll('link[rel="stylesheet"]:not([data-layout])')].map(link => new Promise((resolve, reject) => {
      const copy = link.cloneNode();
      copy.href = link.getAttribute('href').replace('.css', '.rtl.css');
      copy.media = 'not all';
      copy.onload = () => resolve([link, copy]);
      copy.onerror = reject;
      link.after(copy);
    }))).then(pairs => { mirrored.pairs = pairs; }).catch(error => {
      document.querySelectorAll('link[href$=".rtl.css"]').forEach(link => link.remove());
      mirrored = undefined;
      throw error;
    });
    return mirrored;
  }
  function mirror(rtl) {
    for (const [link, copy] of mirrored?.pairs || []) {
      link.media = rtl ? 'not all' : 'all';
      copy.media = rtl ? 'all' : 'not all';
    }
  }
  const ready = code => builtIn(code) || (layouts.get(code) === true && tables.has(code) && (!find(code)?.rtl || Boolean(mirrored?.pairs)));
  const load = code => builtIn(code) ? Promise.resolve()
    : Promise.all([loadLayout(code), loadFile(code, ''), find(code).rtl && loadMirrored()]);
  const loadArticles = code => builtIn(code) ? Promise.resolve() : loadFile(code, 'articles/');
  function use(code) {
    current = find(code) || languages[0];
    cache = new WeakMap();
    root.dir = current.rtl ? 'rtl' : 'ltr';
    mirror(Boolean(current.rtl));
    if (code === 'fr') loadLayout(code);
    // Scripts that watch the lang attribute redraw their own text after this.
    root.lang = current.locale;
    drawMenu();
    watchHeadings();
  }

  // Browsers may break a Chinese or Japanese line between any two characters. In headings, mark the
  // places between words, and let languages.css allow a line break only there.
  const headings = 'h1, h2, h3, legend, .home-manifesto h2 > span, .home-article-row > strong';
  const letter = /[\u3040-\u30ff\u4e00-\u9fff]/;
  const marked = new WeakMap();
  function mayBreak(before, word) {
    const last = before.at(-1) || '';
    if (!letter.test(last) || !letter.test(word[0])) return false;
    // A Japanese phrase ends in hiragana, and the next one starts with kanji or katakana.
    // The polite prefix ご stays with its noun.
    if (current.code === 'ja') return /[\u3040-\u309f]/.test(last) && (word === 'ご' || !/[\u3040-\u309f]/.test(word[0])) && !/ご$|(?:^|[^\u3040-\u309f])お$/.test(before);
    // A Chinese particle stays with the word before it.
    return !/^[的了吗嗎吧呢们們着著]$/.test(word);
  }
  function markWords() {
    const words = new Intl.Segmenter(current.locale, {granularity: 'word'});
    for (const heading of document.querySelectorAll(headings)) {
      if (heading.closest('.home-intro')) continue;
      for (const node of heading.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || marked.get(node) === node.data || !letter.test(node.data)) continue;
        let text = '';
        for (const {segment} of words.segment(node.data.replaceAll('\u200b', ''))) {
          if (mayBreak(text, segment)) text += '\u200b';
          text += segment;
        }
        marked.set(node, text);
        if (node.data !== text) node.data = text;
      }
    }
  }
  let markFrame;
  const headingWatcher = new MutationObserver(() => {
    cancelAnimationFrame(markFrame);
    markFrame = requestAnimationFrame(markWords);
  });
  function watchHeadings() {
    headingWatcher.disconnect();
    cancelAnimationFrame(markFrame);
    if (!/^(?:zh|ja)/.test(current.code) || !Intl.Segmenter) return;
    headingWatcher.observe(document.body, {childList: true, characterData: true, subtree: true});
    markFrame = requestAnimationFrame(markWords);
  }

  const menu = document.querySelector('.language-menu');
  const toggle = document.getElementById('language-toggle');
  const list = document.getElementById('language-list');
  const problem = document.createElement('p');
  problem.className = 'language-problem';
  problem.setAttribute('role', 'alert');
  problem.hidden = true;
  const options = languages.map(({code, name, locale, rtl}) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.dataset.lang = code;
    option.setAttribute('role', 'menuitemradio');
    option.tabIndex = -1;
    const own = document.createElement('span');
    own.lang = locale;
    own.dir = rtl ? 'rtl' : 'ltr';
    own.textContent = name;
    option.append(own, document.createElement('small'));
    return option;
  });
  list.append(...options, problem);

  function drawMenu() {
    toggle.querySelector('.language-name').textContent = current.name;
    toggle.querySelector('.language-code').textContent = current.short || current.code.toUpperCase();
    let names;
    try { names = new Intl.DisplayNames([current.locale], {type: 'language'}); } catch { /* Own names are enough. */ }
    options.forEach((option, index) => {
      const language = languages[index];
      const selected = language === current;
      option.classList.toggle('active', selected);
      option.setAttribute('aria-checked', String(selected));
      const label = names?.of(language.locale.replace(/-(CA|BR)$/, '')) || '';
      const small = option.lastElementChild;
      small.textContent = label;
      small.hidden = !label || label.toLowerCase() === language.name.toLowerCase();
    });
  }
  function open(show, focus = true) {
    if (list.hidden === !show) return;
    list.hidden = !show;
    toggle.setAttribute('aria-expanded', String(show));
    if (show) {
      problem.hidden = true;
      const selected = options[languages.indexOf(current)];
      if (focus) selected.focus({preventScroll: true});
      selected.scrollIntoView({block: 'nearest'});
    } else if (focus) toggle.focus({preventScroll: true});
  }
  function busy(waiting) { toggle.setAttribute('aria-busy', String(waiting)); }
  function fail() {
    open(true);
    problem.textContent = pick('This language could not be loaded. Please try again.', 'Impossible de charger cette langue. Veuillez réessayer.');
    problem.hidden = false;
  }
  toggle.addEventListener('click', () => open(list.hidden));
  list.addEventListener('click', event => { if (event.target.closest('[data-lang]')) open(false); });
  document.addEventListener('pointerdown', event => { if (!menu.contains(event.target)) open(false, false); });
  menu.addEventListener('focusout', event => { if (event.relatedTarget && !menu.contains(event.relatedTarget)) open(false, false); });
  menu.addEventListener('keydown', event => {
    if (list.hidden) {
      if (event.key === 'ArrowDown' && event.target === toggle) { event.preventDefault(); open(true); }
      return;
    }
    const at = options.indexOf(document.activeElement);
    const step = {ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: options.length - 1}[event.key];
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); open(false); }
    else if (event.key === 'Tab') open(false, false);
    else if (step !== undefined) { event.preventDefault(); options.at(step % options.length).focus(); }
    else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const letter = event.key.toLocaleLowerCase();
      const matches = options.filter((option, i) => [languages[i].name, option.lastElementChild.textContent].some(name => name.toLocaleLowerCase().startsWith(letter)));
      (matches.find(option => options.indexOf(option) > at) || matches[0])?.focus();
    }
  });
  drawMenu();

  window.EverDwellI18n = {
    languages, key, format, tr, pick, load, loadLayout, loadArticles, ready, use, busy, fail,
    known: code => Boolean(find(code)),
    get code() { return current.code; },
    // Prices, dates and scores keep the digits 0-9 in every language. Spanish uses Latin American formats.
    get locale() { return builtIn(current.code) ? current.locale : (current.code === 'es' ? 'es-MX' : current.locale) + '-u-nu-latn'; },
  };
})();
