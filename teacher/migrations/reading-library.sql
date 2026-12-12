-- Apply on the classroom schema, after student enrollment and reward migrations.
CREATE TABLE IF NOT EXISTS lv_reading_state (
  student_id uuid NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  edition text NOT NULL,
  page integer NOT NULL CHECK (page >= 0),
  marks jsonb NOT NULL DEFAULT '[]',
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(student_id,lesson_id,edition),
  CHECK (jsonb_typeof(marks)='array' AND jsonb_array_length(marks)<=100)
);

CREATE OR REPLACE VIEW lv_library_access AS
SELECT s.student_id, a.id assignment_id, l.id lesson_id, e.id enrollment_id,
       encode(sha256(convert_to(l.pages::text,'UTF8')),'hex') edition,
       a.points, a.due_date, g.points_earned, c.subject, c.title AS course,
       k.room_code, l.title, l.genre, l.pages, l.word_count, a.created_at
FROM assignments a
JOIN lessons l ON l.id=a.lesson_id AND l.teacher_user_id=a.teacher_user_id
JOIN courses c ON c.id=l.course_id AND c.teacher_user_id=a.teacher_user_id
JOIN classrooms k ON k.id=a.classroom_id AND k.teacher_user_id=a.teacher_user_id
JOIN class_enrollments e ON e.classroom_id=k.id
JOIN student_enrollment_links s ON s.enrollment_id=e.id
LEFT JOIN grade_entries g ON g.assignment_id=a.id AND g.enrollment_id=e.id;

-- One claim per student and book, including when a book is assigned twice.
-- No payout unless the existing reading policy is enabled and the grade is at least 80%.
CREATE OR REPLACE FUNCTION lv_claim_reading(s uuid, a uuid)
RETURNS TABLE(awarded integer, balance numeric)
LANGUAGE plpgsql AS $$
DECLARE book uuid; amount_to_pay integer; paid integer:=0;
BEGIN
  PERFORM 1 FROM student_accounts WHERE id=s FOR UPDATE;
  SELECT lesson_id INTO book FROM lv_library_access
   WHERE student_id=s AND assignment_id=a AND points>0 AND points_earned>=points*0.8;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT coins INTO amount_to_pay FROM academic_reward_policies
   WHERE event_type='reading_complete' AND enabled AND coins>0 FOR SHARE;
  IF FOUND THEN
    INSERT INTO academic_reward_claims(student_id,event_type,source_id,coins)
    VALUES(s,'reading_complete',book::text,amount_to_pay) ON CONFLICT DO NOTHING;
    IF FOUND THEN
      INSERT INTO student_economy_ledger(student_id,account_type,amount,category,reason,idempotency_key)
      VALUES(s,'personal',amount_to_pay,'education','Reading assessment passed','lv:reading:'||s||':'||book);
      UPDATE student_accounts SET personal_balance=personal_balance+amount_to_pay WHERE id=s;
      paid:=amount_to_pay;
    END IF;
  END IF;
  RETURN QUERY SELECT paid,p.personal_balance FROM student_accounts p WHERE p.id=s;
END $$;
