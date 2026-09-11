CREATE TABLE campaign (
    slot INTEGER NOT NULL PRIMARY KEY CHECK (slot = 1),
    id TEXT NOT NULL UNIQUE CHECK (length(trim(id)) > 0 AND instr(id, char(0)) = 0),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0 AND instr(name, char(0)) = 0),
    root_seed TEXT NOT NULL CHECK (
        length(root_seed) BETWEEN 1 AND 20
        AND instr(root_seed, char(0)) = 0
        AND root_seed NOT GLOB '*[^0-9]*'
        AND (root_seed = '0' OR substr(root_seed, 1, 1) != '0')
        AND (length(root_seed) < 20 OR root_seed <= '18446744073709551615')
    ),
    game_time_minutes INTEGER NOT NULL CHECK (game_time_minutes BETWEEN -144000000000 AND 144000000000),
    schema_version INTEGER NOT NULL CHECK (schema_version BETWEEN 1 AND 4294967295),
    simulation_version TEXT NOT NULL CHECK (length(trim(simulation_version)) > 0 AND instr(simulation_version, char(0)) = 0),
    status TEXT NOT NULL CHECK (status = 'active')
) STRICT;

CREATE TRIGGER campaign_identity_immutable
BEFORE UPDATE OF id, root_seed ON campaign
WHEN NEW.id != OLD.id OR NEW.root_seed != OLD.root_seed
BEGIN
    SELECT RAISE(ABORT, 'Campaign identity and root seed are immutable');
END;
