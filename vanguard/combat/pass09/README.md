# Combat pass 09 — Camera preferences

Research: Three.js PerspectiveCamera https://threejs.org/docs/pages/PerspectiveCamera.html ; MDN pointer lock https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API ; browser storage https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API . Original code, no third-party assets.

Camera settings accessible from the pause/deployment menu. Vertical FOV 60–95 degrees (aircraft retains +8), mouse multiplier 0.5–2, invert Y, reduced cosmetic viewmodel motion and restore defaults. Defaults preserve existing camera behavior. Validated localStorage preferences with in-memory fallback on blocked storage. No account sync.

Red: regression test failed on earlier local Pass08, missing controller. Green: camera regression passed on Pass09. Chromium headless 1280x800 compatibility renderer, in-memory earlier build: settings open, sliders at 90 and 1.5, checkboxes, resume, reopen retained values, restore default 68 and inversion off, no page errors. Captured actual settings and FOV comparison PNGs. Persistence across page reload and real hardware pointer lock not verified. Integrated deployment checks separately. 9/43 = 20.9% provisional pass-count progress. No 3D asset changes.
