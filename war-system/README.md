# LumenVale | Ashen Pass • Shifting Lines

Command five divisions, keep distant formations supplied and decide when to leave headquarters to join a fight on foot. The map follows your journey into the surrounding countryside. One simulation runs in Command, Field and Deploy. This standalone HTML, CSS and JavaScript module uses Three.js r180, an original Blender kit and offline audio.

![Command map](preview/command.jpg)

## Run

Use Node 22+ and npm inside this directory.

~~~sh
npm ci
npm test
npm run build
~~~

Open **Ashen-Pass.html** in a desktop WebGL 2 browser with hardware acceleration. The build embeds the models, code, voices and fonts. The first click in the game starts audio. Press M to mute or unmute. The settings panel has a volume slider and a radio voice switch. Try Balanced or Low quality on slower GPUs. A fresh game starts with 50,000 soldiers and an open-ended clock that shows elapsed time. Peace or surrender ends that battle. Settings also offers 5,000 and 20,000 soldiers and timed battles of 30, 35, 45 or 60 minutes on restart. The higher score wins when the countdown ends.

## Read the battle

Select a sector, then open **Report**. Compare companies moving, companies in contact, recent sightings and low ammunition. Select **Locate supply truck** to jump to the truck or **View latest contact** to find the most recent report. The panel pauses the simulation while open.

![A supply dispatch and a new outpost](preview/report.jpg)

A red ring is a dated observation. A sighting stays at the observed location when the enemy moves away. Older rings widen, fade and disappear after 36 seconds. The sector indicators show control, which can outlast a sighting. The command map still shows fixed landmarks, nearby aircraft passes and both factions' overall strength. A clear area on this map can contain unseen troops.

Three of five posts are needed for control to swing to one side. An infantry company counts toward the nearest post within 205 m, even when it has marched into a different sector. Strength, proximity, morale and ammunition change its influence. Tanks and APCs can add support to friendly troops there. A lone vehicle cannot capture a sector. When both factions lose their majority, sector control drifts toward a contested state.

## Leave the pass

In Command, drag the map in any direction and **Shift-click** a point to travel there immediately. On foot, press **U** to travel over walls and water. Use **G** for auto-run and hold **Shift** to boost from 14 to 48 m/s. Press S to stop auto-run. Press U again on clear ground or water to resume combat. Travel mode temporarily removes your soldier from combat and post capture. The rest of the war continues. Regular infantry swim automatically, even if a bridge has been destroyed.

Press **Tab** for Command, then **Return to position** in the live feed to continue with your health, equipment and heading. **Deploy** starts a fresh soldier at a post. Press **H** in Command or Field to find Ashen Pass again.

To take a formation with you, choose a division or battalion, click **March to**, then click its destination. The line shows the route from the lead company. The compass points to the selected battalion's destination in Deploy. Each **Advance** extends the route another 500 m. An initial Advance heads north from the selected post. **Hold** stops a march at the current location. **Automatic** releases the custom route. A whole-division march includes assigned tanks and APCs subject to fuel and collision rules. Troops remain in the simulation while you travel and take time to reach their destinations.

A march to land at least 720 m from the selected sector centre sets a forward post. Each division can maintain one. Keep troops within 230 m or stand within 65 m in Deploy. Control builds over time. It falls when the site is abandoned or opponents outnumber your forces. An occupied, supplied and uncontested post earns a point every five seconds. Look for the outpost status in **Report**. A direct truck delivery or airlift creates a temporary supply cache. Airdrops can reach beyond the road network.

| A division on the move | Beyond the eastern shore |
| --- | --- |
| ![Command route](preview/route.jpg) | ![Travel mode](preview/frontier.jpg) |

## First orders

1. Select a sector A–E. Zoom in to see five posts, friendly and hostile field hospitals and individual troop positions. Cyan marks friendly forces, red rings show the last known enemy positions and amber marks contested positions. The overview samples soldiers and shows selected unit symbols.
2. Choose the division or a battalion in Sector Command. Issue Advance, Hold or Withdraw. A new division order clears subordinate overrides. Automatic restores inherited orders for that battalion. Select Cobalt at Ashen Pass to fight at the eastern post instead of the central boulevard.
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

Radio orders issued with F last 32 seconds with a 20-second cooldown. Small groups converge on the call location through local steering. Company and battalion calls change destinations. A general sends units toward their own sectors. Emergency withdrawals can override field orders. A waypoint set in Command takes precedence over local field orders and automatic rotations until changed or released.

## Battle and logistics

At full strength each side has five divisions of 5,000. Each division has five battalions, each battalion ten companies, each company four platoons, each platoon five squads and each squad five soldiers. The game tracks 50,000 roster entries. The deployed player is a separate avatar. The company AI considers morale, fear, fatigue, ammunition and command disruption. Isolated depleted companies can surrender. A surviving soldier takes over a fallen leader's position when available. Platoons alternate movement and cover. In automatic mode, a depleted, short of ammunition, demoralized or tired lead company can be relieved by a fit reserve. Relief depends on reserve availability. Manual destinations persist.

There is no opening bombardment script. Observers check lines of sight. Commanders can divert an existing reserve company to investigate a report. Automated air support requires recent observations, a working supply link, activity, fuel and space around friendly companies. Both sides have a finite reserve of 18 armored vehicles each. Reinforcements depart from HQ. Player barrage and naval orders reserve eight rounds from live guns. Each launch has a separate event and flight. Destroying the gun cancels unfired rounds.

Medics treat injuries. Ambulances travel to critically injured soldiers and bring them back to field hospitals. Each sector has a hospital for each faction. Destroyed bridges and headquarters, ammunition use and bombing-related power outages can interrupt supplies. Campaign offers repairs, reinforcements, a local alliance, ceasefire, peace and surrender. Blasts can damage either side.

**Logistics.** A sector has separate finite ammunition and fuel stores for each side. Companies and most vehicles draw from nearby depots or temporary caches. At low stock the faction can dispatch a truck. Use **6** in Command and click a destination to request one. One truck serves a given sector and faction at a time. It must arrive, unload and return. An estimate marked ≥ shows straight-line travel time. Damaged bridges can force detours or stop an entire route. A lost truck cannot deliver. Restore crossings and power in **Campaign**. The command supply budget is separate from physical ammunition and fuel.

**Scoring.** A controlled sector earns one point per second. The priority sector pays double and can change with fighting, sightings, outages and contested posts. Holding it continuously for three minutes earns up to 18 command supply, capped at 100. Surviving strength breaks score ties.

## Sound

The offline bank in `art/field.mp3` contains 14 generated effects and edited loops. `src/cues.js` defines the clip boundaries. `src/acoustics.js` uses the camera orientation, separation and intervening structures to compute stereo placement, filtering, attenuation and a travel delay of one second per 343 metres. A local trigger pull is immediate. Reload release, magazine insertion and weapon swaps have separate cues. Nearby blasts briefly muffle hearing.

`src/audio.js` mixes the cues with procedural sounds and radio calls. The nearest active diesel vehicle, helicopter and passing aircraft drive separate moving loops. Engine pitch changes with relative motion. Footsteps use distance travelled, gait and stance. Echoes approximate open ground and streets. The mix limits simultaneous effects, so some distant events are inaudible. Use stereo headphones for direction.

## Persistence and integration

Campaign → Save battle writes a manual snapshot to the lv.ashen.4 browser slot. Load it in the same browser profile and file location. Earlier save formats remain separate. A snapshot restores the simulation in Command. It keeps march destinations and the last living soldier returned to Command, including their travel mode. Temporary particles and local steering caches are excluded.

At the end of a battle, Continue campaign carries the service record, alliance, control of sectors and posts, structural damage, remaining power outages, up to 240 wrecks and 3,200 recent craters forward with fresh armies. New battle starts fresh. The last completed campaign remains accessible from Campaign. Both features require browser storage.

The world adapter in src/world.js records sector ownership and war results in lv.dominion.wars. The standalone game dispatches a **lumenvale:war** browser event with the settled world snapshot. The parent game can also import the pure functions directly. Integration with a separate live LumenVale save requires its city ID mapping and persistence layer.

~~~js
import { Battle } from './src/battle.js'
import { applyWorld, settle, worldState } from './src/world.js'
const battle = new Battle(50000, 77, 35)
battle.order(2, 'Hold')
battle.endless = true
battle.march(2, 1, 9400, -8000)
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

X is east, negative Z is north and Y is up. Units are metres and seconds. Use one simulation owner and drain events after stepping. src/main.js connects the UI, renderer and controls. src/battle.js and src/command.js run combat and the command chain. src/operations.js handles reports, relief, forward posts and priorities. src/logistics.js handles deliveries and local stores. src/infantry.js steers nearby soldiers. src/city.js supplies cover and shot intersections. src/terrain.js, src/frontier.js, src/map.js and src/land.js provide surface queries, terrain streaming, the tactical map and lighting. src/army.js loads the Blender meshes. src/pilot.js controls the player. src/effects.js, src/smoke.js, src/audio.js and src/voices.js supply effects and audio. src/campaign.js manages snapshots.

The editable source, including the six-wheel Wayfarer supply truck, is art/Vehicles.blend and the runtime model is art/kit.glb. With Blender 4.3 available, npm run art regenerates both from art/build.py and overwrites manual changes. The original spoken cues were rendered with meSpeak 2.0.2. Only the audio output is embedded. Three.js and font licenses are bundled with the build.

## Views

| [Previous deployment](https://github.com/AnasAbuJamal/myFirstRepostory/blob/4c3a892d1161feca1965bdd6b724a1c8356255cc/war-system/preview/foot.jpg) | Shifting Lines |
| --- | --- |
| ![Infantry view](preview/foot.jpg) | ![Leaning with a sidearm](preview/sidearm.jpg) |
| ![Aiming](preview/aim.jpg) | ![Field camera](preview/field.jpg) |
| ![Service record](preview/service.jpg) | ![Night lighting](preview/night.jpg) |

## Scale and limits

The renderer keeps a 9 × 9 grid of terrain tiles around the camera, varying resolution with distance and altitude. The tactical map has its own bounded survey cache. Returning to a tile rebuilds its terrain, vegetation and saved craters. There is no fixed travel wall. Extremely large coordinates can still lose rendering precision. Fast jumps can briefly pause while new tiles are generated.

The five main sectors, named cities, hospitals and original AI fronts remain in the central region. New terrain adds highlands, trees, rocks, grass and a second coast. Crossing the water uses a surface-height model. Route lines show direct orders. They do not promise a navigable road or a fuel source. Outlying regions have no automatic city or enemy spawner.

The AI uses a 320-metre spatial index and schedules decisions for groups. Near the player, within 151 metres, individual soldiers steer around obstacles and one another. Distant soldiers share formation decisions and use individual offsets. Casualty, medical and capture systems are approximations. Steering can stall or clip on complex geometry. Explosions modify the visible terrain while movement uses base elevation. This is one single-player theater with closed building interiors and open arcades. Frame rate depends on hardware.

Design references reviewed include [Recoil QuadField](https://github.com/beyond-all-reason/RecoilEngine/blob/master/rts/Sim/Misc/QuadField.cpp) for spatial partitioning and [OpenRA SquadManagerBotModule](https://github.com/OpenRA/OpenRA/blob/bleed/OpenRA.Mods.Common/Traits/BotModules/SquadManagerBotModule.cs) for squad update scheduling. The implementation here is original.

## Verification

Run `npm test` for the regression suite. Run `node test/longrun.mjs 77` for a 37-minute, 50,000-person open-ended battle at a 50 ms simulation step. The log separates priority changes, captures including recaptures, changes between opposing owners, deliveries by faction and final roster checks. Save and restore are checked at the end. This test has no renderer or player input and does not predict frame rate.

### Historical density comparison

Run **node test/density.mjs** to sample the 50,000-person simulation with seed 77 and no player actions. It measures occupied 100 × 100 metre squares and the highest number of fielded soldiers in one square. Give it the path to an earlier battle.js to compare versions. This benchmark runs the simulation without rendering.

| Simulation minute | Previous occupied | Updated occupied | Previous peak | Updated peak |
| --- | ---: | ---: | ---: | ---: |
| 0 | 954 | 2,824 | 100 | 59 |
| 5 | 849 | 2,585 | 236 | 101 |
| 20 | 867 | 2,444 | 189 | 97 |
| 35 | 860 | 2,483 | 257 | 118 |

This table records the Five Fronts benchmark against commit 8ceb82d. Individual outcomes vary by seed and player orders.
