-- Unknown historical dates remain NULL; never infer death from updated_at.
ALTER TABLE person ADD COLUMN death_at INTEGER
CHECK (death_at IS NULL OR (status = 'killed' AND death_at >= joined_at AND death_at <= updated_at));
