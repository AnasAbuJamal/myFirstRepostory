# QA pass 41 — Native keyboard activation regression

Local browser RED: Space on the focused invert-look checkbox did not change its checked state in Pass 38. The menu key-release path intercepted the native activation. GREEN: preserve both phases of native menu input and button activation while retaining the non-menu key handling path. This fix is sequential combat patch 39, for 65 total integrated transformations when built. No new gameplay rules or assets.

Local Chromium compatibility preview: 1280x800 and 390x844 keyboard settings cycles passed; accessible names, slider End, checkbox Space, reset and resume Enter, Tab order and exit verified. Nineteen previous Pass20–38 unit suites, new key-release unit fixture and six inline script syntax checks passed. Zero page errors. Two actual local screenshots generated. The extended five-cycle test and new keyboard test are now configured in CI for the full release. Latest CI success must be confirmed separately. Permanent campaign storage, GPU testing and production release remain incomplete.

Reference: https://playwright.dev/python/docs/locators . Run: python qa/pass41/keyboard.py dist/index.html qa-keyboard-screenshots. Optional CHROMIUM_PATH selects local Chromium. 41/43 provisional development/QA milestones.
