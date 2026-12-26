# LumenVale | Ashen Pass

A standalone, single-player WebGL 2 command battle for LumenVale. Both armies move and fight autonomously. You direct the Vanguard's supporting forces. Control the ridge, chapel and quarry to score one point per held sector per second. The first side to 400 points or to eliminate the opposing infantry wins. At seven minutes, the higher score wins with surviving strength as the tiebreaker.

![Field view of the pass](preview/field.jpg)

![Aerial view of the objectives](preview/aerial.jpg)

## Build and play

From this directory, use Node.js 22 or newer and npm.

```sh
npm ci
npm test
npm run build
```

Open the resulting **Ashen-Pass.html** in a desktop browser with WebGL 2 and hardware acceleration. The output bundles the models, fonts, scripts and styles. It works offline. Sound begins after pressing M or the speaker icon. Start with Low graphics on slower machines. The settings panel offers 5,000, 20,000 or 50,000 troops on restart and speeds from 0.5× to 4×.

| Control | Action |
| --- | --- |
| WASD / Shift | Move / travel faster |
| Drag / wheel | Look around / change altitude |
| V / H | Switch to aerial or field view / return to starting view |
| 1 / 2 / 3 | Call a barrage, an airstrike, or three tanks |
| Click terrain or map | Confirm a selected order. Explosions can damage either army. |
| Click map without an order | Move camera |
| Esc / right mouse | Cancel an order |
| M / Space | Sound / pause |
| Sliders icon | See score, change quality and speed, restart |

## Merge into the game

The standalone build leaves the market and city entry points untouched. The simulation has no DOM or Three.js dependency. Coordinates use X east, negative Z north and Y up. Use metres and seconds. Keep one simulation owner and run fixed 50 ms steps. Drain the event queue each step to keep memory bounded.

```js
import { Battle } from './src/battle.js'

const battle = new Battle(50000, 77)
battle.command(1, 20, -115) // support ID, X, Z
battle.step(0.05)
for (const event of battle.events.splice(0)) {
  console.log(event.type, event.x, event.z)
}
```

- `src/battle.js` manages the roster, squad movement, damage, cooldowns, projectile timing and scoring. A soldier's coordinates are the squad center plus its individual dx and dz. Each health entry belongs to one soldier. Movement and target selection are shared by groups of 100. The default roster starts with 25,000 soldiers per army, 50 tanks and 19 field guns total.
- `src/army.js` loads GLB meshes, animates troops, aims turrets, and rebuilds destroyed structures as rubble. Up to 256 nearby soldiers use detailed meshes. Distant formations use one silhouette per surviving soldier, with camera culling. No target frame rate is guaranteed.
- `src/land.js` owns elevation, the central roads, vegetation and sky. Travel spans 5 km per axis. The tactical map covers the central 3 km by 2.25 km. Adapt height queries and target picking together when importing a city.
- `src/effects.js` and `src/audio.js` consume shot, burst, blast and collapse events. The audio uses Web Audio synthesis with distance filtering, panning and delayed impact sounds.
- `src/main.js` owns the standalone camera, map, controls and animation loop. For an embedded scene, use the host camera and renderer and map the event queue to host effects. The web renderer uses Three.js r180.
- `art/Vehicles.blend` contains the editable tank, field gun, jet and two infantry pieces. The runtime uses the included `art/kit.glb`. To regenerate both from the procedural source, use Blender 4.3 and `npm run art`. This replaces local art edits. Export hand edits as GLB with the same object names, local origins and Y-up conversion.

## Scope

This prototype uses simplified separation around structures, damage radii and hit points. It does not simulate structural engineering, permanent terrain deformation, individual pathfinding or network multiplayer. Building collapse switches to rubble with animated fragments. Trees and fences are scenery. Some formations can overlap around tight corners. Battle state lasts until restart. The desktop controls and hardware performance still warrant testing on the target computer.

Tests cover the full roster, artillery cooldown and delayed damage, airstrike payloads, repeated casualty accounting, vehicle movement, invalid orders and match completion. The build includes Three.js and Barlow license notices.
