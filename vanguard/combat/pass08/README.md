# Combat pass 08 — Sprint stamina

Research: Three.js MathUtils delta-time documentation https://github.com/mrdoob/three.js/blob/dev/docs/pages/MathUtils.html.md and Godot demo architecture https://github.com/godotengine/godot-demo-projects/blob/master/2d/finite_state_machine/player/player_controller.gd . Original code, no assets copied.

Build: node build.mjs CombatPass07.html CombatPass08.html. Test: node test.mjs CombatPass08.html. Foot sprint uses 100 stamina points, 20/sec drain, 1.25s recovery delay, 18/sec recovery, exhaustion latch until Shift is released with at least 25 points. No consumption while stationary, crouched or airborne; vehicle speed unchanged. Class switch retains reserve; redeployment restores it. Stamina HUD added. Balance values provisional.

Red test failed on local earlier Pass07 (missing controller); green passed on local Pass08. Six inline scripts passed syntax checks. Chromium compatibility renderer 1280x800 using in-memory earlier build and existing inspection API: 84 entities, 100 to 40 points in 90 simulation steps, pause preserved reserve, recovery restored 100, HUD displayed 40%, zero page errors. Captured full and depleted screenshots. Integrated GitHub build, live browser and hardware tests separate. 8/43 = 18.6% provisional pass-count progress if integrated build passes.
