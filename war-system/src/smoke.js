import * as T from "three";
import { random } from "./terrain.js";
// Nearby plumes sample a scrolling, three-dimensional density field.
// Distant smoke shares the simpler billboard pool.
export function smokeVolumes(scene) {
  const n = 48,
    r = random(924),
    field = new Uint8Array(n ** 3);
  for (let i = 0; i < field.length; i++) field[i] = Math.floor(r() * 256);
  const tex = new T.Data3DTexture(field, n, n, n);
  tex.format = T.RedFormat;
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping;
  tex.needsUpdate = true;
  const cube = new T.BoxGeometry(1, 1, 1),
    plumes = [];
  function make() {
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      uniforms: { cloud: { value: tex }, age: { value: 0 } },
      vertexShader: `
    varying vec3 fromEye;
    varying vec3 vEye;
    void main(){
     vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
     fromEye=position-vEye;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    precision highp sampler3D;
    uniform sampler3D cloud;uniform float age;
    varying vec3 fromEye;varying vec3 vEye;
    void main(){
     vec3 d=normalize(fromEye);
     vec3 a=(-.5-vEye)/d,b=(.5-vEye)/d;
     vec3 nearT=min(a,b),farT=max(a,b);
     float start=max(0.,max(nearT.x,max(nearT.y,nearT.z)));
     float span=min(farT.x,min(farT.y,farT.z))-start;
     vec4 result=vec4(0.);
     for(int i=0;i<15;i++){
      vec3 p=vEye+d*(start+span*(float(i)+.5)/15.);
      float h=p.y+.5;
      vec3 uv=p*vec3(.135,.28,.135)-vec3(age*.009,age*.043,0.);
      float n=texture(cloud,uv).r*.63+texture(cloud,uv*2.47).r*.24+texture(cloud,uv*5.7).r*.13;
      float width=.135+.22*h;
      float rho=(width-length(p.xz-vec2(h*h*.24-.08,0.)))*2.+n-.62;
      float density=smoothstep(-.07,.28,rho)*(1.-smoothstep(.59,1.,h));
      float f=(1.-result.a)*density*span*.32;
      vec3 color=mix(vec3(.045,.036,.033),vec3(.28,.244,.206),clamp(n*.87-p.x*.6+h*.26,0.,1.));
      color+=vec3(1.,.19,.014)*max(0.,n-h*3.)*max(0.,1.-age/3.);
      result+=vec4(color*f,f);
     }
     if(result.a<.008)discard;
     gl_FragColor=vec4(result.rgb/result.a,result.a*smoothstep(0.,.65,age)*(1.-smoothstep(5.,9.,age)));
     #include <colorspace_fragment>
    }`,
    });
    const o = new T.Mesh(cube, mat);
    scene.add(o);
    plumes.push(o);
    return o;
  }
  return {
    add(x, y, z, size) {
      const o =
        plumes.find((o) => !o.visible) || (plumes.length < 5 ? make() : null);
      if (!o) return;
      o.visible = true;
      o.material.uniforms.age.value = 0;
      o.position.set(x, y + size * 1.13, z);
      o.scale.set(size * 1.83, size * 2.26, size * 1.83);
    },
    update(dt) {
      for (const o of plumes)
        if (o.visible) {
          const a = o.material.uniforms.age;
          a.value += dt;
          o.position.x += dt * 1.55;
          o.position.y += dt * 0.85;
          if (a.value >= 9) o.visible = false;
        }
    },
  };
}
