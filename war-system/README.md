# LumenVale | Ashen Pass • Five Fronts

Command a force across a 12 × 12 km theater, or join a single post on foot. One simulation runs in Command, Field and Deploy. This standalone HTML, CSS and JavaScript module uses Three.js r180, an original Blender kit and offline audio.

![Command map](preview/command.jpg)

## Run

Use Node 22+ and npm inside this directory.

~~~sh
npm ci
npm test
npm run build
~~~

Open **Ashen-Pass.html** in a desktop WebGL 2 browser with hardware acceleration. The build embeds the models, code, voices and fonts. M enables sound. Try Balanced or Low quality on slower GPUs. Restart offers 5,000, 20,000 or 50,000 soldiers and a choice of 30, 35, 45 or 60 simulation minutes. The default is 35 minutes. Scores cannot end a battle early. Peace and surrender can.

## First orders

1. Select a sector A–E. Zoom in to see five posts, friendly and hostile field hospitals and individual troop positions. Cyan marks friendly forces, red marks hostile forces and amber marks contested positions. The overview samples soldiers and shows selected unit symbols.
2. Choose the division or a battalion in Sector Command. Issue Advance, Hold or Withdraw. A new division order clears subordinate overrides. Automatic command restores inheritance for that battalion. Select Cobalt at Ashen Pass to fight at the eastern post instead of the central boulevard.
3. Click Deploy for infantry. Cyan diamonds identify nearby allies. Green plus signs identify medics. The gold arrow points toward the post. Standing within 55 metres contributes capture pressure. There are five seconds of entry protection. Aircraft, armor and ships remain under AI control.
4. Click the rank in the header to inspect the service record. Experience comes from securing sectors, defending posts on foot, hits and victory. The command desk stays available at every rank.

| Action | Controls |
| --- | --- |
| Map navigation | Drag, wheel or zoom buttons |
| Support from Command or Field | 1–6 and select a point, Esc cancels |
| Field camera | WASD, Shift, drag, wheel, V aerial, H home |
| Enter combat | Deploy captures the mouse. Arrow keys also turn |
| Movement | WASD, Shift sprint, hold C or Ctrl to crouch, Z prone or stand |
| Maneuver | Q / E lean, Space climbs a low barrier or freestanding wall directly ahead |
| Weapons | 1 rifle, 2 sidearm, left fire, hold right to aim, B rifle fire mode, R reload, I inspect |
| Treatment | X uses a dressing. Approach a friendly field hospital to heal and replenish |
| Field orders | F after promotion, with a nearby friendly company |
| Return to Command | Tab or Esc from Deploy |
| Pause | P in Deploy, Space outside Deploy |
| Sound and lighting | M for audio. Settings offers daylight, night or a cycle. Weather stays fixed |

The rifle and sidearm have separate magazines and reserves. Leaning changes the camera and shot origin. Crouch, prone and aiming reduce spread. Sprinting drains stamina. Arm wounds increase spread, chest wounds increase stamina cost and leg injuries slow movement. Nearby blasts briefly reduce hearing. Cover changes the sound of shots around arcades and urban walls. The radio uses synthesized English callouts with subtitles.

| Rank | XP | Field authority |
| --- | ---: | --- |
| Private | 0 | Self |
| Corporal | 45 | Pair |
| Sergeant | 125 | Squad |
| Lieutenant | 255 | Platoon |
| Captain | 445 | Company |
| Colonel | 705 | Battalion |
| General | 1,025 | Army advances on assigned fronts |

Orders last 32 seconds with a 20-second cooldown. Small groups converge on the call location through local steering. Company and battalion calls change destinations. A general sends units toward their own sectors. Emergency withdrawals can override field orders.

## Battle and logistics

At full strength each side has five divisions of 5,000. Each division has five battalions, each battalion ten companies, each company four platoons, each platoon five squads and each squad five soldiers. The game tracks 50,000 roster entries. The deployed player is a separate avatar. The company AI considers morale, fear, fatigue, ammunition and command disruption. Isolated depleted companies can surrender. A surviving soldier takes over a fallen leader's position when available. Platoons alternate movement and cover. Companies take turns on the line on staggered 104-second cycles.

Medics treat injuries. Ambulances travel to critically injured soldiers and bring them back to field hospitals. Each sector has a hospital for each faction. Destroyed bridges and headquarters, ammunition use and bombing-related power outages can interrupt supplies. Campaign offers repairs, reinforcements, a local alliance, ceasefire, peace and surrender. Blasts can damage either side.

Control earns one point per second per sector. The priority sector pays double and rotates every three minutes. Holding it at rotation grants 18 supply. Surviving strength breaks score ties.

## Persistence and integration

Campaign → Save battle writes a manual snapshot to the lv.ashen.4 browser slot. Load it in the same browser profile and file location. Earlier save formats remain separate. A snapshot restores the simulation in Command. Temporary particles, the deployed avatar and local steering caches are excluded.

At the end of a battle, Continue campaign carries the service record, alliance, control of sectors and posts, structural damage, remaining power outages, up to 240 wrecks and 3,200 recent craters forward with fresh armies. New battle starts fresh. The last completed campaign remains accessible from Campaign. Both features require browser storage.

The world adapter in src/world.js records sector ownership and war results in lv.dominion.wars. The standalone game dispatches a **lumenvale:war** browser event with the settled world snapshot. The parent game can also import the pure functions directly. Integration with a separate live LumenVale save requires its city ID mapping and persistence layer.

~~~js
import { Battle } from './src/battle.js'
import { applyWorld, settle, worldState } from './src/world.js'
const battle = new Battle(50000, 77, 35)
battle.order(2, 'Hold')
battle.order(2, 'Advance', 1)
battle.command(5, 0, -115)
battle.step(0.05)
const effects = battle.events.splice(0)
// At match end
if (battle.win !== null) {
  const world = settle({ cities: {}, wars: [] }, worldState(battle))
  const next = new Battle(50000, 78, 35)
  applyWorld(next, world.theatre)
}
~~~

X is east, negative Z is north and Y is up. Units are metres and seconds. Use one simulation owner and drain events after stepping. src/main.js connects the UI, renderer and controls. src/battle.js and src/command.js handle operations. src/infantry.js steers nearby soldiers. src/city.js supplies cover and shot intersections. src/terrain.js, src/map.js and src/land.js define terrain, tracking and environment. src/army.js loads the Blender meshes. src/pilot.js controls the player. src/effects.js, src/smoke.js, src/audio.js and src/voices.js supply effects and audio. src/campaign.js manages snapshots.

The editable source is art/Vehicles.blend and the runtime model is art/kit.glb. With Blender 4.3 available, npm run art regenerates both from art/build.py and overwrites manual changes. The original spoken cues were rendered with meSpeak 2.0.2. Only the audio output is embedded. Three.js and font licenses are bundled with the build.

## Views

| [Previous deployment](https://github.com/AnasAbuJamal/myFirstRepostory/blob/8ceb82d2faa3b2e43cd2fb46784c4c3d4cae88a1/war-system/preview/foot.jpg) | Five Fronts |
| --- | --- |
| ![Infantry view](preview/foot.jpg) | ![Leaning with a sidearm](preview/sidearm.jpg) |
| ![Aiming](preview/aim.jpg) | ![Field camera](preview/field.jpg) |
| ![Service record](preview/service.jpg) | ![Night lighting](preview/night.jpg) |

## Scale and limits

The AI uses a 320-metre spatial index and schedules decisions for groups. Near the player, within 151 metres, individual soldiers steer around obstacles and one another. Distant soldiers share formation decisions and use individual offsets. Casualty, medical and capture systems are approximations. Steering can stall or clip on complex geometry. Explosions modify the visible terrain while movement uses base elevation. This is one single-player theater with closed building interiors and open arcades. Frame rate depends on hardware.

Design references reviewed include [Recoil QuadField](https://github.com/beyond-all-reason/RecoilEngine/blob/master/rts/Sim/Misc/QuadField.cpp) for spatial partitioning and [OpenRA SquadManagerBotModule](https://github.com/OpenRA/OpenRA/blob/bleed/OpenRA.Mods.Common/Traits/BotModules/SquadManagerBotModule.cs) for squad update scheduling. The implementation here is original.

Run **node test/density.mjs** to sample the 50,000-person simulation with seed 77 and no player actions. It measures occupied 100 × 100 metre squares and the highest number of fielded soldiers in one square. Give it the path to an earlier battle.js to compare versions. This benchmark runs the simulation without rendering.

| Simulation minute | Previous occupied | Updated occupied | Previous peak | Updated peak |
| --- | ---: | ---: | ---: | ---: |
| 0 | 954 | 2,824 | 100 | 59 |
| 5 | 849 | 2,585 | 236 | 101 |
| 20 | 867 | 2,444 | 189 | 97 |
| 35 | 860 | 2,483 | 257 | 118 |

The previous version is commit 8ceb82d. Individual outcomes vary by seed and player orders.
