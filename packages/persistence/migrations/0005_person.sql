CREATE TABLE person (
    id TEXT NOT NULL CHECK (length(trim(id)) > 0 AND instr(id, char(0)) = 0),
    campaign_id TEXT NOT NULL CHECK (length(trim(campaign_id)) > 0 AND instr(campaign_id, char(0)) = 0),
    country_id TEXT NOT NULL CHECK (length(trim(country_id)) > 0 AND instr(country_id, char(0)) = 0),
    citizenship_country_id TEXT NOT NULL CHECK (length(trim(citizenship_country_id)) > 0 AND instr(citizenship_country_id, char(0)) = 0),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0 AND instr(name, char(0)) = 0),
    rank_id TEXT NOT NULL CHECK (length(trim(rank_id)) > 0 AND instr(rank_id, char(0)) = 0),
    birth_day INTEGER NOT NULL CHECK (birth_day BETWEEN -100000000 AND 100000000),
    career_track TEXT NOT NULL CHECK (career_track IN ('enlisted','officer')),
    training_stage TEXT NOT NULL CHECK (training_stage IN ('recruit','qualified')),
    status TEXT NOT NULL CHECK (status IN ('available','wounded','recovering','retired','discharged','killed')),
    wound_severity TEXT CHECK (wound_severity IN ('minor','major','severe')),
    marksmanship INTEGER NOT NULL CHECK (marksmanship BETWEEN 0 AND 100),
    fieldcraft INTEGER NOT NULL CHECK (fieldcraft BETWEEN 0 AND 100),
    fitness INTEGER NOT NULL CHECK (fitness BETWEEN 0 AND 100),
    discipline INTEGER NOT NULL CHECK (discipline BETWEEN 0 AND 100),
    technical INTEGER NOT NULL CHECK (technical BETWEEN 0 AND 100),
    leadership INTEGER NOT NULL CHECK (leadership BETWEEN 0 AND 100),
    experience INTEGER NOT NULL CHECK (experience BETWEEN 0 AND 9007199254740991),
    joined_at INTEGER NOT NULL CHECK (joined_at BETWEEN -144000000000 AND 144000000000),
    created_at INTEGER NOT NULL CHECK (created_at BETWEEN -144000000000 AND 144000000000),
    updated_at INTEGER NOT NULL CHECK (updated_at BETWEEN -144000000000 AND 144000000000),
    PRIMARY KEY (id),
    FOREIGN KEY (campaign_id, country_id) REFERENCES country(campaign_id, id) ON DELETE RESTRICT,
    FOREIGN KEY (campaign_id, citizenship_country_id) REFERENCES country(campaign_id, id) ON DELETE RESTRICT,
    CHECK (birth_day * 1440 <= joined_at AND joined_at <= created_at AND created_at <= updated_at),
    CHECK ((status IN ('wounded','recovering') AND wound_severity IS NOT NULL) OR (status NOT IN ('wounded','recovering') AND wound_severity IS NULL))
) STRICT;
CREATE INDEX person_campaign ON person(campaign_id);
CREATE TRIGGER person_identity_immutable BEFORE UPDATE OF id, campaign_id, birth_day ON person
WHEN NEW.id != OLD.id OR NEW.campaign_id != OLD.campaign_id OR NEW.birth_day != OLD.birth_day
BEGIN SELECT RAISE(ABORT, 'Person identity, campaign and birth date are immutable'); END;
CREATE TRIGGER person_preserve_career BEFORE DELETE ON person
BEGIN SELECT RAISE(ABORT, 'Personnel records must be retained'); END;
