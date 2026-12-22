import {
  T,
  scene,
  camera,
  renderer,
  halo,
  group,
  box,
  cylinder,
  mat,
  mesh,
  batch,
  place,
  glow,
} from "./core.js";
const sun = new T.DirectionalLight(),
  ambient = new T.HemisphereLight(0xfffaff, 0xb79a85, 1);
scene.add(sun, ambient, sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, {
  left: -32,
  right: 32,
  top: 32,
  bottom: -32,
  near: 0.5,
  far: 145,
});
sun.shadow.normalBias = 0.026;
sun.shadow.bias = -0.00019;
const top = { value: new T.Color() },
  edge = { value: new T.Color() };
scene.fog = new T.FogExp2(edge.value, 0.0032);
let sky = new T.Mesh(
  new T.SphereGeometry(260, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { zenith: top, horizon: edge, sun: { value: new T.Vector3(0, 1, 0) }, haze: { value: 0.5 } },
    vertexShader:
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;uniform vec3 zenith,horizon,sun;uniform float haze;void main(){vec3 dir=normalize(v);float elev=smoothstep(-.08,.55,dir.y);vec3 sky=mix(horizon,zenith,elev);float rayleigh=pow(max(0.,1.-abs(dir.y)),2.2);sky+=vec3(.14,.18,.23)*rayleigh*haze;float disk=pow(max(0.,dot(dir,normalize(sun))),420.);float halo=pow(max(0.,dot(dir,normalize(sun))),18.)*.18;sky+=vec3(1.,.58,.25)*(disk+halo);gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  }),
);
scene.add(sky);
const disc = mesh(
  scene,
  new T.SphereGeometry(4, 24, 16),
  new T.MeshBasicMaterial({ color: 0xffefbd, fog: false }),
  0,
  0,
  0,
);
disc.castShadow = false;
const flare = halo(scene, 0, 0, 0, 60, 0xffbc64);
flare.material.fog = false;
const clouds = batch(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({map:glow,color:0xfff5e5,transparent:true,depthWrite:false,opacity:.49,side:T.DoubleSide}),100);
for (let i = 0; i < 100; i++) {
  let a = Math.floor(i / 5) * 2.4;
  place(
    clouds,
    i,
    100 * Math.sin(a) + Math.random() * 22,
    22 + 6 * Math.sin(3 * a) + Math.random() * 3,
    100 * Math.cos(a),
    9,
    2 + Math.random() * 3,
    6,a+Math.PI,
  );
}
const rain = batch(
  new T.BoxGeometry(),
  new T.MeshBasicMaterial({
    color: 0xb2c9d5,
    transparent: true,
    opacity: 0.42,
  }),
  450,
);
const night = new T.Color(0x081530),
  day = new T.Color(0x398bd9),
  warm = new T.Color(0xff9853),
  white = new T.Color(0xfff4df);
const moon = mesh(
  scene,
  new T.SphereGeometry(3, 20, 12),
  new T.MeshBasicMaterial({ color: 0xdceaff, fog: false }),
  0,
  0,
  0,
);
moon.castShadow = false;
const lunar = new T.DirectionalLight(0x9ab8ff);
scene.add(lunar, lunar.target);
export function light(hour, t, pos, { wet, hail, wind, season, blend }) {
  let a = ((hour - 6) * Math.PI) / 12,
    h = Math.sin(a) + 0.13 * Math.sin(((season + blend) * Math.PI) / 2),
    d = T.MathUtils.smoothstep(h, -0.16, 0.32),
    gold = Math.exp(-10 * h * h);

  top.value
    .copy(night)
    .lerp(day, d)
    .lerp(new T.Color(0x737f8c), wet * d);
  edge.value
    .set(0x273452)
    .lerp(new T.Color(0xffefd3), d)
    .lerp(warm, gold * 0.8)
    .lerp(new T.Color(0x8293a1), wet * d);
  scene.fog.color.copy(edge.value);
  scene.fog.density = 0.006 + gold*.003 + wet * 0.009;
  sky.position.copy(camera.position);
  clouds.material.opacity=d*.51;clouds.material.color.copy(edge.value);clouds.rotation.y = t * 0.006 + 0.03 * Math.sin(t * 0.09) * wind;
  let dir = new T.Vector3(-Math.cos(a) * 0.55, h, -1.15).normalize();
  sky.material.uniforms.sun.value.copy(dir);
  sky.material.uniforms.haze.value = 0.42 + wet * 0.5;
  disc.position.copy(camera.position).addScaledVector(dir, 190);
  flare.position.copy(disc.position);
  moon.position.copy(camera.position).addScaledVector(dir, -188);
  lunar.position.copy(pos).addScaledVector(dir, -72);
  lunar.target.position.copy(pos);
  lunar.intensity = (1 - d) * 0.51 * (1 - wet * 0.6);
  scene.environmentIntensity = 0.08 + d * (0.32 - 0.14 * wet);
  rain.material.opacity = hail ? 0.84 : 0.44;
  flare.material.opacity = (1 - wet) * T.MathUtils.smoothstep(h, -0.05, 0.15);
  disc.visible = wet < 0.8;
  sun.position.copy(pos).addScaledVector(dir, 70);
  sun.target.position.copy(pos);
  sun.color.copy(white).lerp(warm, gold);
  sun.intensity = 3.1 * T.MathUtils.smoothstep(h, 0, 0.32) * (1 - 0.82 * wet);
  ambient.intensity = 0.55 + d * 1.35;
  ambient.color.set(0x86aaff).lerp(white, d);
  renderer.toneMappingExposure = 1.08;
  rain.visible = wet > 0.28;
  if (rain.visible) {
    rain.count = Math.floor(wet * 450);
    for (let i = 0; i < rain.count; i++)
      place(
        rain,
        i,
        pos.x +
          12 * Math.sin(i * 37) +
          wind * ((t * 16 + i * 0.731) % 12) * 0.14,
        12 - ((t * 16 + i * 0.731) % 12),
        pos.z + 12 * Math.cos(i * 11),
        hail ? 0.064 : 0.012,
        hail ? 0.064 : 0.32,
        hail ? 0.064 : 0.012,
      );
  }
  rain.instanceMatrix.needsUpdate = true;
  return { wet, d };
}
