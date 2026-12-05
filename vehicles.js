"use strict";

function createTestFleet({ scene, box, canStandAt, keys, player, report, settings, pedestrianAt }) {
  const cars = [];
  let active = null;
  let speed = 0;
  let viewYaw = 0;
  let viewPitch = 0;
  let steering = 0;
  let brakePressure = 0;
  let driveInput = 0;
  const tireGeometry = new THREE.CylinderGeometry(.39, .39, .23, 16);
  tireGeometry.rotateZ(Math.PI / 2);
  const rubber = new THREE.MeshStandardMaterial({ color: "#22282b" });
  const wheelHub = new THREE.MeshStandardMaterial({ color: "#778b8f", metalness: .48, roughness: .46 });
  const glass = new THREE.MeshStandardMaterial({ color: "#2c4a52", metalness: .34, roughness: .24, side: THREE.DoubleSide });
  function cabinMesh(height) {
    const geometry = new THREE.BufferGeometry();
    const y = .89;
    const top = 1.07 + height / 2;
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([
      -.84, y, -1.02, .84, y, -1.02, .84, y, 1.28, -.84, y, 1.28,
      -.71, top, -.67, .71, top, -.67, .71, top, .83, -.71, top, .83,
    ], 3));
    geometry.setIndex([0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, glass);
  }

  const rimGeometry = new THREE.CylinderGeometry(.21, .21, .25, 12);
  rimGeometry.rotateZ(Math.PI / 2);

  function addCar(name, x, z, yaw, color, limit, acceleration, bodyHeight) {
    const mesh = new THREE.Group();
    scene.add(mesh);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = yaw;
    const body = new THREE.Group();
    mesh.add(body);
    const shape = { parent: body, shadow: true };
    const wheels = [];
    const brakeLights = [];
    box(0, .69, 0, 1.94, .5, 3.75, color, shape);
    body.add(cabinMesh(bodyHeight));
    box(0, 1.08 + bodyHeight / 2, .08, 1.44, .08, 1.55, color, shape);
    for (const side of [-1, 1]) {
      box(side * .77, 1.05 + bodyHeight * .19, .23, .052, .26 + bodyHeight * .26, .075, "#263738", shape);
    }
    box(0, .54, -1.87, 1.76, .18, .15, "#3b4748", shape);
    box(0, .54, 1.87, 1.78, .18, .15, "#3b4748", shape);
    box(0, .76, -1.9, .92, .17, .075, "#243433", shape);
    box(0, .65, 1.96, .44, .12, .033, "#e1dac6", shape);
    for (const side of [-1, 1]) {
      box(side * .68, .69, -1.89, .41, .15, .06, "#f7e5b7", shape);
      const tail = box(side * .68, .69, 1.89, .41, .15, .06, "#b74740", shape);
      tail.material = new THREE.MeshStandardMaterial({ color: "#a83127", emissive: "#ef311d", emissiveIntensity: .16 });
      brakeLights.push(tail);
      box(side * .93, .903, .05, .14, .044, .24, "#273f40", shape);
      box(side * .91, 1.11, -.57, .17, .098, .20, color, shape);
      for (const axle of [-1.22, 1.22]) {
        const wheel = new THREE.Mesh(tireGeometry, rubber);
        wheel.add(new THREE.Mesh(rimGeometry, wheelHub));
        const hub = new THREE.Group();
        hub.position.set(side * .94, .38, axle);
        wheel.castShadow = true;
        hub.add(wheel);
        mesh.add(hub);
        wheels.push({ wheel, hub, front: axle < 0 });
      }
    }
    cars.push({ name, mesh, body, wheels, brakeLights, x, z, yaw, limit, acceleration, wheelbase: 2.44 });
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
    steering = 0;
    brakePressure = 0;
    driveInput = 0;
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
    for (const lamp of active.brakeLights) lamp.material.emissiveIntensity = .16;
    active = null;
    speed = 0;
    updateHud();
    return true;
  }

  function clearAt(car, x, z, yaw) {
    for (const [side, length] of [[-.82, -1.6], [.82, -1.6], [-.82, 1.6], [.82, 1.6], [0, 0]]) {
      const px = x + side * Math.cos(yaw) + length * Math.sin(yaw);
      const pz = z - side * Math.sin(yaw) + length * Math.cos(yaw);
      if (!canStandAt(px, 0, pz, 1.45) || occupied(px, pz, car) || pedestrianAt(px, pz)) return false;
    }
    return true;
  }

  function update(dt) {
    if (!active) return;
    const throttle = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const steer = Number(keys.has("KeyA")) - Number(keys.has("KeyD"));
    const directionChange = throttle !== 0 && Math.sign(speed) !== throttle && Math.abs(speed) > .35;
    brakePressure = THREE.MathUtils.damp(brakePressure, keys.has("Space") || directionChange ? 1 : 0, 11, dt);
    driveInput = THREE.MathUtils.damp(driveInput, directionChange || keys.has("Space") ? 0 : throttle, 5, dt);
    const oldSpeed = speed;
    const absolute = Math.abs(speed);
    const engine = active.acceleration * driveInput * (1 - .72 * Math.min(1, absolute / active.limit));
    const resistance = Math.sign(speed) * (.44 + .009 * speed * speed + brakePressure * 7.5);
    speed = THREE.MathUtils.clamp(speed + (engine - resistance) * dt, -8, active.limit);
    if (oldSpeed * speed <= 0 && brakePressure > .1) speed = 0;
    if (Math.abs(speed) < .055 && Math.abs(driveInput) < .07) speed = 0;

    const angleLimit = .53 / (1 + absolute * .042);
    steering = THREE.MathUtils.damp(steering, steer * angleLimit, steer ? 5.3 : 7, dt);
    const yawRate = speed * Math.tan(steering) / active.wheelbase;
    const grip = 6.9 / Math.max(absolute, 2);
    const nextYaw = active.yaw + THREE.MathUtils.clamp(yawRate, -grip, grip) * dt;
    const heading = (nextYaw + active.yaw) / 2;
    const x = active.x - Math.sin(heading) * speed * dt;
    const z = active.z - Math.cos(heading) * speed * dt;
    if (clearAt(active, x, z, nextYaw)) Object.assign(active, { x, z, yaw: nextYaw });
    else speed = 0;
    const acceleration = dt ? (speed - oldSpeed) / dt : 0;
    active.body.rotation.x = THREE.MathUtils.damp(active.body.rotation.x, THREE.MathUtils.clamp(-acceleration * .005, -.055, .065), 7, dt);
    active.body.rotation.z = THREE.MathUtils.damp(active.body.rotation.z, THREE.MathUtils.clamp(yawRate * absolute * .007, -.075, .075), 6, dt);
    for (const { wheel, hub, front } of active.wheels) {
      if (front) hub.rotation.y = steering;
      wheel.rotation.x -= speed * dt / .39;
    }
    for (const lamp of active.brakeLights) lamp.material.emissiveIntensity = .16 + brakePressure * 2.4;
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

  return { cars, nearest, occupied, enter, exit, update, updateHud, adjustView, positionCamera, speed: () => Math.abs(speed) * 3.6, driving: () => active !== null };
}
