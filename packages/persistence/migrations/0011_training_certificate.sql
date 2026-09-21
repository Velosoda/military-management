-- Earned evidence is distinct from future enrollment and progress records.
CREATE TABLE training_certificate (
 id TEXT PRIMARY KEY NOT NULL CHECK(length(trim(id)) > 0 AND instr(id,char(0))=0),
 campaign_id TEXT NOT NULL,
 person_id TEXT NOT NULL,
 course_id TEXT NOT NULL CHECK(length(trim(course_id)) > 0 AND instr(course_id,char(0))=0),
 earned_at INTEGER NOT NULL,
 provenance TEXT NOT NULL CHECK(length(trim(provenance)) > 0 AND instr(provenance,char(0))=0),
 UNIQUE(campaign_id, person_id, course_id),
 FOREIGN KEY(campaign_id, person_id) REFERENCES person(campaign_id, id) ON DELETE RESTRICT
) STRICT;
CREATE TRIGGER certificate_valid_time BEFORE INSERT ON training_certificate
WHEN NOT EXISTS (
 SELECT 1 FROM person p JOIN campaign c ON c.id=p.campaign_id
 WHERE p.id=NEW.person_id AND p.campaign_id=NEW.campaign_id
 AND NEW.earned_at >= p.birth_day * 1440 AND NEW.earned_at <= c.game_time_minutes
)
BEGIN SELECT RAISE(ABORT, 'Certificate time must be within the person lifetime and current campaign time'); END;
CREATE TRIGGER certificate_no_update BEFORE UPDATE ON training_certificate
BEGIN SELECT RAISE(ABORT, 'Earned certificates are immutable'); END;
CREATE TRIGGER certificate_no_delete BEFORE DELETE ON training_certificate
BEGIN SELECT RAISE(ABORT, 'Earned certificates are retained'); END;
