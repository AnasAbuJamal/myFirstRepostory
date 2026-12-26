# LumenVale | Ashen Pass Infantry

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

Each faction has five divisions with one commander per sector. The selector under Sector Command switches between the entire division and any of its five battalions. Division orders reset battalion overrides. Automatic command on a battalion restores inheritance. A commander on Auto adjusts to sector ownership and the rotating priority. At full scale a battalion has ten 100-person companies, each with ten squads. Relief moves one line at a time on staggered 104-second cycles. Withdrawals, low ammunition and casualties change how units respond.

**Deploy** takes you straight into the selected sector as a rifleman. The browser hides and locks the cursor for mouse look. If locking is unavailable, use the arrow keys to keep turning. The AI handles every vehicle, aircraft and ship. Command and Field retain support orders. Deployment runs at normal speed. Cyan diamonds mark nearby allies. You get five seconds of protection on entry and add capture pressure within 55 metres of a sector.

A controlled sector earns one point per second. The sector marked 2× earns double. Priority changes every three minutes and holding it at rotation grants 18 supply to the player. At time expiry the higher score wins, with surviving strength as a tiebreaker.

| Action | Controls |
| --- | --- |
| Move the tactical map | Drag, wheel, zoom buttons, or center button |
| Direct support | Select 1–6, then click the terrain or map |
| Switch Command / Field | Tab or the live camera |
| Free camera | WASD, Shift, drag, wheel, V for aerial, H for home |
| Infantry | Deploy, WASD to move, mouse to look, Shift to sprint, hold C or Ctrl to crouch |
| Rifle | Hold right mouse to aim, left to fire, B to switch semi / auto, R to reload |
| Leave Deploy | Tab or Esc releases the mouse and returns to Command |
| Pause / audio / settings | Space / M / Esc |

Movement and repeated shots increase spread. Aim or crouch to steady the rifle. Sprinting and reloading prevent firing. Reloading transfers rounds from a finite reserve after 2.05 seconds. Rifle traces check elevation, solid buildings, low cover, vehicle hulls and the closest soldier. Allies block shots. Hits distinguish legs, body and head. Use cover to break enemy sight. Building interiors remain closed except for the open passageways.

Support covers artillery, bomber, armor, helicopter airlift, naval fire and resupply. Costs appear on the buttons. Blasts can hurt both sides. Replacements fill vacancies up to the initial roster. Destroyed bridges reduce supply to Pine Ridge. Losing headquarters reduces available supply. Campaign offers repairs, a local alliance, a ceasefire and end-of-battle options.

**Campaign → Save battle** stores one snapshot in the browser. Use the same browser profile and file location to load it. Save before closing or restarting. Storage permissions and private mode can prevent local saving. Loading resumes at the command desk. The simulation retains casualties, orders, occupation, vehicles, damage and recent crater data. Transient particles and the controlled character do not persist. This layout uses the lv.ashen.3 save slot. Earlier Command saves remain separate and require the earlier build.

## Field views

| Previous deployment | Updated infantry |
| --- | --- |
| ![Previous deployment](https://raw.githubusercontent.com/AnasAbuJamal/myFirstRepostory/f4c6e00c318889a51f9c9ab6a9157f1ad88ed64e/war-system/preview/foot.jpg) | ![Infantry on the boulevard](preview/foot.jpg) |
| ![Aiming](preview/aim.jpg) | ![Field camera](preview/field.jpg) |

![Aerial view of the 100-block city](preview/aerial.jpg)

## Integration

The browser entry point is in src/main.js. The testable simulation has no rendering dependency. World coordinates use X east, negative Z north and Y up, in metres and seconds. Advance in 0.05 second increments and drain events. Pass a fixed second argument for repeatable deployments.

```js
import { Battle } from './src/battle.js'
const battle = new Battle(50000, 77, 35)
battle.order(2, 'Hold')
battle.order(2, 'Advance', 1) // Birch Battalion only
battle.command(5, 0, -115)
battle.step(0.05)
const effects = battle.events.splice(0)
```

- src/battle.js tracks 500 companies at full scale, each containing ten irregular teams. Movement decisions are shared. Health, local position and blast checks use individual soldiers. Capture and cover are approximations.
- src/terrain.js supplies elevation and coast geometry to the engine and map. src/land.js supplies the WebGL environment and local crater mesh changes. The free camera travels across 5 km per axis. The command map covers the central theater.
- src/map.js renders terrain relief, control, unit symbols, pressure and camera direction. The cartographic detail is illustrative.
- src/army.js loads the Blender kit and switches between detailed infantry, simplified animated meshes and distant silhouettes. src/effects.js and src/smoke.js handle debris, shockwaves, glass, animated smoke volumes and fire. src/audio.js synthesizes spatial audio.
- src/infantry.js handles individual steering, separation and return fire within 151 metres of the player. Distant units use shared routes with local offsets.
- src/city.js builds the 460 m × 460 m central district and shares collision, cover and rifle intersection logic. The quarter-second AI loop checks a sampled set of infantry engagements.
- src/pilot.js manages the infantry camera and weapon. src/campaign.js handles diplomacy actions and snapshots. Keep a single simulation owner when connecting to the parent LumenVale scene.
- art/Vehicles.blend contains editable models. art/kit.glb is bundled directly. To rebuild from procedural source use Blender 4.3 and npm run art. This overwrites those two files. Export hand edits under the original object names and origins instead.

## Scope and testing

Single-player prototype with one theater and two factions. The campaign actions apply to this battle. A persistent multi-city world, multiplayer, individual navigation for every troop and a structural engineering simulation are outside this build. Structures use staged meshes. Blast depressions modify the rendered mesh, while movement uses the base elevation. Dense formations may overlap or clip. Aircraft, damage and line of sight use simplified rules. Performance depends on the target GPU. Keyboard and mouse are recommended.

Tests include a complete 35-minute simulation, casualty totals, air support, damage, restored random state, independent team offsets, supply disruption, repairs, airlift, naval support diplomacy, battalion overrides, reserve rotation, player control, reloads, cover and line of sight. Third-party licenses for Three.js and the Barlow fonts are bundled in the output.
