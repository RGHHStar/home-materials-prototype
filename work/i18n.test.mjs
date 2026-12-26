import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {articleText, check, interfaceText, key, languageCodes} from '../scripts/i18n.mjs';

const table = file => JSON.parse(readFileSync(new URL(`../i18n/${file}.json`, import.meta.url)));
const menu = readFileSync(new URL('../i18n.js', import.meta.url), 'utf8');

test('every language in the menu has a complete translation', async () => {
  assert.deepEqual(await check(), []);
  const listed = [...menu.matchAll(/\{code: '([\w-]+)'/g)].map(([, code]) => code);
  assert.equal(listed.length, 25);
  assert.deepEqual(listed.filter(code => !['en', 'fr'].includes(code)).sort(), languageCodes().sort());
});

test('translations keep placeholders, links, markup and digits', async () => {
  const marks = text => [...text.matchAll(/\{\w+\}|https?:\/\/[^\s")]+|<\/?[a-z][^>]*>|\*\*/g)].map(([mark]) => mark).sort().join(' ');
  const shared = new Set((await interfaceText()).map(key));
  for (const [folder, texts] of [['', await interfaceText()], ['articles/', articleText()]]) {
    for (const code of languageCodes()) {
      const translations = table(folder + code);
      for (const text of texts) {
        if (folder && shared.has(key(text))) continue;
        const translation = translations[key(text)];
        assert.equal(marks(translation), marks(text), `${code}: ${text.slice(0, 60)}`);
        assert.doesNotMatch(translation, /[٠-٩۰-۹०-९০-৯੦-੯௦-௯]/, `${code}: ${text.slice(0, 60)}`);
        assert.doesNotMatch(translation, /<script|javascript:|\son\w+=/i);
      }
    }
  }
});
