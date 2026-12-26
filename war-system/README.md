# LumenVale | Ashen Pass Command

A standalone WebGL 2 battle for LumenVale, built with HTML, CSS, JavaScript and Three.js r180. The command map and the live field camera share one simulation. Switching between them preserves the match.

![Command center with five districts and a live field feed](preview/command.jpg)

## Run it

Use Node 22+ with npm from this folder.

```sh
npm ci
npm test
npm run build
```

Open **Ashen-Pass.html** in a desktop browser with hardware acceleration. The generated file contains the models, fonts and code. No server is required. The settings panel includes three graphics presets and a choice of 5,000, 20,000 or 50,000 soldiers. Sound starts with M or the speaker button.

## Play

The default match lasts 35 simulation minutes. Settings also offers 30, 45 or 60 minutes on restart. A new restart seed varies the deployment. There is no early score cutoff. Surrender and a peace settlement can end a match early. Pause and simulation speed affect wall-clock duration.

Select a sector A–E. Issue Advance, Hold or Withdraw, or return it to automatic command. The paired numbers for that sector count soldiers assigned to it, including reserves. The front line illustrates sector control. Zooming in displays individual infantry positions. At a distance, tactical symbols and sampled dots reduce clutter.

A controlled sector earns one point per second. The sector marked 2× earns double. Priority changes every three minutes and holding it at rotation grants 18 supply to the player. At time expiry the higher score wins, with surviving strength as a tiebreaker.

| Action | Controls |
| --- | --- |
| Move the tactical map | Drag, wheel, zoom buttons, or center button |
| Direct support | Select 1–6, then click the terrain or map |
| Switch Command / Field | Tab or the live camera |
| Free camera | WASD, Shift, drag, wheel, V for aerial, H for home |
| Infantry | Deploy → Infantry, WASD, Shift, drag to aim, click to fire, R to reload |
| Vehicle | Deploy, W/S to drive or change speed, A/D to turn, drag to aim, click to fire at terrain |
| Aircraft altitude | E up and Q down |
| Leave a vehicle | Return to Command |
| Pause / audio / settings | Space / M / Esc |

Support covers artillery, bomber, armor, helicopter airlift, naval fire and resupply. Costs appear on the buttons. Blasts can hurt both sides. Replacements fill vacancies up to the initial roster. Destroyed bridges reduce supply to Pine Ridge. Losing headquarters reduces available supply. Campaign offers repairs, a local alliance, a ceasefire and end-of-battle options.

**Campaign → Save battle** stores one snapshot in the browser. Use the same browser profile and file location to load it. Save before closing or restarting. Storage permissions and private mode can prevent local saving. Loading resumes at the command desk. The simulation retains casualties, orders, occupation, vehicles, damage and recent crater data. Transient particles and the controlled character do not persist.

## Field views

| Before | Updated |
| --- | --- |
| ![Original deployment](preview/before.jpg) | ![Dispersed troops](preview/field.jpg) |

![Infantry view](preview/foot.jpg)

![Helicopter view](preview/aerial.jpg)

## Integration

The browser entry point is in src/main.js. The testable simulation has no rendering dependency. World coordinates use X east, negative Z north and Y up, in metres and seconds. Advance in 0.05 second increments and drain events. Pass a fixed second argument for repeatable deployments.

```js
import { Battle } from './src/battle.js'
const battle = new Battle(50000, 77, 35)
battle.order(2, 'Hold')
battle.command(5, 0, -115)
battle.step(0.05)
const effects = battle.events.splice(0)
```

- src/battle.js tracks 500 companies at full scale, each containing ten irregular teams. Movement decisions are shared. Health, local position and blast checks use individual soldiers. Capture and cover are approximations.
- src/terrain.js supplies elevation and coast geometry to the engine and map. src/land.js supplies the WebGL environment and local crater mesh changes. The free camera travels across 5 km per axis. The command map covers the central theater.
- src/map.js renders terrain relief, control, unit symbols, pressure and camera direction. The cartographic detail is illustrative.
- src/army.js loads the Blender kit and switches between detailed infantry, simplified animated meshes and distant silhouettes. src/effects.js and src/smoke.js handle debris, shockwaves, glass, animated smoke volumes and fire. src/audio.js synthesizes spatial audio.
- src/pilot.js manages infantry and vehicle control. src/campaign.js handles diplomacy actions and snapshots. Keep a single simulation owner when connecting to the parent LumenVale scene.
- art/Vehicles.blend contains editable models. art/kit.glb is bundled directly. To rebuild from procedural source use Blender 4.3 and npm run art. This overwrites those two files. Export hand edits under the original object names and origins instead.

## Scope and testing

Single-player prototype with one theater and two factions. The campaign actions apply to this battle. A persistent multi-city world, multiplayer, individual navigation for every troop and a structural engineering simulation are outside this build. Structures use staged meshes. Blast depressions modify the rendered mesh, while movement uses the base elevation. Dense formations may overlap or clip. Aircraft, damage and line of sight use simplified rules. Performance depends on the target GPU. Keyboard and mouse are recommended.

Tests include a complete 35-minute simulation, casualty totals, air support, damage, restored random state, independent team offsets, supply disruption, repairs, airlift, naval support and diplomacy. Third-party licenses for Three.js and the Barlow fonts are bundled in the output.
