"use strict";

function createGameSettings({ renderer, scene, camera, sun }) {
  const defaults = { fov: 67, sensitivity: 1, units: "km/h", showMinimap: true, showCrosshair: true,
    shaders: true, shadows: true, flashes: true, quality: "1", volume: .65 };
  const id = "berlin-settings-v1";
  const values = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(id)) ?? {};
    for (const [key, value] of Object.entries(defaults)) {
      if (typeof saved[key] === typeof value) values[key] = saved[key];
    }
  } catch { /* The game can run without browser storage. */ }

  values.fov = THREE.MathUtils.clamp(values.fov, 55, 95);
  values.sensitivity = THREE.MathUtils.clamp(values.sensitivity, .5, 2);
  values.volume = THREE.MathUtils.clamp(values.volume, 0, 1);
  if (!["km/h", "mph"].includes(values.units)) values.units = defaults.units;
  if (!["0.75", "1", "1.5"].includes(values.quality)) values.quality = defaults.quality;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(195, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      sunDirection: { value: sun.position.clone().normalize() },
      horizon: { value: new THREE.Color("#c9d4c6") },
      zenith: { value: new THREE.Color("#658d9d") },
      glow: { value: new THREE.Color("#ffddb0") },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 sunDirection, horizon, zenith, glow;
      void main() {
        vec3 ray = normalize(direction);
        float elevation = smoothstep(0.0, 0.85, ray.y);
        float towardSun = max(dot(ray, sunDirection), 0.0);
        vec3 color = mix(horizon, zenith, elevation)
          + glow * (0.25 * pow(towardSun, 10.0) + 1.1 * pow(towardSun, 170.0));
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  function apply() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * Number(values.quality));
    renderer.setSize(innerWidth, innerHeight);
    renderer.toneMapping = values.shaders ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    renderer.toneMappingExposure = values.shaders ? 1.06 : 1;
    renderer.shadowMap.enabled = values.shadows;
    sun.castShadow = values.shadows;
    sun.intensity = values.shaders ? 2.45 : 1.25;
    sky.visible = values.shaders;
    scene.fog.density = values.shaders ? .0085 : .004;
    camera.fov = values.fov;
    camera.updateProjectionMatrix();
    document.querySelector(".minimap").hidden = !values.showMinimap;
    document.body.classList.toggle("hide-crosshair", !values.showCrosshair);
  }
  function updateInputs() {
    for (const [key, value] of Object.entries(values)) {
      const field = document.getElementById(key);
      if (typeof value === "boolean") field.checked = value;
      else field.value = value;
    }
  }
  function persist() {
    try { localStorage.setItem(id, JSON.stringify(values)); } catch { /* Session settings remain usable. */ }
  }
  for (const [key, initial] of Object.entries(defaults)) {
    const field = document.getElementById(key);
    field.addEventListener("input", () => {
      values[key] = typeof initial === "boolean" ? field.checked : typeof initial === "number" ? Number(field.value) : field.value;
      apply();
      persist();
    });
  }
  const tabs = [...document.querySelectorAll("[data-tab]")];
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      for (const item of tabs) {
        const active = item === tab;
        item.setAttribute("aria-pressed", active);
        document.getElementById(item.dataset.tab).hidden = !active;
      }
    });
  }
  document.getElementById("reset-settings").addEventListener("click", () => {
    Object.assign(values, defaults);
    updateInputs();
    apply();
    persist();
  });
  updateInputs();
  apply();
  return { values, updateSky: () => sky.position.copy(camera.position) };
}
