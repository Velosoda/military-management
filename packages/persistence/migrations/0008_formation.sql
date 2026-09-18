CREATE TABLE formation (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(trim(id)) > 0 AND instr(id, char(0)) = 0),
    campaign_id TEXT NOT NULL,
    country_id TEXT NOT NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0 AND instr(name, char(0)) = 0),
    kind TEXT NOT NULL CHECK (kind IN ('squad', 'platoon', 'company', 'battalion')),
    purpose TEXT NOT NULL CHECK (purpose IN ('training', 'operational')),
    parent_id TEXT,
    leader_id TEXT,
    location_cell_id TEXT CHECK (location_cell_id IS NULL),
    target_personnel INTEGER CHECK (target_personnel BETWEEN 0 AND 4294967295),
    target_children INTEGER NOT NULL CHECK (target_children BETWEEN 0 AND 4294967295),
    CHECK (kind != 'squad' OR target_children = 0),
    CHECK (parent_id IS NULL OR parent_id != id),
    UNIQUE (campaign_id, id),
    FOREIGN KEY (campaign_id, country_id) REFERENCES country(campaign_id, id) ON DELETE RESTRICT,
    FOREIGN KEY (campaign_id, parent_id) REFERENCES formation(campaign_id, id) ON DELETE RESTRICT,
    FOREIGN KEY (campaign_id, leader_id) REFERENCES person(campaign_id, id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX formation_country ON formation(campaign_id, country_id, id);
CREATE INDEX formation_parent ON formation(campaign_id, parent_id);
CREATE INDEX formation_leader ON formation(campaign_id, leader_id);

-- Shared predicate for both insert and update checks, including changes to a parent.
CREATE VIEW invalid_formation_parent AS
SELECT child.id, child.parent_id FROM formation child JOIN formation parent ON parent.id = child.parent_id
WHERE child.campaign_id != parent.campaign_id OR child.country_id != parent.country_id
    OR child.purpose != parent.purpose
    OR NOT ((child.kind = 'squad' AND parent.kind = 'platoon')
        OR (child.kind = 'platoon' AND parent.kind = 'company')
        OR (child.kind = 'company' AND parent.kind = 'battalion'));

CREATE TRIGGER formation_parent_insert AFTER INSERT ON formation
WHEN EXISTS (SELECT 1 FROM invalid_formation_parent WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'Invalid formation parent hierarchy or scope'); END;
CREATE TRIGGER formation_parent_update AFTER UPDATE OF parent_id, kind, purpose ON formation
WHEN EXISTS (SELECT 1 FROM invalid_formation_parent WHERE id = NEW.id OR parent_id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'Invalid formation parent hierarchy or scope'); END;
CREATE TRIGGER formation_identity_fixed BEFORE UPDATE OF id, campaign_id, country_id ON formation
WHEN NEW.id != OLD.id OR NEW.campaign_id != OLD.campaign_id OR NEW.country_id != OLD.country_id
BEGIN SELECT RAISE(ABORT, 'Formation identity and ownership are immutable'); END;

CREATE VIEW invalid_formation_leader AS
SELECT f.id, f.campaign_id, f.leader_id FROM formation f
LEFT JOIN person p ON p.campaign_id = f.campaign_id AND p.id = f.leader_id
LEFT JOIN military_service s ON s.campaign_id = p.campaign_id AND s.person_id = p.id
WHERE f.leader_id IS NOT NULL AND
    (p.id IS NULL OR s.person_id IS NULL OR s.country_id != f.country_id
    OR p.health_status != 'healthy' OR s.separation_reason IS NOT NULL);

CREATE TRIGGER formation_leader_insert AFTER INSERT ON formation
WHEN EXISTS (SELECT 1 FROM invalid_formation_leader WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'Formation leader must be available and serving the same country'); END;
CREATE TRIGGER formation_leader_update AFTER UPDATE OF leader_id ON formation
WHEN EXISTS (SELECT 1 FROM invalid_formation_leader WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'Formation leader must be available and serving the same country'); END;
CREATE TRIGGER formation_leader_health AFTER UPDATE OF health_status ON person
WHEN EXISTS (SELECT 1 FROM invalid_formation_leader WHERE campaign_id = NEW.campaign_id AND leader_id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'Clear formation leadership before making a person unavailable'); END;
CREATE TRIGGER formation_leader_service AFTER UPDATE OF country_id, separation_reason ON military_service
WHEN EXISTS (SELECT 1 FROM invalid_formation_leader WHERE campaign_id = NEW.campaign_id AND leader_id = NEW.person_id)
BEGIN SELECT RAISE(ABORT, 'Clear formation leadership before changing service'); END;
