"use strict";

function createPracticeEquipment({ scene, camera, box, clearPathFraction, report }) {
  const storageKey = "berlin-loadout-v1";
  const finish = {
    mint: ["#6bc6a5", "#b9ffe2"], amber: ["#b56e41", "#ffd286"],
    ice: ["#b8d5e0", "#a4e7ff"], carbon: ["#414849", "#d0ed9c"],
  };
  const names = { pulse: "Pulse Carbine", spark: "Spark Compact" };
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
  let lastTrace = null;
  const part = (x, y, z, w, h, d, color) => box(x, y, z, w, h, d, color, { parent: model });
  const attachmentRing = new THREE.TorusGeometry(.04, .009, 8, 24);

  function build() {
    selected = Object.fromEntries(fields.map((id) => [id, document.getElementById(id).value]));
    const [base, accent] = finish[selected.skin];
    const compact = selected.blaster === "spark";
    const length = compact ? .32 : .65;
    model.clear();
    part(0, 0, -.10, .145, .14, length, base);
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
    document.getElementById("equipment-name").textContent = names[selected.blaster];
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
    const cooldown = selected.blaster === "spark" ? 175 : 310;
    if (!equipped || now - firedAt < cooldown) return;
    firedAt = now;
    camera.getWorldDirection(direction);
    offset.copy(direction).multiplyScalar(23);
    const distance = 23 * clearPathFraction(camera.position, offset, 0);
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
    if (hit) {
      hit.flashUntil = now + 430;
      hits++;
    }
    if (lastTrace) disposeTrace();
    camera.updateMatrixWorld();
    const start = camera.localToWorld(new THREE.Vector3(.26, -.21, -.66));
    const end = camera.position.clone().addScaledVector(direction, nearest);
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

  function update(now, canUse) {
    model.visible = canUse && equipped;
    document.getElementById("equipment-hud").hidden = !model.visible;
    if (model.visible) {
      document.getElementById("equipment-hits").textContent = `${hits} target hits`;
      const recoil = Math.max(0, 1 - (now - firedAt) / 160) * .07;
      model.position.set(.32, -.31, -.59 + recoil);
      model.rotation.x = recoil * 1.9;
    }
    for (const target of targets) target.ring.material.color.set(now < target.flashUntil ? "#ffe39b" : "#72e0c8");
    if (lastTrace && now - firedAt > 110) disposeTrace();
  }

  build();
  model.visible = false;
  return { fire, update, toggle: () => { equipped = !equipped; report(equipped ? names[selected.blaster] : "Blaster holstered"); },
    equip: () => { build(); equipped = true; report(names[selected.blaster]); } };
}
