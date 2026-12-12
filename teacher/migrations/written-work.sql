-- Requires the classroom enrollment schema, published packs and lv_assignment_response.
CREATE TABLE IF NOT EXISTS lv_work_draft (
  student_id uuid REFERENCES student_accounts(id) ON DELETE CASCADE,
  pack_id uuid REFERENCES teacher_course_packs(id) ON DELETE CASCADE,
  assignment_id text,
  edition text NOT NULL,
  body text NOT NULL CHECK (length(body)<=10000),
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(student_id,pack_id,assignment_id)
);

-- One row per grade or feedback change. The course owner is recorded separately
-- from the authenticated account, which the original review action checks.
CREATE TABLE IF NOT EXISTS lv_work_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id uuid NOT NULL,
  pack_id uuid NOT NULL,
  assignment_id text NOT NULL,
  owner_id text NOT NULL,
  points integer NOT NULL,
  score integer NOT NULL,
  feedback text,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY(student_id,pack_id,assignment_id)
    REFERENCES lv_assignment_response(student_id,pack_id,assignment_id) ON DELETE CASCADE
);

CREATE OR REPLACE FUNCTION lv_log_assignment_grade() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE owner_key text; maximum integer;
BEGIN
  IF NEW.score IS NULL THEN RETURN NEW; END IF;
  IF TG_OP='UPDATE' AND NEW.score IS NOT DISTINCT FROM OLD.score
     AND NEW.feedback IS NOT DISTINCT FROM OLD.feedback THEN RETURN NEW; END IF;
  SELECT p.teacher_user_id,coalesce((t->>'points')::int,100)
  INTO STRICT owner_key,maximum
  FROM teacher_course_packs p CROSS JOIN LATERAL jsonb_array_elements(p.payload->'assignments') t
  WHERE p.id=NEW.pack_id AND t->>'id'=NEW.assignment_id;
  IF NEW.score<0 OR NEW.score>maximum THEN RAISE EXCEPTION 'Score outside assigned range'; END IF;
  INSERT INTO lv_work_history(student_id,pack_id,assignment_id,owner_id,points,score,feedback)
    VALUES(NEW.student_id,NEW.pack_id,NEW.assignment_id,owner_key,maximum,NEW.score,NEW.feedback);
  RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER lv_assignment_grade_history
AFTER INSERT OR UPDATE OF score,feedback ON lv_assignment_response
FOR EACH ROW EXECUTE FUNCTION lv_log_assignment_grade();

CREATE OR REPLACE VIEW lv_student_work AS
SELECT a.student_id,p.id pack_id,t->>'id' assignment_id,
       encode(sha256(convert_to(t::text,'UTF8')),'hex') edition,
       t->>'dueDate' due_date, t->>'prompt' prompt, t->>'title' title, coalesce((t->>'points')::int,100) points
FROM lv_assigned_packs a JOIN teacher_course_packs p ON p.id=a.pack_id
CROSS JOIN LATERAL jsonb_array_elements(p.payload->'assignments') t
WHERE p.published AND p.payload->>'published'='true';

-- A single short transaction per write serializes saves from multiple tabs.
CREATE OR REPLACE FUNCTION lv_write_assignment(
  learner uuid, pack uuid, task text, expected_edition text,
  expected_revision integer, body_text text, submit_now boolean
) RETURNS integer LANGUAGE plpgsql AS $$
DECLARE current_edition text; draft_revision integer;
BEGIN
  IF length(body_text)>10000 OR (submit_now AND btrim(body_text)='') THEN RETURN 400; END IF;
  PERFORM 1 FROM student_accounts WHERE id=learner FOR UPDATE;
  PERFORM 1 FROM teacher_course_packs WHERE id=pack FOR SHARE;
  SELECT edition INTO current_edition FROM lv_student_work
    WHERE student_id=learner AND pack_id=pack AND assignment_id=task;
  IF NOT FOUND THEN RETURN 403; END IF;
  IF current_edition IS DISTINCT FROM expected_edition THEN RETURN 409; END IF;
  IF EXISTS(SELECT FROM lv_assignment_response WHERE student_id=learner
     AND pack_id=pack AND assignment_id=task) THEN RETURN 409; END IF;
  SELECT revision INTO draft_revision FROM lv_work_draft
    WHERE student_id=learner AND pack_id=pack AND assignment_id=task;
  IF coalesce(draft_revision,0) IS DISTINCT FROM expected_revision THEN RETURN 409; END IF;
  IF submit_now THEN
    INSERT INTO lv_assignment_response(student_id,pack_id,assignment_id,response)
      VALUES(learner,pack,task,body_text) ON CONFLICT DO NOTHING;
    IF NOT FOUND THEN RETURN 409; END IF;
    DELETE FROM lv_work_draft WHERE student_id=learner AND pack_id=pack AND assignment_id=task;
  ELSE
    INSERT INTO lv_work_draft(student_id,pack_id,assignment_id,edition,body)
    VALUES(learner,pack,task,current_edition,body_text)
    ON CONFLICT(student_id,pack_id,assignment_id) DO UPDATE SET
      body=excluded.body,edition=excluded.edition,updated_at=now(),revision=lv_work_draft.revision+1;
  END IF;
  RETURN 200;
END $$;
