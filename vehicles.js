"use strict";

function createTestFleet({ scene, box, canStandAt, keys, player, report, settings }) {
  const cars = [];
  let active = null;
  let speed = 0;
  let viewYaw = 0;
  let viewPitch = 0;
  const tireGeometry = new THREE.CylinderGeometry(.39, .39, .23, 16);
  tireGeometry.rotateZ(Math.PI / 2);
  const rubber = new THREE.MeshStandardMaterial({ color: "#22282b" });
  const wheelHub = new THREE.MeshStandardMaterial({ color: "#778b8f", metalness: .48, roughness: .46 });
  const rimGeometry = new THREE.CylinderGeometry(.21, .21, .25, 12);
  rimGeometry.rotateZ(Math.PI / 2);

  function addCar(name, x, z, yaw, color, limit, acceleration, bodyHeight) {
    const mesh = new THREE.Group();
    scene.add(mesh);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = yaw;
    const shape = { parent: mesh, shadow: true };
    box(0, .69, 0, 1.94, .5, 3.75, color, shape);
    box(0, 1.03, .15, 1.64, bodyHeight, 1.94, "#263e44", shape);
    box(0, 1.07 + bodyHeight / 2, .15, 1.61, .10, 1.86, color, shape);
    for (const side of [-1, 1]) {
      box(side * .68, .69, -1.89, .41, .15, .06, "#f7e5b7", shape);
      box(side * .68, .69, 1.89, .41, .15, .06, "#b74740", shape);
      for (const axle of [-1.22, 1.22]) {
        const wheel = new THREE.Mesh(tireGeometry, rubber);
        wheel.add(new THREE.Mesh(rimGeometry, wheelHub));
        wheel.position.set(side * .94, .38, axle);
        wheel.castShadow = true;
        mesh.add(wheel);
      }
    }
    cars.push({ name, mesh, x, z, yaw, limit, acceleration });
  }

  addCar("Mitte Coupe", 3.6, 21, 0, "#be6847", 37, 10.3, .50);
  addCar("Spree Sedan", -16, 29, -Math.PI / 2, "#c2ccc0", 29, 8.6, .59);
  addCar("Nord Utility", 43, -15, 0, "#4a807b", 25, 7.7, .83);

  function nearest() {
    return cars.find((car) => Math.hypot(car.x - player.x, car.z - player.z) < 3.3);
  }

  function occupied(x, z, skip, radius = 1.7) {
    return cars.some((car) => car !== skip && Math.hypot(x - car.x, z - car.z) < radius);
  }

  function enter(car) {
    active = car;
    speed = 0;
    viewYaw = 0;
    viewPitch = 0;
    updateHud();
  }

  function exit(force = false) {
    if (!active) return true;
    if (!force && Math.abs(speed) > 2.2) {
      report("Slow down before exiting.");
      return false;
    }
    const { x, z, yaw } = active;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const exits = [[x + cos * 2.3, z - sin * 2.3], [x - cos * 2.3, z + sin * 2.3],
      [x + sin * 2.6, z + cos * 2.6], [x - sin * 2.6, z - cos * 2.6]];
    const spot = exits.find(([endX, endZ]) => canStandAt(endX, 0, endZ, 1.75) && !occupied(endX, endZ, active));
    if (!spot && !force) {
      report("The doors are blocked.");
      return false;
    }
    if (spot) Object.assign(player, { x: spot[0], z: spot[1], yaw, y: 0, pitch: 0, vertical: 0, grounded: true });
    active = null;
    speed = 0;
    updateHud();
    return true;
  }

  function clearAt(car, x, z, yaw) {
    for (const [side, length] of [[-.82, -1.6], [.82, -1.6], [-.82, 1.6], [.82, 1.6], [0, 0]]) {
      const px = x + side * Math.cos(yaw) + length * Math.sin(yaw);
      const pz = z - side * Math.sin(yaw) + length * Math.cos(yaw);
      if (!canStandAt(px, 0, pz, 1.45) || occupied(px, pz, car)) return false;
    }
    return true;
  }

  function update(dt) {
    if (!active) return;
    const throttle = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const steer = Number(keys.has("KeyA")) - Number(keys.has("KeyD"));
    const brake = keys.has("Space");
    const directionChange = throttle !== 0 && Math.sign(speed) !== throttle && Math.abs(speed) > .05;
    if (brake || !throttle) {
      speed = THREE.MathUtils.damp(speed, 0, brake ? 6.5 : .85, dt);
      if (Math.abs(speed) < .05) speed = 0;
    } else {
      const rate = directionChange ? 17 : active.acceleration;
      speed = THREE.MathUtils.clamp(speed + throttle * rate * dt, -8, active.limit);
    }
    const nextYaw = active.yaw + steer * THREE.MathUtils.clamp(speed * .16, -1.85, 1.85) * dt;
    const x = active.x - Math.sin(nextYaw) * speed * dt;
    const z = active.z - Math.cos(nextYaw) * speed * dt;
    if (clearAt(active, x, z, nextYaw)) Object.assign(active, { x, z, yaw: nextYaw });
    else speed = 0;
    active.mesh.position.set(active.x, 0, active.z);
    active.mesh.rotation.y = active.yaw;
    const yaw = Math.atan2(Math.sin(active.yaw), Math.cos(active.yaw));
    Object.assign(player, { x: active.x, z: active.z, y: 0, yaw, pitch: 0, vertical: 0, grounded: true });
    const arrowTurn = Number(keys.has("ArrowLeft")) - Number(keys.has("ArrowRight"));
    const arrowTilt = Number(keys.has("ArrowUp")) - Number(keys.has("ArrowDown"));
    adjustView(-arrowTurn * dt, -arrowTilt * dt);
    if (!arrowTurn) viewYaw = THREE.MathUtils.damp(viewYaw, 0, 2.4, dt);
    if (!arrowTilt) viewPitch = THREE.MathUtils.damp(viewPitch, 0, 2.4, dt);
  }

  function updateHud() {
    document.getElementById("speedometer").hidden = !active;
    if (!active) return;
    const kmh = Math.abs(speed) * 3.6;
    const unit = settings.units;
    document.getElementById("speed").textContent = Math.round(kmh * (unit === "mph" ? .621371 : 1));
    document.getElementById("speed-unit").textContent = unit;
    document.getElementById("speed-meter").value = kmh;
    document.getElementById("car-name").textContent = active.name;
  }

  function adjustView(horizontal, vertical) {
    viewYaw = THREE.MathUtils.clamp(viewYaw - horizontal, -1.2, 1.2);
    viewPitch = THREE.MathUtils.clamp(viewPitch - vertical, -.45, .55);
  }

  const origin = new THREE.Vector3();
  const offset = new THREE.Vector3();
  function positionCamera(camera, clearPathFraction) {
    const heading = active.yaw + viewYaw;
    origin.set(active.x, 1.95, active.z);
    offset.set(Math.sin(heading) * 6.4, 2 + viewPitch * 3, Math.cos(heading) * 6.4);
    camera.position.copy(origin).addScaledVector(offset, clearPathFraction(origin, offset, .18));
    camera.lookAt(active.x - Math.sin(active.yaw) * 3, .95, active.z - Math.cos(active.yaw) * 3);
  }

  return { cars, nearest, occupied, enter, exit, update, updateHud, adjustView, positionCamera, driving: () => active !== null };
}
