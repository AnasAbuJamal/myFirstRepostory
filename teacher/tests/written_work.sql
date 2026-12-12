-- Isolated QA only. Discard all test records at the end.
DO $test$
DECLARE
  tag text:=replace(gen_random_uuid()::text,'-','');
  learner uuid; pack uuid; room uuid; enrolled uuid; fingerprint text;
BEGIN
 BEGIN
  INSERT INTO teacher_memberships(auth_user_id,role) VALUES(tag,'teacher');
  INSERT INTO student_accounts(student_code,display_name)
    VALUES(left(tag,14),'Writing QA') RETURNING id INTO learner;
  INSERT INTO classrooms(teacher_user_id,title,subject,room_code)
    VALUES(tag,'Writing QA','English','N203') RETURNING id INTO room;
  INSERT INTO class_enrollments(classroom_id,student_code,display_name)
    VALUES(room,left(tag,14),'Writing QA') RETURNING id INTO enrolled;
  INSERT INTO student_enrollment_links(student_id,enrollment_id) VALUES(learner,enrolled);
  INSERT INTO teacher_course_packs(teacher_user_id,title,course_code,share_code,published,payload)
    VALUES(tag,'Workshop','W'||upper(left(tag,10)),upper(left(tag,15)),true,
    '{"published":true,"assignments":[{"id":"essay","points":10,"title":"Reflection","prompt":"Describe the evidence."}]}')
    RETURNING id INTO pack;
  INSERT INTO classroom_course_packs(classroom_id,pack_id) VALUES(room,pack);
  SELECT edition INTO STRICT fingerprint FROM lv_student_work WHERE pack_id=pack AND student_id=learner;
  IF lv_write_assignment(learner,pack,'essay',fingerprint,0,'First',false)<>200 THEN RAISE EXCEPTION 'Save failed'; END IF;
  IF EXISTS(SELECT FROM lv_assignment_response WHERE pack_id=pack) THEN RAISE EXCEPTION 'Draft disclosed'; END IF;
  UPDATE teacher_course_packs SET published=false WHERE id=pack;
  IF lv_write_assignment(learner,pack,'essay',fingerprint,1,'Final',true)<>403 THEN RAISE EXCEPTION 'Unpublished accepted'; END IF;
  UPDATE teacher_course_packs SET published=true WHERE id=pack;
  IF lv_write_assignment(learner,pack,'essay',fingerprint,1,'Final',true)<>200 THEN RAISE EXCEPTION 'Submit failed'; END IF;
  IF EXISTS(SELECT FROM lv_work_draft WHERE pack_id=pack) THEN RAISE EXCEPTION 'Draft retained'; END IF;
  BEGIN
    UPDATE lv_assignment_response SET score=11 WHERE pack_id=pack;
    RAISE EXCEPTION 'Unbounded grade';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM<>'Score outside assigned range' THEN RAISE; END IF;
  END;
  UPDATE lv_assignment_response SET score=0,feedback='Revise' WHERE pack_id=pack;
  UPDATE lv_assignment_response SET score=0,feedback='Revise' WHERE pack_id=pack;
  UPDATE lv_assignment_response SET score=8,feedback='Reviewed' WHERE pack_id=pack;
  IF (SELECT count(*) FROM lv_work_history WHERE pack_id=pack AND owner_id=tag)<>2 THEN RAISE EXCEPTION 'History mismatch'; END IF;
  RAISE SQLSTATE 'LV001' USING MESSAGE='Discard fixtures';
 EXCEPTION WHEN SQLSTATE 'LV001' THEN NULL;
 END;
 IF EXISTS(SELECT FROM teacher_memberships WHERE auth_user_id=tag) THEN RAISE EXCEPTION 'Test remained'; END IF;
END $test$;
