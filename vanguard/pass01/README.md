# Vanguard — pass 01
Scope: improve existing procedural facades without adding gameplay systems. Use the original uploaded LumenVale-Vanguard-Combined-Arms(1).html as the input. Run:
`node build.mjs "LumenVale-Vanguard-Combined-Arms(1).html" "LumenVale-Vanguard-Pass01.html"`
The patch replaces the shared facade generator only; the original coordinates, stations, construction and gameplay rules are untouched.

Changes: deterministic palette variants, window frames/sills, floor bands, entrances, academy tower details, house roofs and WebGL instanced geometry with a software fallback.

Browser checks: capital loaded, six stations present, nine streamed chunks, no page errors during initial load, map opened and capital reopened. Software renderer was used; instancing/GPU performance still needs verification. Software mesh count rose from 1,824 to 2,539; optimization is still needed.

Reference: https://threejs.org/docs/pages/InstancedMesh.html and https://github.com/mrdoob/three.js (MIT). No external assets copied. Original game remains a separate input, not committed in this branch.

Next pass: optimize fallback and improve the existing terrain, landscaping and HUD layout. Start by rereading the latest source, context and screenshots; test and commit the changes.
