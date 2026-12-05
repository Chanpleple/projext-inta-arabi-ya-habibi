"use strict";

function createPracticeEquipment({ scene, camera, rig, box, clearPathFraction, report, audio, settings }) {
  const storageKey = "berlin-loadout-v1";
  const finish = {
    mint: ["#6bc6a5", "#b9ffe2"], amber: ["#b56e41", "#ffd286"],
    ice: ["#b8d5e0", "#a4e7ff"], carbon: ["#414849", "#d0ed9c"],
  };
  const catalog = {
    pulse: { name: "Pulse Carbine", category: "Compact rifle", size: [.145, .14, .61], cooldown: 305, range: 27, tone: 290 },
    spark: { name: "Spark Compact", category: "Sidearm", size: [.11, .13, .32], cooldown: 175, range: 22, tone: 405 },
    kestrel: { name: "Kestrel R4", category: "Standard rifle", size: [.151, .16, .73], cooldown: 285, range: 32, tone: 215 },
    metro: { name: "Metro Coil", category: "Submachine gun", size: [.14, .155, .46], cooldown: 130, range: 21, tone: 485 },
    vantage: { name: "Vantage Longline", category: "Precision rifle", size: [.13, .125, .96], cooldown: 640, range: 48, tone: 185 },
    thunder: { name: "Thunder Arc", category: "Shotgun", size: [.18, .155, .69], cooldown: 525, range: 17, tone: 145 },
    tag: { name: "Tag Wand", category: "Non-lethal", size: [.115, .12, .40], cooldown: 330, range: 18, tone: 560 },
  };
  const chooser = document.getElementById("blaster");
  for (const [id, item] of Object.entries(catalog)) chooser.add(new Option(`${item.name} · ${item.category}`, id));
  const model = new THREE.Group();
  scene.add(camera);
  camera.add(model);
  const fields = ["blaster", "optic", "module", "skin"];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) ?? {};
    for (const name of fields) {
      const select = document.getElementById(name);
      if ([...select.options].some(({ value }) => value === saved[name])) select.value = saved[name];
    }
  } catch { /* Defaults are available without storage. */ }

  let selected = {};
  let equipped = false;
  let hits = 0;
  let firedAt = -Infinity;
  let aim = 0;
  let aimInput = false;
  let modelFirstPerson = true;
  let muzzleDepth = -.5;
  let flashUntil = 0;
  let pendingFlash = false;
  let lastTrace = null;
  const part = (x, y, z, w, h, d, color) => box(x, y, z, w, h, d, color, { parent: model });
  const forearms = new THREE.Group();
  camera.add(forearms);
  const arms = [[.31, -.54, -.22], [-.36, -.55, -.24]].map(([x, y, z], index) => {
    const sleeve = new THREE.Mesh(limbGeometry, new THREE.MeshStandardMaterial({ color: "#365452" }));
    forearms.add(sleeve);
    const grip = box(0, 0, 0, .085, .093, .11, "#ba8d70", { parent: forearms });
    return { sleeve, grip, base: new THREE.Vector3(x, y, z), index };
  });
  const point = new THREE.PointLight("#ffb76b", 0, 5, 2);
  const flare = new THREE.Mesh(new THREE.IcosahedronGeometry(.075, 0),
    new THREE.MeshBasicMaterial({ color: "#ffe59d", toneMapped: false }));
  flare.scale.z = 2.8;
  flare.visible = false;
  scene.add(point, flare);
  const attachmentRing = new THREE.TorusGeometry(.04, .009, 8, 24);

  function build() {
    selected = Object.fromEntries(fields.map((id) => [id, document.getElementById(id).value]));
    const [base, accent] = finish[selected.skin];
    const [width, height, length] = catalog[selected.blaster].size;
    muzzleDepth = -.16 - length / 2;
    model.clear();
    part(0, 0, -.10, width, height, length, base);
    part(0, -.018, -.11, .16, .025, length * .82, accent);
    part(0, .012, -.115 - length / 2, .105, .09, .09, "#263b3b");
    part(.022, -.11, .018, .075, .14, .09, "#293833").rotation.x = -.35;
    part(0, .07, -.11, .113, .026, length * .7, "#283a3b");
    if (selected.optic === "halo") {
      const ring = new THREE.Mesh(attachmentRing, new THREE.MeshBasicMaterial({ color: accent }));
      ring.position.set(0, .122, -.1);
      model.add(ring);
    }
    if (selected.optic === "prism") part(0, .105, -.14, .085, .06, .13, accent);
    if (selected.module === "coil") {
      for (let i = 0; i < 3; i++) part(.083, .007, -.15 - i * .039, .035, .063, .021, accent);
    }
    if (selected.module === "fin") part(.08, -.01, -.17, .013, .10, .19, accent);
    for (let i = 0; i < (length > .5 ? 4 : 2); i++) {
      part(width / 2, .024, -.14 - i * .048, .012, .032, .025, accent);
    }
    if (length > .7) part(0, .013, .21, .11, .14, .22, base);
    document.getElementById("equipment-name").textContent = catalog[selected.blaster].name;
    try { localStorage.setItem(storageKey, JSON.stringify(selected)); } catch { /* The loadout still applies. */ }
  }

  const targets = [];
  for (const [x, z] of [[0, 4], [-3.6, 1.6], [3.6, 1.6]]) {
    box(x, .65, z, .13, 1.3, .16, "#4d6563");
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.38, .062, 10, 28),
      new THREE.MeshBasicMaterial({ color: "#72e0c8" }));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(.33, 24),
      new THREE.MeshBasicMaterial({ color: "#28534f", side: THREE.DoubleSide }));
    ring.position.set(x, 1.38, z + .02);
    ring.add(disc);
    scene.add(ring);
    targets.push({ ring, flashUntil: 0 });
  }

  const direction = new THREE.Vector3();
  const offset = new THREE.Vector3();
  function fire() {
    const now = performance.now();
    const { cooldown, range, tone } = catalog[selected.blaster];
    if (!equipped || now - firedAt < cooldown) return;
    firedAt = now;
    camera.getWorldDirection(direction);
    offset.copy(direction).multiplyScalar(range);
    const distance = range * clearPathFraction(camera.position, offset, 0);
    const start = model.localToWorld(new THREE.Vector3(0, .012, muzzleDepth));
    let hit = null;
    let nearest = distance;
    for (const target of targets) {
      offset.copy(target.ring.position).sub(camera.position);
      const depth = direction.dot(offset);
      if (depth > 0 && depth < nearest && offset.addScaledVector(direction, -depth).lengthSq() <= .42 ** 2) {
        nearest = depth;
        hit = target;
      }
    }
    const end = camera.position.clone().addScaledVector(direction, nearest);
    const unobstructed = clearPathFraction(start, offset.subVectors(end, start), 0);
    if (unobstructed < .97) hit = null;
    end.copy(start).addScaledVector(offset, unobstructed);
    if (hit) {
      hit.flashUntil = now + 430;
      hits++;
    }
    if (lastTrace) disposeTrace();
    audio.pulse(tone, Boolean(hit));
    flashUntil = now + 65;
    pendingFlash = true;
    flare.position.copy(start);
    flare.quaternion.copy(model.getWorldQuaternion(new THREE.Quaternion()));
    point.position.copy(start);
    const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
    lastTrace = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: finish[selected.skin][1] }));
    scene.add(lastTrace);
  }

  function disposeTrace() {
    lastTrace.removeFromParent();
    lastTrace.geometry.dispose();
    lastTrace.material.dispose();
    lastTrace = null;
  }

  const armGrip = new THREE.Vector3();
  function update(now, dt, canUse, third, stride, moving) {
    const ready = canUse && equipped;
    aim = THREE.MathUtils.damp(aim, ready && aimInput ? 1 : 0, 15, dt);
    if (modelFirstPerson === third) {
      modelFirstPerson = !third;
      (third ? rig.held : camera).add(model);
    }
    model.visible = ready;
    forearms.visible = ready && !third;
    document.getElementById("equipment-hud").hidden = !ready;
    document.body.classList.toggle("is-aiming", ready && aim > .5);
    const desiredFov = settings.fov - aim * (third ? 10 : 20);
    if (Math.abs(camera.fov - desiredFov) > .01) {
      camera.fov = desiredFov;
      camera.updateProjectionMatrix();
    }
    if (ready) {
      document.getElementById("equipment-hits").textContent = `${hits} target hits`;
      const recoil = Math.max(0, 1 - (now - firedAt) / 160) * .07;
      if (third) {
        model.position.set(0, 0, recoil);
        model.rotation.set(recoil, 0, 0);
      } else {
        const bob = moving ? (1 - aim) * .014 * Math.sin(stride) : 0;
        const sightHeight = selected.optic === "halo" ? .122 : .085;
        model.position.set(.32 * (1 - aim), THREE.MathUtils.lerp(-.31 + bob, -sightHeight, aim), -.59 + recoil);
        model.rotation.set(recoil * 1.65, 0, 0);
        model.updateMatrix();
        for (const { sleeve, grip, base, index } of arms) {
          armGrip.set(index ? -.045 : .022, -.08, index ? supportReach() : .035).applyMatrix4(model.matrix);
          poseLimb(sleeve, base, armGrip);
          grip.position.copy(armGrip);
        }
      }
    }
    for (const target of targets) target.ring.material.color.set(now < target.flashUntil ? "#ffe39b" : "#72e0c8");
    flare.visible = ready && settings.flashes && (pendingFlash || now < flashUntil);
    pendingFlash = false;
    point.intensity = flare.visible ? 11 : 0;
    if (lastTrace && now - firedAt > 110) disposeTrace();
  }

  function supportReach() {
    return Math.max(-.29, muzzleDepth + .15);
  }

  build();
  model.visible = false;
  return { fire, update, supportReach, held: () => equipped,
    setAim: (active) => { aimInput = active; },
    toggleAim: () => { aimInput = !aimInput; },
    toggle: () => { equipped = !equipped; report(equipped ? catalog[selected.blaster].name : "Blaster holstered"); },
    equip: () => { build(); equipped = true; report(catalog[selected.blaster].name); } };
}
