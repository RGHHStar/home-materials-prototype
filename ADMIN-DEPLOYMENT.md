# Admin deployment

The server verifies confirmed email and pinned identity in functions/_admin/core.mjs. Login and outgoing mail use separate settings.

The production administrator entry point is `/admin/`. Public assets are in `admin/` and protected APIs are in `functions/api/admin/`.

Cloudflare Pages production settings:
- Existing `FEEDBACK_DB` binding: `everdwell-feedback`.
- Encrypted `SUPABASE_SECRET_KEY`: server-only user directory access.
- `ADMIN_WRITES_ENABLED=true`: enable version-checked feedback status updates.
- Apply `migrations/0002_admin_state.sql` before enabling status updates.

Supabase allows the exact callback `https://home-materials-prototype.pages.dev/admin/`. Keep the original public-site URL configuration as well.

Maintain admin/ and functions/ directly in this repository. The sibling directory is an archive. See LOCAL.md for local checks and the required change to the Pages output directory before release.

Mail integration uses Gmail SMTP over TLS on port 465, with `GMAIL_APP_PASSWORD` stored as a Cloudflare Production Secret. Sender is fixed to everdwellsupport@gmail.com. Apply `migrations/0003_feedback_mail.sql` before deployment.

New feedback queues a single English/French acknowledgement containing a do-not-reply notice. It never marks feedback handled. Manual replies preserve the entered text and mark feedback handled only when Gmail accepts the message. Acceptance is not delivery confirmation. Records live in D1, not browser storage. Explicit retries are allowed only for pending/failed jobs (at most three attempts); uncertain outcomes must be checked in Gmail Sent before any further action. Older feedback is not bulk-emailed. Manually changing a status does not send an email.
