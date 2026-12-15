# Combat passes 04–05

Research: Three.js FPS sample (https://github.com/mrdoob/three.js/blob/dev/examples/games_fps.html), Rapier JavaScript character controller (https://rapier.rs/docs/user_guides/javascript/character_controller/). Original implementation, no external code/assets imported.

Build from the available CombatPass03 HTML with pass04/build.mjs, then pass05/build.mjs, supplying input and output paths. Run each test.mjs against its output HTML. Pass04 regression failed on the previous build (thin obstacle crossed); passed after bounded collision substeps. Pass05 tests failed before the controller existed, then passed after damped foot motion and momentum resets. Pass04 regression also passes on Pass05. Syntax checks passed.

Chromium compatibility renderer, 1280x800: six stations, nine chunks, 84 game entities, practice start, movement, pause, map and return. Pass04 first 1/30-second movement: 0.633333 units; 0.5 seconds: 9.5 units; 0.4 seconds after releasing: 0. Pass05: 0.208797, 8.215470, 0.583086 units respectively. Pause clears velocity to zero and freezes position. No page errors in tested paths. Actual screenshots captured locally; no graphics changes. Static screenshots do not prove movement quality.

Remaining: actual hardware WebGL and pointer input, performance impact at large agent counts, full terrain tests, vertical gravity/jumping, latest Pass26 integration. Only earlier playable baseline tested; do not replace latest game with this prototype. Self-review only. 5/43 passes (11.6%) provisional. Next: vertical movement and ground contact.
