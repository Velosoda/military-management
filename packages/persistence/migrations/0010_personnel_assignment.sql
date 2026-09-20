CREATE UNIQUE INDEX billet_campaign_identity ON formation_billet(campaign_id, id);
-- Reorganization needs an explicit future operation, not editing occupied definitions.
CREATE TRIGGER billet_definition_immutable BEFORE UPDATE ON formation_billet
BEGIN SELECT RAISE(ABORT, 'Billet definitions are immutable'); END;
CREATE TABLE personnel_assignment (
 person_id TEXT PRIMARY KEY NOT NULL, campaign_id TEXT NOT NULL, billet_id TEXT NOT NULL UNIQUE,
 FOREIGN KEY(campaign_id, person_id) REFERENCES person(campaign_id, id) ON DELETE RESTRICT,
 FOREIGN KEY(campaign_id, billet_id) REFERENCES formation_billet(campaign_id, id) ON DELETE RESTRICT
) STRICT;
CREATE TABLE personnel_assignment_history (
 sequence INTEGER PRIMARY KEY, campaign_id TEXT NOT NULL, person_id TEXT NOT NULL,
 previous_billet_id TEXT, billet_id TEXT, occurred_at INTEGER NOT NULL,
 reason TEXT NOT NULL CHECK(length(trim(reason)) > 0),
 FOREIGN KEY(campaign_id, person_id) REFERENCES person(campaign_id, id) ON DELETE RESTRICT,
 FOREIGN KEY(campaign_id, previous_billet_id) REFERENCES formation_billet(campaign_id, id) ON DELETE RESTRICT,
 FOREIGN KEY(campaign_id, billet_id) REFERENCES formation_billet(campaign_id, id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX assignment_history_person ON personnel_assignment_history(campaign_id, person_id, sequence);
CREATE TRIGGER assignment_history_immutable BEFORE UPDATE ON personnel_assignment_history
BEGIN SELECT RAISE(ABORT, 'Assignment history is immutable'); END;
CREATE TRIGGER assignment_history_retained BEFORE DELETE ON personnel_assignment_history
BEGIN SELECT RAISE(ABORT, 'Assignment history is retained'); END;
CREATE TRIGGER assignment_validate BEFORE INSERT ON personnel_assignment
WHEN NOT EXISTS (
 SELECT 1 FROM person p JOIN military_service s ON s.person_id=p.id AND s.campaign_id=p.campaign_id
 JOIN formation_billet b ON b.id=NEW.billet_id AND b.campaign_id=p.campaign_id
 JOIN formation f ON f.id=b.formation_id AND f.country_id=s.country_id
 WHERE p.id=NEW.person_id AND p.campaign_id=NEW.campaign_id AND p.health_status='healthy' AND s.separation_reason IS NULL
)
BEGIN SELECT RAISE(ABORT, 'Assignment requires available same-country personnel'); END;
CREATE TRIGGER assignment_no_update BEFORE UPDATE ON personnel_assignment
BEGIN SELECT RAISE(ABORT, 'Transfer assignments through release and assignment'); END;
CREATE TRIGGER assignment_health BEFORE UPDATE OF health_status ON person
WHEN NEW.health_status!='healthy' AND EXISTS(SELECT 1 FROM personnel_assignment WHERE person_id=NEW.id)
BEGIN SELECT RAISE(ABORT, 'Release assignment before making person unavailable'); END;
CREATE TRIGGER assignment_service BEFORE UPDATE OF country_id, separation_reason, career_track, rank_id ON military_service
WHEN EXISTS(SELECT 1 FROM personnel_assignment WHERE person_id=NEW.person_id)
 AND (NEW.country_id!=OLD.country_id OR NEW.separation_reason IS NOT OLD.separation_reason
 OR NEW.career_track!=OLD.career_track OR NEW.rank_id!=OLD.rank_id)
BEGIN SELECT RAISE(ABORT, 'Release assignment before changing service eligibility'); END;
CREATE TRIGGER assignment_leader_insert AFTER INSERT ON personnel_assignment
BEGIN
 UPDATE formation SET leader_id=NEW.person_id WHERE id IN (
 SELECT formation_id FROM formation_billet WHERE id=NEW.billet_id AND json_extract(specification,'$.role') IN
 ('team_leader','squad_leader','platoon_leader','company_commander','battalion_commander'));
END;
CREATE TRIGGER assignment_leader_delete AFTER DELETE ON personnel_assignment
BEGIN
 UPDATE formation SET leader_id=NULL WHERE leader_id=OLD.person_id AND id IN
 (SELECT formation_id FROM formation_billet WHERE id=OLD.billet_id);
END;
CREATE TRIGGER assigned_formation_leader BEFORE UPDATE OF leader_id ON formation
WHEN EXISTS(SELECT 1 FROM formation_template_snapshot WHERE formation_id=NEW.id)
 AND NEW.leader_id IS NOT (SELECT a.person_id FROM personnel_assignment a JOIN formation_billet b ON b.id=a.billet_id
 WHERE b.formation_id=NEW.id AND json_extract(b.specification,'$.role') IN
 ('team_leader','squad_leader','platoon_leader','company_commander','battalion_commander') LIMIT 1)
BEGIN SELECT RAISE(ABORT, 'Templated leadership derives from command billet assignment'); END;
