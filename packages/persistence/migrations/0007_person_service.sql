-- Split identity/life data from optional military service without inventing health.
CREATE TABLE person_new (
    id TEXT NOT NULL CHECK (length(trim(id)) > 0 AND instr(id, char(0)) = 0),
    campaign_id TEXT NOT NULL CHECK (length(trim(campaign_id)) > 0 AND instr(campaign_id, char(0)) = 0),
    citizenship_country_id TEXT NOT NULL CHECK (length(trim(citizenship_country_id)) > 0 AND instr(citizenship_country_id, char(0)) = 0),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0 AND instr(name, char(0)) = 0),
    birth_day INTEGER NOT NULL CHECK (birth_day BETWEEN -100000000 AND 100000000),
    wound_severity TEXT CHECK (wound_severity IN ('minor','major','severe')),
    marksmanship INTEGER NOT NULL CHECK (marksmanship BETWEEN 0 AND 100),
    fieldcraft INTEGER NOT NULL CHECK (fieldcraft BETWEEN 0 AND 100),
    fitness INTEGER NOT NULL CHECK (fitness BETWEEN 0 AND 100),
    discipline INTEGER NOT NULL CHECK (discipline BETWEEN 0 AND 100),
    technical INTEGER NOT NULL CHECK (technical BETWEEN 0 AND 100),
    leadership INTEGER NOT NULL CHECK (leadership BETWEEN 0 AND 100),
    experience INTEGER NOT NULL CHECK (experience BETWEEN 0 AND 9007199254740991),
    created_at INTEGER NOT NULL CHECK (created_at BETWEEN -144000000000 AND 144000000000),
    updated_at INTEGER NOT NULL CHECK (updated_at BETWEEN -144000000000 AND 144000000000),
    health_status TEXT NOT NULL CHECK (health_status IN ('healthy','wounded','recovering','dead','unknown')),
    death_at INTEGER CHECK (death_at IS NULL OR (health_status = 'dead' AND death_at >= birth_day * 1440 AND death_at <= updated_at)),
    PRIMARY KEY (id),
    UNIQUE (campaign_id, id),
    FOREIGN KEY (campaign_id, citizenship_country_id) REFERENCES country(campaign_id, id) ON DELETE RESTRICT,
    CHECK (birth_day * 1440 <= created_at AND created_at <= updated_at),
    CHECK ((health_status IN ('wounded','recovering') AND wound_severity IS NOT NULL) OR (health_status NOT IN ('wounded','recovering') AND wound_severity IS NULL))
) STRICT;
INSERT INTO person_new (id, campaign_id, citizenship_country_id, name, birth_day, wound_severity, marksmanship, fieldcraft, fitness, discipline, technical, leadership, experience, created_at, updated_at, health_status, death_at) SELECT id, campaign_id, citizenship_country_id, name, birth_day, wound_severity, marksmanship, fieldcraft, fitness, discipline, technical, leadership, experience, created_at, updated_at, CASE status WHEN 'available' THEN 'healthy' WHEN 'killed' THEN 'dead' WHEN 'retired' THEN 'unknown' WHEN 'discharged' THEN 'unknown' ELSE status END, death_at FROM person;
CREATE TABLE military_service (
    person_id TEXT NOT NULL PRIMARY KEY,
    campaign_id TEXT NOT NULL,
    country_id TEXT NOT NULL CHECK (length(trim(country_id)) > 0 AND instr(country_id, char(0)) = 0),
    rank_id TEXT NOT NULL CHECK (length(trim(rank_id)) > 0 AND instr(rank_id, char(0)) = 0),
    career_track TEXT NOT NULL CHECK (career_track IN ('enlisted','officer')),
    training_stage TEXT NOT NULL CHECK (training_stage IN ('recruit','qualified')),
    joined_at INTEGER NOT NULL CHECK (joined_at BETWEEN -144000000000 AND 144000000000),
    separation_reason TEXT CHECK (separation_reason IN ('retired','discharged')),
    FOREIGN KEY (campaign_id, person_id) REFERENCES person_new(campaign_id, id) ON DELETE RESTRICT,
    FOREIGN KEY (campaign_id, country_id) REFERENCES country(campaign_id, id) ON DELETE RESTRICT
) STRICT;
INSERT INTO military_service SELECT id, campaign_id, country_id, rank_id, career_track, training_stage, joined_at,
    CASE WHEN status IN ('retired','discharged') THEN status ELSE NULL END FROM person;
DROP TABLE person;
ALTER TABLE person_new RENAME TO person;
CREATE INDEX person_campaign ON person(campaign_id);
CREATE INDEX military_service_country ON military_service(campaign_id, country_id);
CREATE TRIGGER person_identity_immutable BEFORE UPDATE OF id, campaign_id, birth_day ON person
WHEN NEW.id != OLD.id OR NEW.campaign_id != OLD.campaign_id OR NEW.birth_day != OLD.birth_day
BEGIN SELECT RAISE(ABORT, 'Person identity, campaign and birth date are immutable'); END;
CREATE TRIGGER person_preserve_career BEFORE DELETE ON person
BEGIN SELECT RAISE(ABORT, 'Person records must be retained'); END;
CREATE TRIGGER service_preserve_career BEFORE DELETE ON military_service
BEGIN SELECT RAISE(ABORT, 'Military service history must be retained'); END;
CREATE TRIGGER service_identity_immutable BEFORE UPDATE OF person_id, campaign_id ON military_service
WHEN NEW.person_id != OLD.person_id OR NEW.campaign_id != OLD.campaign_id
BEGIN SELECT RAISE(ABORT, 'Service identity and campaign are immutable'); END;
CREATE TRIGGER service_dates_insert BEFORE INSERT ON military_service
WHEN EXISTS (SELECT 1 FROM person WHERE id = NEW.person_id AND
    (NEW.joined_at < birth_day * 1440 OR NEW.joined_at > updated_at OR NEW.joined_at > death_at))
BEGIN SELECT RAISE(ABORT, 'Invalid service entry date'); END;
CREATE TRIGGER service_dates_update BEFORE UPDATE ON military_service
WHEN EXISTS (SELECT 1 FROM person WHERE id = NEW.person_id AND
    (NEW.joined_at < birth_day * 1440 OR NEW.joined_at > updated_at OR NEW.joined_at > death_at))
BEGIN SELECT RAISE(ABORT, 'Invalid service entry date'); END;
CREATE TRIGGER person_service_dates BEFORE UPDATE OF updated_at, death_at ON person
WHEN EXISTS (SELECT 1 FROM military_service WHERE person_id = NEW.id AND
    (joined_at > NEW.updated_at OR joined_at > NEW.death_at))
BEGIN SELECT RAISE(ABORT, 'Person dates conflict with retained service'); END;
CREATE VIEW person_search AS SELECT p.*, s.country_id, s.rank_id, s.career_track, s.training_stage, s.joined_at, s.separation_reason,
    CASE WHEN p.health_status = 'dead' THEN 'killed' WHEN s.separation_reason IS NOT NULL THEN s.separation_reason
         WHEN p.health_status = 'healthy' THEN 'available' ELSE p.health_status END AS status,
    CASE WHEN s.person_id IS NULL THEN 'none' WHEN s.separation_reason IS NOT NULL OR p.health_status = 'dead' THEN 'former' ELSE 'current' END AS service_state
FROM person p LEFT JOIN military_service s ON s.person_id = p.id AND s.campaign_id = p.campaign_id;
