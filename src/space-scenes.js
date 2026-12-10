import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const ASSET_ROOT = import.meta.env?.PROD
  ? new URL("assets/textures/", document.baseURI).href
  : location.hostname.endsWith("github.io")
    ? new URL("public/assets/textures/", document.baseURI).href
    : new URL("assets/textures/", document.baseURI).href;
const textureLoader = new THREE.TextureLoader();
const textureCache = new Map();

const PLANET_TEXTURES = {
  sun: "sun.jpg",
  mercury: "mercury.jpg",
  venus: "venus.jpg",
  earth: "earth-day.jpg",
  mars: "mars.jpg",
  jupiter: "jupiter.jpg",
  saturn: "saturn.jpg",
  uranus: "uranus.jpg",
  neptune: "neptune.jpg",
};

function texture(file, options = {}) {
  const url = `${ASSET_ROOT}${file}`;
  const key = `${url}|${options.color === false ? "linear" : "srgb"}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const map = textureLoader.load(url);
  map.colorSpace = options.color === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, window.devicePixelRatio > 1 ? 8 : 4);
  if (options.wrap) {
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
  }
  textureCache.set(key, map);
  return map;
}

function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setClearColor(0x000000, 0);
  return renderer;
}

function createComposer(renderer, scene, camera, strength = 0.8, threshold = 0.18) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    strength,
    0.72,
    threshold
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  return { composer, bloom };
}

function makeRadialTexture(inner = "#ffffff", outer = "rgba(255,255,255,0)") {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.12, "rgba(255,255,255,0.92)");
  gradient.addColorStop(0.34, "rgba(180,225,255,0.24)");
  gradient.addColorStop(1, outer);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const starTexture = makeRadialTexture();

function makeNebulaTexture(colors = ["#326ca9", "#a64f72"]) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(128, 128, 2, 128, 128, 126);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.28, `${colors[1]}88`);
  gradient.addColorStop(0.7, `${colors[0]}18`);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  for (let index = 0; index < 80; index += 1) {
    const radius = Math.random() * 95;
    const angle = Math.random() * Math.PI * 2;
    context.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`;
    context.beginPath();
    context.arc(
      128 + Math.cos(angle) * radius,
      128 + Math.sin(angle) * radius,
      Math.random() * 2.2,
      0,
      Math.PI * 2
    );
    context.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function addNebulae(scene, count = 7) {
  const palettes = [
    ["#5f82b8", "#c27877"],
    ["#5e4fa2", "#325e96"],
    ["#b77848", "#723b65"],
    ["#326b88", "#8d5c3a"],
  ];
  const textures = palettes.map(makeNebulaTexture);
  const group = new THREE.Group();
  for (let index = 0; index < count; index += 1) {
    const material = new THREE.SpriteMaterial({
      map: textures[index % textures.length],
      transparent: true,
      opacity: 0.09 + Math.random() * 0.08,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(
      (Math.random() - 0.5) * 16,
      (Math.random() - 0.7) * 9,
      -4 - Math.random() * 9
    );
    const size = 5 + Math.random() * 8;
    sprite.scale.set(size, size * (0.6 + Math.random() * 0.55), 1);
    sprite.userData.drift = 0.02 + Math.random() * 0.04;
    group.add(sprite);
  }
  scene.add(group);
  return group;
}

function createStarfield(count, spread, depth, size = 0.035) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cool = new THREE.Color("#9bd6ff");
  const warm = new THREE.Color("#ffe1b5");
  const white = new THREE.Color("#ffffff");
  for (let index = 0; index < count; index += 1) {
    const offset = index * 3;
    positions[offset] = (Math.random() - 0.5) * spread;
    positions[offset + 1] = (Math.random() - 0.5) * spread * 0.62;
    positions[offset + 2] = (Math.random() - 0.5) * depth - 2;
    const color = Math.random() > 0.88 ? cool : Math.random() > 0.76 ? warm : white;
    colors[offset] = color.r;
    colors[offset + 1] = color.g;
    colors[offset + 2] = color.b;
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size,
    map: starTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    alphaTest: 0.015,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  return new THREE.Points(geometry, material);
}

function createAtmosphere(radius, color = "#5fc8ff") {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDirection;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDirection = normalize(cameraPosition - worldPosition.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewDirection;
      void main() {
        float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDirection)), 0.0), 2.65);
        float pulse = 0.92 + sin(uTime * 0.55) * 0.08;
        gl_FragColor = vec4(uColor, rim * 0.72 * pulse);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 96), material);
}

function createEarth(radius = 2.2) {
  const group = new THREE.Group();
  const uniforms = {
    dayMap: { value: texture("earth-day.jpg") },
    nightMap: { value: texture("earth-night.png") },
    specularMap: { value: texture("earth-specular.jpg", { color: false }) },
    normalMap: { value: texture("earth-normal.jpg", { color: false }) },
    lightDirection: { value: new THREE.Vector3(-0.65, 0.34, 0.72).normalize() },
  };
  const surface = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 128, 128),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        void main() {
          vUv = uv;
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          vNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D dayMap;
        uniform sampler2D nightMap;
        uniform sampler2D specularMap;
        uniform vec3 lightDirection;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        void main() {
          vec3 normal = normalize(vNormal);
          vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
          float sunlight = dot(normal, normalize(lightDirection));
          float dayAmount = smoothstep(-0.2, 0.24, sunlight);
          float nightAmount = smoothstep(0.18, -0.22, sunlight);
          vec3 dayColor = texture2D(dayMap, vUv).rgb;
          vec3 nightColor = texture2D(nightMap, vUv).rgb;
          vec3 oceanMask = texture2D(specularMap, vUv).rgb;
          float specular = pow(max(dot(reflect(-lightDirection, normal), viewDirection), 0.0), 48.0);
          float rim = pow(1.0 - max(dot(normal, viewDirection), 0.0), 3.2);
          vec3 color = dayColor * (0.12 + max(sunlight, 0.0) * 1.18);
          color *= mix(vec3(0.25, 0.34, 0.43), vec3(1.0), dayAmount);
          color += nightColor * nightAmount * 1.45;
          color += oceanMask * specular * 0.46;
          color += vec3(0.13, 0.48, 0.82) * rim * (0.35 + dayAmount * 0.4);
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    })
  );
  group.add(surface);

  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.008, 96, 96),
    new THREE.MeshPhongMaterial({
      map: texture("earth-clouds.png"),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    })
  );
  group.add(clouds);

  const atmosphere = createAtmosphere(radius * 1.035, "#58c7ff");
  group.add(atmosphere);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.12, 32, 32),
    new THREE.MeshStandardMaterial({ color: "#a7a49b", roughness: 0.92 })
  );
  moon.position.set(radius * 2.3, radius * 0.22, -radius * 0.48);
  group.add(moon);

  return { group, surface, clouds, atmosphere, moon };
}

function buildHomeScene(canvas) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 7.7);

  const stars = createStarfield(5200, 28, 18, 0.032);
  scene.add(stars);
  const dust = createStarfield(900, 15, 8, 0.018);
  dust.material.color.set("#8ac9ff");
  dust.material.opacity = 0.34;
  scene.add(dust);
  const nebulae = addNebulae(scene, 8);

  const earthObject = createEarth(2.28);
  const earth = earthObject.group;
  earth.position.set(2.62, 0.08, 0);
  earth.rotation.z = -0.18;
  scene.add(earth);

  const distantMoon = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 24),
    new THREE.MeshStandardMaterial({ color: "#8d8c88", roughness: 1 })
  );
  distantMoon.position.set(-4.7, 2.6, -6);
  scene.add(distantMoon);

  const sun = new THREE.DirectionalLight("#ffe5c4", 4.3);
  sun.position.set(-5, 3.5, 5);
  scene.add(sun, new THREE.AmbientLight("#345475", 0.88));

  const { composer, bloom } = createComposer(renderer, scene, camera, 0.72);
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const targetPosition = new THREE.Vector3(2.62, 0.08, 0);
  const targetScale = new THREE.Vector3(1, 1, 1);
  let route = "home";
  let scrollProgress = 0;
  let width = 1;
  let height = 1;
  let destroyed = false;
  let previousTime = performance.now();
  let elapsed = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width || window.innerWidth);
    height = Math.max(1, rect.height || window.innerHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    composer.setSize(width, height);
    bloom.resolution.set(width, height);
  }

  function applyRoute(nextRoute) {
    route = nextRoute || "home";
    if (route !== "home") {
      targetPosition.set(4.9, 1.1, -1.8);
      targetScale.setScalar(0.44);
      return;
    }
    const mobile = window.innerWidth < 720;
    targetPosition.set(
      mobile ? 1.15 : 2.62,
      mobile ? 1.28 : 0.08 - scrollProgress * 0.1,
      0
    );
    targetScale.setScalar(mobile ? 0.88 : 1 + scrollProgress * 0.06);
  }

  function setScroll(value) {
    scrollProgress = clamp(value, 0, 1);
    applyRoute(route);
  }

  function onPointerMove(event) {
    pointer.targetX = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.targetY = -(event.clientY / window.innerHeight) * 2 + 1;
  }

  function animate(now) {
    if (destroyed) return;
    const delta = Math.min((now - previousTime) / 1000, 0.04);
    previousTime = now;
    elapsed += delta;
    pointer.x += (pointer.targetX - pointer.x) * Math.min(1, delta * 2.8);
    pointer.y += (pointer.targetY - pointer.y) * Math.min(1, delta * 2.8);

    earth.position.lerp(targetPosition, Math.min(1, delta * 2.1));
    earth.scale.lerp(targetScale, Math.min(1, delta * 2.1));
    earthObject.surface.rotation.y += delta * (route === "home" ? 0.055 : 0.018);
    earthObject.clouds.rotation.y += delta * 0.07;
    earthObject.atmosphere.material.uniforms.uTime.value = elapsed;
    earthObject.moon.position.x =
      Math.cos(elapsed * 0.13) * earthObject.surface.geometry.parameters.radius * 2.35;
    earthObject.moon.position.z =
      Math.sin(elapsed * 0.13) * earthObject.surface.geometry.parameters.radius * 0.58;
    stars.rotation.z = elapsed * 0.0012;
    stars.rotation.y = pointer.x * 0.018;
    dust.rotation.z = -elapsed * 0.003;
    nebulae.rotation.z = Math.sin(elapsed * 0.025) * 0.02;
    camera.position.x += ((pointer.x * 0.22) - camera.position.x) * 0.025;
    camera.position.y += ((pointer.y * 0.13) - camera.position.y) * 0.025;
    camera.position.z += ((7.7 - scrollProgress * 0.58) - camera.position.z) * 0.025;
    camera.lookAt(pointer.x * 0.08, 0, 0);
    if (route === "home") composer.render();
    requestAnimationFrame(animate);
  }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  applyRoute("home");
  requestAnimationFrame(animate);

  return {
    setRoute: applyRoute,
    setScroll,
    destroy() {
      destroyed = true;
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      renderer.dispose();
      composer.dispose();
    },
  };
}

function createLabelTexture(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = '500 22px "Microsoft YaHei", sans-serif';
  context.textAlign = "center";
  context.fillStyle = "rgba(225,240,255,0.9)";
  context.fillText(label, 128, 38);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const SOLAR_CONFIG = {
  mercury: { radius: 0.17, orbit: 1.45, speed: 0.58, initial: 0.3, texture: "mercury.jpg" },
  venus: { radius: 0.25, orbit: 2.05, speed: 0.4, initial: 2.1, texture: "venus.jpg" },
  earth: { radius: 0.29, orbit: 2.72, speed: 0.31, initial: 4.2, texture: "earth-day.jpg" },
  mars: { radius: 0.22, orbit: 3.35, speed: 0.24, initial: 1.6, texture: "mars.jpg" },
  jupiter: { radius: 0.56, orbit: 4.25, speed: 0.16, initial: 5.2, texture: "jupiter.jpg" },
  saturn: { radius: 0.48, orbit: 5.2, speed: 0.12, initial: 3.0, texture: "saturn.jpg" },
  uranus: { radius: 0.34, orbit: 6.0, speed: 0.09, initial: 0.1, texture: "uranus.jpg" },
  neptune: { radius: 0.33, orbit: 6.72, speed: 0.073, initial: 2.7, texture: "neptune.jpg" },
};

function buildSolarScene(canvas, options) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
  camera.position.set(0, 5.7, 10.9);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.minDistance = 4.2;
  controls.maxDistance = 17;
  controls.enablePan = false;
  controls.rotateSpeed = 0.48;
  controls.zoomSpeed = 0.7;
  controls.target.set(0, 0, 0);

  const stars = createStarfield(4400, 32, 25, 0.04);
  scene.add(stars);
  const nebulae = addNebulae(scene, 6);

  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 96, 96),
    new THREE.MeshBasicMaterial({ map: texture("sun.jpg") })
  );
  scene.add(sunMesh);
  const sunGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeRadialTexture("#ffc15e"),
      color: "#ff9c42",
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  sunGlow.scale.set(4.1, 4.1, 1);
  scene.add(sunGlow);
  scene.add(new THREE.PointLight("#ffd29b", 18, 18, 1.7));
  scene.add(new THREE.AmbientLight("#112235", 1.15));

  const orbitGroup = new THREE.Group();
  orbitGroup.rotation.z = -0.02;
  scene.add(orbitGroup);
  const planetObjects = [];
  const clickMeshes = [];
  function orbitLine(radius) {
    const points = [];
    for (let index = 0; index <= 220; index += 1) {
      const angle = (index / 220) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return new THREE.LineLoop(
      geometry,
      new THREE.LineBasicMaterial({
        color: "#7ba3bf",
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
  }

  Object.entries(SOLAR_CONFIG).forEach(([id, config], index) => {
    orbitGroup.add(orbitLine(config.orbit));
    const material = new THREE.MeshStandardMaterial({
      map: texture(config.texture, { wrap: true }),
      roughness: id === "earth" ? 0.62 : 0.88,
      metalness: 0.02,
      transparent: true,
      opacity: 1,
      emissive: new THREE.Color(id === "earth" ? "#0c2637" : "#080604"),
      emissiveIntensity: 0.42,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(config.radius, 64, 64), material);
    mesh.rotation.z = index % 2 ? 0.18 : -0.12;
    mesh.userData.planetId = id;
    scene.add(mesh);
    clickMeshes.push(mesh);

    const hitArea = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(0.29, config.radius * 1.65), 12, 12),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitArea.userData.planetId = id;
    scene.add(hitArea);
    clickMeshes.push(hitArea);

    const label = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createLabelTexture(
          {
            mercury: "水星",
            venus: "金星",
            earth: "地球",
            mars: "火星",
            jupiter: "木星",
            saturn: "土星",
            uranus: "天王星",
            neptune: "海王星",
          }[id]
        ),
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    label.scale.set(0.82, 0.205, 1);
    scene.add(label);

    let ring;
    if (id === "saturn") {
      ring = new THREE.Mesh(
        new THREE.RingGeometry(config.radius * 1.35, config.radius * 2.35, 128),
        new THREE.MeshBasicMaterial({
          map: texture("saturn-ring.png"),
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.rotation.z = 0.28;
      ring.parent = mesh;
      mesh.add(ring);
    }
    if (id === "uranus") {
      ring = new THREE.Mesh(
        new THREE.RingGeometry(config.radius * 1.4, config.radius * 1.72, 96),
        new THREE.MeshBasicMaterial({
          color: "#91ced4",
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = Math.PI / 2 - 0.18;
      mesh.add(ring);
    }

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeRadialTexture("#8bdcff"),
        color: "#5bc5ff",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.scale.set(1.2, 1.2, 1);
    scene.add(halo);

    planetObjects.push({
      id,
      config,
      mesh,
      label,
      halo,
      ring,
      angle: config.initial,
    });
  });

  const { composer, bloom } = createComposer(renderer, scene, camera, 0.62, 0.3);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let selectedId = "earth";
  let pointerDown = null;
  let width = 1;
  let height = 1;
  let previousTime = performance.now();
  let elapsed = 0;
  let destroyed = false;
  let followTarget = null;
  const cameraTween = { active: false };

  function movingPosition(planet) {
    return new THREE.Vector3(
      Math.cos(planet.angle) * planet.config.orbit,
      0,
      Math.sin(planet.angle) * planet.config.orbit
    );
  }

  function updateSelection() {
    planetObjects.forEach((planet) => {
      const selected = planet.id === selectedId;
      planet.mesh.material.opacity = selected ? 1 : selectedId ? 0.44 : 0.88;
      planet.mesh.material.emissiveIntensity = selected ? 1.5 : 0.25;
      planet.label.material.opacity = selected ? 1 : selectedId ? 0.23 : 0.65;
      planet.halo.material.opacity = selected ? 0.58 : 0;
      if (planet.ring) {
        planet.ring.material.opacity = selected ? 0.94 : selectedId ? 0.18 : 0.7;
      }
    });
    followTarget = planetObjects.find((planet) => planet.id === selectedId) || null;
  }

  function focusPlanet(id) {
    const planet = planetObjects.find((item) => item.id === id);
    if (!planet) return;
    selectedId = id;
    updateSelection();
    options?.onSelect?.(id);
    const position = movingPosition(planet);
    const direction = position.clone().normalize();
    const cameraTarget = position
      .clone()
      .add(direction.multiplyScalar(2.35))
      .add(new THREE.Vector3(0, 0.85, 0));
    cameraTween.active = true;
    window.gsap?.to(camera.position, {
      x: cameraTarget.x,
      y: cameraTarget.y,
      z: cameraTarget.z,
      duration: 1.15,
      ease: "power3.inOut",
    });
    window.gsap?.to(controls.target, {
      x: position.x,
      y: position.y,
      z: position.z,
      duration: 1.15,
      ease: "power3.inOut",
      onComplete: () => {
        cameraTween.active = false;
      },
    });
  }

  function resetView() {
    selectedId = null;
    followTarget = null;
    updateSelection();
    cameraTween.active = true;
    window.gsap?.to(camera.position, {
      x: 0,
      y: 5.7,
      z: 10.9,
      duration: 1.2,
      ease: "power3.inOut",
    });
    window.gsap?.to(controls.target, {
      x: 0,
      y: 0,
      z: 0,
      duration: 1.2,
      ease: "power3.inOut",
      onComplete: () => {
        cameraTween.active = false;
      },
    });
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    composer.setSize(width, height);
    bloom.resolution.set(width, height);
  }

  function onPointerDown(event) {
    pointerDown = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event) {
    if (!pointerDown) return;
    const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    pointerDown = null;
    if (distance > 7) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(clickMeshes, false)[0];
    if (hit?.object?.userData?.planetId) focusPlanet(hit.object.userData.planetId);
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hovering = Boolean(raycaster.intersectObjects(clickMeshes, false).length);
    canvas.style.cursor = hovering ? "pointer" : "grab";
  }

  function animate(now) {
    if (destroyed) return;
    const delta = Math.min((now - previousTime) / 1000, 0.04);
    previousTime = now;
    elapsed += delta;
    sunMesh.rotation.y += delta * 0.055;
    sunGlow.scale.setScalar(4.05 + Math.sin(elapsed * 1.25) * 0.12);
    planetObjects.forEach((planet) => {
      planet.angle += delta * planet.config.speed * 0.36;
      const position = movingPosition(planet);
      planet.mesh.position.copy(position);
      planet.mesh.rotation.y += delta * (0.16 + planet.config.speed * 0.8);
      planet.label.position.copy(position).add(new THREE.Vector3(0, planet.config.radius + 0.34, 0));
      planet.halo.position.copy(position);
      if (planet.ring) planet.ring.rotation.y += delta * 0.04;
    });
    const selected = planetObjects.find((planet) => planet.id === selectedId);
    if (selected) {
      const pulse = 1.08 + Math.sin(elapsed * 2.2) * 0.08;
      selected.halo.scale.setScalar(pulse * Math.max(1.1, selected.config.radius * 3));
    }
    if (!cameraTween.active && followTarget) {
      const position = movingPosition(followTarget);
      const deltaTarget = position.clone().sub(controls.target);
      controls.target.add(deltaTarget);
      camera.position.add(deltaTarget);
    }
    stars.rotation.y += delta * 0.0025;
    nebulae.rotation.y += delta * 0.0009;
    controls.update();
    composer.render();
    requestAnimationFrame(animate);
  }

  updateSelection();
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointermove", onPointerMove);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  requestAnimationFrame(animate);

  return {
    setSelected: focusPlanet,
    reset: resetView,
    destroy() {
      destroyed = true;
      observer.disconnect();
      controls.dispose();
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointermove", onPointerMove);
      renderer.dispose();
      composer.dispose();
    },
  };
}

function buildJourneyScene(canvas, options) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.2, 7.4);

  const stars = createStarfield(3900, 30, 18, 0.033);
  scene.add(stars);
  const dust = createStarfield(720, 13, 7, 0.014);
  dust.material.color.set("#9ad8ff");
  dust.material.opacity = 0.36;
  scene.add(dust);
  const nebulae = addNebulae(scene, 7);
  scene.add(new THREE.AmbientLight("#20394f", 1.35));

  const destinationGroup = new THREE.Group();
  destinationGroup.position.set(1.15, -0.14, 0.3);
  scene.add(destinationGroup);
  const destinationMaterial = new THREE.MeshStandardMaterial({
    color: "#a8d8ff",
    roughness: 0.74,
    metalness: 0.03,
    emissive: new THREE.Color("#071c2c"),
    emissiveIntensity: 0.8,
  });
  const destinationPlanet = new THREE.Mesh(
    new THREE.SphereGeometry(1.17, 96, 96),
    destinationMaterial
  );
  destinationPlanet.rotation.z = -0.12;
  destinationGroup.add(destinationPlanet);
  destinationGroup.add(createAtmosphere(1.225, "#77d5ff"));
  const planetHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeRadialTexture("#8ce3ff"),
      color: "#6ed2ff",
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  planetHalo.scale.set(4.3, 4.3, 1);
  destinationGroup.add(planetHalo);

  const ship = new THREE.Group();
  ship.position.set(-1.45, -0.54, 0.82);
  ship.scale.setScalar(1.48);
  ship.rotation.z = -0.12;
  scene.add(ship);
  const hull = new THREE.MeshStandardMaterial({
    color: "#a7b3c0",
    roughness: 0.29,
    metalness: 0.88,
  });
  const darkHull = new THREE.MeshStandardMaterial({
    color: "#1e2b3a",
    roughness: 0.38,
    metalness: 0.72,
  });
  const engineMaterial = new THREE.MeshBasicMaterial({
    color: "#52d8ff",
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.15, 6, 16), hull);
  body.rotation.z = -Math.PI / 2;
  ship.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 20), darkHull);
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 0.78;
  ship.add(nose);
  const cockpit = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 24, 16),
    new THREE.MeshPhysicalMaterial({
      color: "#1b8fb0",
      metalness: 0.25,
      roughness: 0.05,
      transmission: 0.2,
      transparent: true,
      opacity: 0.9,
    })
  );
  cockpit.scale.set(1.7, 0.6, 0.85);
  cockpit.position.set(0.31, 0.15, 0);
  ship.add(cockpit);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.25, 0);
  wingShape.lineTo(-0.72, 0.62);
  wingShape.lineTo(-0.02, 0.18);
  wingShape.closePath();
  const wingGeometry = new THREE.ShapeGeometry(wingShape);
  const wingTop = new THREE.Mesh(wingGeometry, hull);
  wingTop.rotation.x = -Math.PI / 2;
  wingTop.position.z = 0.03;
  ship.add(wingTop);
  const wingBottom = wingTop.clone();
  wingBottom.rotation.x = Math.PI / 2;
  wingBottom.scale.y = -1;
  wingBottom.position.z = -0.03;
  ship.add(wingBottom);

  [-0.09, 0.09].forEach((z) => {
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.33, 16), darkHull);
    engine.rotation.z = Math.PI / 2;
    engine.position.set(-0.76, -0.03, z);
    ship.add(engine);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 16, 1, true), engineMaterial);
    flame.rotation.z = Math.PI / 2;
    flame.position.set(-1.12, -0.03, z);
    ship.add(flame);
  });

  const engineLight = new THREE.PointLight("#52d8ff", 8, 4, 1.8);
  engineLight.position.set(-1.05, -0.03, 0);
  engineLight.intensity = 12;
  ship.add(engineLight);

  const routePoints = [
    new THREE.Vector3(-1.02, -0.45, 0.8),
    new THREE.Vector3(-0.42, 0.42, 0.72),
    new THREE.Vector3(0.24, 0.74, 0.62),
    new THREE.Vector3(0.74, 0.22, 0.48),
    new THREE.Vector3(0.92, -0.09, 0.38),
  ];
  const routeCurve = new THREE.CatmullRomCurve3(routePoints);
  const routeGeometry = new THREE.TubeGeometry(routeCurve, 120, 0.008, 6, false);
  const routeLine = new THREE.Mesh(
    routeGeometry,
    new THREE.MeshBasicMaterial({
      color: "#8cddff",
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(routeLine);
  const routeParticles = [];
  for (let index = 0; index < 14; index += 1) {
    const beam = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: starTexture,
        color: "#8de4ff",
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    beam.scale.setScalar(0.09 + Math.random() * 0.08);
    beam.userData.offset = index / 14;
    scene.add(beam);
    routeParticles.push(beam);
  }

  const keyLight = new THREE.DirectionalLight("#ffe1be", 5.3);
  keyLight.position.set(-4, 3.8, 5);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight("#4dcaff", 9, 10, 1.6);
  rimLight.position.set(3.4, -1.8, 2.4);
  scene.add(rimLight);

  const { composer, bloom } = createComposer(renderer, scene, camera, 0.92);
  let progress = 0;
  let destinationId = "";
  let width = 1;
  let height = 1;
  let previousTime = performance.now();
  let elapsed = 0;
  let destroyed = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    composer.setSize(width, height);
    bloom.resolution.set(width, height);
    const mobile = width < 700;
    destinationGroup.position.set(mobile ? 0.92 : 1.15, mobile ? 0.42 : -0.14, mobile ? -0.2 : 0.3);
    destinationGroup.scale.setScalar(mobile ? 0.66 : 0.94);
    ship.scale.setScalar(mobile ? 1.02 : 1.48);
    ship.position.x = mobile ? -0.82 : -1.45;
  }

  function setDestination(destination) {
    destinationId = destination.id;
    destinationMaterial.map = texture(destination.texture || "earth-day.jpg", { wrap: true });
    destinationMaterial.color.set(destination.sceneColor || "#a8d8ff");
    destinationMaterial.needsUpdate = true;
    planetHalo.material.color.set(destination.sceneColor || "#6ed2ff");
    rimLight.color.set(destination.sceneColor || "#4dcaff");
    engineMaterial.color.set(destination.engineColor || "#52d8ff");
    options?.onDestination?.(destination.id);
  }

  function setProgress(value) {
    progress = clamp(value, 0, 100);
    const point = routeCurve.getPointAt(clamp(progress / 100 - 0.0001, 0, 1));
    ship.position.lerp(point, 0.12);
    if (progress < 100) {
      const nextPoint = routeCurve.getPointAt(clamp(progress / 100 + 0.02, 0, 1));
      const targetRotation = Math.atan2(nextPoint.y - point.y, nextPoint.x - point.x);
      ship.rotation.z += (targetRotation - ship.rotation.z) * 0.08;
    }
    routeLine.material.opacity = 0.24 + progress / 100 * 0.5;
  }

  function reset() {
    progress = 0;
    ship.position.set(width < 700 ? -0.82 : -1.45, -0.54, 0.82);
    ship.rotation.z = -0.12;
  }

  function animate(now) {
    if (destroyed) return;
    const delta = Math.min((now - previousTime) / 1000, 0.04);
    previousTime = now;
    elapsed += delta;
    stars.rotation.z = elapsed * 0.0015;
    stars.rotation.y = elapsed * 0.0009;
    dust.rotation.z = -elapsed * 0.004;
    nebulae.rotation.z = Math.sin(elapsed * 0.024) * 0.018;
    destinationPlanet.rotation.y += delta * 0.065;
    destinationGroup.children.forEach((child) => {
      if (child.material?.uniforms?.uTime) child.material.uniforms.uTime.value = elapsed;
    });
    planetHalo.scale.setScalar(4.25 + Math.sin(elapsed * 1.5) * 0.16);
    ship.position.y += Math.sin(elapsed * 0.9) * 0.00045;
    routeParticles.forEach((beam) => {
      const travel = (elapsed * 0.025 + beam.userData.offset) % 1;
      beam.position.copy(routeCurve.getPoint(clamp(travel, 0, 0.9999)));
      beam.material.opacity = 0.2 + Math.sin(travel * Math.PI) * 0.55;
    });
    camera.position.x = Math.sin(elapsed * 0.09) * 0.14;
    camera.position.y = 0.2 + Math.cos(elapsed * 0.08) * 0.08;
    camera.lookAt(0, 0.28, 0);
    if (progress > 0) setProgress(progress);
    composer.render();
    requestAnimationFrame(animate);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  requestAnimationFrame(animate);

  return {
    setDestination,
    setProgress,
    reset,
    destroy() {
      destroyed = true;
      observer.disconnect();
      renderer.dispose();
      composer.dispose();
    },
  };
}

function buildArchiveScene(canvas, items, options) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 8.8, 12.5);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enablePan = false;
  controls.minDistance = 6.5;
  controls.maxDistance = 25;
  controls.rotateSpeed = 0.38;
  controls.target.set(0, 0, 0);

  const stars = createStarfield(3000, 32, 20, 0.028);
  scene.add(stars);
  const nebulae = addNebulae(scene, 6);

  const galaxy = new THREE.Group();
  galaxy.rotation.x = 0.06;
  scene.add(galaxy);
  const count = 32000;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const warm = new THREE.Color("#ffc77a");
  const cool = new THREE.Color("#6da5ff");
  const violet = new THREE.Color("#9a79d4");
  for (let index = 0; index < count; index += 1) {
    const offset = index * 3;
    const arm = Math.floor(Math.random() * 4);
    const radial = Math.pow(Math.random(), 0.62) * 7.6;
    const spread = (Math.random() + Math.random() + Math.random() - 1.5) * (0.26 + radial * 0.07);
    const angle = radial * 1.08 + arm * Math.PI * 0.5 + spread;
    positions[offset] = Math.cos(angle) * radial + (Math.random() - 0.5) * 0.18;
    positions[offset + 1] = (Math.random() - 0.5) * (0.15 + radial * 0.025);
    positions[offset + 2] = Math.sin(angle) * radial + (Math.random() - 0.5) * 0.18;
    const mixed =
      radial < 1.5
        ? warm.clone().lerp(new THREE.Color("#ffffff"), Math.random() * 0.45)
        : cool.clone().lerp(violet, Math.random() * 0.65);
    colors[offset] = mixed.r;
    colors[offset + 1] = mixed.g;
    colors[offset + 2] = mixed.b;
  }
  const galaxyGeometry = new THREE.BufferGeometry();
  galaxyGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  galaxyGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const galaxyMaterial = new THREE.PointsMaterial({
    size: 0.045,
    map: starTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    alphaTest: 0.02,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const galaxyPoints = new THREE.Points(galaxyGeometry, galaxyMaterial);
  galaxy.add(galaxyPoints);

  const bulgeGeometry = new THREE.BufferGeometry();
  const bulgeCount = 5000;
  const bulgePositions = new Float32Array(bulgeCount * 3);
  const bulgeColors = new Float32Array(bulgeCount * 3);
  for (let index = 0; index < bulgeCount; index += 1) {
    const offset = index * 3;
    const radius = Math.pow(Math.random(), 1.8) * 1.45;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    bulgePositions[offset] = Math.sin(phi) * Math.cos(theta) * radius;
    bulgePositions[offset + 1] = Math.cos(phi) * radius * 0.44;
    bulgePositions[offset + 2] = Math.sin(phi) * Math.sin(theta) * radius;
    const color = warm.clone().lerp(new THREE.Color("#fff4ce"), Math.random());
    bulgeColors[offset] = color.r;
    bulgeColors[offset + 1] = color.g;
    bulgeColors[offset + 2] = color.b;
  }
  bulgeGeometry.setAttribute("position", new THREE.BufferAttribute(bulgePositions, 3));
  bulgeGeometry.setAttribute("color", new THREE.BufferAttribute(bulgeColors, 3));
  const bulge = new THREE.Points(
    bulgeGeometry,
    new THREE.PointsMaterial({
      size: 0.078,
      map: starTexture,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  galaxy.add(bulge);
  const coreGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeRadialTexture("#fff3c4"),
      color: "#ffc981",
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  coreGlow.scale.set(5.5, 5.5, 1);
  galaxy.add(coreGlow);
  scene.add(new THREE.AmbientLight("#8bb9e0", 1.4));

  const clickMeshes = [];
  const markers = items.map((item, index) => {
    const radial = 2.6 + index * 0.58;
    const angle = index * 2.15 + 0.6;
    const group = new THREE.Group();
    group.position.set(Math.cos(angle) * radial, 0.38 + (index % 2) * 0.12, Math.sin(angle) * radial);
    const point = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 20, 20),
      new THREE.MeshBasicMaterial({
        color: item.colors?.[0] || "#8bdcff",
        transparent: true,
        opacity: 1,
      })
    );
    point.userData.archiveId = item.id;
    group.add(point);
    clickMeshes.push(point);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: starTexture,
        color: item.colors?.[0] || "#8bdcff",
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.scale.set(0.9, 0.9, 1);
    group.add(halo);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.195, 48),
      new THREE.MeshBasicMaterial({
        color: item.colors?.[1] || "#aadfff",
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
    galaxy.add(group);
    return { item, group, point, halo, ring };
  });

  const { composer, bloom } = createComposer(renderer, scene, camera, 1.05);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDown = null;
  let selectedId = null;
  let highlights = new Set(items.map((item) => item.id));
  let width = 1;
  let height = 1;
  let previousTime = performance.now();
  let elapsed = 0;
  let destroyed = false;
  let cameraAnimating = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    composer.setSize(width, height);
    bloom.resolution.set(width, height);
  }

  function setHighlights(ids) {
    highlights = new Set(ids);
    markers.forEach((marker) => {
      const visible = highlights.has(marker.item.id);
      marker.point.material.opacity = visible ? 1 : 0.08;
      marker.halo.material.opacity = visible ? 0.64 : 0.04;
      marker.ring.material.opacity = visible ? 0.7 : 0.03;
    });
  }

  function focusMarker(id) {
    const marker = markers.find((entry) => entry.item.id === id);
    if (!marker) return;
    selectedId = id;
    setHighlights(highlights);
    marker.halo.material.opacity = 1;
    marker.ring.material.opacity = 1;
    options?.onSelect?.(id);
    const destination = marker.group.getWorldPosition(new THREE.Vector3());
    const cameraTarget = destination
      .clone()
      .normalize()
      .multiplyScalar(5.4)
      .add(new THREE.Vector3(0, 3.3, 0));
    cameraAnimating = true;
    window.gsap?.to(camera.position, {
      x: cameraTarget.x,
      y: cameraTarget.y,
      z: cameraTarget.z,
      duration: 1.15,
      ease: "power3.inOut",
    });
    window.gsap?.to(controls.target, {
      x: destination.x,
      y: destination.y,
      z: destination.z,
      duration: 1.15,
      ease: "power3.inOut",
      onComplete: () => {
        cameraAnimating = false;
      },
    });
  }

  function resetView() {
    selectedId = null;
    setHighlights(items.map((item) => item.id));
    cameraAnimating = true;
    window.gsap?.to(camera.position, {
      x: 0,
      y: 8.8,
      z: 12.5,
      duration: 1.2,
      ease: "power3.inOut",
    });
    window.gsap?.to(controls.target, {
      x: 0,
      y: 0,
      z: 0,
      duration: 1.2,
      ease: "power3.inOut",
      onComplete: () => {
        cameraAnimating = false;
      },
    });
  }

  function onPointerDown(event) {
    pointerDown = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event) {
    if (!pointerDown) return;
    const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    pointerDown = null;
    if (moved > 7) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(clickMeshes, false)[0];
    if (hit?.object?.userData?.archiveId) focusMarker(hit.object.userData.archiveId);
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    canvas.style.cursor = raycaster.intersectObjects(clickMeshes, false).length ? "pointer" : "grab";
  }

  function animate(now) {
    if (destroyed) return;
    const delta = Math.min((now - previousTime) / 1000, 0.04);
    previousTime = now;
    elapsed += delta;
    if (!cameraAnimating) galaxy.rotation.y += delta * 0.012;
    stars.rotation.z = elapsed * 0.001;
    nebulae.rotation.z = Math.sin(elapsed * 0.02) * 0.015;
    coreGlow.scale.setScalar(5.4 + Math.sin(elapsed * 1.05) * 0.16);
    markers.forEach((marker, index) => {
      marker.halo.scale.setScalar(
        (0.88 + Math.sin(elapsed * 1.4 + index) * 0.08) *
          (marker.item.id === selectedId ? 1.45 : 1)
      );
    });
    controls.update();
    composer.render();
    requestAnimationFrame(animate);
  }

  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointermove", onPointerMove);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  setHighlights([...highlights]);
  requestAnimationFrame(animate);

  return {
    setHighlights,
    focus: focusMarker,
    reset: resetView,
    destroy() {
      destroyed = true;
      observer.disconnect();
      controls.dispose();
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointermove", onPointerMove);
      renderer.dispose();
      composer.dispose();
    },
  };
}

function buildExploreScene(canvas) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);
  const stars = createStarfield(1900, 20, 14, 0.028);
  scene.add(stars);
  const nebulae = addNebulae(scene, 3);

  const globeGroup = new THREE.Group();
  scene.add(globeGroup);
  const globeMaterial = new THREE.MeshStandardMaterial({
    map: texture("earth-day.jpg", { wrap: true }),
    color: "#4dbfe5",
    emissive: new THREE.Color("#0a4a63"),
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.5,
    roughness: 0.6,
    metalness: 0.15,
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1.42, 80, 80), globeMaterial);
  globeGroup.add(globe);
  const wire = new THREE.Mesh(
    new THREE.SphereGeometry(1.435, 28, 18),
    new THREE.MeshBasicMaterial({
      color: "#7bdfff",
      wireframe: true,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
  );
  globeGroup.add(wire);
  const scanRing = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 1.57, 128),
    new THREE.MeshBasicMaterial({
      color: "#83e5ff",
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scanRing.rotation.x = Math.PI / 2;
  globeGroup.add(scanRing);
  for (let index = 0; index < 3; index += 1) {
    const orbit = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(
        new THREE.EllipseCurve(
          0,
          0,
          1.85 + index * 0.16,
          0.62 + index * 0.12,
          0,
          Math.PI * 2,
          false,
          0
        )
          .getPoints(160)
          .map((point) => new THREE.Vector3(point.x, point.y, 0))
      ),
      new THREE.LineBasicMaterial({
        color: index === 1 ? "#e4b86b" : "#78cef0",
        transparent: true,
        opacity: 0.24 - index * 0.04,
        depthWrite: false,
      })
    );
    orbit.rotation.x = Math.PI / 2.8 + index * 0.28;
    orbit.rotation.z = index * 0.32;
    globeGroup.add(orbit);
  }
  const scanPlane = new THREE.Mesh(
    new THREE.CircleGeometry(1.78, 96),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float line = smoothstep(0.0, 0.018, abs(fract(vUv.y * 12.0 - uTime * 0.8) - 0.5) - 0.465);
          float radial = smoothstep(0.5, 0.0, distance(vUv, vec2(0.5)));
          gl_FragColor = vec4(0.28, 0.78, 1.0, (1.0 - line) * radial * 0.08);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scanPlane.rotation.x = Math.PI / 2;
  scanPlane.position.y = -0.24;
  globeGroup.add(scanPlane);
  globeGroup.add(createAtmosphere(1.5, "#5cd7ff"));
  scene.add(new THREE.DirectionalLight("#ffe0b1", 4.8).translateY(3));
  scene.add(new THREE.PointLight("#5bd5ff", 10, 8, 1.6).translateZ(3));
  scene.add(new THREE.AmbientLight("#30617a", 1.6));

  const { composer, bloom } = createComposer(renderer, scene, camera, 1.02);
  let width = 1;
  let height = 1;
  let pointerX = 0;
  let pointerY = 0;
  let targetX = 0;
  let targetY = 0;
  let previousTime = performance.now();
  let elapsed = 0;
  let destroyed = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    composer.setSize(width, height);
    bloom.resolution.set(width, height);
  }

  function onPointerMove(event) {
    targetX = (event.clientX / window.innerWidth) * 2 - 1;
    targetY = -(event.clientY / window.innerHeight) * 2 + 1;
  }

  function animate(now) {
    if (destroyed) return;
    const delta = Math.min((now - previousTime) / 1000, 0.04);
    previousTime = now;
    elapsed += delta;
    pointerX += (targetX - pointerX) * 0.035;
    pointerY += (targetY - pointerY) * 0.035;
    globe.rotation.y += delta * 0.07;
    wire.rotation.y -= delta * 0.035;
    scanRing.rotation.z += delta * 0.2;
    scanPlane.material.uniforms.uTime.value = elapsed;
    scanPlane.position.y = -0.24 + Math.sin(elapsed * 0.65) * 0.28;
    globeGroup.rotation.y = pointerX * 0.16;
    globeGroup.rotation.x = pointerY * 0.08;
    stars.rotation.z += delta * 0.001;
    nebulae.rotation.z = Math.sin(elapsed * 0.02) * 0.01;
    composer.render();
    requestAnimationFrame(animate);
  }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  requestAnimationFrame(animate);
  return {
    destroy() {
      destroyed = true;
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      renderer.dispose();
      composer.dispose();
    },
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export {
  buildHomeScene,
  buildSolarScene,
  buildJourneyScene,
  buildArchiveScene,
  buildExploreScene,
};
