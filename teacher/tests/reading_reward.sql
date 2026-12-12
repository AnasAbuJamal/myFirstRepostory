-- Isolated QA only. All writes run inside a rolled-back subtransaction.
DO $test$
DECLARE
  student uuid; assignment uuid; enrolled uuid; original numeric; receipt record;
  tag text:=gen_random_uuid()::text; classroom uuid; course uuid; lesson uuid;
BEGIN
 BEGIN
  INSERT INTO teacher_memberships(auth_user_id,role) VALUES(tag,'teacher');
  INSERT INTO classrooms(teacher_user_id,title,subject,room_code)
    VALUES(tag,'QA Library','Literature','N203') RETURNING id INTO classroom;
  INSERT INTO courses(teacher_user_id,title,subject) VALUES(tag,'Book workshop','Literature') RETURNING id INTO course;
  INSERT INTO lessons(course_id,teacher_user_id,title,pages) VALUES(course,tag,'Reading test','["Page one"]') RETURNING id INTO lesson;
  INSERT INTO assignments(classroom_id,lesson_id,teacher_user_id,points)
    VALUES(classroom,lesson,tag,100) RETURNING id INTO assignment;
  INSERT INTO class_enrollments(classroom_id,student_code,display_name)
    VALUES(classroom,left(tag,16),'Reader') RETURNING id INTO enrolled;
  INSERT INTO student_accounts(student_code,display_name)
    VALUES(left(tag,16),'Reader') RETURNING id,personal_balance INTO student,original;
  INSERT INTO student_enrollment_links(student_id,enrollment_id) VALUES(student,enrolled);
  UPDATE academic_reward_policies SET enabled=true,coins=10 WHERE event_type='reading_complete';
  IF EXISTS(SELECT FROM lv_claim_reading(student,assignment)) THEN RAISE EXCEPTION 'Missing grade accepted'; END IF;
  INSERT INTO grade_entries(assignment_id,enrollment_id,points_earned) VALUES(assignment,enrolled,79);
  IF EXISTS(SELECT FROM lv_claim_reading(student,assignment)) THEN RAISE EXCEPTION 'Low grade accepted'; END IF;
  UPDATE grade_entries SET points_earned=80 WHERE assignment_id=assignment;
  UPDATE academic_reward_policies SET enabled=false WHERE event_type='reading_complete';
  SELECT * INTO STRICT receipt FROM lv_claim_reading(student,assignment);
  IF receipt.awarded<>0 OR receipt.balance<>original THEN RAISE EXCEPTION 'Disabled policy paid'; END IF;
  UPDATE academic_reward_policies SET enabled=true WHERE event_type='reading_complete';
  SELECT * INTO STRICT receipt FROM lv_claim_reading(student,assignment);
  IF receipt.awarded<>10 OR receipt.balance<>original+10 THEN RAISE EXCEPTION 'Missing payout'; END IF;
  SELECT * INTO STRICT receipt FROM lv_claim_reading(student,assignment);
  IF receipt.awarded<>0 OR receipt.balance<>original+10 THEN RAISE EXCEPTION 'Duplicate payout'; END IF;
  IF (SELECT count(*) FROM student_economy_ledger WHERE student_id=student)<>1 THEN RAISE EXCEPTION 'Wrong ledger'; END IF;
  RAISE SQLSTATE 'LV001' USING MESSAGE='Roll back test';
 EXCEPTION WHEN SQLSTATE 'LV001' THEN NULL;
 END;
 IF EXISTS(SELECT FROM teacher_memberships WHERE auth_user_id=tag) THEN RAISE EXCEPTION 'Test remained'; END IF;
END $test$;
