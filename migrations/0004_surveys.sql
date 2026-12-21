-- Additive Cloudflare D1 schema. Apply to local first; production is a separate deployment.
CREATE TABLE IF NOT EXISTS surveys (
 id TEXT PRIMARY KEY,
 draft TEXT NOT NULL,
 published TEXT,
 active INTEGER NOT NULL DEFAULT 0 CHECK(active IN (0,1)),
 version INTEGER NOT NULL DEFAULT 1,
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 published_at INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS surveys_one_active ON surveys(active) WHERE active=1;
CREATE TABLE IF NOT EXISTS survey_responses (
 id TEXT PRIMARY KEY,
 survey_id TEXT NOT NULL REFERENCES surveys(id),
 visitor_id TEXT NOT NULL,
 answers TEXT NOT NULL,
 locale TEXT NOT NULL,
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 UNIQUE(survey_id, visitor_id)
);
CREATE INDEX IF NOT EXISTS survey_responses_recent ON survey_responses(survey_id, created_at DESC);
CREATE TABLE IF NOT EXISTS survey_rate_limits (
 key TEXT PRIMARY KEY,
 hits INTEGER NOT NULL,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS survey_rate_limits_expiry ON survey_rate_limits(expires_at);
