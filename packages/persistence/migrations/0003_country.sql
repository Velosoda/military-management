CREATE TABLE country (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(trim(id)) > 0 AND instr(id, char(0)) = 0),
    campaign_id TEXT NOT NULL REFERENCES campaign(id) ON DELETE RESTRICT,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0 AND instr(name, char(0)) = 0),
    controller TEXT NOT NULL CHECK (controller IN ('player', 'ai')),
    government_id TEXT CHECK (government_id IS NULL),
    procurement_balance_minor INTEGER NOT NULL,
    UNIQUE (campaign_id, id)
) STRICT;

CREATE UNIQUE INDEX country_one_player ON country(campaign_id) WHERE controller = 'player';

CREATE TRIGGER country_identity_immutable
BEFORE UPDATE OF id, campaign_id ON country
WHEN NEW.id != OLD.id OR NEW.campaign_id != OLD.campaign_id
BEGIN
    SELECT RAISE(ABORT, 'Country identity and campaign ownership are immutable');
END;
