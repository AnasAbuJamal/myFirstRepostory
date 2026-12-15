# Combat pass 10 — Energy state feedback

Research: MDN HTML progress indicator https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/progress and Godot HUD guidance https://docs.godotengine.org/en/stable/getting_started/first_2d_game/06.heads_up_display.html . Original code, no external assets. Existing fictional recharge duration and capacity unchanged. New accessible progress bar and readable states; invalid pause/finished/redeployment requests rejected; stale timer cleared on redeployment.

Build and test: node build.mjs CombatPass09.html CombatPass10.html; node test.mjs CombatPass10.html. Optional screenshot test: python browser.py <built HTML> <output directory>, with Python Playwright and Chromium installed. The browser test uses the existing inspection hook and a synthetic R key event, not hardware input.

Red test failed on earlier local Pass09 (controller missing); green passed on Pass10, including Pass08 and Pass09 regression tests, inline script syntax checks. Local headless Chromium compatibility renderer: recharge shown at 49%, pause preserved timer, full reserve hides progress, exit to world, zero page errors. Actual screenshots captured and inspected locally. Integrated build and deployment verified separately; live site browser and hardware verification pending. 10/43 = 23.3% provisional if integrated build passes. No 3D assets modified.
