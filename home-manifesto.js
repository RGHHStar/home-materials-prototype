/* Each line has its own mask; CSS staggers the three entrance groups slightly. */
const manifestoContent = {
  en: {
    lines: ['Rethinking the', 'Way', 'We Live'],
    description: 'EverDwell is a sustainability platform dedicated to reimagining the future of housing, empowering people to make more informed, responsible, and environmentally conscious choices for a better home.'
  },
  fr: {
    lines: ['Pour mieux vivre,', 'repensons', 'nos maisons.'],
    description: 'EverDwell est une plateforme consacrée à l’habitation durable. Nous explorons de nouvelles façons de concevoir l’habitation de demain et vous offrons de l’information pour vous aider à faire des choix éclairés et respectueux de l’environnement pour votre chez-soi.'
  }
};

let manifestoResizeObserver;
let manifestoEntranceObserver;
let manifestoFrame;
let manifestoGeneration = 0;

function renderHomeManifesto(lang) {
  const section = document.querySelector('.home-intro');
  if (!section) return;
  const generation = ++manifestoGeneration;
  const c = EverDwellI18n.pick(manifestoContent.en, manifestoContent.fr);
  const title = section.querySelector('h2');
  const paragraph = section.querySelector('.home-intro-description');
  manifestoResizeObserver?.disconnect();
  manifestoEntranceObserver?.disconnect();
  cancelAnimationFrame(manifestoFrame);
  section.classList.remove('is-reveal-ready', 'is-visible');
  if ('IntersectionObserver' in window) section.classList.add('is-reveal-ready');
  title.replaceChildren();
  section.classList.toggle('is-fitted', EverDwellI18n.code !== 'en');
  c.lines.forEach(text => {
    const span = document.createElement('span');
    span.textContent = text;
    span.dataset.manifestoLine = '';
    title.append(span, document.createTextNode(' '));
  });
  paragraph.textContent = c.description;
  let lastSetting = '';
  let retries = 0;
  let inView = false;
  let fontsReady = !document.fonts || document.fonts.status === 'loaded';

  // Titles in other languages are longer or shorter than the English one. Find the largest size at
  // which all three lines fit, with room for the description beside the second line on wide screens.
  function fitTitle() {
    const layout = section.querySelector('.home-intro-layout');
    const total = layout.getBoundingClientRect().width;
    const size = parseFloat(getComputedStyle(title).fontSize) * (total / layout.offsetWidth);
    const range = document.createRange();
    const widths = [...title.children].map(line => {
      range.selectNodeContents(line);
      return range.getBoundingClientRect().width / size;
    });
    if (!total || !size || widths.length !== 3) return;
    const beside = getComputedStyle(layout).display === 'grid';
    // i18n/<code>.css can raise the limit for scripts whose titles are short.
    const limit = parseFloat(getComputedStyle(title).getPropertyValue('--title-max')) || (beside ? 12.4 : 12);
    const fit = Math.min(limit, 97 / widths[0], (beside ? 50 : 97) / widths[1], 97 / widths[2]);
    // Letter widths round differently at each size. Ignoring tiny changes stops the title from
    // resizing itself, and restarting its entrance, over and over.
    if (Math.abs(fit - parseFloat(title.style.getPropertyValue('--title-fit'))) < .2) return;
    title.style.setProperty('--title-fit', fit.toFixed(2));
    title.style.setProperty('--title-indent', Math.max(0, Math.min(beside ? 30 : 20, 98 - widths[2] * fit)).toFixed(2));
  }

  function prepareLines() {
    if (generation !== manifestoGeneration) return;
    if (EverDwellI18n.code === 'en') title.style.removeProperty('--title-fit');
    else fitTitle();
    const width = paragraph.getBoundingClientRect().width;
    // The letter size can change without the width changing, when a font or a language's layout arrives late.
    const setting = `${Math.round(width * 2)} ${getComputedStyle(paragraph).fontSize}`;
    if (!width || setting === lastSetting) return;
    lastSetting = setting;
    // Measure natural wrapping (including the first-line indent) for animation only.
    // Each naturally wrapped line gets a mask. Re-measure after width/font changes;
    // the copy remains one paragraph, with no hard-coded breaks.
    paragraph.textContent = c.description;
    const node = paragraph.firstChild;
    const range = document.createRange();
    const lines = [];
    // Chinese and Japanese wrap between characters, other languages between words.
    for (const match of c.description.matchAll(/[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]|[^\s\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const top = range.getBoundingClientRect().top;
      let line = lines[lines.length - 1];
      if (!line || Math.abs(line.top - top) > 2) {
        line = { top, start: match.index };
        lines.push(line);
      }
      line.end = match.index + match[0].length;
    }
    paragraph.replaceChildren();
    lines.forEach(line => {
      const span = document.createElement('span');
      span.textContent = c.description.slice(line.start, line.end);
      span.dataset.manifestoLine = '';
      paragraph.append(span, document.createTextNode(' '));
    });
    // Lines measured in a passing state would run into the title. Measure again, and if that does not
    // help, leave the browser to wrap the text.
    if ([...paragraph.children].every(line => line.offsetWidth <= paragraph.clientWidth + 2)) { retries = 0; return; }
    const whole = document.createElement('span');
    whole.textContent = c.description;
    whole.dataset.manifestoLine = '';
    whole.style.cssText = 'display: block; white-space: normal; text-indent: inherit';
    paragraph.replaceChildren(whole);
    if (retries++ < 3) {
      lastSetting = '';
      manifestoFrame = requestAnimationFrame(prepareLines);
    }
  }

  function revealTogether() {
    if (!fontsReady || !inView || generation !== manifestoGeneration) return;
    prepareLines();
    // The title and description masks are committed together before revealing.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (generation === manifestoGeneration && inView) section.classList.add('is-visible');
    }));
  }

  if ('IntersectionObserver' in window) {
    manifestoEntranceObserver = new IntersectionObserver(entries => {
      if (generation !== manifestoGeneration) return;
      inView = entries[entries.length - 1].isIntersecting
        && entries[entries.length - 1].intersectionRatio >= .12;
      if (inView) {
        revealTogether();
      } else {
        section.classList.remove('is-visible');
      }
    }, { threshold: [0, .12] });
    manifestoEntranceObserver.observe(section);
  }
  if ('ResizeObserver' in window) {
    manifestoResizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(manifestoFrame);
      manifestoFrame = requestAnimationFrame(prepareLines);
    });
    manifestoResizeObserver.observe(paragraph);
  }
  manifestoFrame = requestAnimationFrame(prepareLines);
  if (!fontsReady) document.fonts.ready.then(() => {
    if (generation !== manifestoGeneration) return;
    fontsReady = true;
    lastSetting = '';
    prepareLines();
    revealTogether();
  });
}
