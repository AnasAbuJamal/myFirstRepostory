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
