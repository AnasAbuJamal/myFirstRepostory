# Student web study

The student page at /study is an overlay for the newer Teacher Studio classroom project. Keep the authenticated classroom API and enrollment schema of that project. The older repository alone lacks the student routes. Deploying just this branch would break student access.

Before integration run `python tests/verify_student_backend.py /path/to/Teacher-Studio` from teacher. The script compares file contents to the reviewed classroom preview using Vercel source fingerprints. Review differences, including line endings, before replacing any files. Missing files require reconciliation with the full project. Do not replace a newer working backend with an older copy. The deployed QA version preserves those routes and updates app/page.tsx and app/study/.

The browser uses a teacher-issued single-use activation code with POST /api/student/session and a tab-scoped bearer token for GET /api/student/courses, POST /api/student/courses/complete and DELETE /api/student/session. It displays the balance and XP from server responses. Flashcard terms and multiple-choice activities are practice. The local practice check is a learning aid and cannot establish a grade. The study page displays assignments and directions. Submissions require a separate workflow.

## QA checks

Use Python 3 with Playwright and Chromium on an isolated test branch. Set LV_QA_ORIGIN to its exact HTTPS origin. LV_QA_ENTRY_FILE points to a private file with the approved entry URL, and LV_QA_OUTPUT names the screenshot folder. Keep credentials and temporary preview links out of source control. Use a new single-use code for every test run.

- Run `python tests/study_flow.py` with LV_QA_CODE_FILE pointing to the code file for a fresh student in N203 English. Assign only Reading for evidence, with Finding the main idea, the Claim card, the opening-hours practice question and the Close reading pathway. A fresh profile exercises the first five coins and 20 XP. An existing completion exercises review only.
- Run `python tests/study_access.py` with LV_QA_MATH_FILE pointing to the code file for an N204 Mathematics student and LV_QA_OTHER_PACK set to the N203 course pack ID. Assign only Number sense, chapter Equivalent fractions, announcement Bring graph paper and task Draw two fractions due 2027-01-22. Include a graded question with a synthetic QA_ONLY_PRIVATE_SOLUTION explanation. The test checks the returned keys and both feed formats.
- Withdraw the N204 test pack, click Refresh and check the empty view, both course feeds and HTTP 403 on completion. Restore publication and refresh again. Sign out and verify that the preceding token returns HTTP 401.

The Unreal JSON projection tests the server contract. Run the actual Academy and standalone Student Companion separately before release.

## Reading library

Apply migrations/reading-library.sql once on the isolated classroom database after checking the authenticated student services and reward schema. Preserve the newer Teacher Studio dashboard, reading submission and vocabulary routes. The public branch on its own still lacks those dependencies. Run the comparison script again before any rollout.

The shelf at /study/library uses the existing Teacher Studio reading assignments. Authorized students see their book text and the display portion of each question. The server joins classroom enrollment and teacher ownership for each read and write. One note, highlight and bookmark per page are stored per student, book and text edition. The edition is a hash of the ordered pages. A stale revision returns HTTP 409 to protect work from another tab. Import corrected books as new lessons and assign them separately so that grades remain tied to the original assignment.

1. On the QA teacher dashboard create an English course and N203 classroom. Enroll a fresh test student. In Reading library import tests/reading-book.json into the course and assign it to the classroom.
2. Configure the same protected Playwright environment described above. Set LV_BOOK_FIRST and LV_BOOK_NEXT to private file paths containing separate single-use codes for this student. Run python tests/library_flow.py. It starts two separate browser processes, reviews a word card and submits the two-question assessment. Verify the grade in the instructor's Reading assignment progress table.
3. For a different student with no assigned books set LV_BOOK_OTHER to a fresh code file and LV_BOOK_OTHER_ASSIGNMENT to the first student's assignment UUID. Run python tests/library_access.py.
4. Run tests/reading_reward.sql on QA only. It checks disabled rewards, missing and low grades, qualifying grades and replay. Its test writes roll back together. Reading awards use the existing reading_complete policy and a proposed minimum score of 80 percent. Rewards remain disabled unless that policy is explicitly enabled. The ledger key is scoped to one student and book. Reading does not create course XP.

This reader supports the existing paginated text format. It does not parse arbitrary PDFs or EPUBs. Other open work includes author metadata, lending, grades for revised editions and in-game shelves.
