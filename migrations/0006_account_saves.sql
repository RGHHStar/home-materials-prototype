-- Additive, safe to rerun. Supabase owns identities. No client-supplied owner or score.
CREATE TABLE IF NOT EXISTS home_designs (
  user_id TEXT PRIMARY KEY NOT NULL,
  version INTEGER NOT NULL CHECK(version > 0),
  schema_version INTEGER NOT NULL,
  selections TEXT NOT NULL CHECK(json_valid(selections)),
  saved_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS home_assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  schema_version INTEGER NOT NULL,
  answers TEXT NOT NULL CHECK(json_valid(answers)),
  saved_at TEXT NOT NULL,
  UNIQUE(user_id, schema_version, answers)
);
CREATE INDEX IF NOT EXISTS assessment_history ON home_assessments(user_id, id DESC);
