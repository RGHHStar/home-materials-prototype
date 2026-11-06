# Mobile and tablet layout — 2026-11-06

The user requested iPhone/iPad support and then explicitly approved designing a new phone layout. This is a responsive version of the existing website at the same URL; no native app, second deployment, user-agent redirect or duplicate backend is introduced.

## Design

- Phones: new bilingual photo-led homepage, compact tool shortcuts and four-tab bottom navigation. Repeated desktop promotion blocks are hidden at phone sizes; existing educational articles and feedback remain accessible. The menu includes all primary destinations, including Learning.
- Tablets: full-size text without desktop zoom, an editorial homepage, two-column tool cards, multi-column materials and a compact three-column design profile. Tablet split views adapt to their available width.
- Builder: on phones the selection workspace precedes the live profile. Systems form a swipeable strip with readable cards, while materials remain a vertical list.
- Advisor: a compact floating button clears the bottom navigation. Opening it on touch devices does not immediately summon the keyboard. On phones the panel uses the available viewport, with background content inert and focus retained inside while open.
- Inputs have touch-friendly sizing. Dialogs and fixed controls respect safe-area insets. Pinch zoom is preserved. Reduced-motion preferences also apply to the introductory text.

`responsive.css` and `responsive.js` contain the responsive presentation and navigation. `index.html` adds the phone homepage and navigation. The only advisor code change concerns focus on opening the panel; answer generation, authentication, email, databases and admin logic are unchanged.

## Local validation

Run `node work/advisor-preview.mjs`, then `node work/test-responsive.cjs`. Set `PLAYWRIGHT_MODULE` to the installed Playwright package if needed. Both Chromium and Playwright WebKit must be available. Optional `DEVICES=iphone,ipad-air` narrows the layout checks.

Checked English and French across eight routes at 320, 375, 390, 430, 768, 820, 844, 1024, 1194 and 1366 CSS-pixel widths, including phone/tablet landscape. Checks cover document overflow, menu and bottom navigation, Learning anchors, assessment progression, material and login dialogs, builder selection, advisor bounds, background focus protection, and a desktop navigation regression check. Advisor UI tests also passed. Safe-area values and keyboard viewport geometry were simulated. Screenshots are in the ignored `.wrangler/mobile-qa/` folder.

WebKit engine testing is not a physical iPhone/iPad Safari test. Real-device keyboard, browser-toolbar and notch behavior should still be checked on hardware during release review.

Implementation references: [WebKit safe areas](https://webkit.org/blog/7929/designing-websites-for-iphone-x/) and [VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport).

This chat handles local design/code/testing only. No GitHub push or deployment is performed.
