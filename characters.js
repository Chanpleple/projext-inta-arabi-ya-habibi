"use strict";

const limbGeometry = new THREE.CapsuleGeometry(.064, .22, 3, 8);
const limbAxis = new THREE.Vector3(0, 1, 0);
const limbDelta = new THREE.Vector3();

function poseLimb(mesh, from, to) {
  limbDelta.subVectors(to, from);
  const length = limbDelta.length();
  mesh.position.copy(from).addScaledVector(limbDelta, .5);
  mesh.scale.y = length / .35;
  mesh.quaternion.setFromUnitVectors(limbAxis, limbDelta.normalize());
}

function createHumanoid({ box, material, coat, trousers, skin, hair }) {
  const root = new THREE.Group();
  function pivot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    root.add(group);
    return group;
  }
  function armMesh() {
    const mesh = new THREE.Mesh(limbGeometry, material(coat));
    mesh.castShadow = true;
    root.add(mesh);
    return mesh;
  }
  const shape = { parent: root, shadow: true };
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.19, .32, 4, 12), material(coat));
  torso.scale.z = .67;
  torso.position.y = 1.15;
  torso.castShadow = true;
  root.add(torso);
  box(0, .87, 0, .31, .19, .24, trousers, shape);
  box(0, 1.44, 0, .14, .14, .14, skin, shape);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.125, 12, 8), material(skin));
  head.position.set(0, 1.57, -.025);
  head.scale.set(.9, 1.16, .91);
  head.castShadow = true;
  root.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.121, 10, 6, 0, Math.PI * 2, 0, 1.52), material(hair));
  cap.position.set(0, 1.604, -.015);
  root.add(cap);
  const legs = [-1, 1].map((side) => {
    const leg = pivot(side * .101, .8, 0);
    box(0, -.19, 0, .15, .41, .15, trousers, { parent: leg, shadow: true });
    const calf = new THREE.Group();
    calf.position.y = -.37;
    leg.add(calf);
    box(0, -.15, 0, .135, .37, .13, trousers, { parent: calf, shadow: true });
    box(0, -.335, -.065, .15, .11, .26, "#243031", { parent: calf, shadow: true });
    return { leg, calf };
  });
  const held = pivot(.18, 1.28, -.33);
  const arms = [-1, 1].map((side) => ({
    side, upper: armMesh(), lower: armMesh(),
    hand: box(0, 0, 0, .083, .092, .105, skin, shape),
  }));
  const shoulder = new THREE.Vector3();
  const elbow = new THREE.Vector3();
  const hand = new THREE.Vector3();
  const pose = (phase, movement, crouched, airborne, holding, pitch, reach = -.19) => {
    const length = crouched ? .76 : 1;
    root.scale.y = length;
    for (let i = 0; i < legs.length; i++) {
      const wave = Math.sin(phase + i * Math.PI) * movement;
      legs[i].leg.rotation.x = airborne ? (i ? -.62 : .28) : wave * .63;
      legs[i].calf.rotation.x = airborne ? .7 : Math.max(0, -wave) * .68;
    }
    held.rotation.x = pitch;
    held.updateMatrix();
    for (const { side, upper, lower, hand: mesh } of arms) {
      shoulder.set(side * .203, 1.32, 0);
      if (holding) {
        hand.set(side === 1 ? .017 : -.038, -.075, side === 1 ? .035 : reach).applyMatrix4(held.matrix);
        elbow.copy(shoulder).lerp(hand, .53);
        elbow.x += side * .11;
        elbow.y -= .13;
      } else {
        const swing = Math.sin(phase + (side === 1 ? 0 : Math.PI)) * movement;
        elbow.set(side * .236, 1.065, swing * -.14);
        hand.set(side * .228, .845, swing * -.27);
      }
      poseLimb(upper, shoulder, elbow);
      poseLimb(lower, elbow, hand);
      mesh.position.copy(hand);
    }
  };
  pose(0, 0, false, false, false, 0);
  return { root, held, pose };
}

function createPedestrians({ scene, box, material, canStandAt, report }) {
  const routes = [
    [[-11, 19], [-11, -9], [-20, -9], [-20, 19]],
    [[12, 20], [12, 0], [20, 0], [20, 20]],
    [[-48, -32], [-48, 23], [-53, 23], [-53, -32]],
    [[37, -37], [37, -5], [35, -5], [35, -37]],
    [[-8, -16], [-8, -32], [-3, -32], [-3, -16]],
    [[9, 22], [15, 22], [15, 16], [9, 16]],
  ];
  const people = [
    ["Mira", "#a38359", "#344754", "#b98162", "#342c2b", "Hallo! The square is quiet today."],
    ["Jonas", "#426465", "#424345", "#d0a47d", "#554439", "Hey. The station is northeast of here."],
    ["Leyla", "#805449", "#3b414b", "#9d6d50", "#2e2f2c", "Hi! I’m taking the long way by the river."],
    ["Emil", "#7d8260", "#3b4042", "#dbb692", "#64574b", "Moin! Heading to Nordbahnhof?"],
    ["Ada", "#625b78", "#433a36", "#ba8b64", "#45343a", "Guten Tag! Have you seen the tower from the square?"],
    ["Sam", "#536b81", "#434641", "#81543e", "#292d2d", "Hey! I’m meeting someone at the square."],
  ];
  const npcs = people.map(([name, coat, trousers, skin, hair, line], index) => {
    const rig = createHumanoid({ box, material, coat, trousers, skin, hair });
    const route = routes[index];
    rig.root.position.set(route[0][0], 0, route[0][1]);
    scene.add(rig.root);
    return { name, line, rig, route, next: 1, rest: .55 * index, phase: index, speed: .85 + index * .07 };
  });
  function update(dt, player, cars) {
    for (const npc of npcs) {
      const { root } = npc.rig;
      if (npc.rest > 0) {
        npc.rest -= dt;
        npc.rig.pose(npc.phase, 0, false, false, false, 0);
        continue;
      }
      const [x, z] = npc.route[npc.next];
      const dx = x - root.position.x;
      const dz = z - root.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < .12) {
        npc.next = (npc.next + 1) % npc.route.length;
        npc.rest = .65;
        continue;
      }
      const angle = Math.atan2(-dx, -dz);
      const turn = Math.atan2(Math.sin(angle - root.rotation.y), Math.cos(angle - root.rotation.y));
      root.rotation.y += turn * Math.min(1, dt * 6);
      const step = Math.min(distance, npc.speed * dt) / distance;
      const nx = root.position.x + dx * step;
      const nz = root.position.z + dz * step;
      const clear = Math.hypot(nx - player.x, nz - player.z) > .72 && !cars.occupied(nx, nz);
      if (clear && canStandAt(nx, 0, nz, 1.7)) {
        root.position.set(nx, 0, nz);
        npc.phase += step * distance * 10;
      } else if (clear) {
        npc.next = (npc.next + 1) % npc.route.length;
        npc.rest = .5;
      }
      npc.rig.pose(npc.phase, clear ? .7 : 0, false, false, false, 0);
    }
  }
  function nearby(player) {
    return npcs.find(({ rig }) => Math.hypot(rig.root.position.x - player.x, rig.root.position.z - player.z) < 2.5);
  }
  function greet(npc, player) {
    npc.rest = 3;
    npc.rig.root.rotation.y = Math.atan2(npc.rig.root.position.x - player.x, npc.rig.root.position.z - player.z);
    report(`${npc.name} · ${npc.line}`);
  }
  function occupied(x, z) {
    return npcs.some(({ rig }) => Math.hypot(rig.root.position.x - x, rig.root.position.z - z) < .57);
  }
  return { update, nearby, greet, occupied, npcs };
}
