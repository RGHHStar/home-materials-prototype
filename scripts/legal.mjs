// Writes privacy.html and terms.html from legal.json, the text the app also shows.
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url),legal=JSON.parse(readFileSync(new URL('legal.json',root)));
const titles={privacy:{en:'Privacy policy',fr:'Politique de confidentialité'},terms:{en:'Terms of use',fr:'Conditions d’utilisation'}};
const dates={en:'Last updated: 24 December 2026',fr:'Dernière mise à jour : 24 décembre 2026'};
const safe=text=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace('everdwellsupport@gmail.com','<a href="mailto:everdwellsupport@gmail.com">everdwellsupport@gmail.com</a>');
const article=(id,lang)=>`<article id="${lang}" lang="${lang}"><h1>${titles[id][lang]}</h1><p class="date">${dates[lang]}</p><p>${safe(legal[id][lang].intro)}</p>`+
 legal[id][lang].sections.map(s=>`<h2>${safe(s.title)}</h2>${s.text?`<p>${safe(s.text)}</p>`:''}${s.items?`<ul>${s.items.map(i=>`<li>${safe(i)}</li>`).join('')}</ul>`:''}`).join('')+'</article>';
for(const id of ['privacy','terms'])writeFileSync(new URL(id+'.html',root),`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titles[id].en} | EverDwell</title>
  <link rel="icon" type="image/png" sizes="32x32" href="assets/everdwell-32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="assets/everdwell-180.png">
<style>@font-face { font-family: "Hanken Grotesk"; font-weight: 400 800; font-display: swap; src: url("assets/fonts/hanken-grotesk-latin-ext.woff2") format("woff2"); unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113; }@font-face { font-family: "Hanken Grotesk"; font-weight: 400 800; font-display: swap; src: url("assets/fonts/hanken-grotesk-latin.woff2") format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }body{margin:0;background:#fbf9f4;color:#131c18;font:17px/1.65 "Hanken Grotesk",system-ui,sans-serif}main{max-width:700px;margin:auto;padding:28px 20px 80px}nav{display:flex;flex-wrap:wrap;gap:8px 20px}a{color:#1f6b50}h1{font:500 2.3rem/1.15 Georgia,serif;letter-spacing:-.02em;margin:2.2rem 0 .3rem;text-wrap:balance}h2{font-size:1.2rem;font-weight:600;line-height:1.35;margin:2rem 0 .5rem}.date{color:#53615a;margin-top:0}li{margin:.4rem 0}article+article{border-top:1px solid #e3dfd4;margin-top:4rem}</style></head>
<body><main><nav><a href="index.html"><img src="assets/everdwell-180.png" alt="" width="28" height="28" style="vertical-align:middle;border-radius:26%"> EverDwell</a><a href="#en">English</a><a href="#fr" lang="fr">Français</a></nav>
${article(id,'en')}
${article(id,'fr')}</main></body>
</html>
`);
