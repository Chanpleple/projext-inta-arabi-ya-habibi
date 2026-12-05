"use strict";

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#b5c7c7");
scene.fog = new THREE.FogExp2("#b5c7c7", 0.006);
const camera = new THREE.PerspectiveCamera(67, innerWidth / innerHeight, 0.07, 270);
camera.rotation.order = "YXZ";
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch {
  $("pause-title").textContent = "WebGL is unavailable";
  $("play").disabled = true;
  $("pause").querySelector(".description").textContent = "Enable hardware acceleration or try a desktop browser with WebGL support.";
  throw new Error("WebGL renderer could not start.");
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$("view").append(renderer.domElement);
scene.add(new THREE.HemisphereLight("#e2f0f7", "#68635a", 1.75));
const sun = new THREE.DirectionalLight("#fff1d2", 2);
sun.position.set(-45, 70, 28);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, far: 180 });
sun.shadow.normalBias = 0.035;
scene.add(sun);

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const materials = new Map();
const obstacles = [];
const markers = [];
const destinations = [
  { name: "Alexanderplatz", x: 0, z: 15, yaw: 0 },
  { name: "Spree Promenade", x: -47, z: -13, yaw: Math.PI / 2 },
  { name: "Nordbahnhof", x: 43, z: -35, yaw: Math.PI },
];
function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color }));
  return materials.get(color);
}
function box(x, y, z, width, height, depth, color, options = {}) {
  const mesh = new THREE.Mesh(unitBox, material(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  mesh.castShadow = options.shadow === true;
  mesh.receiveShadow = true;
  (options.parent ?? scene).add(mesh);
  if (options.solid) {
    obstacles.push({ x, z, width, depth, bottom: y - height / 2, top: y + height / 2 });
  }
  return mesh;
}
function cylinder(x, y, z, top, bottom, height, color) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 12), material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
let seed = 43;
function random() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}

box(0, -0.37, 0, 159, .7, 150, "#625f59");
box(0, -0.12, -1, 70, .19, 53, "#ada394");
box(0, -0.08, 31, 158, .14, 14, "#454d4e");
box(43, -0.09, -12, 14, .16, 105, "#465052");
box(-49, -0.055, 0, 14, .09, 150, "#8c978c");
const river = box(-68, -.045, 0, 15, .06, 150, "#4c8b91");
river.material = new THREE.MeshStandardMaterial({ color: "#4c8993", roughness: .34, metalness: .24 });
for (let x = -37; x < 72; x += 6) box(x, -.002, 31, 2.9, .024, .17, "#e4d7ad");
for (let z = -62; z < 22; z += 6) box(43, -.002, z, .17, .024, 2.9, "#e4d7ad");
for (let x = -29; x < 37; x += 6) {
  box(x, -.009, -1, .035, .019, 52, "#938e81");
}
for (let z = -25; z < 26; z += 6) box(0, -.009, z, 68, .019, .035, "#938e81");
for (let x = -4; x <= 4; x += 1.2) box(x, .006, 27, .61, .019, 4, "#dcd5bf");

const windows = [];
const stonework = [];
function facade(x, z, w, h, d, color) {
  box(x, h / 2, z, w, h, d, color, { solid: true, shadow: true });
  box(x, h + .14, z, w + .45, .28, d + .45, "#555d58");
  box(x, .12, z, w + .08, .24, d + .08, "#7b766b");
  for (let y = 4.1; y < h - 1; y += 4.9) {
    stonework.push([x, y, z, w + .10, .088, d + .10, "#9d9587"]);
  }
  for (const side of [-1, 1]) {
    stonework.push([x + side * (w / 2 - .24), h / 2, z, .24, h, d + .11, "#8c8577"]);
    stonework.push([x, h / 2, z + side * (d / 2 - .24), w + .11, h, .24, "#a9a092"]);
  }
  box(x, 2.65, z, w + .10, .16, d + .1, "#77756e");
  for (let y = 1.62; y < h - .8; y += 2.45) {
    for (let offset = -w / 2 + 1.2; offset < w / 2 - .6; offset += 2.15) {
      for (const side of [-1, 1]) windows.push([x + offset, y, z + side * (d / 2 + .015), 1.15, 1.24, .08]);
    }
    for (let offset = -d / 2 + 1.1; offset < d / 2 - .6; offset += 2.15) {
      for (const side of [-1, 1]) windows.push([x + side * (w / 2 + .015), y, z + offset, .08, 1.24, 1.15]);
    }
  }
}
facade(-24, -23, 16, 13, 9, "#a89982");
facade(-29, -7, 9, 18, 15, "#899b92");
facade(-32, 13, 9, 12, 13, "#a87966");
facade(27, -20, 14, 18, 13, "#a89079");
facade(27, 8, 13, 10, 15, "#b0a393");
facade(55, -34, 12, 9, 24, "#8a9b91");
facade(57, -61, 17, 18, 11, "#8b8b7b");
const blockColors = ["#9a9682", "#a9a28f", "#879692", "#a08370", "#b2ac9b"];
for (const z of [-58, 50, 67]) {
  for (let x = -42; x < 65; x += 15) {
    if (z < 0 && x > 37) continue;
    facade(x, z, 10 + random() * 3, 10 + random() * 15, 10, blockColors[Math.floor(random() * blockColors.length)]);
  }
}
const windowMesh = new THREE.InstancedMesh(unitBox, material("#55737a"), windows.length);
const transform = new THREE.Object3D();
const glass = ["#527079", "#43585c", "#8d9f9e", "#6e8185", "#c5a77d"];
windows.forEach(([x, y, z, w, h, d], index) => {
  transform.position.set(x, y, z);
  transform.scale.set(w, h, d);
  transform.updateMatrix();
  windowMesh.setMatrixAt(index, transform.matrix);
  windowMesh.setColorAt(index, new THREE.Color(glass[Math.floor(random() * glass.length)]));
});
scene.add(windowMesh);
function addStreetDetails() {
  const details = [...stonework];
  for (const [x, y, z, w, h, d] of windows) {
    details.push([x, y - .65, z, w + .09, .09, d + .09, "#b0a994"]);
    details.push([x, y, z, w < d ? w + .011 : .033, h, w < d ? .033 : d + .011, "#899692"]);
  }
  for (let x = -44; x <= 73; x += 2.6) {
    for (const z of [23.9, 38.1]) details.push([x, .045, z, 2.48, .09, .27, "#a9a89a"]);
  }
  for (let z = -52; z < 22; z += 2.6) {
    for (const x of [35.9, 50.1]) details.push([x, .045, z, .27, .09, 2.48, "#a9a89a"]);
  }
  const mesh = new THREE.InstancedMesh(unitBox, material("#ffffff"), details.length);
  for (const [index, [x, y, z, w, h, d, color]] of details.entries()) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
    mesh.setColorAt(index, new THREE.Color(color));
  }
  mesh.receiveShadow = true;
  scene.add(mesh);
}
addStreetDetails();

cylinder(9, .35, -33, 5.2, 5.8, .7, "#b0aaa0");
cylinder(9, 16, -33, .85, 1.75, 31, "#c8c0ad");
obstacles.push({ x: 9, z: -33, width: 3.5, depth: 3.5, bottom: 0, top: 31 });
const deck = new THREE.Mesh(new THREE.SphereGeometry(3.35, 24, 16), material("#9caeaa"));
deck.position.set(9, 32, -33);
deck.scale.y = .81;
deck.castShadow = true;
scene.add(deck);
cylinder(9, 32, -33, 3.25, 3.25, .6, "#49626a");
cylinder(9, 39, -33, .13, .52, 10, "#e1ddc7");
cylinder(9, 44.5, -33, .085, .15, 2, "#c76d56");

function tree(x, z) {
  cylinder(x, 1.15, z, .12, .23, 2.3, "#675742");
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(1.58, 1), material(random() > .5 ? "#476851" : "#607950"));
  leaves.position.set(x, 2.65, z);
  leaves.scale.set(1, 1.28, 1);
  leaves.castShadow = true;
  scene.add(leaves);
}
function lamp(x, z) {
  cylinder(x, 1.7, z, .053, .075, 3.4, "#344242");
  box(x, 3.37, z, .44, .12, .27, "#dcd7ad");
}
for (let z = -54; z < 66; z += 8) {
  tree(-47, z);
  lamp(-54, z);
  box(-59, .5, z, .15, 1.05, .15, "#435859");
  box(-59, .87, z + 4, .11, .13, 8, "#435859");
}
obstacles.push({ x: -59, z: 0, width: .3, depth: 150, bottom: 0, top: 1.1 });
for (const x of [-15, 17]) {
  for (const z of [16, -5, -23]) lamp(x, z);
  tree(x, -12);
  box(x, .35, -10, 3.6, .7, .68, "#89705d", { solid: true });
}
for (const x of [-14, 14]) {
  box(x, .11, 5.5, 3.2, .22, 3.1, "#777e69", { solid: true, shadow: true });
  for (const offset of [-.74, 0, .74]) {
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), material("#527150"));
    shrub.position.set(x + offset, .48, 5.5);
    shrub.scale.y = .8;
    scene.add(shrub);
  }
}
box(9, .18, 9, 2.4, .36, 1.4, "#b0ab99", { solid: true, shadow: true });
box(12, .25, 9, 2.4, .5, 1.4, "#a2a192", { solid: true, shadow: true });
for (const x of [51, 57, 63]) box(x, 2.3, -23, .25, 4.6, .25, "#626b67");
box(57, 4.65, -23, 14, .3, 4, "#535d57", { shadow: true });

function textSign(text, x, y, z, width, color = "#264947") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = "#b8d5ca";
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 496, 80);
  ctx.fillStyle = "#f4f4e5";
  ctx.font = "700 43px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 49);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 96 / 512),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  mesh.position.set(x, y, z);
  scene.add(mesh);
}
textSign("ALEXANDERPLATZ", 5, 3.1, -22, 6);
box(5, 1.54, -22.04, .11, 3.08, .11, "#334643");
textSign("NORDBAHNHOF", 57, 4.1, -20.95, 6);
textSign("SPREEPROMENADE", -53, 2.4, -10, 4);
box(-53, 1.1, -10.03, .11, 2.2, .11, "#334643");

function addMarker(x, z, name) {
  box(x, .52, z, .62, 1.04, .62, "#415751", { solid: true, shadow: true });
  const lamp = box(x, 1.17, z, .46, .22, .46, "#abd8c1");
  lamp.material = new THREE.MeshStandardMaterial({ color: "#aae5c9", emissive: "#33aa81", emissiveIntensity: .7 });
  markers.push({ x, z, name, lamp, active: false });
}
addMarker(0, 11.6, "Square marker");
addMarker(-49, -15.5, "Riverside marker");
addMarker(43, -31, "Station marker");

const rig = createHumanoid({ box, material, coat: "#365452", trousers: "#293537", skin: "#ba8d70", hair: "#433932" });
const avatar = rig.root;
scene.add(avatar);

const player = {
  x: destinations[0].x, y: 0, z: destinations[0].z, yaw: 0, pitch: -.045,
  vertical: 0, eye: 1.65, crouched: false, third: false, grounded: true,
};
const keys = new Set();
const checkpointKey = "berlin-sandbox-checkpoint-v1";
const pointerTarget = renderer.domElement;
let mode = "menu";
let lean = 0;
let stride = 0;
let walking = false;
let hasPlayed = false;
let statusTimer;
const directionalKeys = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD", "Space", "ShiftLeft", "ShiftRight",
  "ControlLeft", "ControlRight", "KeyQ", "KeyE", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
]);

function intersectsXZ(obstacle, x, z, margin) {
  return Math.abs(x - obstacle.x) < obstacle.width / 2 + margin
    && Math.abs(z - obstacle.z) < obstacle.depth / 2 + margin;
}
function canStandAt(x, y, z, height) {
  return x > -58.6 && x < 77 && z > -72 && z < 72 &&
    !obstacles.some((item) => y < item.top - .012 && y + height > item.bottom
      && intersectsXZ(item, x, z, .29));
}
function updatePlayer(dt) {
  const wantsCrouch = keys.has("ControlLeft") || keys.has("ControlRight");
  player.crouched = wantsCrouch || !canStandAt(player.x, player.y, player.z, 1.75);
  const height = player.crouched ? 1.03 : 1.75;
  const speed = player.crouched ? 2.15 : keys.has("ShiftLeft") || keys.has("ShiftRight") ? 8.3 : 4.65;
  const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
  const strafe = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
  const distance = speed * dt / Math.max(1, Math.hypot(forward, strafe));
  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  const priorX = player.x;
  const priorZ = player.z;
  const dx = (strafe * cos - forward * sin) * distance;
  const dz = (-forward * cos - strafe * sin) * distance;
  if (canStandAt(player.x + dx, player.y, player.z, height) && !fleet.occupied(player.x + dx, player.z) && !pedestrians.occupied(player.x + dx, player.z)) player.x += dx;
  if (canStandAt(player.x, player.y, player.z + dz, height) && !fleet.occupied(player.x, player.z + dz) && !pedestrians.occupied(player.x, player.z + dz)) player.z += dz;

  const oldY = player.y;
  player.vertical -= 15 * dt;
  const newY = oldY + player.vertical * dt;
  let floor = 0;
  let ceiling = Infinity;
  for (const obstacle of obstacles) {
    if (!intersectsXZ(obstacle, player.x, player.z, .29)) continue;
    if (obstacle.top <= oldY + .013) floor = Math.max(floor, obstacle.top);
    if (obstacle.bottom >= oldY + height) ceiling = Math.min(ceiling, obstacle.bottom);
  }
  player.y = Math.max(floor, Math.min(ceiling - height, newY));
  player.grounded = player.y <= floor;
  if (player.y !== newY) player.vertical = 0;
  player.eye = THREE.MathUtils.damp(player.eye, player.crouched ? .93 : 1.65, 16, dt);
  lean = THREE.MathUtils.damp(lean, Number(keys.has("KeyE")) - Number(keys.has("KeyQ")), 12, dt);
  look(
    (Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"))) * 1.7 * dt,
    (Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"))) * 1.45 * dt,
  );
  const walked = Math.hypot(player.x - priorX, player.z - priorZ);
  stride += walked * 8.5;
  walking = walked > .0001;
}
function look(horizontal, vertical) {
  player.yaw = Math.atan2(Math.sin(player.yaw - horizontal), Math.cos(player.yaw - horizontal));
  player.pitch = THREE.MathUtils.clamp(player.pitch - vertical, -1.32, 1.12);
}

const eye = new THREE.Vector3();
const heading = new THREE.Vector3();
const side = new THREE.Vector3();
const cameraOffset = new THREE.Vector3();
const testPoint = new THREE.Vector3();
function clearPathFraction(origin, offset, margin) {
  const length = offset.length();
  const steps = Math.max(1, Math.ceil(length / .14));
  for (let step = 1; step <= steps; step++) {
    testPoint.copy(origin).addScaledVector(offset, step / steps);
    if (testPoint.y < .12 || obstacles.some((item) => testPoint.y >= item.bottom - margin
      && testPoint.y <= item.top + margin && intersectsXZ(item, testPoint.x, testPoint.z, margin))) {
      return (step - 1) / steps;
    }
  }
  return 1;
}
const preferences = createGameSettings({ renderer, scene, camera, sun });
const audio = createGameAudio(() => preferences.values.volume);
const pedestrians = createPedestrians({ scene, box, material, canStandAt, report });
const fleet = createTestFleet({ scene, box, canStandAt, keys, player, report, settings: preferences.values,
  pedestrianAt: pedestrians.occupied });
const equipment = createPracticeEquipment({ scene, camera, rig, box, clearPathFraction, report, audio,
  settings: preferences.values });

function updateCamera() {
  if (fleet.driving()) {
    avatar.visible = false;
    fleet.positionCamera(camera, clearPathFraction);
    return;
  }
  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  heading.set(-sin * Math.cos(player.pitch), Math.sin(player.pitch), -cos * Math.cos(player.pitch));
  side.set(cos, 0, -sin);
  eye.set(player.x, player.y + player.eye, player.z);
  cameraOffset.copy(side).multiplyScalar(lean * .32);
  if (player.third) {
    cameraOffset.addScaledVector(side, .71).addScaledVector(heading, -3.1);
    cameraOffset.y += .50;
  }
  const fraction = clearPathFraction(eye, cameraOffset, .09);
  camera.position.copy(eye).addScaledVector(cameraOffset, fraction);
  camera.rotation.set(player.pitch, player.yaw, -lean * .12 * fraction, "YXZ");
  avatar.visible = player.third && fraction > .24;
  avatar.position.set(player.x, player.y, player.z);
  avatar.rotation.y = player.yaw;
  if (avatar.visible) rig.pose(stride, walking ? .85 : 0, player.crouched, !player.grounded,
    equipment.held(), player.pitch, equipment.supportReach());
}
const focusOffset = new THREE.Vector3();
function focusedMarker() {
  for (const marker of markers) {
    focusOffset.set(marker.x, 1.38 + Number(marker.active) * .46, marker.z).sub(eye);
    const distance = focusOffset.length();
    if (distance > 4.4 || distance < .001 || heading.dot(focusOffset) / distance < .92) continue;
    if (clearPathFraction(eye, focusOffset, 0) >= .9) return marker;
  }
  return null;
}
function report(message) {
  $("status").textContent = message;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $("status").textContent = ""; }, 3000);
}
function interact() {
  if (fleet.driving()) {
    fleet.exit();
    return;
  }
  const marker = focusedMarker();
  if (!marker) {
    const car = fleet.nearest();
    const neighbor = pedestrians.nearby(player);
    if (car && player.grounded) fleet.enter(car);
    else if (neighbor) pedestrians.greet(neighbor, player);
    return;
  }
  marker.active = !marker.active;
  marker.lamp.position.y = marker.active ? 1.63 : 1.17;
  marker.lamp.material.emissiveIntensity = marker.active ? 2.4 : .7;
}
function saveCheckpoint() {
  if (fleet.driving()) {
    report("Park and exit the car before saving.");
    return;
  }
  if (!player.grounded) {
    report("Land before saving a checkpoint.");
    return;
  }
  try {
    const { x, y, z, yaw, pitch, third, crouched } = player;
    localStorage.setItem(checkpointKey, JSON.stringify({ x, y, z, yaw, pitch, third, crouched }));
    report("Checkpoint saved");
  } catch {
    report("This browser could not save the checkpoint.");
  }
}
function loadCheckpoint() {
  if (fleet.driving()) {
    report("Park and exit the car before loading.");
    return;
  }
  try {
    const save = JSON.parse(localStorage.getItem(checkpointKey));
    const valid = save && [save.x, save.y, save.z, save.yaw, save.pitch].every(Number.isFinite)
      && save.y >= 0 && save.y < 48 && Math.abs(save.pitch) <= 1.32 && Math.abs(save.yaw) <= Math.PI
      && canStandAt(save.x, save.y, save.z, save.crouched === true ? 1.03 : 1.75);
    if (valid) {
      const { x, y, z, yaw, pitch, third, crouched } = save;
      Object.assign(player, { x, y, z, yaw, pitch, third: third === true, crouched: crouched === true, vertical: 0 });
      report("Checkpoint loaded");
      return;
    }
  } catch {
    // Missing or malformed storage is handled by the same status below.
  }
  report("No usable checkpoint");
}

function drawMap(canvas, overview) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  const scale = overview ? Math.min(width / 151, height / 153) : 2.8;
  const centerX = overview ? 3 : player.x;
  const centerZ = overview ? 0 : player.z;
  const x = (worldX) => width / 2 + (worldX - centerX) * scale;
  const y = (worldZ) => height / 2 + (worldZ - centerZ) * scale;
  const rect = (worldX, worldZ, w, h, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x(worldX - w / 2), y(worldZ - h / 2), w * scale, h * scale);
  };
  ctx.fillStyle = "#182527";
  ctx.fillRect(0, 0, width, height);
  rect(-68, 0, 15, 150, "#2a5761");
  rect(-49, 0, 14, 150, "#374c40");
  rect(0, 31, 158, 14, "#34413f");
  rect(43, -12, 14, 105, "#34413f");
  rect(0, -1, 70, 53, "#3d4944");
  for (const item of obstacles) {
    if (item.top > 5) rect(item.x, item.z, item.width, item.depth, "#67766d");
  }
  for (const destination of destinations) {
    rect(destination.x, destination.z, 2.4, 2.4, "#dfbd82");
    if (overview) {
      ctx.font = "12px system-ui";
      ctx.fillStyle = "#f2edde";
      ctx.fillText(destination.name, x(destination.x) + 7, y(destination.z) - 5);
    }
  }
  for (const car of fleet.cars) rect(car.x, car.z, 1.8, 1.8, "#de916e");
  ctx.save();
  ctx.translate(x(player.x), y(player.z));
  ctx.rotate(-player.yaw);
  ctx.fillStyle = "#b8f5d6";
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 5);
  ctx.lineTo(0, 3);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function setMode(next) {
  mode = next;
  keys.clear();
  $("pause").hidden = next !== "menu";
  $("map").hidden = next !== "map";
  $("settings").hidden = next !== "settings";
  $("armory").hidden = next !== "armory";
  $("controls").hidden = next !== "controls";
  equipment.setAim(false);
  walking = false;
  document.querySelectorAll(".game-nav, footer").forEach((item) => { item.inert = next !== "play"; });
  if (next === "menu") {
    try {
      $("continue-game").disabled = !localStorage.getItem(checkpointKey);
    } catch { $("continue-game").disabled = true; }
  }
  $("crosshair").hidden = next !== "play";
  $("prompt").textContent = "";
  if (next !== "play" && document.pointerLockElement === pointerTarget) document.exitPointerLock();
  if (next === "map") drawMap($("district-map"), true);
  if (next !== "play") {
    const panel = $(next === "menu" ? "pause" : next);
    panel.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
  }
}
function play() {
  audio.unlock();
  hasPlayed = true;
  $("pause").classList.remove("title-screen");
  $("pause-title").textContent = "Paused";
  $("play").firstChild.textContent = "Resume district ";
  setMode("play");
  try {
    pointerTarget.requestPointerLock()?.catch(() => report("Use arrow keys to look."));
  } catch {
    report("Use arrow keys to look.");
  }
}
function chooseDestination(destination) {
  fleet.exit(true);
  const { x, z, yaw } = destination;
  Object.assign(player, { x, z, yaw, y: 0, pitch: -.045, vertical: 0, grounded: true });
  report(destination.name);
  play();
}
for (const destination of destinations) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = destination.name;
  button.addEventListener("click", () => chooseDestination(destination));
  $("destinations").append(button);
}
$("play").addEventListener("click", () => {
  if (!hasPlayed) {
    const { x, z, yaw } = destinations[0];
    Object.assign(player, { x, z, yaw });
  }
  play();
});
$("continue-game").addEventListener("click", () => {
  fleet.exit(true);
  loadCheckpoint();
  play();
});
$("map-button").addEventListener("click", () => setMode("map"));
$("close-map").addEventListener("click", () => setMode("menu"));
$("settings-button").addEventListener("click", () => setMode("settings"));
$("armory-button").addEventListener("click", () => setMode("armory"));
for (const button of document.querySelectorAll("[data-panel]")) {
  button.addEventListener("click", () => setMode(button.dataset.panel));
}
for (const button of document.querySelectorAll(".close-panel")) {
  button.addEventListener("click", () => setMode("menu"));
}
$("equip").addEventListener("click", () => {
  equipment.equip();
  play();
});
pointerTarget.addEventListener("mousedown", (event) => {
  if (mode !== "play" || fleet.driving()) return;
  if (event.button === 0) equipment.fire();
  if (event.button === 2) equipment.setAim(true);
});
pointerTarget.addEventListener("contextmenu", (event) => event.preventDefault());
addEventListener("mouseup", (event) => { if (event.button === 2) equipment.setAim(false); });
document.addEventListener("pointerlockchange", () => {
  if (mode === "play" && document.pointerLockElement !== pointerTarget) setMode("menu");
});
document.addEventListener("mousemove", (event) => {
  if (mode !== "play" || document.pointerLockElement !== pointerTarget) return;
  const scale = .0024 * preferences.values.sensitivity;
  if (fleet.driving()) fleet.adjustView(event.movementX * scale, event.movementY * scale);
  else look(event.movementX * scale, event.movementY * scale);
});
addEventListener("blur", () => {
  keys.clear();
  equipment.setAim(false);
});
addEventListener("keydown", (event) => {
  const { code, repeat } = event;
  if (event.target instanceof HTMLSelectElement && code !== "Escape") return;
  if (code === "KeyM" && !repeat) {
    setMode(mode === "map" ? "menu" : "map");
    return;
  }
  if (!repeat && (code === "KeyO" || code === "KeyB")) {
    const panel = code === "KeyO" ? "settings" : "armory";
    setMode(mode === panel ? "menu" : panel);
    return;
  }
  if (code === "Escape" && ["map", "settings", "armory", "controls"].includes(mode)) {
    setMode("menu");
    return;
  }
  if (mode !== "play") return;
  if (directionalKeys.has(code)) {
    event.preventDefault();
    keys.add(code);
  }
  if (repeat) return;
  if (code === "Space" && !fleet.driving() && player.grounded && !player.crouched) {
    player.vertical = 5.3;
    player.grounded = false;
  }
  if (code === "KeyV" && !fleet.driving()) player.third = !player.third;
  if (code === "Digit1" && !fleet.driving()) equipment.toggle();
  if (code === "KeyX" && !fleet.driving()) equipment.toggleAim();
  if (code === "KeyR" && !fleet.driving()) equipment.fire();
  if (code === "KeyF") interact();
  if (code === "KeyK") saveCheckpoint();
  if (code === "KeyL") loadCheckpoint();
  if (code === "Escape" && !document.pointerLockElement) setMode("menu");
});
addEventListener("keyup", ({ code }) => keys.delete(code));
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

setMode("menu");
let lastTime = performance.now();
let lastHud = 0;
renderer.setAnimationLoop((now) => {
  const dt = Math.min(Math.max(0, (now - lastTime) / 1000), .10);
  lastTime = now;
  if (mode === "play") {
    const steps = Math.max(1, Math.ceil(dt / .025));
    const step = dt / steps;
    for (let i = 0; i < steps; i++) {
      if (fleet.driving()) fleet.update(step);
      else updatePlayer(step);
      pedestrians.update(step, player, fleet);
    }
  }
  updateCamera();
  preferences.updateSky();
  equipment.update(now, dt, mode === "play" && !fleet.driving(), player.third, stride, walking);
  audio.step(now, mode === "play" && !fleet.driving() && walking && player.grounded, player.crouched);
  audio.update(fleet.speed(), mode === "play" && fleet.driving(), keys.has("KeyW"));
  if (now - lastHud >= 75) {
    lastHud = now;
    drawMap($("minimap"), false);
    const area = player.x < -38 ? destinations[1] : player.x > 36 && player.z < 1 ? destinations[2] : destinations[0];
    $("district").textContent = area.name;
    $("camera-label").textContent = fleet.driving() ? "CHASE CAMERA" : player.third ? "THIRD PERSON" : "FIRST PERSON";
    fleet.updateHud();
    if (mode === "play") {
      const marker = !fleet.driving() && focusedMarker();
      const car = !fleet.driving() && fleet.nearest();
      const neighbor = !fleet.driving() && pedestrians.nearby(player);
      $("prompt").textContent = fleet.driving() ? "" : marker
        ? `F · ${marker.active ? "Lower" : "Raise"} ${marker.name.toLowerCase()}`
        : car ? `F · Drive ${car.name}` : neighbor ? `F · Talk to ${neighbor.name}` : "";
    }
  }
  renderer.render(scene, camera);
});
