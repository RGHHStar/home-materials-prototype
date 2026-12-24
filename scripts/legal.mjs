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
<style>body{margin:0;background:#f7f9f6;color:#131c18;font:17px/1.65 system-ui,sans-serif}main{max-width:700px;margin:auto;padding:28px 20px 80px}nav{display:flex;flex-wrap:wrap;gap:8px 20px}a{color:#1f6b50}h1{font-size:2rem;line-height:1.2;margin:2.2rem 0 .3rem;text-wrap:balance}h2{font-size:1.25rem;line-height:1.35;margin:2rem 0 .5rem}.date{color:#53615a;margin-top:0}li{margin:.4rem 0}article+article{border-top:1px solid #dce3dd;margin-top:4rem}</style></head>
<body><main><nav><a href="index.html">EverDwell</a><a href="#en">English</a><a href="#fr" lang="fr">Français</a></nav>
${article(id,'en')}
${article(id,'fr')}</main></body>
</html>
`);
