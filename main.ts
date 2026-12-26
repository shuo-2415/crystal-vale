// Crystal Vale — a complete 3D open-world browser game (TypeScript + Three.js).
// Everything is generated in code: no external assets, nothing to fail loading.
import * as THREE from "three";

/* ------------------------------------------------------------------ setup */
const app = document.getElementById("app");
if (!app) throw new Error("#app element missing");

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b7e8);
scene.fog = new THREE.Fog(0x9fc6ee, 90, 260);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 600);

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5d8a4a, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d8, 2.2);
sun.position.set(60, 90, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70; sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
sun.shadow.camera.far = 260;
scene.add(sun); scene.add(sun.target);

/* ------------------------------------------------------------- world data */
const WORLD = 150; // half-extent of playable area
function groundHeight(x: number, z: number): number {
  const d = Math.hypot(x, z);
  let h = Math.sin(x * 0.045) * Math.cos(z * 0.05) * 2.4
        + Math.sin(x * 0.013 + 1.7) * Math.cos(z * 0.017) * 4.5;
  h += THREE.MathUtils.smoothstep(d, 95, 175) * 26;          // rim mountains
  const lake = Math.hypot(x - 46, z - 52);
  h -= THREE.MathUtils.smoothstep(30 - lake, 0, 26) * 5.2;   // lake basin
  const flat = THREE.MathUtils.smoothstep(Math.hypot(x, z + 6), 6, 34);
  return h * (0.25 + 0.75 * flat);
}
const rand = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const mat = (c: number, flat = true) => new THREE.MeshStandardMaterial({ color: c, flatShading: flat, roughness: 0.9 });
function box(w: number, h: number, d: number, c: number, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
function cyl(rt: number, rb: number, h: number, c: number, seg = 10): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c));
  m.castShadow = true; m.receiveShadow = true; return m;
}
function cone(r: number, h: number, c: number, seg = 9): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(c));
  m.castShadow = true; return m;
}
const colliders: { x: number; z: number; r: number }[] = [];
const addCollider = (x: number, z: number, r: number) => colliders.push({ x, z, r });

/* ---------------------------------------------------------------- terrain */
{
  const geo = new THREE.PlaneGeometry(380, 380, 110, 110);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(0x63b04e), cDry = new THREE.Color(0xa8c256),
        cSand = new THREE.Color(0xe6d29a), cRock = new THREE.Color(0x8d9299),
        cSnow = new THREE.Color(0xf4f8ff), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = groundHeight(x, z);
    pos.setY(i, h);
    if (h < -1.4) tmp.copy(cSand);
    else if (h > 15) tmp.copy(cSnow);
    else if (h > 8) tmp.copy(cRock);
    else tmp.copy(cGrass).lerp(cDry, THREE.MathUtils.clamp((h + 2) / 9, 0, 1));
    const jitter = 0.94 + rand() * 0.12;
    colors.set([tmp.r * jitter, tmp.g * jitter, tmp.b * jitter], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  ground.receiveShadow = true;
  scene.add(ground);

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(27, 40),
    new THREE.MeshStandardMaterial({ color: 0x2e7fd9, transparent: true, opacity: 0.78, roughness: 0.25, metalness: 0.1 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(46, groundHeight(46, 52) + 2.1, 52);
  scene.add(water);
}

/* -------------------------------------------------------------- landmarks */
function house(x: number, z: number, ry: number, wall: number, roof: number): void {
  const g = new THREE.Group(), y = groundHeight(x, z);
  g.add(box(6, 3.6, 5, wall, 0, 1.8, 0));
  const r = cone(4.6, 2.6, roof, 4); r.position.y = 4.9; r.rotation.y = Math.PI / 4; r.scale.z = 0.82; g.add(r);
  g.add(box(1.1, 2.1, 0.15, 0x6b4423, 0, 1.05, 2.55));
  g.add(box(1, 1, 0.12, 0xffe9a3, -1.7, 2.1, 2.55));
  g.add(box(1, 1, 0.12, 0xffe9a3, 1.7, 2.1, 2.55));
  g.add(box(0.7, 1.6, 0.7, 0x9a9a9a, 1.8, 5.2, -1));
  g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); addCollider(x, z, 3.6);
}
house(-14, -18, 0.3, 0xf3e2c2, 0xb5502f); house(-24, -8, -0.4, 0xf7ecd4, 0x8a5a2b);
house(16, -22, 2.8, 0xe8d8b8, 0x7a4a8c); house(26, -12, 3.4, 0xf3e2c2, 0x2f6db5);
house(-6, -32, 0.1, 0xffffff, 0xc23b3b); house(6, 14, 1.2, 0xf7ecd4, 0x3f8c4f);

function tower(x: number, z: number, h: number, c: number, roofC: number): THREE.Group {
  const g = new THREE.Group(), y = groundHeight(x, z);
  const body = cyl(3.2, 4, h, c, 12); body.position.y = h / 2; g.add(body);
  const rim = cyl(3.9, 3.9, 1.2, c, 12); rim.position.y = h + 0.6; g.add(rim);
  const roof = cone(4.4, 4.5, roofC, 12); roof.position.y = h + 3.4; g.add(roof);
  const flag = box(2.2, 1.1, 0.08, 0xe23b3b, 1.1, h + 5.4, 0); g.add(flag);
  g.add(box(0.14, 2.4, 0.14, 0xdddddd, 0, h + 5.2, 0));
  g.add(box(1.4, 2.6, 0.2, 0x4a2f18, 0, 1.3, 3.85));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    g.add(box(0.8, 1.2, 0.15, 0xffe9a3, Math.sin(a) * 3.45, h * 0.68, Math.cos(a) * 3.45));
  }
  g.position.set(x, y, z); scene.add(g); addCollider(x, z, 4.4);
  return g;
}
tower(-52, -58, 26, 0xb9bec6, 0x37507e);          // castle tower (NW)
tower(74, 18, 20, 0xf2f2f2, 0xc23b3b);           // lighthouse (E)
tower(-78, 44, 16, 0xcbb59a, 0x6b4423);          // watchtower (W)

{ // windmill (NE) with rotating blades
  const x = 58, z = -64, y = groundHeight(x, z), g = new THREE.Group();
  const body = cyl(2.4, 3.6, 13, 0xf3e2c2, 10); body.position.y = 6.5; g.add(body);
  const roof = cone(3.4, 3.4, 0x8a5a2b, 10); roof.position.y = 14.6; g.add(roof);
  const blades = new THREE.Group(); blades.position.set(0, 12.4, 3.1);
  for (let i = 0; i < 4; i++) {
    const b = box(0.9, 7.5, 0.12, 0xffffff, 0, 3.4, 0);
    const holder = new THREE.Group(); holder.rotation.z = (i / 4) * Math.PI * 2; holder.add(b); blades.add(holder);
  }
  g.add(blades); g.position.set(x, y, z); g.rotation.y = -0.6; scene.add(g); addCollider(x, z, 4);
  (window as unknown as { __blades?: THREE.Group }).__blades = blades;
}
{ // stone arch (S) + standing stones (SW)
  const ax = -8, az = 78, ay = groundHeight(ax, az);
  const p1 = box(2.4, 11, 2.4, 0x9aa0a8, ax - 5, ay + 5.5, az);
  const p2 = box(2.4, 11, 2.4, 0x9aa0a8, ax + 5, ay + 5.5, az);
  const top = box(14, 2.6, 3, 0x878e99, ax, ay + 12, az);
  scene.add(p1, p2, top); addCollider(ax - 5, az, 2); addCollider(ax + 5, az, 2);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, x = -58 + Math.sin(a) * 9, z = 66 + Math.cos(a) * 9;
    const s = box(1.8, 4.5 + rand() * 2, 1.2, 0xa7adb6, x, groundHeight(x, z) + 2.2, z);
    s.rotation.y = a; s.rotation.z = (rand() - 0.5) * 0.16; scene.add(s); addCollider(x, z, 1.4);
  }
}
/* trees, rocks, flowers, clouds */
{
  const trunkG = new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6);
  const leafG = new THREE.ConeGeometry(1.9, 5.2, 7);
  const trunkM = mat(0x6b4423), leafM = mat(0x2e7d3f), leafM2 = mat(0x4c9a4c);
  let placed = 0;
  for (let i = 0; i < 420 && placed < 170; i++) {
    const x = (rand() - 0.5) * 300, z = (rand() - 0.5) * 300;
    if (Math.hypot(x, z) < 20 || Math.hypot(x - 46, z - 52) < 30) continue;
    const h = groundHeight(x, z); if (h > 9 || h < -1) continue;
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(trunkG, trunkM); trunk.position.y = 1.1; trunk.castShadow = true; t.add(trunk);
    const leaf = new THREE.Mesh(leafG, rand() > 0.5 ? leafM : leafM2);
    leaf.position.y = 4.6; leaf.castShadow = true; t.add(leaf);
    const s = 0.8 + rand() * 0.9; t.scale.setScalar(s);
    t.position.set(x, h, z); t.rotation.y = rand() * 6.28; scene.add(t);
    if (Math.hypot(x, z) < WORLD) addCollider(x, z, 0.8);
    placed++;
  }
  for (let i = 0; i < 70; i++) {
    const x = (rand() - 0.5) * 290, z = (rand() - 0.5) * 290, h = groundHeight(x, z);
    if (h < -1) continue;
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + rand() * 1.5, 0), mat(0x9298a1));
    r.position.set(x, h + 0.3, z); r.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    r.castShadow = true; scene.add(r);
  }
  const flowerColors = [0xff5d8f, 0xffd23f, 0xffffff, 0xb388ff];
  for (let i = 0; i < 160; i++) {
    const x = (rand() - 0.5) * 240, z = (rand() - 0.5) * 240, h = groundHeight(x, z);
    if (h < 0 || h > 7) continue;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), mat(flowerColors[i % 4], false));
    f.position.set(x, h + 0.45, z); scene.add(f);
  }
}
const clouds: THREE.Group[] = [];
for (let i = 0; i < 16; i++) {
  const g = new THREE.Group();
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.92 });
  for (let j = 0; j < 4; j++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(3 + rand() * 3.5, 7, 6), cm);
    s.position.set(j * 4 - 6 + rand() * 2, rand() * 1.4, rand() * 3); s.scale.y = 0.55; g.add(s);
  }
  g.position.set((rand() - 0.5) * 340, 52 + rand() * 22, (rand() - 0.5) * 340);
  scene.add(g); clouds.push(g);
}
const sunBall = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0xffe9a3, fog: false }));
scene.add(sunBall);

/* ----------------------------------------------------------------- player */
function buildHero(): { group: THREE.Group; swordArm: THREE.Group; legL: THREE.Mesh; legR: THREE.Mesh; armL: THREE.Mesh } {
  const g = new THREE.Group();
  const legL = box(0.34, 0.85, 0.38, 0x33507e, -0.24, 0.45, 0);
  const legR = box(0.34, 0.85, 0.38, 0x33507e, 0.24, 0.45, 0);
  const torso = box(0.95, 1.05, 0.55, 0x2f8c5f, 0, 1.42, 0);
  const belt = box(0.98, 0.22, 0.58, 0x6b4423, 0, 0.98, 0);
  const head = box(0.72, 0.72, 0.68, 0xf2c79b, 0, 2.32, 0);
  const hair = box(0.78, 0.3, 0.74, 0x5a3a1a, 0, 2.72, 0);
  const eyeL = box(0.1, 0.12, 0.05, 0x222222, -0.17, 2.36, 0.35);
  const eyeR = box(0.1, 0.12, 0.05, 0x222222, 0.17, 2.36, 0.35);
  const armL = box(0.3, 0.9, 0.34, 0x2f8c5f, -0.66, 1.45, 0);
  const swordArm = new THREE.Group(); swordArm.position.set(0.66, 1.85, 0);
  const armR = box(0.3, 0.9, 0.34, 0x2f8c5f, 0, -0.4, 0); swordArm.add(armR);
  const blade = box(0.09, 1.5, 0.2, 0xdfe6ee, 0, -1.45, 0.1); blade.rotation.x = 0.5; swordArm.add(blade);
  const guard = box(0.42, 0.1, 0.3, 0xc9a227, 0, -0.82, 0.02); swordArm.add(guard);
  const shield = box(0.12, 1.05, 0.85, 0x8a5a2b, -0.92, 1.35, 0.1);
  const cape = box(0.9, 1.5, 0.08, 0xb53a3a, 0, 1.35, -0.36); cape.rotation.x = 0.12;
  g.add(legL, legR, torso, belt, head, hair, eyeL, eyeR, armL, swordArm, shield, cape);
  return { group: g, swordArm, legL, legR, armL };
}
const hero = buildHero();
scene.add(hero.group);

/* ---------------------------------------------------- crystals & enemies */
interface Crystal { mesh: THREE.Group; taken: boolean; baseY: number }
const crystals: Crystal[] = [];
const crystalSpots: [number, number][] = [
  [-52, -50], [74, 10], [-78, 36], [58, -56], [-8, 70], [-58, 66],
  [46, 52], [24, 34], [-34, 18], [88, -34], [-96, -22], [10, -78],
];
for (const [x, z] of crystalSpots) {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0),
    new THREE.MeshStandardMaterial({ color: 0x54e0ff, emissive: 0x1a7fa8, emissiveIntensity: 0.9, flatShading: true, roughness: 0.2 }));
  gem.scale.y = 1.7; gem.castShadow = true; g.add(gem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.09, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0x8a6d00, emissiveIntensity: 0.5 }));
  ring.rotation.x = Math.PI / 2.4; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, 26, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x9beaff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 12; g.add(beam);
  const y = groundHeight(x, z) + 1.9;
  g.position.set(x, y, z); scene.add(g);
  crystals.push({ mesh: g, taken: false, baseY: y });
}
interface Slime { group: THREE.Group; body: THREE.Mesh; hp: number; alive: boolean; hop: number; hitCd: number; big: boolean }
const slimes: Slime[] = [];
function spawnSlime(x: number, z: number, big = false): void {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(big ? 1.5 : 1.0, 12, 10),
    new THREE.MeshStandardMaterial({ color: big ? 0xb04fe0 : 0x59d95e, transparent: true, opacity: 0.88, flatShading: true, roughness: 0.35 }));
  body.scale.y = 0.78; body.position.y = big ? 1.05 : 0.72; body.castShadow = true; g.add(body);
  const e1 = box(0.16, 0.24, 0.08, 0x1c2b1c, -0.32, body.position.y + 0.25, big ? 1.38 : 0.92);
  const e2 = box(0.16, 0.24, 0.08, 0x1c2b1c, 0.32, body.position.y + 0.25, big ? 1.38 : 0.92);
  g.add(e1, e2);
  g.position.set(x, groundHeight(x, z), z); scene.add(g);
  slimes.push({ group: g, body, hp: big ? 5 : 2, alive: true, hop: rand() * 6, hitCd: 0, big });
}
interface Heart { mesh: THREE.Group; taken: boolean }
const hearts: Heart[] = [];
function dropHeart(x: number, z: number): void {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xff4d6d, emissive: 0x8c1030, emissiveIntensity: 0.6, flatShading: true });
  const a = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 7), m); a.position.set(-0.24, 0.18, 0);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 7), m); b.position.set(0.24, 0.18, 0);
  const c = cone(0.52, 0.85, 0xff4d6d, 4); c.rotation.x = Math.PI; c.rotation.y = Math.PI / 4; c.position.y = -0.28;
  g.add(a, b, c); g.position.set(x, groundHeight(x, z) + 1.1, z); scene.add(g);
  hearts.push({ mesh: g, taken: false });
}

/* --------------------------------------------------------------------- UI */
const css = document.createElement("style");
css.textContent = `
.ui{position:fixed;inset:0;pointer-events:none;font-family:system-ui,sans-serif;color:#fff;z-index:5}
.hud{position:absolute;top:12px;left:12px;background:rgba(10,25,45,.55);border-radius:14px;padding:10px 14px;backdrop-filter:blur(4px);min-width:210px}
.hud b{font-size:15px;letter-spacing:.4px}
.bar{height:12px;background:rgba(255,255,255,.25);border-radius:7px;overflow:hidden;margin:6px 0 4px}
.bar>i{display:block;height:100%;background:linear-gradient(90deg,#ff5d6c,#ffb03a);transition:width .25s}
.row{display:flex;gap:14px;font-size:14px;margin-top:2px}
.obj{position:absolute;top:12px;left:50%;transform:translateX(-50%);background:rgba(10,25,45,.55);padding:8px 18px;border-radius:999px;font-size:15px;white-space:nowrap}
#minimap{position:absolute;top:12px;right:12px;border-radius:50%;background:rgba(10,25,45,.55);border:2px solid rgba(255,255,255,.35)}
.msg{position:absolute;top:22%;left:50%;transform:translateX(-50%);font-size:26px;font-weight:700;text-shadow:0 2px 10px rgba(0,0,0,.6);opacity:0;transition:opacity .3s;text-align:center}
.screen{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(8,20,40,.55);pointer-events:auto;text-align:center;padding:20px}
.screen h1{margin:0;font-size:clamp(34px,7vw,64px);text-shadow:0 4px 18px rgba(0,0,0,.7)}
.screen p{margin:0;max-width:560px;line-height:1.55;font-size:16px;text-shadow:0 1px 6px rgba(0,0,0,.8)}
.btn{pointer-events:auto;cursor:pointer;border:0;border-radius:999px;padding:14px 42px;font-size:19px;font-weight:700;color:#123;background:linear-gradient(180deg,#ffe27a,#ffb03a);box-shadow:0 6px 20px rgba(0,0,0,.45)}
.btn:hover{filter:brightness(1.07)}
.hidden{display:none!important}
.touch{position:absolute;bottom:18px;pointer-events:none;width:100%}
#stick{position:absolute;left:22px;bottom:0;width:124px;height:124px;border-radius:50%;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.4);pointer-events:auto;touch-action:none}
#knob{position:absolute;left:37px;top:37px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.75)}
.tbtns{position:absolute;right:22px;bottom:0;display:flex;gap:14px;pointer-events:auto}
.tbtn{width:76px;height:76px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(10,25,45,.5);color:#fff;font-weight:800;font-size:15px;touch-action:none}
#pauseBtn{position:absolute;right:12px;top:158px;width:44px;height:44px;border-radius:50%;pointer-events:auto;background:rgba(10,25,45,.55);color:#fff;border:2px solid rgba(255,255,255,.35);font-size:17px;cursor:pointer}
@media (max-width:640px){.obj{font-size:12px;top:64px}.hud{min-width:160px;padding:8px 10px}}
`;
document.head.appendChild(css);
const ui = document.createElement("div");
ui.className = "ui";
ui.innerHTML = `
  <div class="hud"><b>⚔️ Crystal Vale</b>
    <div class="bar"><i id="hpFill" style="width:100%"></i></div>
    <div class="row"><span>❤️ <span id="hp">100</span></span><span>💎 <span id="cry">0</span>/12</span><span>⭐ <span id="score">0</span></span><span>⏱ <span id="time">0:00</span></span></div>
  </div>
  <div class="obj" id="objective">Collect the 12 sky crystals!</div>
  <canvas id="minimap" width="132" height="132"></canvas>
  <button id="pauseBtn" title="Pause (P)">⏸</button>
  <div class="msg" id="msg"></div>
  <div class="touch hidden" id="touchUI">
    <div id="stick"><div id="knob"></div></div>
    <div class="tbtns"><button class="tbtn" id="jumpBtn">JUMP</button><button class="tbtn" id="atkBtn">ATK</button></div>
  </div>
  <div class="screen" id="startScreen">
    <h1>💎 Crystal Vale</h1>
    <p>An open-world adventure. Explore the valley — village, castle, lighthouse,
       lake and stone circle — collect all <b>12 sky crystals</b> and fend off the slimes.</p>
    <p>🖱️ <b>WASD</b> move · drag mouse for camera · <b>Space</b> jump · <b>Click / F</b> attack · <b>Shift</b> sprint · <b>P</b> pause<br>
       📱 Touch: left joystick, drag right side for camera, ATK / JUMP buttons</p>
    <button class="btn" id="startBtn">▶ Start Adventure</button>
  </div>
  <div class="screen hidden" id="pauseScreen">
    <h1>⏸ Paused</h1><p>Take a breath, hero.</p>
    <button class="btn" id="resumeBtn">▶ Resume</button>
    <button class="btn" id="restartBtn1">↻ Restart</button>
  </div>
  <div class="screen hidden" id="endScreen">
    <h1 id="endTitle">🏆 Victory!</h1><p id="endText"></p>
    <button class="btn" id="restartBtn2">↻ Play Again</button>
  </div>`;
app.appendChild(ui);
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const hpEl = $("hp"), cryEl = $("cry"), scoreEl = $("score"), timeEl = $("time"),
      hpFill = $("hpFill"), msgEl = $("msg"), objEl = $("objective");
let msgTimer = 0;
function showMsg(text: string): void {
  msgEl.textContent = text; msgEl.style.opacity = "1";
  window.clearTimeout(msgTimer);
  msgTimer = window.setTimeout(() => { msgEl.style.opacity = "0"; }, 2200);
}

/* ------------------------------------------------------------------- game */
type State = "menu" | "playing" | "paused" | "ended";
let state: State = "menu";
const player = {
  pos: new THREE.Vector3(0, 0, 8), velY: 0, hp: 100, score: 0, crystals: 0,
  yaw: Math.PI, attackT: 0, hurtCd: 0, walkPhase: 0, grounded: true,
};
let camYaw = 0, camPitch = 0.42, elapsed = 0, kills = 0;
const keys = new Set<string>();
const joy = { x: 0, y: 0, active: false };

function resetGame(): void {
  player.pos.set(0, groundHeight(0, 8), 8);
  player.velY = 0; player.hp = 100; player.score = 0; player.crystals = 0;
  player.yaw = Math.PI; player.attackT = 0; player.hurtCd = 0;
  camYaw = 0; camPitch = 0.42; elapsed = 0; kills = 0;
  for (const c of crystals) { c.taken = false; c.mesh.visible = true; }
  for (const s of slimes) scene.remove(s.group);
  slimes.length = 0;
  for (const h of hearts) scene.remove(h.mesh);
  hearts.length = 0;
  const spots: [number, number][] = [
    [-46, -46], [68, 14], [-72, 40], [52, -58], [-4, 66], [-52, 60],
    [38, 44], [20, 30], [-30, 14], [82, -30], [-90, -18], [14, -72],
    [34, -34], [-40, -30], [60, 66], [-64, -64],
  ];
  spots.forEach(([x, z], i) => spawnSlime(x, z, i === 5 || i === 1));
  objEl.textContent = "💎 Collect the 12 sky crystals!";
  updateHud();
}
function updateHud(): void {
  hpEl.textContent = String(Math.max(0, Math.ceil(player.hp)));
  hpFill.style.width = `${Math.max(0, player.hp)}%`;
  cryEl.textContent = String(player.crystals);
  scoreEl.textContent = String(player.score);
  const m = Math.floor(elapsed / 60), s = Math.floor(elapsed % 60);
  timeEl.textContent = `${m}:${s.toString().padStart(2, "0")}`;
}
function setState(next: State): void {
  state = next;
  $("startScreen").classList.toggle("hidden", next !== "menu");
  $("pauseScreen").classList.toggle("hidden", next !== "paused");
  $("endScreen").classList.toggle("hidden", next !== "ended");
  $("touchUI").classList.toggle("hidden", !(next === "playing" && isTouch));
}
function endGame(won: boolean): void {
  if (won) player.score += Math.ceil(player.hp) * 2;
  updateHud();
  $("endTitle").textContent = won ? "🏆 Victory!" : "💀 Defeated";
  const m = Math.floor(elapsed / 60), s = Math.floor(elapsed % 60);
  $("endText").innerHTML = won
    ? `You restored all 12 crystals to Crystal Vale!<br>⭐ Score <b>${player.score}</b> · ⏱ ${m}:${s.toString().padStart(2, "0")} · Slimes defeated ${kills}`
    : `The slimes got you with ${player.crystals}/12 crystals collected.<br>⭐ Score <b>${player.score}</b> · ⏱ ${m}:${s.toString().padStart(2, "0")} · Slimes defeated ${kills}`;
  setState("ended");
}
function startGame(): void { resetGame(); setState("playing"); showMsg("💎 Find the 12 crystals! Follow the light beams"); }
$("startBtn").addEventListener("click", startGame);
$("resumeBtn").addEventListener("click", () => setState("playing"));
$("restartBtn1").addEventListener("click", startGame);
$("restartBtn2").addEventListener("click", startGame);
$("pauseBtn").addEventListener("click", () => {
  if (state === "playing") setState("paused"); else if (state === "paused") setState("playing");
});

/* ------------------------------------------------------------------ input */
const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
window.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (e.code === "Space") e.preventDefault();
  if ((e.code === "KeyP" || e.code === "Escape")) {
    if (state === "playing") setState("paused"); else if (state === "paused") setState("playing");
  }
  if (e.code === "Enter" && state !== "playing") startGame();
  if (e.code === "KeyF") tryAttack();
});
window.addEventListener("keyup", (e) => keys.delete(e.code));

let dragging = false, dragMoved = 0, lastX = 0, lastY = 0;
renderer.domElement.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "touch") return;
  dragging = true; dragMoved = 0; lastX = e.clientX; lastY = e.clientY;
});
window.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY; dragMoved += Math.abs(dx) + Math.abs(dy);
  camYaw -= dx * 0.005;
  camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.004, 0.08, 1.25);
});
window.addEventListener("pointerup", () => {
  if (dragging && dragMoved < 6 && state === "playing") tryAttack();
  dragging = false;
});
/* touch: joystick + camera drag + buttons */
const stick = $("stick"), knob = $("knob");
let stickId = -1, camTouchId = -1, camLastX = 0, camLastY = 0;
stick.addEventListener("touchstart", (e) => { stickId = e.changedTouches[0].identifier; e.preventDefault(); }, { passive: false });
window.addEventListener("touchmove", (e) => {
  for (const t of Array.from(e.changedTouches)) {
    if (t.identifier === stickId) {
      const r = stick.getBoundingClientRect();
      let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy), max = 46;
      if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
      knob.style.left = `${37 + dx}px`; knob.style.top = `${37 + dy}px`;
      joy.x = dx / max; joy.y = dy / max; joy.active = true;
    } else if (t.identifier === camTouchId) {
      camYaw -= (t.clientX - camLastX) * 0.007;
      camPitch = THREE.MathUtils.clamp(camPitch + (t.clientY - camLastY) * 0.005, 0.08, 1.25);
      camLastX = t.clientX; camLastY = t.clientY;
    }
  }
}, { passive: true });
window.addEventListener("touchend", (e) => {
  for (const t of Array.from(e.changedTouches)) {
    if (t.identifier === stickId) {
      stickId = -1; joy.x = 0; joy.y = 0; joy.active = false;
      knob.style.left = "37px"; knob.style.top = "37px";
    }
    if (t.identifier === camTouchId) camTouchId = -1;
  }
});
renderer.domElement.addEventListener("touchstart", (e) => {
  for (const t of Array.from(e.changedTouches)) {
    if (t.clientX > window.innerWidth * 0.4 && camTouchId === -1) {
      camTouchId = t.identifier; camLastX = t.clientX; camLastY = t.clientY;
    }
  }
}, { passive: true });
$("atkBtn").addEventListener("touchstart", (e) => { e.preventDefault(); tryAttack(); }, { passive: false });
$("jumpBtn").addEventListener("touchstart", (e) => { e.preventDefault(); tryJump(); }, { passive: false });

function tryJump(): void {
  if (state === "playing" && player.grounded) { player.velY = 8.6; player.grounded = false; }
}
function tryAttack(): void {
  if (state !== "playing" || player.attackT > 0) return;
  player.attackT = 0.38;
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  for (const s of slimes) {
    if (!s.alive) continue;
    const dx = s.group.position.x - player.pos.x, dz = s.group.position.z - player.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 3.1 && (dx * fx + dz * fz) / (d || 1) > 0.25) {
      s.hp -= 1; s.hitCd = 0.25;
      s.group.position.x += (dx / (d || 1)) * 1.6;
      s.group.position.z += (dz / (d || 1)) * 1.6;
      (s.body.material as THREE.MeshStandardMaterial).emissive.setHex(0xffffff);
      if (s.hp <= 0) {
        s.alive = false; s.group.visible = false; kills++;
        const pts = s.big ? 150 : 50;
        player.score += pts; showMsg(`⚔️ Slime defeated! +${pts}`);
        if (rand() > 0.45) dropHeart(s.group.position.x, s.group.position.z);
      } else showMsg("💥 Hit!");
      updateHud();
    }
  }
}

/* ---------------------------------------------------------------- minimap */
const mm = ($("minimap") as HTMLCanvasElement).getContext("2d");
function drawMinimap(): void {
  if (!mm) return;
  const S = 132, C = S / 2, scale = C / 165;
  mm.clearRect(0, 0, S, S);
  mm.fillStyle = "rgba(70,140,70,.85)";
  mm.beginPath(); mm.arc(C, C, C - 2, 0, 6.29); mm.fill();
  mm.fillStyle = "#2e7fd9";
  mm.beginPath(); mm.arc(C + 46 * scale, C + 52 * scale, 27 * scale, 0, 6.29); mm.fill();
  for (const c of crystals) {
    if (c.taken) continue;
    mm.fillStyle = "#54e0ff";
    mm.beginPath(); mm.arc(C + c.mesh.position.x * scale, C + c.mesh.position.z * scale, 3.2, 0, 6.29); mm.fill();
  }
  mm.fillStyle = "#ff5d6c";
  for (const s of slimes) {
    if (!s.alive) continue;
    mm.beginPath(); mm.arc(C + s.group.position.x * scale, C + s.group.position.z * scale, 2.4, 0, 6.29); mm.fill();
  }
  mm.save();
  mm.translate(C + player.pos.x * scale, C + player.pos.z * scale);
  mm.rotate(Math.atan2(Math.sin(player.yaw), -Math.cos(player.yaw)) + Math.PI);
  mm.fillStyle = "#fff";
  mm.beginPath(); mm.moveTo(0, -6); mm.lineTo(4.4, 5); mm.lineTo(-4.4, 5); mm.closePath(); mm.fill();
  mm.restore();
}

/* ------------------------------------------------------------------- loop */
const clock = new THREE.Clock();
const camTarget = new THREE.Vector3();
let skyT = 0.32;
const skyDay = new THREE.Color(0x87b7e8), skyDusk = new THREE.Color(0xf2a56b),
      skyNight = new THREE.Color(0x1c2b52), skyTmp = new THREE.Color();

function animate(): void {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  /* sky cycle (slow, always playable light) */
  skyT = (skyT + dt * 0.004) % 1;
  const sunA = skyT * Math.PI * 2;
  const sunH = Math.sin(sunA);
  sun.position.set(Math.cos(sunA) * 140, Math.max(28, sunH * 130), 60);
  sunBall.position.copy(sun.position).multiplyScalar(2.6).add(player.pos);
  sun.intensity = 1.5 + Math.max(0, sunH) * 1.1;
  if (sunH > 0.35) skyTmp.copy(skyDay);
  else if (sunH > -0.05) skyTmp.copy(skyDusk).lerp(skyDay, (sunH + 0.05) / 0.4);
  else skyTmp.copy(skyNight).lerp(skyDusk, Math.max(0, (sunH + 0.45) / 0.4));
  (scene.background as THREE.Color).copy(skyTmp);
  (scene.fog as THREE.Fog).color.copy(skyTmp).lerp(new THREE.Color(0xffffff), 0.25);
  hemi.intensity = 0.55 + Math.max(0, sunH) * 0.55;

  for (const c of clouds) {
    c.position.x += dt * 1.6;
    if (c.position.x > 200) c.position.x = -200;
  }
  const blades = (window as unknown as { __blades?: THREE.Group }).__blades;
  if (blades) blades.rotation.z += dt * 0.9;

  /* crystals idle animation */
  for (const c of crystals) {
    if (c.taken) continue;
    c.mesh.rotation.y += dt * 1.6;
    c.mesh.position.y = c.baseY + Math.sin(t * 2 + c.mesh.position.x) * 0.35;
  }
  for (const h of hearts) {
    if (h.taken) continue;
    h.mesh.rotation.y += dt * 2.4;
    h.mesh.position.y += Math.sin(t * 3) * dt * 0.5;
  }

  if (state === "playing") {
    elapsed += dt;
    /* movement input, camera-relative */
    let ix = 0, iz = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iz -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iz += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
    if (joy.active) { ix += joy.x; iz += joy.y; }
    const mag = Math.hypot(ix, iz);
    const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight") || mag > 0.92;
    const speed = sprint ? 13.5 : 8.2;
    if (mag > 0.08) {
      const nx = ix / Math.max(1, mag), nz = iz / Math.max(1, mag);
      const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
      const wx = nx * cos - nz * sin, wz = -nx * sin - nz * cos;
      player.pos.x += wx * speed * dt;
      player.pos.z += wz * speed * dt;
      const targetYaw = Math.atan2(wx, wz);
      let dy = targetYaw - player.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      player.yaw += dy * Math.min(1, dt * 12);
      player.walkPhase += dt * (sprint ? 13 : 10);
    }
    if (keys.has("Space")) tryJump();
    /* collisions + bounds */
    for (const c of colliders) {
      const dx = player.pos.x - c.x, dz = player.pos.z - c.z;
      const d = Math.hypot(dx, dz), min = c.r + 0.55;
      if (d < min && d > 0.001) {
        player.pos.x = c.x + (dx / d) * min;
        player.pos.z = c.z + (dz / d) * min;
      }
    }
    const dc = Math.hypot(player.pos.x, player.pos.z);
    if (dc > WORLD) { player.pos.x *= WORLD / dc; player.pos.z *= WORLD / dc; }
    /* gravity / ground */
    const gy = groundHeight(player.pos.x, player.pos.z);
    player.velY -= 24 * dt;
    player.pos.y += player.velY * dt;
    if (player.pos.y <= gy) { player.pos.y = gy; player.velY = 0; player.grounded = true; }
    else player.grounded = false;
    if (player.attackT > 0) player.attackT -= dt;
    if (player.hurtCd > 0) player.hurtCd -= dt;

    /* pickups */
    for (const c of crystals) {
      if (c.taken) continue;
      if (Math.hypot(c.mesh.position.x - player.pos.x, c.mesh.position.z - player.pos.z) < 2.3) {
        c.taken = true; c.mesh.visible = false;
        player.crystals++; player.score += 100;
        showMsg(`💎 Crystal ${player.crystals}/12  +100`);
        objEl.textContent = player.crystals >= 12
          ? "🏆 All crystals found!"
          : `💎 ${12 - player.crystals} crystals remaining — follow the light beams`;
        updateHud();
        if (player.crystals >= 12) endGame(true);
      }
    }
    for (const h of hearts) {
      if (h.taken) continue;
      if (Math.hypot(h.mesh.position.x - player.pos.x, h.mesh.position.z - player.pos.z) < 1.9) {
        h.taken = true; h.mesh.visible = false;
        player.hp = Math.min(100, player.hp + 25);
        showMsg("❤️ +25 HP"); updateHud();
      }
    }
    /* slimes AI */
    for (const s of slimes) {
      if (!s.alive) continue;
      const p = s.group.position;
      const dx = player.pos.x - p.x, dz = player.pos.z - p.z;
      const d = Math.hypot(dx, dz);
      s.hop += dt * 6;
      const squash = 1 + Math.sin(s.hop) * 0.16;
      s.body.scale.set(2 - squash > 1.16 ? 1.16 : squash, 0.78 / squash, squash);
      if (s.hitCd > 0) {
        s.hitCd -= dt;
        if (s.hitCd <= 0) (s.body.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
      }
      if (d < 42 && d > 1.7) {
        const sp = (s.big ? 3.4 : 4.6) * (0.55 + Math.abs(Math.sin(s.hop)) * 0.7);
        p.x += (dx / d) * sp * dt; p.z += (dz / d) * sp * dt;
        s.group.rotation.y = Math.atan2(dx, dz);
      }
      p.y = groundHeight(p.x, p.z) + Math.abs(Math.sin(s.hop)) * 0.55;
      if (d < 1.9 && player.hurtCd <= 0 && player.pos.y < p.y + 2.2) {
        player.hp -= s.big ? 16 : 10;
        player.hurtCd = 0.9;
        player.pos.x -= (dx / (d || 1)) * 2.2;
        player.pos.z -= (dz / (d || 1)) * 2.2;
        showMsg("💢 Ouch! Fight back with Click / F");
        updateHud();
        if (player.hp <= 0) endGame(false);
      }
    }
    if (Math.floor(elapsed * 2) !== Math.floor((elapsed - dt) * 2)) updateHud();
    drawMinimap();
  }

  /* hero pose */
  hero.group.position.copy(player.pos);
  hero.group.rotation.y = player.yaw;
  const moving = state === "playing" && (keys.size > 0 || joy.active);
  const swing = moving ? Math.sin(player.walkPhase) * 0.65 : 0;
  hero.legL.rotation.x = swing; hero.legR.rotation.x = -swing;
  hero.armL.rotation.x = -swing * 0.8;
  hero.swordArm.rotation.x = player.attackT > 0
    ? -2.4 + (0.38 - player.attackT) / 0.38 * 3.0
    : swing * 0.8;
  hero.group.position.y = player.pos.y + (moving && player.grounded ? Math.abs(Math.sin(player.walkPhase)) * 0.09 : 0);
  const flash = player.hurtCd > 0.55;
  hero.group.visible = !flash || Math.floor(t * 14) % 2 === 0;

  /* camera follow (menu = slow orbit showcase) */
  if (state === "menu") {
    const a = t * 0.07;
    camera.position.set(Math.sin(a) * 46, 20, Math.cos(a) * 46 - 6);
    camera.lookAt(0, 4, -8);
  } else {
    const dist = 13.5;
    camTarget.set(
      player.pos.x + Math.sin(camYaw) * Math.cos(camPitch) * dist,
      player.pos.y + 3 + Math.sin(camPitch) * dist,
      player.pos.z + Math.cos(camYaw) * Math.cos(camPitch) * dist,
    );
    const minY = groundHeight(camTarget.x, camTarget.z) + 1.6;
    if (camTarget.y < minY) camTarget.y = minY;
    camera.position.lerp(camTarget, Math.min(1, dt * 7));
    camera.lookAt(player.pos.x, player.pos.y + 2.6, player.pos.z);
  }
  sun.target.position.copy(player.pos);
  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

resetGame();
setState("menu");
camera.position.set(30, 18, 40);
animate();
