# Translations

English and French copy lives in the code, side by side. Every other language has two files here:

- `<code>.json`: interface, materials, assessment, builder, sign-in, feedback and survey texts.
- `articles/<code>.json`: the four learning articles. Loaded when an article opens.
- `<code>.css`: layout for that language only: text sizes, widths and spacing that suit its length and script. French has one too. English has none. Written left to right; the build mirrors ar, fa and ur. The page loads it with the language.

Each entry is `"<key>": "<translation>"`. The key is a hash of the exact English text (`key()` in `i18n.js`). A text without a translation shows in English.

## When English copy changes

1. Run `node scripts/i18n.mjs`. It lists every missing and unused text in each language.
2. Get the key of a new text with `node -e "import('./scripts/i18n.mjs').then(({key}) => console.log(key('New text')))"` and add the translation to each file.
3. Run `pnpm test`. It checks that nothing is missing and that placeholders, links and markup match.

## Rules

- Keep `{0}`, `{email}`, links, HTML, `**` and numbers. Digits stay 0-9 in every language.
- Names of publications, licences and photographers stay as they are.
- ar, fa and ur read from right to left. The build makes a mirrored `*.rtl.css` copy of each stylesheet with rtlcss. Do not write these by hand.
- To add a language: add it to the list in `i18n.js`, add both files here and to `scripts/public-files.json`, and add fonts in `languages.css` if it uses a new script.

The server accepts only `en` and `fr`, so other languages send `en`. The advisor's answers, survey questions, emails, and the privacy and terms pages are not translated.

Wording is standard written language, without slang. These translations were made by Claude and have not been reviewed by native speakers.
