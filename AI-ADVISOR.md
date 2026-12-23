# EverDwell advisor — Cloudflare Workers AI

## Recovery — 2026-12-04

Cloudflare deprecated the previously fixed `@cf/meta/llama-3.1-8b-instruct-fp8` on November 20, 2026. The old endpoint hid all inference failures as catalogue guidance, despite GET reporting configured bindings. The model now uses the active `@cf/meta/llama-3.3-70b-instruct-fp8-fast`; existing free-plan gating and all request limits remain. Generation allows 320 tokens so concise French/English answers and citations have room to finish; the 100-word answer validation remains.

Fallback includes a bounded public reason (model unavailable, daily allowance, busy service, timeout, response check, or request limit), not raw provider errors. The UI no longer calls configuration readiness a successful AI connection. No account plan, billing, database binding, or authentication change is needed. Historical sections below document the earlier versions, including their old model and token cap.

Official verification: https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/ ; https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/ ; https://developers.cloudflare.com/workers-ai/platform/pricing/

Local validation: 35 regression tests pass, including model-retirement diagnostics, free-quota cooldowns and recovery, response safety, English/French follow-ups, and 156 topic switches. Live inference must be checked after deployment; passing mock tests alone does not establish live availability.

The main website uses a same-origin Pages Function at `/api/advisor`. Configured requests call Cloudflare Workers AI; unavailable AI returns clearly labelled catalogue guidance. No OpenAI API key or paid-provider fallback is used. Existing authentication, feedback, mail and admin code is unchanged.

## Production configuration

In the existing Pages project's production settings, preserve all existing variables and bindings and add:

- Workers AI binding: `AI`.
- Secret: `ADVISOR_RATE_SALT`, at least 32 random characters (a hashing salt, not a provider credential).
- Text variable: `AI_FREE_TIER_CONFIRMED=true`, only after verifying Workers Free.
- Keep the existing D1 binding `FEEDBACK_DB`.

Settings take effect on the next deployment through GitHub main → Cloudflare Pages. GET `/api/advisor` reports readiness; only a POST result with `mode: "ai"` confirms inference. Each UI answer identifies its actual source.

The fixed model is `@cf/meta/llama-3.1-8b-instruct-fp8`. Workers Free includes 10,000 Neurons/day, reset at 00:00 UTC, and rejects further calls after that allowance. Never upgrade or enable paid fallback without new user authorization. If the account plan changes, disable `AI_FREE_TIER_CONFIRMED` and review protection first: the flag records verification and does not query the plan per request. Workers Free was confirmed in the account dashboard on 2026-10-18.

Official sources: [model](https://developers.cloudflare.com/workers-ai/models/llama-3.1-8b-instruct-fp8/), [pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), [Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/#workers-ai), [errors](https://developers.cloudflare.com/workers-ai/platform/errors/).

## Privacy and usage

Chat stays in page memory; reload or Clear discards it. The same-origin endpoint resolves subjects from up to five recent user questions. Workers AI receives the current redacted question, canonical subjects, relevant design or assessment context and bounded references. It receives no prior chat transcript. Account email, authentication tokens and individual questionnaire answers are not collected for this request. Common email/credential patterns in typed messages are redacted; this is not a general personal-data detector, so the UI asks users not to include personal details. The endpoint does not log or store conversations.

Prompts are capped at 12,000 UTF-8 bytes and questions at 1,500 characters. The server extracts bounded project preferences from the current and five recent questions. Clear the conversation to reset. Instructions support conditional recommendations. Reference amounts and differences come from the shared catalogue. The model may explain budget trade-offs but must not generate monetary amounts, percentages, numeric sustainability ratings or promised savings. Output checks are heuristic and cannot establish factual correctness.

Isolated D1 tables `advisor_cf_usage` and `advisor_cf_state` store only salted visitor hashes, request IDs, timestamps and cooldown time. Existing feedback tables are untouched. Atomic reservations cap AI calls at 6/minute and 30/rolling 24 hours per visitor, and 100/UTC day across the site. These abuse caps are not estimates of Neuron consumption. Rows older than two days are removed on subsequent AI requests.

Daily quota error 3036 triggers cooldown until UTC midnight; temporary capacity/rate failures trigger 30 seconds. Missing trusted client IP/storage, invalid output, errors and timeouts return catalogue guidance. The next eligible question tries AI again. There are no automatic inference retries. Network retries reuse a request ID. The 20-second response timeout cannot cancel a provider invocation already in flight; its reservation remains consumed.

## Files and checks

- `agent-bridge.js`: UI, context, transport and answer provenance.
- `functions/api/advisor.js`: request validation and readiness.
- `functions/_advisor/workers-ai.mjs`: bounded prompts, AI binding, limits and fallback.
- `functions/_advisor/core.mjs`: catalogue guidance.
- `functions/_advisor/recognition.mjs`: aliases and intent recognition for 62 materials in 13 systems; bounded keyword matching.

Run `node --test work/advisor.test.mjs work/recognition.test.mjs work/workers-ai.test.mjs` and `node work/check-catalog.mjs`. All 25 tests passed on 2026-10-19, covering 3,782 ordered material pairs, EN/FR follow-up prompts, binding prerequisites, successful mocked inference, storage failure, duplicate IDs, limits, cooldown/recovery, timeout and fallback. Provider tests use mocks; production requires separate live verification.

Local catalogue preview: `node work/advisor-preview.mjs` on port 4173. `work/test-advisor.cjs` checks that preview's UI. Advisor verification must not submit real feedback or send emails.

The user authorized this publishing assistant to configure free AI, upload to GitHub and verify the live website. Save releases with normal commits; preserve previous versions and avoid force pushes.

## Short answers and source grounding — 2026-10-19

Simple responses target 90 words with a 100-word cap. Complex responses allow up to 180 words. Generation uses 320 tokens by default or 512 for whole-home, upgrade and larger comparisons. Quotas and automatic retry policy are unchanged. The public check field distinguishes bounded validation outcomes without exposing rejected model content.

Website material records remain the main evidence. Relevant window questions can additionally use one reviewed US Department of Energy excerpt from `functions/_advisor/supplements.mjs`, with a separate external-source link. This is a curated reference, not live web search. No search API or paid service is added.

Each factual sentence is instructed to cite a supplied reference ID. Missing or unknown source IDs cause catalogue fallback. Source names and external URLs are constructed by the server, not generated by the model. Unsupported questions can return a brief insufficient-evidence answer. Valid IDs do not prove that every claim follows from its source: this is a grounding safeguard, not a guarantee against hallucinations. Source snapshots must be reviewed when changed or extended.

## Conversation repair — 2026-10-27

Previously, two old user questions were concatenated before the current question for retrieval, and sent as competing user turns. A reproduced windows → low-VOC paint query still returned mostly window facts. `conversation.mjs` now resolves explicit new subjects from the current question alone; only anaphoric follow-ups inherit canonical material/category names from recent user questions. Old questions and assistant claims are not sent to the model. Retrieval is restricted to the resolved subjects, and the single model user message clearly identifies the current question. Catalogue fallback uses the same follow-up subjects. Unknown new questions do not inherit stale subjects.

34 tests pass, including 156 cross-category switches, same-category changes, multi-step EN/FR/Chinese follow-ups, comparisons with a previous material, unrelated topics, source isolation, fallback, existing quotas and failure recovery. Run `node --test work/advisor.test.mjs work/recognition.test.mjs work/workers-ai.test.mjs work/conversation.test.mjs`.

Live testing also exposed unrecognized English plurals (copper pipes) and unsupported product recommendations. Added plural material aliases, explicit no-brand/no-extrapolation instructions, and rejection of unsupported multiword names/acronyms and absolute zero-VOC claims. Evidence-poor answers may be shorter than five sentences rather than padded with invented claims. These targeted guards do not guarantee factual entailment.
