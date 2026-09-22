-- Optional creation provenance; existing saves are not retroactively scenarios.
CREATE TABLE scenario_origin (
 campaign_id TEXT PRIMARY KEY NOT NULL REFERENCES campaign(id) ON DELETE RESTRICT,
 scenario_id TEXT NOT NULL CHECK(length(trim(scenario_id)) > 0),
 definition_version INTEGER NOT NULL CHECK(definition_version > 0),
 seed TEXT NOT NULL,
 configuration TEXT NOT NULL CHECK(json_valid(configuration)),
 capabilities TEXT NOT NULL CHECK(json_valid(capabilities))
) STRICT;
CREATE TRIGGER scenario_origin_no_update BEFORE UPDATE ON scenario_origin
BEGIN SELECT RAISE(ABORT, 'Scenario origin is immutable'); END;
CREATE TRIGGER scenario_origin_no_delete BEFORE DELETE ON scenario_origin
BEGIN SELECT RAISE(ABORT, 'Scenario origin is retained'); END;
