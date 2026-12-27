# LumenVale | Ashen Pass • Field Command

Play a solo battle with the drone, infantry or the tactical map. In a shared room, up to 12 people command Vanguard together against Dominion AI. Rooms use a shared 2D command map. The 3D infantry and drone views are available in solo play.

![Battle setup](preview/field-command.jpg)

| Drone | Infantry |
| --- | --- |
| ![Drone over Ashen Pass](preview/drone-new.jpg) | ![Infantry under fire](preview/field-dig.jpg) |

## Play now

In the release ZIP, extract the folder and open **Ashen-Pass.html** in a desktop browser with WebGL 2 and hardware acceleration. For the GitHub source, follow **Run** below to build the page first. Choose **Review battle**, then **Start battle**. The clock waits for your decision. Press M to toggle the sound.

Select **HQ** in Command to see the five divisions. Choose a front and a battalion, or select a formation on the grid. Use **March** and click the destination. Select **All fronts** for longer moves. Gold markers represent capture posts. Red markers are recent reports and can be up to 36 seconds old. Only the selected division appears in the close view.

## Host a session

1. Install Node.js 22 or later on the host computer. The prebuilt ZIP needs no npm installation to play or host. On Windows, run **Start-Rooms.cmd**. Answer Y only on a trusted LAN. On other systems run `node server.mjs` locally or `HOST=0.0.0.0 node server.mjs` on a trusted private network.
2. Open the printed **LAN address** on each device for a multi-device room. Using localhost on different devices points to different machines. Allow the private network connection only if your network administrator permits it. Keep the terminal open.
3. Choose army sizes, positions, pace and equipment before creating a room. Select **Classroom & rooms**, enter a callsign and choose a leadership rule. Click **Create room**. Share the invite or the eight-character code with participants. Each participant opens **Classroom & rooms**, enters a callsign and the code, then clicks **Join**.
4. The host assigns a division to each participant. With **Team vote**, each participant has one changeable vote. With **Host assigns XP**, the highest assigned XP leads. Ties favor the earliest connected player. The lead can command all divisions. Other players control their assigned division. The host controls start and pause independently.
5. Click **Start battle** in the room. Players can issue orders while paused. A room lives in memory, ends when empty, and loses its state on server shutdown. Inactive players time out after 90 seconds. There are up to eight rooms per server. Use Ctrl+C to stop the server.

The standalone page supports a local practice room across tabs if the browser permits BroadcastChannel between local pages. Keep the host tab open. The server is the reliable choice for separate devices. Use aliases only. The included private-network server has no account authentication, encrypted transport, moderation or persistent student records. Keep it off the public internet.

![Cooperative command map](preview/shared-command.jpg)

## Optional classroom setup

Any subject works. Enter team percentages manually. Scores under 75 select 2,500 troops, 75–94 select 10,000 and 95–100 select 25,000. A blank field keeps the manual size for that side. Select **Apply to solo battle** or **Create room**. Only the resulting sizes enter the battle plan. The lesson title is a room label. There are no subject-specific equipment unlocks. Session XP is independent of solo campaign rank. This version has no live gradebook or school account connection.

![Classroom settings](preview/classroom.jpg)

## Moving around

- Choose **Infantry** or **Drone**. Use WASD or the arrow keys. The physical keys work with Latin and Arabic layouts. Move the circular pad with a mouse or touch if you prefer.
- **Infantry** captures the mouse on desktop. Press **L** to release it and show the pad, then drag the view to look around. Press **L** again or select **Mouse look** to recapture. Tab opens Command. If the browser releases the mouse or declines capture, Infantry stays active.
- **Drone** turns in place when you drag. Q and E adjust altitude. Manual movement cancels tracking. The map still sends the drone to a location. Clicking the 3D view only gives an order when a move or support order is selected.
- The top left shows movement speed. If a wall, roof edge or vehicle blocks walking, step sideways or back. Switch to Command with Tab to issue orders.

| Drone | Infantry with the mouse released |
| --- | --- |
| ![Drone controls](preview/drone-controls.jpg) | ![Infantry pad](preview/infantry-controls.jpg) |

## Start a battle

1. In **Overview**, choose the size of each army independently (2,500, 10,000 or 25,000). Choose battle intensity, duration, opening attack and starting view. The defaults are playable. **Advanced options** contains attack timing and coverage, lighting, speed and seed.
2. Optionally open **Armies** for equipment, staffing and supplies or **Positions** to set lead companies and opening orders. Drag a unit inside its deployment lane to reposition it. Save or load a plan in this browser.
3. Click **Review battle** to check both armies. The clock waits for **Start battle**. Open **?** with the keyboard during play for controls specific to the current view.
4. **Command** lets you select a blue callsign and right-click its destination. **Hold** stops movement and **Auto** restores the AI commander. **More orders** opens reserves, support and logistics.
5. In **Drone**, fly with WASD, descend with Q and climb with E. Drag to rotate, scroll to zoom, press G to hover or H to return to the selected front. **Infantry** joins the fight on foot. Tab returns to Command.

## Inside Ashen Pass

195 urban buildings have walkable interiors, including 136 with multiple levels. Enter through a yellow-trimmed doorway. At the ladder, T climbs one floor, Y descends, and T on the roof descends. Nearby AI soldiers can take shelter and snipers can use the ladders. Damaged structures lose floors in stages as integrity falls. A lethal hit can still destroy the entire building at once. Structural failure is scripted by damage thresholds.

On foot, press **G** on clear, dry ground. Stand still for four simulated seconds. Movement, shooting and incoming damage interrupt digging. Trenches lower the floor and block low shots. The limit is 16 per battlefield. In travel mode G keeps its auto-run function.

Player and nearby infantry rounds travel in segments with gravity, hit the first obstruction and can be intercepted by a friendly soldier. Friendly fire is blocked. Distant company fire uses sampled outcomes for performance. Watch for bleeding and use X, find a medic or reach a field hospital. Blood loss and wound effects are simplified game mechanics.

Available APCs approach advancing units and pick up to ten nearby soldiers at a time. They release passengers near the destination, under contact or when the vehicle can no longer continue. Boarding uses simulation state. There is no vehicle control in Infantry.

## How movement works

A company has an assigned destination and a shorter movement order. Opposing footprints slow or stop inward movement before the two formations cross. A stronger formation can force a weaker one back. A lateral move or withdrawal remains possible. Outside the central city, squads spread out behind the lead element.

Ashen Pass has a 46 m street grid. Columns advance through successive intersections, pause for 3–6 simulated seconds and continue when the front allows. The command panel reports movement, checks and contact. At close zoom the next junction is marked in gold and recent friendly crossings in cyan for up to 90 seconds. These are movement records. They do not certify that every nearby alley is clear. The other fronts use open-terrain movement.

Fresh deployments look for a clear approach near the friendly line with 100 m of enemy infantry clearance. Resuming an existing position or entering travel mode preserves the chosen location. Players can still close the distance on foot. The battle uses formation steering at a distance and individual steering near the player. Tight corners, a flanking move or player orders can still bring individual soldiers closer together.

## Run

Use Node 22+ and npm inside this directory.

~~~sh
npm ci
npm test
npm run build
~~~

Open **Ashen-Pass.html** in a desktop WebGL 2 browser with hardware acceleration. The build embeds the models, code, voices and fonts. Start battle enables audio. Press M to mute or unmute. The settings panel has a volume slider and a radio voice switch. Balanced is the default. Select High for dynamic shadows or Low to reduce the rendering load. A fresh game starts with 50,000 soldiers and an open-ended clock that shows elapsed time. Peace or surrender ends that battle. Settings also offers 5,000 and 20,000 soldiers and timed battles of 30, 35, 45 or 60 minutes on restart. The higher score wins when the countdown ends.

## Direct a formation

1. Click a cyan battalion label (A1 through E5) or its card in **Battalions**. Ctrl-click to add or remove another, use **+ Group**, or hold Ctrl and drag a box on the map.
2. Right-click a destination on the map or drone image. Alternatively, select **Move to** and click the ground. Group orders give battalions separate destinations. **Hold** stops them and **Auto** hands movement back to their commanders.
3. Click open ground on the map to send the drone there. Expand the live feed or open **Drone**. Use **Track** to follow a formation, **WASD** to pan, drag to rotate, and **V** for overhead view. Inspect the terrain at 1×, 2× or 4×. The drone takes time to arrive. Its sensor checks the camera frame and line of sight twice per second. It is an unarmed virtual camera with no damage or battery model.
4. Choose a reserve specialty and press **Call reserves**. Each eligible selected battalion mobilizes one available company. The timer covers assembly. Troops then travel from the rear. Attach available AI armor for an escort or release it for other duties.
5. Open **Rear support** to set a priority per division. Transport cuts mobilization from 40 to 24 seconds and speeds supply trucks. Medical shortens treatment. Engineers repair damaged infrastructure over time. Use **Fire support** for separate requests.

| New battle at full strength | Per side | Both armies |
| --- | ---: | ---: |
| Deployed | 7,500 | 15,000 |
| Reserve | 10,000 | 20,000 |
| Rear support | 7,500 | 15,000 |

The top counters include the entire living roster. The lower panel under More orders separates your fielded, reserve, support and mobilizing personnel. Off-map staff provide services without occupying ground, spotting enemies or taking damage. The opposing commander can commit reserves as conditions change. Loading an older save without duty assignments preserves its deployed formations. Start a new battle to use this split.

![Additional orders](preview/advanced.jpg)

## Read the battle

Select a sector, then open **More orders** and **Report**. Compare companies moving, companies in contact, recent sightings and low ammunition. Select **Locate supply truck** to jump to the truck or **View latest contact** to find the most recent report. The panel pauses the simulation while open.

![A supply dispatch and a new outpost](preview/report.jpg)

A red ring is a dated observation. A sighting stays at the observed location when the enemy moves away. Older rings widen, fade and disappear after 36 seconds. The sector indicators show control, which can outlast a sighting. The command map still shows fixed landmarks, nearby aircraft passes and both factions' overall strength. A clear area on this map can contain unseen troops.

Three of five posts are needed for control to swing to one side. An infantry company counts toward the nearest post within 205 m, even when it has marched into a different sector. Strength, proximity, morale and ammunition change its influence. Tanks and APCs can add support to friendly troops there. A lone vehicle cannot capture a sector. When both factions lose their majority, sector control drifts toward a contested state.

## Leave the pass

In Command, drag the map in any direction and **Shift-click** a point to travel there immediately. On foot, press **U** to travel over walls and water. Use **G** for auto-run and hold **Shift** to boost from 14 to 48 m/s. Press S to stop auto-run. Press U again on clear ground or water to resume combat. Travel mode temporarily removes your soldier from combat and post capture. The rest of the war continues. Regular infantry swim automatically, even if a bridge has been destroyed.

Press **Tab** for Command, then **Return to position** in the live feed to continue with your health, equipment and heading. **Deploy** starts a fresh soldier on the friendly approach. Press **H** in Command or Drone to find Ashen Pass again.

To take a formation with you, choose a division or battalion, click **Move to**, then click its destination. The line shows the route from the lead company. The compass points to the selected battalion's destination in Deploy. Each **Advance** extends the route another 500 m. An initial Advance heads north from the selected post. **Hold** stops a march at the current location. **Auto** releases the custom route. A whole-division march includes assigned tanks and APCs subject to fuel and collision rules. Troops remain in the simulation while you travel and take time to reach their destinations.

A march to land at least 720 m from the selected sector centre sets a forward post. Each division can maintain one. Keep troops within 230 m or stand within 65 m in Deploy. Control builds over time. It falls when the site is abandoned or opponents outnumber your forces. An occupied, supplied and uncontested post earns a point every five seconds. Look for the outpost status in **Report**. A direct truck delivery or airlift creates a temporary supply cache. Airdrops can reach beyond the road network.

| A division on the move | Beyond the eastern shore |
| --- | --- |
| ![Command route](preview/route.jpg) | ![Travel mode](preview/frontier.jpg) |

## First orders

1. Select a sector A–E. Zoom in to see five posts, friendly and hostile field hospitals and individual troop positions. Cyan marks friendly forces, red rings show the last known enemy positions and amber marks contested positions. The overview samples soldiers and shows selected unit symbols.
2. Choose the division or a battalion in Sector Command. Issue Advance, Hold or Withdraw. A new division order clears subordinate overrides. Auto restores inherited orders for that battalion. Select Cobalt at Ashen Pass to fight at the eastern post instead of the central boulevard.
3. Click Infantry to deploy. Cyan diamonds identify nearby allies. Green plus signs identify medics. The gold arrow points toward the post. Standing within 55 metres contributes capture pressure. There are five seconds of entry protection. Aircraft, armor and ships remain under AI control.
4. Open More and click the rank in the header to inspect the service record. Experience comes from securing sectors, defending posts on foot, hits and victory. The command desk stays available at every rank.

| Action | Controls |
| --- | --- |
| Map navigation | Drag, wheel or zoom buttons |
| Support from Command or Drone | 1–6 and select a point, Esc cancels |
| Drone camera | WASD, Shift, drag, wheel, V aerial, Q/E altitude, G hover, H recenter |
| Enter combat | Infantry captures the mouse. L releases or recaptures it |
| Movement | WASD, arrows or pad, Shift sprint, hold C or Ctrl to crouch, Z prone or stand |
| Maneuver | Q / E lean, Space climbs a low barrier or freestanding wall directly ahead |
| Weapons | 1 rifle, 2 sidearm, left fire, hold right to aim, B rifle fire mode, R reload, I inspect |
| Treatment | X uses a dressing. Approach a friendly field hospital to heal and replenish |
| Field orders | F after promotion, with a nearby friendly company |
| Return to Command | Tab from Infantry |
| Pause | P in Infantry, Space otherwise |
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

The opening attack uses available forces and the chosen delay. Observers check lines of sight. Commanders can divert an existing reserve company to investigate a report. Automated air support requires recent observations, a working supply link, activity, fuel and space around friendly companies. Each army has a limited armored reserve based on its equipment settings. Reinforcements depart from HQ. Player barrage and naval orders reserve eight rounds from live guns. Each launch has a separate event and flight. Destroying the gun cancels unfired rounds.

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

X is east, negative Z is north and Y is up. Units are metres and seconds. Use one simulation owner and drain events after stepping. src/main.js connects the UI, renderer and controls. src/battle.js and src/command.js run combat and the command chain. src/front.js resolves street movement, separation and infantry entry. src/staging.js handles deployment. src/command-ui.js handles selection and the order panel. src/forces.js manages reserves, escorts and rear support. src/recon.js runs the drone camera and observations. src/operations.js handles reports, relief, forward posts and priorities. src/logistics.js handles deliveries and local stores. src/infantry.js steers nearby soldiers. src/city.js supplies cover and shot intersections. src/terrain.js, src/frontier.js, src/map.js and src/land.js provide surface queries, terrain streaming, the tactical map and lighting. src/army.js loads the Blender meshes. src/pilot.js controls the player. src/effects.js, src/smoke.js, src/audio.js and src/voices.js supply effects and audio. src/campaign.js manages snapshots.

The repository includes the Blender source in art/Vehicles.blend and the runtime model is art/kit.glb. With Blender 4.3 available, npm run art regenerates both from art/build.py and overwrites manual changes. The original spoken cues were rendered with meSpeak 2.0.2. Only the audio output is embedded. Three.js and font licenses are bundled with the build.

## Views

[Previous command map](https://github.com/AnasAbuJamal/myFirstRepostory/blob/dca9518be935fdd173d9f989cf50eecf1ab0e618/war-system/preview/command.jpg)

| Drone surveillance | Rear support |
| --- | --- |
| ![Survey](preview/drone.jpg) | ![Division services](preview/staff.jpg) |

![Infantry deployment](preview/foot.jpg)

## Scale and limits

The renderer keeps a 9 × 9 grid of terrain tiles around the camera, varying resolution with distance and altitude. The tactical map has its own bounded survey cache. Returning to a tile rebuilds its terrain, vegetation and saved craters. There is no fixed travel wall. Extremely large coordinates can still lose rendering precision. Fast jumps can briefly pause while new tiles are generated.

The five main sectors, named cities, hospitals and original AI fronts remain in the central region. New terrain adds highlands, trees, rocks, grass and a second coast. Crossing the water uses a surface-height model. Route lines show direct orders. They do not promise a navigable road or a fuel source. Outlying regions have no automatic city or enemy spawner.

The AI uses a 320-metre spatial index and schedules decisions for groups. Near the player, within 151 metres, individual soldiers steer around obstacles and one another. Distant soldiers share formation decisions and use individual offsets. Casualty, medical and capture systems are approximations. Steering can stall or clip on complex geometry. Explosions modify the visible terrain while movement uses base elevation. Only marked houses have simulated rooms. Distant squads use simplified movement. Frame rate depends on hardware.

Design references reviewed include [Recoil QuadField](https://github.com/beyond-all-reason/RecoilEngine/blob/master/rts/Sim/Misc/QuadField.cpp) for spatial partitioning and [OpenRA SquadManagerBotModule](https://github.com/OpenRA/OpenRA/blob/bleed/OpenRA.Mods.Common/Traits/BotModules/SquadManagerBotModule.cs) for squad update scheduling. The implementation here is original.

## Verification

Run `npm test` for the regression suite. Run `node test/longrun.mjs 77` for a 37-minute, 50,000-person open-ended battle at a 50 ms simulation step. The log separates priority changes, captures including recaptures, changes between opposing owners, deliveries by faction and final roster checks. Save and restore are checked at the end. This test has no renderer or player input and does not predict frame rate.

An earlier 37-minute simulation with seed 77 recorded 12 changes of ownership between opposing factions and 23 deliveries across five fronts. The final snapshot restored successfully.

### Opposing infantry spacing

Run **node test/spacing.mjs** for the default 50,000 roster and seed 77. Supply an optional path to an earlier src/battle.js for comparison. The test counts pairs of living opposing soldiers less than 25 metres apart in the horizontal plane. It excludes reserves, rear staff and evacuated patients. It samples at specified times without a player or custom orders.

| Time | Drone Command (dca9518) | Battle Lines |
| --- | ---: | ---: |
| Start | 180 | 0 |
| 30 seconds | 2,228 | 0 |
| 1 minute | 4,086 | 0 |
| 2 minutes | 5,530 | 0 |
| 5 minutes | 3,485 | 0 |
| 10 minutes | 2,925 | 0 |
| 20 minutes | 912 | 0 |
| 35 minutes | 894 | 0 |

These counts describe sampled instants for one seed. They are neither a minimum distance guarantee nor a measurement of player encounters. The two-minute sample has 15,166 deployed personnel in Battle Lines and 15,281 in Drone Command. The count of pairs can include the same soldier more than once.
