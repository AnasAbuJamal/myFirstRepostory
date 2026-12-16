# Pass 44 — Campaign layout and renderer diagnostic

Local preview at previous Pass 41 source: campaign help text overlapped the navigation dock at widths 820, 960 and 1280 px. CSS-only patch 40 positions the help text above the dock when the aviation panel is not active; existing hide rule at 800px and below remains. Browser geometry comparison verified a gap of 11px at the three tested desktop sizes and unchanged hidden state at 800px. Zero browser page errors. Two new local campaign screenshots. The comparison is now part of CI; integrated result not yet verified.

WebGL diagnostic using Chromium SwiftShader in an isolated local test of the trusted game HTML: initial wait timed out, direct context probe returned available:false, and renderer was the existing fallback. Fallback rendered the academy with zero JavaScript page errors. This is NOT a WebGL or GPU pass. Script exits 2 when fallback is detected. Reference: https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md . Do not use test-only flags for normal browsing.

Run layout comparison: python qa/pass44/layout.py <pre-fix-html> <fixed-html> <output-dir>. Run diagnostic: python qa/pass44/render.py <html> <output-dir>. Optional CHROMIUM_PATH sets local Chromium.

The last fully verified release candidate remains 2c88c10. Production remains Pass 23; no new deployment attempted within earlier quota cooldown. Permanent campaign storage and hardware rendering remain outstanding. The original 43-milestone release plan remains 42/43 complete, with additional QA ongoing. No changes to rules or assets.
