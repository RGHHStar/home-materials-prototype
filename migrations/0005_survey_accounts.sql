-- Run once after 0004. Historical anonymous rows keep NULL identity.
ALTER TABLE survey_responses ADD COLUMN user_id TEXT;
ALTER TABLE survey_responses ADD COLUMN respondent_email TEXT;
CREATE UNIQUE INDEX survey_one_response_per_account
 ON survey_responses(survey_id,user_id) WHERE user_id IS NOT NULL;
-- Fail closed if an old anonymous writer is still serving requests.
CREATE TRIGGER survey_account_required BEFORE INSERT ON survey_responses
WHEN coalesce(length(NEW.user_id),0)=0 OR coalesce(length(NEW.respondent_email),0)=0
BEGIN
 SELECT RAISE(ABORT,'survey_account_required');
END;
CREATE TRIGGER survey_response_final BEFORE UPDATE ON survey_responses
BEGIN
 SELECT RAISE(ABORT,'survey_response_final');
END;
