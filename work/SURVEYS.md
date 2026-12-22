# Questionnaire development

Run `pnpm preview` (Node 24) or `preview-surveys.cmd`.
Admin: http://127.0.0.1:4193/admin/?demo=1#surveys
Website: http://127.0.0.1:4193/

This isolated loopback server stores its SQLite database under ignored `.wrangler/phase1-preview.sqlite`. It does not use production credentials. The `/api/local-surveys` admin shortcut exists only in this local server, not in Pages Functions. Other online functions are unavailable in this preview. Port 4190 is the older, read-only admin preview, not the questionnaire preview.

## Behavior

- Up to 15 questions; rating, single choice, multiple choice, short text. Admin-authored content is displayed as plain text, never HTML.
- Save a draft, then publish. One active questionnaire at a time. End collection before publishing a different one.
- Published questions are immutable. Copy to a new draft to change wording; older answers retain their original questions.
- Website reads active questionnaire once on document load; no polling or immediate push. Hash navigation does not count as a new visit.
- Automatic display and completion are remembered per browser via localStorage, not per authenticated account. Clearing browser data or using another device can show it again. No identity or unique-person analytics are inferred from this identifier.
- First close shows an explanation. Footer `Survey` / `Questionnaire` is a provisional reentry point pending the user's final choice.
- Public answers are anonymous, size-bounded and validated server-side. Browser UUID prevents ordinary duplicate submission. Production additionally limits valid submissions to 30 per network address per hour using an atomic database counter; raw IP addresses are not retained. This bounds ordinary abuse but is not proof of a unique person or protection against distributed bots.
- Frontend UI controls are English/French. Authored questions remain in the language entered; there is no automatic translation. The initial admin editor is Chinese.
- The editor requests summaries in groups of 20, pins the active survey, and loads a single detail document on selection. Titles use literal substring search (SQLite lower-case matching for ASCII). Responses page in groups of 50. The unfiltered legacy endpoint still returns at most 100 full documents.
- A publish command must name the version just returned by save. A conflicting revision preserves the editor and allows copying it. Requests are capped at 192 KiB (15 × 2,000 UTF-16 units plus JSON escaping and IDs). Field limits and database structure are unchanged.
- An exact replay while open succeeds without inserting another response. Different requests from an existing browser get an explicit conflict. After closing, new writes are rejected. No deletion of survey history is implemented.

## Deployment status

1. Additive `migrations/0004_surveys.sql` was applied to the existing Cloudflare D1 `FEEDBACK_DB` on December 20, 2026; all three survey tables were confirmed in the console. This is NOT a Supabase schema migration. A pre-migration D1 bookmark was recorded in the deployment console.
2. Reuse existing verified admin authentication and `ADMIN_WRITES_ENABLED` guard. No new secret or client-side elevated access is needed.
3. Deploy the main repository's assets and Pages Functions together. Verify unauthorized admin requests fail, public drafts/results stay private, and a dedicated approved test survey works in production before opening real collection.
4. Only edit this repository. Keep the sibling archive untouched.

Validation: `node --test work/surveys.test.mjs work/admin-core.test.mjs`, then `node scripts/build.mjs` and `node work/check-surveys.mjs`.
