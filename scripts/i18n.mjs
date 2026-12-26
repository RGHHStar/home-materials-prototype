// Lists every English text the site can show, for the translation files in i18n/.
// node scripts/i18n.mjs        lists texts that a language file is missing or no longer needs
import {readFileSync, readdirSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import materials from '../shared/materials.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');

// The same key as in i18n.js.
export function key(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}
const list = () => {
  const texts = new Set();
  const add = value => {
    if (typeof value === 'function') add(value.template);
    else if (typeof value === 'string') { if (/[A-Za-z]{2}/.test(value) && !/^(?:https?:|assets\/)/.test(value)) texts.add(value); }
    else if (value && typeof value === 'object') Object.values(value).forEach(add);
  };
  return {texts, add};
};
// Runs a classic script's declarations, up to the first line that needs a page.
function declared(file, names, stop) {
  const source = read(file), end = stop ? source.indexOf(stop) : source.length;
  if (end < 0) throw Error('Marker moved in ' + file);
  const code = source.slice(0, end).replace(/^\((?:function \(\)|\(\) =>) \{/m, '(() => {');
  const context = createContext({document: {documentElement: {}, getElementById: () => ({})}, window: {}, location: {protocol: 'https:', hash: '', search: ''}, matchMedia: () => ({}), URLSearchParams, URL});
  runInContext(code + `\n;globalThis.found = {${names}};})();`, context);
  return context.found;
}
const literal = (file, name) => {
  const source = read(file), start = source.indexOf(`const ${name} = `);
  if (start < 0) throw Error(`${name} not found in ${file}`);
  const from = start + `const ${name} = `.length;
  const close = source[from] === '[' ? '\n];' : '\n};';
  return runInContext('(' + source.slice(from, source.indexOf(close, from) + 2) + ')', createContext({}));
};
const english = entries => entries.map(entry => entry.en);

export async function interfaceText() {
  const {texts, add} = list();
  const {copy} = await import('../src/translations.mjs');
  const {assessmentCategories, assessmentQuestions} = await import('../src/questions.mjs');
  add(copy.en);
  add(literal('home-manifesto.js', 'manifestoContent').en);
  add(declared('responsive.js', 'words', '  const copy = ').words.en);
  add(declared('auth.js', 'words', '  let clientPromise').words.en);
  add(declared('feedback.js', 'words', '  const signedIn').words.en);
  add(declared('survey.js', 'words', ' const locale=').words.en);
  add(declared('agent-bridge.js', 'translations', 'function language()').translations.en);
  add(Object.values(literal('src/saves.mjs', 'labels')).map(label => label[0]));
  add(english(literal('src/identify.mjs', 'identifyLocations')));
  add(english(Object.values(assessmentCategories)));
  add(english(assessmentQuestions));
  add(assessmentQuestions.map(question => question.options.map(option => option[0])));
  add(english(Object.values(literal('src/material-view.mjs', 'planRatingCategories'))));
  for (const system of materials.systems) {
    add([system.en, `Explore options for ${system.useEn}.`]);
    for (const item of system.items) add([item.en, item.descriptionEn, item.purchase.per[0], item.purchase.basis[0]]);
  }
  for (const {en, aliases} of materials.insulation) {
    add(en);
    // Words a visitor might use to describe the material. The French ones are matched as they are.
    add(aliases.filter(alias => !frenchAlias.has(alias)));
  }
  // Short texts written where they are used: pick('English', 'French').
  for (const file of ['i18n.js', 'survey.js', 'agent-bridge.js', 'src/router.mjs', 'src/builder.mjs', 'src/material-view.mjs', 'src/credits.mjs'])
    for (const [, , text] of read(file).matchAll(/pick\(\s*(['"])((?:(?!\1).)+)\1,/g)) add(text);
  for (const [, label] of read('src/credits.mjs').slice(0, read('src/credits.mjs').indexOf('Maison moderne')).matchAll(/\[\s*"([^"]+ — [^"]+)"/g)) add(label);
  return [...texts];
}
const frenchAlias = new Set(['fibre de verre', 'laine de verre', 'jaune', 'rose', 'cotonneux', 'duveteux', 'fibres fines', 'laine minérale', 'laine de roche', 'laine de pierre', 'gris', 'panneau fibreux', 'mousse projetée', 'mousse de polyuréthane', 'mousse expansive', 'gonfle', 'durcit', 'papier recyclé', 'papier', 'vrac', 'granulés gris', 'soufflé']);

export function articleText() {
  const {texts, add} = list();
  const code = file => read(file);
  const context = createContext({EverDwellI18n: {pick: en => en}});
  runInContext(['article-common.js', 'carbon-article.js', 'learning-article.js', 'indoor-air-article.js', 'sustainable-materials-article.js'].map(code).join('\n') +
    ';globalThis.found={articlePlots,carbonArticleCopy,carbonArticleUI,housingLearningCopy,indoorAirMarkdown,sustainableMaterialsMarkdown};', context);
  const {found} = context;
  const {sources, sourceLabels, ...housing} = found.housingLearningCopy.en;
  const {sources: ignored, ...carbon} = found.carbonArticleCopy.en;
  add(carbon); add(found.carbonArticleUI.en); add(housing);
  // Source titles stay in the language of the source. Their short notes are translated.
  add((sourceLabels || []).map(([, , note]) => note));
  for (const markdown of [found.indoorAirMarkdown, found.sustainableMaterialsMarkdown]) {
    const blocks = markdown.trim().split(/\r?\n\s*\r?\n/).filter(block => !/^1\. /.test(block));
    blocks.forEach((block, i) => {
      if (/^\*\*0[12] — /.test(block)) add(block.replace(/^\*\*0[12] — /, '').replace(/\*\*$/, ''));
      else if (/^\*\*0[12] — /.test(blocks[i - 2] || '')) add(block.replace(/^\*|\*$/g, ''));
      else add(block.replace(/^##? /, ''));
    });
  }
  for (const [, , text] of read('sustainable-materials-article.js').slice(0, 6000).matchAll(/^    \['([^']+)', '([^']+)', '</gm)) add(text);
  for (const [, text] of read('sustainable-materials-article.js').slice(0, 6000).matchAll(/^    \['([^']+)', '[^']+', '</gm)) add(text);
  for (const [name, html] of Object.entries(found.articlePlots)) if (!name.endsWith('Fr'))
    for (const [, text] of html.matchAll(/>([^<>]*[A-Za-z]{2}[^<>]*)</g)) add(text);
  return [...texts];
}

export const languageCodes = () => readdirSync(new URL('i18n/', root)).filter(name => name.endsWith('.json')).map(name => name.slice(0, -5));
export async function check() {
  const problems = [], shared = new Set((await interfaceText()).map(key));
  for (const [folder, texts] of [['', await interfaceText()], ['articles/', articleText()]]) {
    const wanted = new Map(texts.map(text => [key(text), text]));
    if (wanted.size !== texts.length) problems.push('Two texts share a key');
    for (const code of languageCodes()) {
      const table = JSON.parse(read(`i18n/${folder}${code}.json`));
      for (const [id, text] of wanted) if (!table[id] && !(folder && shared.has(id))) problems.push(`${folder}${code} is missing: ${text.slice(0, 80)}`);
      for (const id of Object.keys(table)) if (!wanted.has(id)) problems.push(`${folder}${code} has an unused text: ${table[id].slice(0, 80)}`);
    }
  }
  return problems;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = await check();
  console.log(problems.slice(0, 40).join('\n') || 'Every language is complete.');
  if (problems.length) { console.log(problems.length + ' problems'); process.exitCode = 1; }
}
