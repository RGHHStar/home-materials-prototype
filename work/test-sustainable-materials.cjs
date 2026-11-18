const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {chromium, webkit} = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '..');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'sustainable-materials-article.js'), 'utf8'), context);
const markdown = vm.runInContext('sustainableMaterialsMarkdown', context);
const urls = [...new Set([...markdown.matchAll(/\]\((https:[^)]+)\)/g)].map(m => m[1]))];
const output = path.join(root, '.wrangler', 'sustainable-materials-qa');
fs.mkdirSync(output, {recursive:true});
(async () => {
  for (const engine of ['chromium', 'webkit']) {
    const browser = engine === 'chromium' ? await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}) : await webkit.launch();
    try {
      for (const width of [320, 390, 820, 1440]) {
        const page = await browser.newPage({viewport:{width, height:900}});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/auth-config.js', route => route.fulfill({contentType:'application/javascript', body:'window.EVERDWELL_AUTH_CONFIG={};'}));
        await page.goto('http://127.0.0.1:4173/#home');
        await page.locator('[data-lang="en"]').click();
        await page.locator('.home-article-row[data-route="sustainable-materials"]').click();
        const article = page.locator('#sustainable-materials-content');
        await article.waitFor({state:'visible'});
        assert.equal(await article.locator('h1').innerText(), 'What Makes a Material More Sustainable?');
        assert.equal(await article.locator('figure').count(), 2);
        assert.equal(await article.locator('.learning-sources li').count(), 9);
        const hrefs = await article.locator('a').evaluateAll(links => links.map(a => a.href));
        assert(urls.every(url => hrefs.includes(url)), 'All original citations remain linked');
        assert.equal(await article.locator('.materials-bar-row').count(), 6);
        assert.deepEqual(await article.locator('.materials-bar-value').allTextContents(), ['313.07','143.78','131.59','7.54','2.46','1.89']);
        assert.equal(await article.locator('.materials-value-options li').count(), 4);
        assert((await article.innerText()).includes('million U.S. short tons'));
        const widths = await article.locator('.materials-bar').evaluateAll(bars => bars.map(b => parseFloat(b.style.width)));
        [313.07,143.78,131.59,7.54,2.46,1.89].forEach((value, i) => assert(Math.abs(widths[i] - value / 350 * 100) < 0.001));
        assert(!(await article.innerText()).includes('**'));
        assert.equal(await page.locator('.home-article-row.muted').count(), 0);
        for (const language of ['en', 'fr']) {
          await page.locator(`[data-lang="${language}"]`).click();
          assert.equal(await article.getAttribute('lang'), 'en');
          if (language === 'fr') assert((await article.innerText()).includes('version originale anglaise'));
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        }
        await page.locator('[data-lang="en"]').click();
        if (engine === 'chromium') await page.screenshot({path:path.join(output, `${width}.png`), fullPage:true, animations:'disabled'});
        await page.reload();
        await article.waitFor({state:'visible'});
        await article.locator('[data-route="home"]').click();
        await page.locator('.view[data-view="home"]').waitFor({state:'visible'});
        assert.deepEqual(errors, []);
        console.log(`PASS ${engine} ${width}: Learning entry, source links, figures, language, overflow, direct route and return`);
        await page.close();
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
