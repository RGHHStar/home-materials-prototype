-- Additive, safe to rerun. Remembers which accounts have already been shown a survey,
-- so it does not open again on their other devices.
CREATE TABLE IF NOT EXISTS survey_seen (
  survey_id TEXT NOT NULL REFERENCES surveys(id),
  user_id TEXT NOT NULL,
  seen_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY(survey_id, user_id)
);
CREATE INDEX IF NOT EXISTS survey_seen_user ON survey_seen(user_id);
