-- Run on the classroom QA database. All fixture writes are rolled back.
DO $qa$
DECLARE
  tag text := upper(left(replace(gen_random_uuid()::text,'-',''),15));
  operator_id text := 'qa-'||tag;
  classroom uuid; pack uuid; enrolled uuid; outsider uuid; roster uuid;
  receipt record;
BEGIN
  BEGIN
    INSERT INTO teacher_memberships(auth_user_id,role) VALUES(operator_id,'teacher');
    INSERT INTO classrooms(teacher_user_id,title,room_code,subject)
      VALUES(operator_id,'Practice classroom','N203','History') RETURNING id INTO classroom;
    INSERT INTO student_accounts(student_code,display_name,personal_balance)
      VALUES('S'||tag,'Enrolled learner',0) RETURNING id INTO enrolled;
    INSERT INTO student_accounts(student_code,display_name,personal_balance)
      VALUES('O'||tag,'Outside learner',0) RETURNING id INTO outsider;
    INSERT INTO class_enrollments(classroom_id,student_code,display_name)
      VALUES(classroom,'S'||tag,'Enrolled learner') RETURNING id INTO roster;
    INSERT INTO student_enrollment_links(student_id,enrollment_id) VALUES(enrolled,roster);
    INSERT INTO teacher_course_packs(teacher_user_id,course_code,share_code,title,published,payload)
      VALUES(operator_id,'C'||tag,tag,'Practice chapter',false,
      '{"published":true,"modules":[{"id":"intro","lesson":{"room":"N203"},"practice":[{"question":"Practice"}]}]}') RETURNING id INTO pack;
    INSERT INTO classroom_course_packs(classroom_id,pack_id) VALUES(classroom,pack);
    IF EXISTS(SELECT FROM lv_finish_lesson(enrolled,pack,'intro',true)) THEN RAISE EXCEPTION 'Draft visible'; END IF;
    UPDATE teacher_course_packs SET published=true WHERE id=pack;
    IF EXISTS(SELECT FROM lv_finish_lesson(outsider,pack,'intro',true)) THEN RAISE EXCEPTION 'Outsider admitted'; END IF;
    IF EXISTS(SELECT FROM lv_finish_lesson(enrolled,pack,'missing',true)) THEN RAISE EXCEPTION 'Unknown chapter accepted'; END IF;
    SELECT * INTO STRICT receipt FROM lv_finish_lesson(enrolled,pack,'intro',true);
    IF receipt.awarded IS DISTINCT FROM 5 OR receipt.balance IS DISTINCT FROM 5 THEN RAISE EXCEPTION 'First reward mismatch'; END IF;
    SELECT * INTO STRICT receipt FROM lv_finish_lesson(enrolled,pack,'intro',true);
    IF receipt.awarded IS DISTINCT FROM 0 OR receipt.balance IS DISTINCT FROM 5 THEN RAISE EXCEPTION 'Replay mismatch'; END IF;
    IF (SELECT count(*) FROM student_economy_ledger WHERE student_id=enrolled)<>1 THEN RAISE EXCEPTION 'Ledger mismatch'; END IF;
    IF (SELECT count(*) FROM lv_all_lesson_completion WHERE student_id=enrolled AND pack_id=pack AND chapter_id='intro')<>1 THEN RAISE EXCEPTION 'Completion mismatch'; END IF;
    DELETE FROM classroom_course_packs WHERE classroom_id=classroom AND pack_id=pack;
    IF EXISTS(SELECT FROM lv_finish_lesson(enrolled,pack,'intro',true)) THEN RAISE EXCEPTION 'Removed assignment accepted'; END IF;
    RAISE SQLSTATE 'LV001' USING MESSAGE='Discard test fixtures';
  EXCEPTION WHEN SQLSTATE 'LV001' THEN NULL;
  END;
  IF EXISTS(SELECT FROM teacher_memberships WHERE auth_user_id=operator_id) THEN RAISE EXCEPTION 'Fixture remained'; END IF;
END $qa$;
