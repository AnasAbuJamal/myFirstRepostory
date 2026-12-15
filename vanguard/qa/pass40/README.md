# QA pass 40 — Browser CI recovery and interface stability

The first browser CI run failed during Playwright dependency installation because ubuntu-latest had moved to Ubuntu 26.04. No browser test ran in that failed job. Pinned the workflow to ubuntu-24.04, retaining Playwright 1.57.0. The corrected run 49674362368 at commit 5497a9c714817a2260c3e8365edfd9b4bf1519e0 passed all 64 integrated patches, seven inline script checks, release manifest verification, three viewport browser smoke cycles and screenshot artifact upload. https://github.com/AnasAbuJamal/myFirstRepostory/actions/runs/49674362368

Screenshot artifact (7-day retention, expires December 22, 2026): https://github.com/AnasAbuJamal/myFirstRepostory/actions/runs/49674362368/artifacts/16942828665

Additional local stability.py test ran five cycles at 1280x800, 390x844 and 800x600 against the existing local Pass 38 compatibility preview. Focus, defaults, exit, overlay cleanup, return to campaign, and zero page errors verified. Four local screenshots generated. This standalone test has not yet been executed against the integrated CI artifact. Run: python qa/pass40/stability.py dist/index.html qa-stability-screenshots. Optional CHROMIUM_PATH sets a local browser executable.

No gameplay transformation or new assets. Hardware GPU and permanent campaign storage remain unverified or unimplemented, respectively. No new production deployment requested. 40/43 planned implementation/QA milestones; 38 integrated combat patches plus 26 original patches.
