import * as T from "three";

import { random, clamp, noise, road, height, shore, river } from "./terrain.js";
export { noise, road, height };
const r = random(789),
  table = Float32Array.from({ length: 65536 }, () => r());
const obj = new T.Object3D();
export function instances(scene, g, mat, n, shadow = false) {
  const mesh = new T.InstancedMesh(g, mat, n);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  return mesh;
}
export function put(mesh, x, y, z, w, h, l, c, ry = 0, rx = 0, rz = 0) {
  let i = mesh.count++;
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz, "YXZ");
  obj.scale.set(w, h, l);
  obj.updateMatrix();
  mesh.setMatrixAt(i, obj.matrix);
  if (c !== null) mesh.setColorAt(i, new T.Color(c));
}
function hills(scene) {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    fog: false,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying float elevation;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nelevation=position.y;",
      );
    s.fragmentShader =
      "varying float elevation;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `outgoingLight=mix(vec3(.665,.594,.484),outgoingLight,.13+.57*smoothstep(0.,790.,elevation));
  #include <opaque_fragment>`,
      );
  };
  for (let k = 0; k < 3; k++) {
    const g = new T.PlaneGeometry(1, 1, 480, 34),
      pos = g.attributes.position,
      cols = [];
    for (let i = 0; i < pos.count; i++) {
      let a = ((i % 481) * Math.PI) / 240,
        f = Math.floor(i / 481) / 34;
      let x = Math.sin(a),
        z = Math.cos(a),
        d = 8670 + k * 780 + f * 900;
      let q = 0;
      for (let j = 1; j <= 64; j *= 2)
        q +=
          Math.abs(
            noise(100 + (x * d * j) / 600, 100 + (z * d * j) / 600) - 0.49,
          ) * Math.pow(j, -0.83);
      let y = -75 + Math.pow(f, 0.8) * (220 + 192 * k + q * (360 + 122 * k));
      pos.setXYZ(i, x * d, y, z * d);
      let c = new T.Color([0x545d60, 0x878484, 0x9b9290][k]).lerp(
        new T.Color(0xe6d2b6),
        0.42 * (1 - f),
      );
      if (y > 980 + noise(x * 80, z * 80) * 210)
        c.lerp(new T.Color(0xf4e8d8), 0.45);
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    scene.add(new T.Mesh(g, mat));
  }
}
function texture() {
  const data = new Uint8Array(512 * 512 * 4);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4;
      data[i] = 255 * noise(x / 2, y / 2);
      data[i + 1] = 255 * r();
      data[i + 2] = 255 * table[(x & 255) + (y & 255) * 256];
      data[i + 3] = 255;
    }
  let t = new T.DataTexture(data, 512, 512);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
function sky(scene, map) {
  const mesh = new T.Mesh(
    new T.SphereGeometry(18200, 48, 24),
    new T.ShaderMaterial({
      uniforms: { day: { value: 1 }, noiseMap: { value: map } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float day;uniform sampler2D noiseMap;varying vec3 v;
 void main(){
 vec3 p=normalize(v);float h=max(.001,p.y);vec3 light=normalize(vec3(-.51,.23,-1.));
 float glow=max(0.,dot(p,light));
 vec3 sky=mix(vec3(.96,.76,.52),vec3(.114,.256,.378),smoothstep(.0,.61,h));
 vec2 uv=p.xz/(h+.04)*.009;
 float f=0.;float a=.53;
 for(int j=0;j<6;j++){f+=a*texture2D(noiseMap,uv).r;uv=uv*2.13+.33;a*=.51;}
 sky=mix(sky,mix(vec3(.99,.901,.742),vec3(.30,.32,.34),smoothstep(.46,.86,f)),smoothstep(.4,.68,f)*.92);
 sky+=vec3(1.,.66,.32)*(.88*pow(glow,9.)+.75*pow(glow,150.)+3.*pow(glow,3200.));
 gl_FragColor=vec4(mix(vec3(.017,.032,.076)+sky*.047,sky,day),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  mesh.renderOrder = -20;
  scene.add(mesh);
  return mesh;
}
export function landscape(scene) {
  const map = texture(),
    dome = sky(scene, map);
  hills(scene);
  const g = new T.PlaneGeometry(1, 1, 490, 490);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position,
    colors = [];
  function coord(f) {
    return f * 420 + Math.sign(f) * Math.max(0, Math.abs(f) - 0.365) * 9020;
  }
  for (let i = 0; i < p.count; i++) {
    const x = coord(p.getX(i) * 2),
      z = coord(p.getZ(i) * 2),
      y = height(x, z);
    p.setXYZ(i, x, y, z);
    const c = new T.Color(0x635840)
      .lerp(new T.Color(0xb19a63), noise(x * 0.034, z * 0.034))
      .lerp(new T.Color(0x5a6141), noise(x * 0.009, z * 0.009) * 0.84);
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => {
    s.uniforms.soil = { value: map };
    s.vertexShader =
      "varying vec3 ground;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nground=position;",
      );
    s.fragmentShader =
      "uniform sampler2D soil; varying vec3 ground;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  vec2 uv=ground.xz;
  vec2 t=texture2D(soil,uv*.034).rg;
  float large=texture2D(soil,uv*.00081).r;
  float fine=texture2D(soil,uv*.153).r;
  float lane=abs(uv.x-4.*sin((uv.y-90.)/34.)-8.*sin((uv.y-85.)/97.));
  float path=min(lane,abs(uv.y+109.+11.*sin(uv.x*.025))*1.42);
  float tracks=abs(lane-1.58);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.61,.434,.211),smoothstep(3530.,3980.,uv.x));
  vec3 dirt=vec3(.39,.262,.15)*(.73+.36*large+.16*smoothstep(.18,.58,tracks+t.g*.18)+.026*sin(lane*32.+t.r));
  float scorched=1.-step(.04,diffuseColor.b);
  diffuseColor.rgb=mix(diffuseColor.rgb,dirt,(1.-scorched)*(1.-smoothstep(3.7,5.9,path+t.r*.76+large)));
  vec2 district=uv+vec2(0.,115.);
  float mask=1.-smoothstep(227.,239.,max(abs(district.x),abs(district.y)));
  vec2 grid=abs(mod(district+23.,46.)-23.);
  float distRoad=min(grid.x,grid.y);
  vec3 city=mix(vec3(.125,.126,.118),vec3(.32,.287,.23),smoothstep(4.7,4.88,distRoad));
  city+=vec3(.25,.22,.15)*(1.-smoothstep(.06,.15,distRoad))*step(.44,fract((uv.x+uv.y)/6.));
  city+=vec3(.27,.26,.22)*(1.-smoothstep(.05,.19,abs(distRoad-4.1)));
  diffuseColor.rgb=mix(diffuseColor.rgb,city,mask*(1.-scorched)*.94);
  diffuseColor.rgb*=.21+.39*t.r+.41*t.g+.42*fine+.36*large;
  `,
      );
  };
  const terrain = new T.Mesh(g, mat);
  terrain.receiveShadow = true;
  scene.add(terrain);
  const ocean = new T.Mesh(
    new T.PlaneGeometry(4200, 14000),
    new T.MeshPhongMaterial({
      color: 0x21576d,
      shininess: 85,
      specular: 0x80969a,
    }),
  );
  ocean.position.set(7050, -1, 0);
  ocean.rotation.x = -Math.PI / 2;
  scene.add(ocean);
  const channel = new T.PlaneGeometry(46, 13000, 1, 900);
  channel.rotateX(-Math.PI / 2);
  const pts = channel.attributes.position;
  for (let i = 0; i < pts.count; i++)
    pts.setX(i, pts.getX(i) + river(pts.getZ(i)));
  let water = new T.Mesh(channel, ocean.material);
  water.position.y = -1.5;
  scene.add(water);
  const sun = new T.DirectionalLight(0xffdfaa, 3.15);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -78,
    right: 78,
    top: 75,
    bottom: -75,
    near: 5,
    far: 440,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.06;
  const hemi = new T.HemisphereLight(0xe2efff, 0xc0a48a, 1.72);
  scene.add(sun, sun.target, hemi);
  scene.fog = new T.FogExp2(0xd5c9b3, 0.00255);
  // Update local vertices rather than rebuilding the battlefield on every impact.
  const chunks = new Map(),
    baseY = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const key = Math.floor(p.getX(i) / 32) + 1024 * Math.floor(p.getZ(i) / 32);
    if (!chunks.has(key)) chunks.set(key, []);
    chunks.get(key).push(i);
    baseY[i] = p.getY(i);
  }
  function crater({ x, z, r }) {
    const radius = r * 0.52;
    if (x > shore(z) - 32 || Math.abs(x - river(z)) < 25) return;
    let dirty = false;
    for (let a = Math.floor(x / 32) - 1; a <= Math.floor(x / 32) + 1; a++)
      for (let j = Math.floor(z / 32) - 1; j <= Math.floor(z / 32) + 1; j++) {
        const list = chunks.get(a + 1024 * j);
        if (!list) continue;
        for (let i of list) {
          let d = Math.hypot(p.getX(i) - x, p.getZ(i) - z) / radius;
          if (d >= 1) continue;
          const depth = Math.min(1.5, r * 0.073) * (1 - d * d) ** 2;
          p.setY(i, Math.min(p.getY(i), baseY[i] - depth));
          const color = g.attributes.color;
          color.setXYZ(i, 0.083, 0.053, 0.032);
          dirty = true;
        }
      }
    if (dirty) {
      p.needsUpdate = true;
      g.attributes.color.needsUpdate = true;
    }
  }
  const lights = instances(
    scene,
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ color: 0xffcd84 }),
    6500,
  );
  const dayFog = new T.Color(0xd5c9b3),
    nightFog = new T.Color(0x172331);
  let last = -1;
  function lighting(b, mode) {
    const day =
      mode === "day"
        ? 1
        : mode === "night"
          ? 0
          : clamp(0.54 + 0.78 * Math.cos((b.time * Math.PI) / 410), 0, 1);
    dome.material.uniforms.day.value = day;
    hemi.intensity = 0.39 + day * 1.33;
    sun.intensity = 0.22 + day * 2.93;
    scene.fog.color.copy(nightFog).lerp(dayFog, day);
    const state =
      b.damage * 100 +
      b.points.reduce((q, p) => q + (p.power > b.time ? 1 << p.id : 0), 0);
    lights.visible = day < 0.47;
    if (!lights.visible || last === state) return;
    last = state;
    lights.count = 0;
    for (const h of b.houses) {
      if (
        h.hp < h.max * 0.68 ||
        !["house", "urban", "tower"].includes(h.kind) ||
        b.closest(h).power > b.time
      )
        continue;
      for (let k = 0; k < h.floors; k++)
        for (let s of [-1, 1]) {
          const x = h.x + (h.kind === "urban" ? 1.45 : 0);
          put(
            lights,
            x,
            h.base + k * 3.98 + 2,
            h.z + (h.l + 0.18) * s,
            1.1,
            1,
            0.13,
            null,
          );
        }
    }
    lights.instanceMatrix.needsUpdate = true;
  }
  return { terrain, sun, dome, crater, lighting };
}
// Paint an alpha-tested fir branch canopy once, then cross three planes per tree.
function needles() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 768;
  const c = canvas.getContext("2d"),
    rand = random(122);
  function stroke(x, y, a, b, w, v) {
    c.strokeStyle = "rgb(" + v + "," + v + "," + v + ")";
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  for (let i = 0; i < 350; i++) {
    let f = rand(),
      y = 12 + f * 628,
      x = 192 + (rand() - 0.5) * 17,
      side = i % 2 ? 1 : -1;
    let width = (0.31 + rand() * 0.69) * (14 + f ** 0.62 * 156),
      tone = Math.floor(115 + rand() * 102);
    let end = x + side * width,
      dip = width * (0.28 + rand() * 0.52);
    stroke(x, y, end, y + dip, 4, 92);
    for (let j = 0; j < 46; j++) {
      let t = j / 46,
        xx = x + t * side * width,
        yy = y + t * dip + Math.sin(t * 3) * 6;
      let len = (2 + rand() * 22) * (1 - t * 0.55);
      stroke(
        xx,
        yy,
        xx + side * len * 0.8,
        yy + len * (rand() - 0.34) * 1.9,
        2 + rand() * 5,
        tone + (j % 7) * 5,
      );
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function nature(scene, buildings) {
  const matte = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const wood = instances(scene, new T.BoxGeometry(), matte, 5000, true);
  const stone = instances(
    scene,
    new T.DodecahedronGeometry(0.5),
    matte,
    2800,
    true,
  );
  const foliage = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    map: needles(),
    alphaTest: 0.39,
    alphaToCoverage: true,
  });
  const leaf = instances(scene, new T.PlaneGeometry(), foliage, 12000, true);
  for (let i = 0; i < 3850; i++) {
    let x = (r() - 0.5) * (i < 700 ? 600 : 10300),
      z = (r() - 0.5) * (i < 700 ? 580 : 9500);
    if (
      (Math.abs(x) < 230 && Math.abs(z + 115) < 230) ||
      Math.abs(road(z) - x) < 9 ||
      Math.abs(z + 110) < 6 ||
      (Math.abs(x) < 12 && z > 0) ||
      buildings.some((b) => Math.abs(x - b.x) < 10 && Math.abs(z - b.z) < 10)
    )
      continue;
    if (x > 3660 || Math.abs(x - river(z)) < 30 || noise(x / 68, z / 68) < 0.38)
      continue;
    let y = height(x, z),
      h = 6 + r() * 13,
      w = h * (0.4 + r() * 0.27),
      col = new T.Color(0x58623e).multiplyScalar(0.68 + r() * 0.9);
    put(wood, x, y + h * 0.3 - 0.5, z, 0.38, h * 0.66, 0.38, 0x3f3126);
    for (let j = 0; j < 3; j++)
      put(
        leaf,
        x,
        y + h * 0.56,
        z,
        w,
        h * 0.91,
        1,
        col,
        j * 1.047 + r() * 0.32,
      );
  }
  for (let i = 0; i < 2700; i++) {
    let x = (r() - 0.5) * 390,
      z = (r() - 0.5) * 380,
      w = r() ** 4 * 2 + 0.1;
    if (Math.abs(z + 115) < 230) continue;
    if (Math.abs(x - road(z)) < 4) w *= 0.1;
    put(
      stone,
      x,
      height(x, z),
      z,
      w,
      w * 0.82,
      w * 1.5,
      new T.Color(0x8a806f).multiplyScalar(0.5 + r() * 0.7),
      r() * 6,
      r(),
    );
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 40; i++) {
      let z = 277 - i * 3.6,
        x = road(z) + side * 9,
        y = height(x, z);
      if (i % 13 < 3) continue;
      put(wood, x, y + 0.6, z, 0.13, 1.64, 0.16, 0x59422d, 0, 0, r() * 0.15);
      if (i % 13 === 3) continue;
      let dx = road(z + 3.6) - road(z);
      for (let j of [0.56, 1.06])
        put(
          wood,
          x + dx / 2,
          y + j,
          z + 1.8,
          0.104,
          0.154,
          3.72,
          0x806444,
          Math.atan(dx / 3.6),
          0,
        );
    }
  }
  const vertices = [],
    color = [];
  for (let i = 0; i < 25000; i++) {
    const x = (r() - 0.5) * 146,
      z = 83 + (r() - 0.5) * 153;
    if (Math.abs(z + 115) < 230) continue;
    if (Math.abs(x - road(z)) < 4.1 + r() * 1.6) continue;
    const h = (0.15 + r() * 0.52) * (0.5 + noise(x * 0.28, z * 0.28)),
      y = height(x, z) - 0.115;
    const c = new T.Color(0xb6a060).multiplyScalar(0.49 + r() * 0.7);
    for (let j = 0; j < 4; j++) {
      let a = r() * 6.28,
        xx = x + r() * 0.6,
        zz = z + r() * 0.6;
      vertices.push(
        xx - 0.034,
        y,
        zz,
        xx + 0.034,
        y,
        zz + 0.07,
        xx + Math.cos(a) * 0.26,
        y + h * r() + 0.14,
        zz + Math.sin(a) * 0.21,
      );
      color.push(
        c.r * 0.22,
        c.g * 0.22,
        c.b * 0.22,
        c.r * 0.42,
        c.g * 0.42,
        c.b * 0.42,
        c.r,
        c.g,
        c.b,
      );
    }
  }
  let grass = new T.BufferGeometry();
  grass.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  grass.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  scene.add(
    new T.Mesh(
      grass,
      new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    ),
  );
}
