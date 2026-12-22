# Questionnaire development

Run `pnpm preview` (Node 24) or `preview-surveys.cmd`.
Admin: http://127.0.0.1:4194/admin/?demo=1#surveys
Website: http://127.0.0.1:4194/

This isolated loopback server stores its SQLite database under ignored `.wrangler/phase2-preview.sqlite`. It does not use production credentials. The `/api/local-surveys` admin shortcut exists only in this local server, not in Pages Functions. Other online functions are unavailable in this preview. Port 4190 is the older, read-only admin preview, not the questionnaire preview.

## Behavior

- Up to 15 questions; rating, single choice, multiple choice, short text. Admin-authored content is displayed as plain text, never HTML.
- Save a draft, then publish. One active questionnaire at a time. End collection before publishing a different one.
- Published questions are immutable. Copy to a new draft to change wording; older answers retain their original questions.
- Website reads active questionnaire once on document load; no polling or immediate push. Hash navigation does not count as a new visit.
- The invitation appears once per browser. Guests see the title and a login prompt. Questions require a verified session. The preview simulates email sign-in for demo@example.invalid with code 123456. No production credentials are accepted by the preview.
- First close shows an explanation. Footer `Survey` / `Questionnaire` is a provisional reentry point pending the user's final choice.
- The server verifies the bearer token with Supabase. Each answer includes the verified account ID and email at submission. Only authorized administrators can read the submitted answers and identities. Legacy responses keep null identity. The database enforces one response per account and survey. Existing network rate limits remain in place.
- Frontend UI controls are English/French. Authored questions remain in the language entered; there is no automatic translation. The initial admin editor is Chinese.
- The editor requests summaries in groups of 20, pins the active survey, and loads a single detail document on selection. Titles use literal substring search (SQLite lower-case matching for ASCII). Responses page in groups of 50. The unfiltered legacy endpoint still returns at most 100 full documents.
- A publish command must name the version just returned by save. A conflicting revision preserves the editor and allows copying it. Requests are capped at 192 KiB (15 × 2,000 UTF-16 units plus JSON escaping and IDs). Field limits are unchanged.
- An exact replay while open succeeds without inserting another response. Different requests from the same account get an explicit conflict. After closing, new writes are rejected. No deletion of survey history is implemented.

## Before the next release

Apply `migrations/0005_survey_accounts.sql` once to D1 after 0004, after saving a recovery point and pausing active collection. Verify the prior count and anonymous records are unchanged, then deploy the matching Functions, admin and website together. Before reopening collection, verify email sign-in and Google sign-in, account deduplication and administrator-only visibility with an approved test account. The new insert trigger blocks anonymous writers. Rolling code back alone will not restore anonymous writes. Keep collection paused until the matching version is restored. Do not remove new responses during rollback.

## Deployment status

1. Additive `migrations/0004_surveys.sql` was applied to the existing Cloudflare D1 `FEEDBACK_DB` on December 20, 2026; all three survey tables were confirmed in the console. This is NOT a Supabase schema migration. A pre-migration D1 bookmark was recorded in the deployment console.
2. Reuse existing verified admin authentication and `ADMIN_WRITES_ENABLED` guard. No new secret or client-side elevated access is needed.
3. Deploy the main repository's assets and Pages Functions together. Verify unauthorized admin requests fail, public drafts/results stay private, and a dedicated approved test survey works in production before opening real collection.
4. Only edit this repository. Keep the sibling archive untouched.

Validation: `node --test work/surveys.test.mjs work/admin-core.test.mjs`, then `node scripts/build.mjs` and `node work/check-surveys.mjs`.
