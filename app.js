import * as Vue from "vue";
import * as VueRouter from "vue-router";
import { gsap } from "gsap";

(function () {
  "use strict";

  function createCosmosScene(THREE) {
    const canvas = document.getElementById("cosmos-canvas");
    if (!canvas) return null;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch (error) {
      canvas.hidden = true;
      document.body.classList.add("cosmos-fallback");
      return null;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    const world = new THREE.Group();
    scene.add(world);

    const starGeometry = new THREE.BufferGeometry();
    const starCount = window.innerWidth < 700 ? 1700 : 3600;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const cool = new THREE.Color("#8ecbff");
    const warm = new THREE.Color("#f2d7ad");
    const white = new THREE.Color("#ffffff");

    for (let index = 0; index < starCount; index += 1) {
      const i = index * 3;
      starPositions[i] = (Math.random() - 0.5) * 22;
      starPositions[i + 1] = (Math.random() - 0.5) * 14;
      starPositions[i + 2] = -2 - Math.random() * 13;
      const color = Math.random() > 0.84 ? cool : Math.random() > 0.72 ? warm : white;
      starColors[i] = color.r;
      starColors[i + 1] = color.g;
      starColors[i + 2] = color.b;
    }

    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
    const starMaterial = new THREE.PointsMaterial({
      size: 0.027,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    const dustGeometry = new THREE.BufferGeometry();
    const dustCount = window.innerWidth < 700 ? 400 : 850;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let index = 0; index < dustCount; index += 1) {
      const i = index * 3;
      dustPositions[i] = (Math.random() - 0.5) * 19;
      dustPositions[i + 1] = (Math.random() - 0.5) * 12;
      dustPositions[i + 2] = -1 - Math.random() * 7;
    }
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({
      size: 0.015,
      color: "#e4b86b",
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    scene.add(dust);

    function makeGlowTexture() {
      const textureCanvas = document.createElement("canvas");
      textureCanvas.width = 256;
      textureCanvas.height = 256;
      const context = textureCanvas.getContext("2d");
      const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
      gradient.addColorStop(0, "rgba(255,255,255,0.9)");
      gradient.addColorStop(0.13, "rgba(255,226,183,0.46)");
      gradient.addColorStop(0.42, "rgba(152,166,190,0.12)");
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(textureCanvas);
    }

    const glowTexture = makeGlowTexture();
    const glows = new THREE.Group();
    const glowConfigs = [
      { x: 3.8, y: 1.1, z: -4.2, scale: 8, color: "#3b6c91", opacity: 0.11 },
      { x: -4.1, y: -1.8, z: -5.2, scale: 9, color: "#8b5a3d", opacity: 0.08 },
      { x: 0.7, y: 3.6, z: -7, scale: 10, color: "#263c63", opacity: 0.06 },
    ];
    glowConfigs.forEach((config) => {
      const material = new THREE.SpriteMaterial({
        map: glowTexture,
        color: config.color,
        transparent: true,
        opacity: config.opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(material);
      sprite.position.set(config.x, config.y, config.z);
      sprite.scale.set(config.scale, config.scale, 1);
      glows.add(sprite);
    });
    scene.add(glows);

    const planetGroup = new THREE.Group();
    world.add(planetGroup);

    const planetUniforms = {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color("#071b28") },
      uMid: { value: new THREE.Color("#17627d") },
      uLand: { value: new THREE.Color("#a45f35") },
      uCloud: { value: new THREE.Color("#d8d8d0") },
    };

    const planetMaterial = new THREE.ShaderMaterial({
      uniforms: planetUniforms,
      vertexShader: `
        varying vec3 vObjectPosition;
        varying vec3 vWorldNormal;
        void main() {
          vObjectPosition = position;
          vWorldNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeep;
        uniform vec3 uMid;
        uniform vec3 uLand;
        uniform vec3 uCloud;
        varying vec3 vObjectPosition;
        varying vec3 vWorldNormal;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
                mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
                mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
            f.z
          );
        }

        float fbm(vec3 p) {
          float value = 0.0;
          float amplitude = 0.5;
          for (int i = 0; i < 5; i++) {
            value += amplitude * noise(p);
            p = p * 2.03 + vec3(0.17, 0.31, 0.23);
            amplitude *= 0.5;
          }
          return value;
        }

        void main() {
          vec3 p = normalize(vObjectPosition);
          float terrain = fbm(p * 2.35 + vec3(uTime * 0.012, 0.0, 0.0));
          float detail = fbm(p * 6.4 - vec3(0.0, uTime * 0.018, 0.0));
          float latitude = smoothstep(-0.85, 0.85, p.y);
          float land = smoothstep(0.49, 0.65, terrain + detail * 0.19);
          float coast = smoothstep(0.43, 0.51, terrain + detail * 0.13);
          float clouds = smoothstep(0.58, 0.73, fbm(p * 3.8 + vec3(uTime * 0.02, 2.4, 1.2)));
          vec3 ocean = mix(uDeep, uMid, terrain * 0.58 + detail * 0.18);
          vec3 earth = mix(vec3(0.19, 0.15, 0.09), uLand, detail * 0.8);
          earth = mix(earth, vec3(0.34, 0.39, 0.23), smoothstep(0.6, 0.88, detail) * 0.4);
          vec3 color = mix(ocean, earth, land);
          color = mix(color, uCloud, clouds * 0.56);
          float light = clamp(dot(vWorldNormal, normalize(vec3(-0.72, 0.64, 0.7))), 0.0, 1.0);
          float rim = pow(1.0 - max(dot(vWorldNormal, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);
          color *= 0.13 + light * 0.92;
          color += rim * vec3(0.10, 0.24, 0.32);
          color += coast * 0.012;
          color = mix(color, vec3(0.86, 0.9, 0.87), latitude * clouds * 0.07);
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });

    const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), planetMaterial);
    planet.rotation.z = -0.16;
    planetGroup.add(planet);

    const atmosphereMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color("#7cdcff") },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewPosition = normalize(-mvPosition.xyz);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          float fresnel = pow(1.0 - max(dot(vNormal, vViewPosition), 0.0), 2.65);
          float pulse = 0.9 + sin(uTime * 0.7) * 0.06;
          gl_FragColor = vec4(uColor, fresnel * 0.46 * pulse);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.045, 72, 72), atmosphereMaterial);
    planetGroup.add(atmosphere);

    const ringGeometry = new THREE.BufferGeometry();
    const ringCount = 1500;
    const ringPositions = new Float32Array(ringCount * 3);
    for (let index = 0; index < ringCount; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.45 + Math.random() * 0.62;
      const spread = (Math.random() - 0.5) * 0.03;
      ringPositions[index * 3] = Math.cos(angle) * radius;
      ringPositions[index * 3 + 1] = Math.sin(angle) * radius * 0.17 + spread;
      ringPositions[index * 3 + 2] = Math.sin(angle) * radius * 0.22;
    }
    ringGeometry.setAttribute("position", new THREE.BufferAttribute(ringPositions, 3));
    const ringMaterial = new THREE.PointsMaterial({
      color: "#ddb77d",
      size: 0.012,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rings = new THREE.Points(ringGeometry, ringMaterial);
    rings.rotation.z = 0.13;
    planetGroup.add(rings);

    const moonMaterial = new THREE.MeshStandardMaterial({
      color: "#b8b5ad",
      roughness: 0.86,
      metalness: 0.04,
    });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.072, 28, 28), moonMaterial);
    moon.position.set(1.64, 0.52, 0.34);
    planetGroup.add(moon);

    const moonOrbit = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(
        new THREE.EllipseCurve(0, 0, 1.69, 0.55, 0, Math.PI * 2, false, 0).getPoints(180)
      ),
      new THREE.LineBasicMaterial({
        color: "#afc3d3",
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      })
    );
    moonOrbit.rotation.x = 1.17;
    planetGroup.add(moonOrbit);

    const sunLight = new THREE.DirectionalLight("#ffd8a6", 3.2);
    sunLight.position.set(-4, 4, 5);
    scene.add(sunLight);
    scene.add(new THREE.AmbientLight("#527896", 0.74));

    const shootingStars = [];
    for (let index = 0; index < 4; index += 1) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(6), 3)
      );
      const material = new THREE.LineBasicMaterial({
        color: "#c6eaff",
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geometry, material);
      line.userData = {
        x: 0,
        y: 0,
        speed: 0,
        life: 0,
        wait: 2 + Math.random() * 8,
      };
      shootingStars.push(line);
      scene.add(line);
    }

    const pointer = { x: 0, y: 0, px: 0, py: 0 };
    const targetPosition = new THREE.Vector3(2.55, -0.04, 0);
    const targetScale = new THREE.Vector3(1, 1, 1);
    let route = "home";
    let scrollY = 0;
    let width = 1;
    let height = 1;
    let destroyed = false;
    const clock = new THREE.Clock();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function isMobile() {
      return window.innerWidth < 700;
    }

    function routeMood(nextRoute) {
      route = nextRoute || "home";
      const mobile = isMobile();
      const moods = {
        home: { x: 2.55, y: -0.04, scale: 1, camera: 6.2 },
        "solar-system": { x: 2.62, y: 0.16, scale: 0.72, camera: 6.4 },
        journey: { x: 2.2, y: -0.3, scale: 1.18, camera: 5.85 },
        archive: { x: 2.75, y: 0.36, scale: 0.86, camera: 6.35 },
        explore: { x: 2.6, y: -0.16, scale: 0.82, camera: 6.25 },
      };
      const mood = moods[route] || moods.home;
      if (mobile) {
        targetPosition.set(route === "home" ? 0.95 : 2.2, route === "home" ? 1.78 : 1.2, 0);
        targetScale.setScalar(route === "home" ? 0.76 : 0.55);
      } else {
        targetPosition.set(mood.x, mood.y, 0);
        targetScale.setScalar(mood.scale);
      }
      camera.userData.targetZ = mobile ? mood.camera + 0.5 : mood.camera;
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
      routeMood(route);
    }

    function onPointerMove(event) {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    }

    function onScroll() {
      scrollY = window.scrollY || 0;
    }

    function resetShootingStar(line, firstTime) {
      const data = line.userData;
      data.x = -9 + Math.random() * 7;
      data.y = 2 + Math.random() * 5;
      data.speed = 0.055 + Math.random() * 0.06;
      data.life = 0;
      data.wait = firstTime ? Math.random() * 8 : 3 + Math.random() * 8;
      line.material.opacity = 0;
    }

    shootingStars.forEach((line, index) => resetShootingStar(line, false));

    function updateShootingStars(elapsed) {
      shootingStars.forEach((line) => {
        const data = line.userData;
        if (data.wait > 0) {
          data.wait -= 0.016;
          return;
        }
        data.life += 0.016;
        data.x += data.speed;
        data.y -= data.speed * 0.42;
        const position = line.geometry.attributes.position;
        position.setXYZ(0, data.x, data.y, -4.5);
        position.setXYZ(1, data.x - 0.42, data.y + 0.18, -4.5);
        position.needsUpdate = true;
        line.material.opacity = Math.max(0, Math.sin(Math.min(data.life / 1.6, Math.PI)) * 0.7);
        if (data.life > 1.7) resetShootingStar(line, false);
      });
    }

    function animate() {
      if (destroyed) return;
      const delta = Math.min(clock.getDelta(), 0.04);
      const elapsed = clock.elapsedTime;
      pointer.px += (pointer.x - pointer.px) * Math.min(1, delta * 3.4);
      pointer.py += (pointer.y - pointer.py) * Math.min(1, delta * 3.4);

      planetGroup.position.lerp(targetPosition, Math.min(1, delta * 2.2));
      planetGroup.scale.lerp(targetScale, Math.min(1, delta * 2.2));
      planet.rotation.y += reducedMotion ? 0.00003 : 0.0011;
      planetMaterial.uniforms.uTime.value = elapsed;
      atmosphereMaterial.uniforms.uTime.value = elapsed;
      atmosphere.scale.setScalar(1 + Math.sin(elapsed * 0.55) * 0.003);
      rings.rotation.y = elapsed * 0.018;
      glows.rotation.z = Math.sin(elapsed * 0.025) * 0.03;

      const moonAngle = elapsed * 0.11;
      moon.position.x = Math.cos(moonAngle) * 1.66;
      moon.position.z = Math.sin(moonAngle) * 0.5;
      moon.position.y = 0.52 + Math.sin(moonAngle * 1.8) * 0.12;

      stars.rotation.z = elapsed * 0.00055;
      dust.rotation.z = -elapsed * 0.0011;
      stars.position.x = pointer.px * -0.12;
      stars.position.y = pointer.py * -0.06;

      camera.position.x += ((pointer.px * 0.18 + scrollY * 0.000025) - camera.position.x) * 0.025;
      camera.position.y += ((pointer.py * 0.11 - scrollY * 0.00008) - camera.position.y) * 0.025;
      camera.position.z += ((camera.userData.targetZ || 6.2) - camera.position.z) * 0.025;
      camera.lookAt(0, 0, 0);

      updateShootingStars(elapsed);
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    resize();
    routeMood("home");
    animate();

    return {
      setRoute: routeMood,
      pulse() {
        targetScale.multiplyScalar(1.035);
        window.setTimeout(() => routeMood(route), 260);
      },
      destroy() {
        destroyed = true;
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("scroll", onScroll);
        renderer.dispose();
      },
    };
  }

  function readLocal(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function readLocalArray(key) {
    const value = readLocal(key, []);
    return Array.isArray(value) ? value : [];
  }

  function writeLocal(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      // Private browsing can disable storage; the live session still works.
    }
  }

  window.bootCosmicOdyssey = async function bootCosmicOdyssey() {
    if (window.__cosmicOdysseyMounted) return;
    window.__cosmicOdysseyMounted = true;

    try {
      const [spaceScenes, templates] = await Promise.all([
        import("./space-scenes.js"),
        import("./templates.js"),
      ]);
      window.__COSMIC_SPACE_SCENES = spaceScenes;

      const routerLibrary = VueRouter;

    const pageMixin = {
      inject: ["cosmos"],
      computed: {
        planets() {
          return this.cosmos.planets;
        },
        selectedPlanet() {
          return this.cosmos.selectedPlanet;
        },
        destinations() {
          return this.cosmos.destinations;
        },
        selectedDestination() {
          return this.cosmos.selectedDestination;
        },
        flightProgress() {
          return this.cosmos.flightProgress;
        },
        isLaunching() {
          return this.cosmos.isLaunching;
        },
        isPaused() {
          return this.cosmos.isPaused;
        },
        archiveFilters() {
          return this.cosmos.archiveFilters;
        },
        filteredArchive() {
          return this.cosmos.filteredArchive;
        },
        observations() {
          return this.cosmos.observations;
        },
        weeklyValues() {
          return this.cosmos.weeklyValues;
        },
        selectedArchive() {
          return this.cosmos.selectedArchive;
        },
        selectedSpeed() {
          return this.cosmos.selectedSpeed;
        },
        speedOptions() {
          return this.cosmos.speedOptions;
        },
        remainingDistance() {
          return this.cosmos.remainingDistance;
        },
        simulatedTime() {
          return this.cosmos.simulatedTime;
        },
        estimatedTravelTime() {
          return this.cosmos.estimatedTravelTime;
        },
        favorites() {
          return this.cosmos.favorites;
        },
        browsingHistory() {
          return this.cosmos.browsingHistory;
        },
        travelRecords() {
          return this.cosmos.travelRecords;
        },
        achievements() {
          return this.cosmos.achievements;
        },
        earnedAchievements() {
          return this.cosmos.earnedAchievements;
        },
        explorationProgress() {
          return this.cosmos.explorationProgress;
        },
        currentClock() {
          return this.cosmos.currentClock;
        },
        archiveQuery: {
          get() {
            return this.cosmos.archiveQuery;
          },
          set(value) {
            this.cosmos.archiveQuery = value;
          },
        },
        activeArchiveFilter: {
          get() {
            return this.cosmos.activeArchiveFilter;
          },
          set(value) {
            this.cosmos.activeArchiveFilter = value;
          },
        },
        activityTab: {
          get() {
            return this.cosmos.activityTab;
          },
          set(value) {
            this.cosmos.activityTab = value;
          },
        },
      },
      methods: {
        selectPlanet(planet) {
          return this.cosmos.selectPlanet(planet);
        },
        addMission(name) {
          return this.cosmos.addMission(name);
        },
        selectDestination(destination) {
          return this.cosmos.selectDestination(destination);
        },
        launchFlight() {
          return this.cosmos.launchFlight();
        },
        toggleFlight() {
          return this.cosmos.toggleFlight();
        },
        resetFlight() {
          return this.cosmos.resetFlight();
        },
        selectSpeed(speed) {
          return this.cosmos.selectSpeed(speed);
        },
        openArchive(item) {
          return this.cosmos.openArchive(item);
        },
        selectArchive(item) {
          return this.cosmos.selectArchive(item);
        },
        togglePlanetFavorite(planet) {
          return this.cosmos.togglePlanetFavorite(planet);
        },
        toggleArchiveFavorite(item) {
          return this.cosmos.toggleArchiveFavorite(item);
        },
        isFavorite(id) {
          return this.cosmos.isFavorite(id);
        },
        removeFavorite(id) {
          return this.cosmos.removeFavorite(id);
        },
        resetSolarView() {
          return this.cosmos.resetSolarView();
        },
        resetArchiveView() {
          return this.cosmos.resetArchiveView();
        },
        notify(message) {
          return this.cosmos.notify(message);
        },
      },
    };

    const HomePage = { template: templates.home };
    const SolarPage = {
      template: templates.solar,
      mixins: [pageMixin],
      mounted() {
        this.$nextTick(() => this.cosmos.initializeSolarScene(this.$el));
      },
      beforeUnmount() {
        this.cosmos.destroySolarScene();
      },
    };
    const JourneyPage = {
      template: templates.journey,
      mixins: [pageMixin],
      mounted() {
        this.$nextTick(() => this.cosmos.initializeJourneyScene(this.$el));
      },
      beforeUnmount() {
        this.cosmos.destroyJourneyScene();
      },
    };
    const ArchivePage = {
      template: templates.archive,
      mixins: [pageMixin],
      mounted() {
        this.$nextTick(() => this.cosmos.initializeArchiveScene(this.$el));
      },
      beforeUnmount() {
        this.cosmos.destroyArchiveScene();
      },
      watch: {
        filteredArchive(items) {
          this.cosmos.syncArchiveHighlights(items.map((item) => item.id));
        },
      },
    };
    const ExplorePage = {
      template: templates.explore,
      mixins: [pageMixin],
      mounted() {
        this.$nextTick(() => this.cosmos.initializeExploreScene(this.$el));
      },
      beforeUnmount() {
        this.cosmos.destroyExploreScene();
      },
    };

    const router = routerLibrary.createRouter({
      history: routerLibrary.createWebHashHistory(),
      routes: [
        { path: "/", component: HomePage, meta: { index: 1 } },
        { path: "/solar-system", component: SolarPage, meta: { index: 2 } },
        { path: "/journey", component: JourneyPage, meta: { index: 3 } },
        { path: "/archive", component: ArchivePage, meta: { index: 4 } },
        { path: "/explore", component: ExplorePage, meta: { index: 5 } },
        { path: "/:pathMatch(.*)*", redirect: "/" },
      ],
      scrollBehavior() {
        return { top: 0, behavior: "instant" };
      },
    });

    const planets = [
      {
        id: "mercury",
        code: "PL-01",
        name: "水星",
        en: "MERCURY",
        type: "类地行星 / TERRESTRIAL",
        color: "#a49a8f",
        orbit: "27",
        angle: 24,
        distance: "0.39 AU",
        year: "88 天",
        temp: "-173 ~ 427°C",
        moons: "0",
        description: "太阳系中最小也最靠近太阳的行星。几乎没有大气层的保护，昼夜温差极端，表面遍布远古撞击留下的伤疤。",
      },
      {
        id: "venus",
        code: "PL-02",
        name: "金星",
        en: "VENUS",
        type: "类地行星 / TERRESTRIAL",
        color: "#d8ad65",
        orbit: "36",
        angle: 132,
        distance: "0.72 AU",
        year: "225 天",
        temp: "约 464°C",
        moons: "0",
        description: "被浓厚的二氧化碳大气包裹，温室效应令其成为太阳系最炽热的世界。硫酸云层在高速大气环流中翻涌。",
      },
      {
        id: "earth",
        code: "PL-03",
        name: "地球",
        en: "EARTH",
        type: "宜居行星 / HABITABLE",
        color: "#4d9fc5",
        orbit: "45",
        angle: 218,
        distance: "1.00 AU",
        year: "365.26 天",
        temp: "约 15°C",
        moons: "1",
        description: "目前已知唯一孕育生命的行星。液态海洋、活跃地质活动与稳定磁场共同维系着脆弱而丰饶的生物圈。",
      },
      {
        id: "mars",
        code: "PL-04",
        name: "火星",
        en: "MARS",
        type: "类地行星 / TERRESTRIAL",
        color: "#b86b45",
        orbit: "54",
        angle: 304,
        distance: "1.52 AU",
        year: "687 天",
        temp: "-153 ~ 20°C",
        moons: "2",
        description: "富铁的尘土将天空染成赭红。干涸河床和极地冰盖记录着一个曾经更温暖、更湿润的过去。",
      },
      {
        id: "jupiter",
        code: "PL-05",
        name: "木星",
        en: "JUPITER",
        type: "气态巨行星 / GAS GIANT",
        color: "#d2aa7d",
        orbit: "63",
        angle: 66,
        distance: "5.20 AU",
        year: "11.86 年",
        temp: "约 -108°C",
        moons: "95+",
        description: "太阳系质量最大的行星。云带中持续数百年的巨大风暴，以及由四颗伽利略卫星构成的微缩星系。",
      },
      {
        id: "saturn",
        code: "PL-06",
        name: "土星",
        en: "SATURN",
        type: "气态巨行星 / GAS GIANT",
        color: "#d6c18f",
        ring: true,
        orbit: "72",
        angle: 176,
        distance: "9.58 AU",
        year: "29.46 年",
        temp: "约 -139°C",
        moons: "146+",
        description: "由亿万冰粒与岩屑构成的环系是太阳系中最壮丽的景观。低密度让它成为唯一比水更轻的行星。",
      },
      {
        id: "uranus",
        code: "PL-07",
        name: "天王星",
        en: "URANUS",
        type: "冰巨行星 / ICE GIANT",
        color: "#8bc9cc",
        ring: true,
        orbit: "81",
        angle: 248,
        distance: "19.20 AU",
        year: "84.01 年",
        temp: "约 -195°C",
        moons: "28",
        description: "自转轴几乎横卧在轨道面上，仿佛在向太阳侧身滚动。甲烷吸收红光，使高层大气呈现淡青色。",
      },
      {
        id: "neptune",
        code: "PL-08",
        name: "海王星",
        en: "NEPTUNE",
        type: "冰巨行星 / ICE GIANT",
        color: "#3658c9",
        orbit: "90",
        angle: 333,
        distance: "30.05 AU",
        year: "164.8 年",
        temp: "约 -201°C",
        moons: "16",
        description: "太阳系最遥远的行星，拥有超过 2,000 公里的风速。数学计算曾先于望远镜预言它的存在。",
      },
    ];

    const destinations = [
      {
        id: "kepler",
        name: "开普勒 - 442b",
        system: "KEPLER SYSTEM",
        type: "超级地球 · 宜居带",
        distance: "1,206",
        time: "14 天 06 时",
        warp: "WARP 4.2",
        habitability: "87 / 100",
        colors: ["#6299aa", "#17304d"],
        texture: "earth-day.jpg",
        sceneColor: "#78cfff",
        engineColor: "#5bdcff",
      },
      {
        id: "trappist",
        name: "特拉普派 - 1e",
        system: "TRAPPIST SYSTEM",
        type: "岩石行星 · 红矮星",
        distance: "40.7",
        time: "08 时 12 分",
        warp: "WARP 2.8",
        habitability: "76 / 100",
        colors: ["#c67e5f", "#37221f"],
        texture: "mars.jpg",
        sceneColor: "#e89d71",
        engineColor: "#ff9d67",
      },
      {
        id: "proxima",
        name: "比邻星 b",
        system: "ALPHA CENTAURI",
        type: "类地行星 · 近邻恒星",
        distance: "4.24",
        time: "02 时 46 分",
        warp: "WARP 1.9",
        habitability: "64 / 100",
        colors: ["#a67d76", "#3b1c29"],
        texture: "venus.jpg",
        sceneColor: "#d6a378",
        engineColor: "#ffcf7d",
      },
      {
        id: "toi",
        name: "TOI - 700d",
        system: "TOI SYSTEM",
        type: "岩质行星 · 同步自转",
        distance: "101.4",
        time: "10 时 38 分",
        warp: "WARP 3.4",
        habitability: "81 / 100",
        colors: ["#b88a5b", "#302923"],
        texture: "mercury.jpg",
        sceneColor: "#c5b79c",
        engineColor: "#91e2ff",
      },
    ];

    const archive = [
      {
        id: "orion",
        code: "NEB-042",
        name: "猎户座大星云",
        en: "ORION NEBULA",
        distance: "1,344 光年",
        constellation: "猎户座",
        type: "发射星云",
        category: "星云",
        colors: ["#d56e72", "#486fa1"],
        summary: "银河系中离我们最近的大型恒星形成区之一，新星正在气体与尘埃的子宫里点亮。",
        facts: ["直径约 24 光年", "肉眼可见的最亮星云之一", "其中包含年轻星团 Trapezium"],
      },
      {
        id: "trappist",
        code: "EXO-761",
        name: "特拉普派 - 1e",
        en: "TRAPPIST-1E",
        distance: "40.7 光年",
        constellation: "宝瓶座",
        type: "系外行星",
        category: "系外行星",
        colors: ["#ba765a", "#3e6481"],
        summary: "一颗大小与地球接近的岩质行星，位于红矮星宜居带，可能存在液态海洋。",
        facts: ["半径约为地球的 0.92 倍", "公转周期约 6.1 天", "受到潮汐锁定"],
      },
      {
        id: "pillars",
        code: "NEB-018",
        name: "创生之柱",
        en: "PILLARS OF CREATION",
        distance: "6,500 光年",
        constellation: "巨蛇座",
        type: "星际尘埃",
        category: "星云",
        colors: ["#b58c5c", "#64785b"],
        summary: "鹰状星云中的尘埃塔长达数光年，在新生恒星的辐射雕刻下不断改变形状。",
        facts: ["最高尘埃柱约 4 光年", "由分子氢与冷尘埃构成", "内部孕育着正在诞生的恒星"],
      },
      {
        id: "sagittarius",
        code: "BH-001",
        name: "人马座 A*",
        en: "SAGITTARIUS A*",
        distance: "26,000 光年",
        constellation: "人马座",
        type: "超大质量黑洞",
        category: "遗迹",
        colors: ["#d18d3e", "#8f392c"],
        summary: "位于银河系中心的引力深渊，其质量相当于约四百万个太阳。",
        facts: ["视界直径约 2,400 万公里", "银河系引力的核心", "2022 年获成像确认"],
      },
      {
        id: "pleiades",
        code: "CLS-044",
        name: "昴宿星团",
        en: "PLEIADES",
        distance: "444 光年",
        constellation: "金牛座",
        type: "疏散星团",
        category: "星团",
        colors: ["#6f9fda", "#9e79ba"],
        summary: "七姐妹星团由年轻、灼热的蓝白色恒星组成，被若隐若现的反射星云环抱。",
        facts: ["年龄约 1 亿年", "肉眼通常可见六至七颗主星", "最亮成员星为 Alcyone"],
      },
      {
        id: "k218b",
        code: "EXO-284",
        name: "K2 - 18b",
        en: "K2-18B",
        distance: "124 光年",
        constellation: "狮子座",
        type: "亚海王星",
        category: "系外行星",
        colors: ["#4e9d95", "#243b67"],
        summary: "一颗可能拥有液态海洋与富氢大气的世界，大气中曾检测到含碳分子。",
        facts: ["质量约为地球的 8.6 倍", "位于恒星宜居带", "韦布望远镜的重点观测目标"],
      },
    ];

    const app = Vue.createApp({
      provide() {
        return { cosmos: this };
      },
      data() {
        return {
          isLoading: true,
          bootProgress: 8,
          bootMessage: "正在校准星图",
          soundOn: false,
          mobileNavOpen: false,
          toast: "",
          planets,
          selectedPlanet: planets[2],
          destinations,
          selectedDestination: destinations[0],
          flightProgress: 0,
          isLaunching: false,
          isPaused: false,
          speedOptions: [
            { label: "0.42 c", value: 0.42 },
            { label: "0.68 c", value: 0.68 },
            { label: "0.86 c", value: 0.86 },
          ],
          selectedSpeed: { label: "0.68 c", value: 0.68 },
          archive,
          selectedArchive: archive[0],
          archiveQuery: "",
          activeArchiveFilter: "全部",
          archiveFilters: ["全部", "星云", "系外行星", "星团", "遗迹"],
          archiveFocus: null,
          favorites: readLocalArray("cosmic-odyssey-favorites"),
          browsingHistory: readLocalArray("cosmic-odyssey-history"),
          travelRecords: readLocalArray("cosmic-odyssey-travels"),
          activityTab: "history",
          currentClock: "00:00:00",
          observations: [
            { time: "20:41", title: "木星与月亮合相", meta: "东南方向 · 持续时间 42 分钟", tag: "肉眼", color: "#e4b86b" },
            { time: "22:18", title: "猎户座流星雨峰值", meta: "天顶流量约 18 颗/小时", tag: "望远镜", color: "#8edcff" },
            { time: "00:04", title: "深空阵列信号窗口", meta: "TRAPPIST-1 方向 · 高优先级", tag: "远程", color: "#db8f66" },
          ],
          weeklyValues: [28, 47, 34, 62, 45, 84, 57],
          navItems: [
            { index: "01", label: "首页", path: "/" },
            { index: "02", label: "太阳系", path: "/solar-system" },
            { index: "03", label: "星际旅行", path: "/journey" },
            { index: "04", label: "宇宙档案", path: "/archive" },
            { index: "05", label: "探索中心", path: "/explore" },
          ],
        };
      },
      computed: {
        routeIndex() {
          const index = Number(this.$route.meta.index || 1);
          return String(index).padStart(2, "0");
        },
        filteredArchive() {
          const query = this.archiveQuery.trim().toLowerCase();
          return this.archive.filter((item) => {
            const inFilter = this.activeArchiveFilter === "全部" || item.category === this.activeArchiveFilter;
            const searchable = [
              item.name,
              item.en,
              item.code,
              item.type,
              item.constellation,
              item.summary,
            ]
              .join(" ")
              .toLowerCase();
            return inFilter && (!query || searchable.includes(query));
          });
        },
        destinationDistance() {
          const value = Number.parseFloat(this.selectedDestination.distance.replace(/,/g, ""));
          return Number.isFinite(value) ? value : 0;
        },
        travelYears() {
          return this.destinationDistance / this.selectedSpeed.value;
        },
        remainingDistance() {
          return (this.destinationDistance * (1 - this.flightProgress / 100)).toFixed(
            this.destinationDistance < 100 ? 2 : 1
          );
        },
        simulatedTime() {
          const elapsedYears = this.travelYears * (this.flightProgress / 100);
          return this.formatYears(elapsedYears);
        },
        estimatedTravelTime() {
          return this.formatYears(this.travelYears);
        },
        achievements() {
          return [
            {
              id: "first-light",
              icon: "01",
              title: "第一束星光",
              description: "打开第一个深空目标",
              earned: this.browsingHistory.length > 0,
            },
            {
              id: "cartographer",
              icon: "02",
              title: "星图绘制者",
              description: "收藏三个目标",
              earned: this.favorites.length >= 3,
            },
            {
              id: "blue-dot",
              icon: "03",
              title: "淡蓝点守望者",
              description: "完成一次星际航行",
              earned: this.travelRecords.length > 0,
            },
            {
              id: "deep-listener",
              icon: "04",
              title: "深空聆听者",
              description: "记录五个观测目标",
              earned: new Set(this.browsingHistory.map((item) => item.id)).size >= 5,
            },
          ];
        },
        earnedAchievements() {
          return this.achievements.filter((item) => item.earned).length;
        },
        explorationProgress() {
          const viewed = new Set(this.browsingHistory.map((item) => item.id)).size;
          const travelled = new Set(this.travelRecords.map((item) => item.id)).size;
          return Math.min(
            100,
            Math.round(
              10 +
                Math.min(40, viewed * 7) +
                Math.min(30, this.favorites.length * 6) +
                Math.min(20, travelled * 5)
            )
          );
        },
      },
      watch: {
        $route(to) {
          this.afterRouteChange(to);
        },
        "selectedDestination.id"() {
          this.flightProgress = 0;
        },
      },
      mounted() {
        this.afterRouteChange(this.$route);
        this.runBootSequence();
        this.setupCursor();
        this.updateClock();
        this._clockTimer = window.setInterval(() => this.updateClock(), 1000);
        this._onScroll = () => {
          if (!this._sceneApi || this.$route.path !== "/") return;
          const maxScroll = Math.max(
            1,
            document.documentElement.scrollHeight - window.innerHeight
          );
          this._sceneApi.setScroll(window.scrollY / maxScroll);
        };
        window.addEventListener("scroll", this._onScroll, { passive: true });
        this._onKeydown = (event) => {
          if (event.key !== "Escape") return;
          if (this.archiveFocus) this.closeArchive();
          else if (this.mobileNavOpen) this.mobileNavOpen = false;
        };
        window.addEventListener("keydown", this._onKeydown);
        window.setTimeout(() => this.initializeScene(), 180);
      },
      beforeUnmount() {
        window.clearInterval(this._bootTimer);
        window.clearInterval(this._toastTimer);
        window.clearInterval(this._flightTimer);
        window.clearInterval(this._clockTimer);
        if (this._sceneApi) this._sceneApi.destroy();
        this.destroySolarScene();
        this.destroyJourneyScene();
        this.destroyArchiveScene();
        this.destroyExploreScene();
        if (this._audioContext) this._audioContext.close();
        if (this._onKeydown) window.removeEventListener("keydown", this._onKeydown);
        if (this._onScroll) window.removeEventListener("scroll", this._onScroll);
        this.removeCursor();
      },
      methods: {
        runBootSequence() {
          const stages = [
            [280, 28, "连接深空观测阵列"],
            [720, 52, "读取恒星坐标"],
            [1120, 76, "重建行星频谱"],
            [1540, 94, "正在进入漫游界面"],
          ];
          stages.forEach(([delay, progress, message]) => {
            window.setTimeout(() => {
              this.bootProgress = progress;
              this.bootMessage = message;
            }, delay);
          });
          window.setTimeout(() => {
            this.bootProgress = 100;
            this.bootMessage = "星图已就绪";
          }, 1800);
          window.setTimeout(() => {
            this.isLoading = false;
            this.animateEntrance();
          }, 2180);
        },
        afterRouteChange(route) {
          this.mobileNavOpen = false;
          const index = Math.max(1, Number(route.meta.index || 1));
          const routeName = route.name || this.routeNameFromPath(route.path);
          document.body.dataset.route = routeName;
          document.documentElement.style.setProperty("--route-progress", String((index - 1) / 4));
          document.documentElement.style.setProperty("--route-progress-y", `${(index - 1) * 10.5}px`);
          if (this._sceneApi) {
            this._sceneApi.setRoute(routeName);
            this._sceneApi.setScroll(route.path === "/" ? 0 : 1);
          }
          this.$nextTick(() => {
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (reduced) return;
            const heading = document.querySelector(
              ".page .scene-page-heading, .page .cinematic-hero-copy, .page .archive-cinema-header, .page .explore-terminal-header"
            );
            if (heading) {
              gsap.fromTo(
                heading,
                { opacity: 0, y: 16 },
                { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }
              );
            }
            const cards = document.querySelectorAll(
              ".planet-rail button, .journey-targets button, .archive-navigator button, .terminal-module"
            );
            if (cards.length) {
              gsap.fromTo(
                cards,
                { opacity: 0, y: 20 },
                {
                  opacity: 1,
                  y: 0,
                  duration: 0.65,
                  stagger: 0.055,
                  delay: 0.08,
                  ease: "power3.out",
                  clearProps: "opacity,transform",
                }
              );
            }
          });
        },
        routeNameFromPath(path) {
          const names = {
            "/": "home",
            "/solar-system": "solar-system",
            "/journey": "journey",
            "/archive": "archive",
            "/explore": "explore",
          };
          return names[path] || "home";
        },
        animateEntrance() {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
          }
          gsap.from(".reveal-up", {
            opacity: 0,
            y: 18,
            duration: 0.9,
            stagger: 0.08,
            ease: "power3.out",
          });
          gsap.fromTo(
            ".home-title > span",
            { opacity: 0, y: 24 },
            { opacity: 1, y: 0, duration: 1.1, stagger: 0.1, ease: "power4.out", delay: 0.05 }
          );
        },
        async initializeScene() {
          try {
            const spaceScenes =
              window.__COSMIC_SPACE_SCENES || (await import("./space-scenes.js"));
            window.__COSMIC_SPACE_SCENES = spaceScenes;
            this._sceneApi = spaceScenes.buildHomeScene(
              document.getElementById("cosmos-canvas")
            );
            if (this._sceneApi) {
              this._sceneApi.setRoute(this.routeNameFromPath(this.$route.path));
              this._sceneApi.setScroll(0);
              this._onScroll?.();
            }
          } catch (error) {
            document.body.classList.add("cosmos-fallback");
            console.warn("WebGL scene could not be loaded:", error);
          }
        },
        setupCursor() {
          if (window.matchMedia("(pointer: coarse)").matches) return;
          const dot = document.querySelector(".cursor-dot");
          const ring = document.querySelector(".cursor-ring");
          if (!dot || !ring) return;
          gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });
          const dotX = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power2.out" });
          const dotY = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power2.out" });
          const ringX = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power3.out" });
          const ringY = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power3.out" });
          this._cursorMove = (event) => {
            dotX(event.clientX);
            dotY(event.clientY);
            ringX(event.clientX);
            ringY(event.clientY);
            ring.classList.toggle(
              "hovering",
              Boolean(event.target.closest("a, button, .archive-card"))
            );
          };
          this._cursorLeave = () => {
            gsap.to([dot, ring], { opacity: 0, duration: 0.2 });
          };
          this._cursorEnter = () => {
            gsap.to([dot, ring], { opacity: 1, duration: 0.2 });
          };
          window.addEventListener("pointermove", this._cursorMove, { passive: true });
          document.addEventListener("mouseleave", this._cursorLeave);
          document.addEventListener("mouseenter", this._cursorEnter);
        },
        removeCursor() {
          if (this._cursorMove) window.removeEventListener("pointermove", this._cursorMove);
          if (this._cursorLeave) document.removeEventListener("mouseleave", this._cursorLeave);
          if (this._cursorEnter) document.removeEventListener("mouseenter", this._cursorEnter);
        },
        notify(message) {
          window.clearTimeout(this._toastTimer);
          this.toast = message;
          this._toastTimer = window.setTimeout(() => {
            this.toast = "";
          }, 2600);
        },
        updateClock() {
          this.currentClock = new Intl.DateTimeFormat("zh-CN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          }).format(new Date());
        },
        formatYears(years) {
          if (!Number.isFinite(years) || years <= 0) return "0 天";
          if (years < 1) return `${Math.max(1, Math.round(years * 365.25))} 天`;
          if (years < 100) return `${years.toFixed(1)} 年`;
          return `${Math.round(years).toLocaleString("zh-CN")} 年`;
        },
        recordView(item) {
          if (!item?.id) return;
          const entry = {
            id: item.id,
            name: item.name,
            type: item.type || "深空目标",
            time: new Date().toLocaleTimeString("zh-CN", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            }),
          };
          this.browsingHistory = [
            entry,
            ...this.browsingHistory.filter((history) => history.id !== item.id),
          ].slice(0, 16);
          writeLocal("cosmic-odyssey-history", this.browsingHistory);
        },
        selectPlanetById(id, focusScene = false) {
          const planet = this.planets.find((item) => item.id === id);
          if (!planet) return;
          const changed = this.selectedPlanet.id !== planet.id;
          this.selectedPlanet = planet;
          if (changed) this.recordView(planet);
          if (focusScene && this._solarScene) this._solarScene.setSelected(id);
        },
        selectPlanet(planet) {
          this.selectPlanetById(planet.id, true);
        },
        addMission(name) {
          this.notify(`${name} 已加入探索任务队列`);
        },
        async initializeSolarScene(rootElement) {
          if (this._solarScene) return;
          const spaceScenes =
            window.__COSMIC_SPACE_SCENES || (await import("./space-scenes.js"));
          window.__COSMIC_SPACE_SCENES = spaceScenes;
          const canvas = rootElement?.querySelector("#solar-scene-canvas");
          if (!canvas) return;
          this._solarScene = spaceScenes.buildSolarScene(canvas, {
            onSelect: (id) => this.selectPlanetById(id, false),
          });
          this._solarScene.setSelected(this.selectedPlanet.id);
        },
        destroySolarScene() {
          if (this._solarScene) {
            this._solarScene.destroy();
            this._solarScene = null;
          }
        },
        resetSolarView() {
          this._solarScene?.reset();
          this.notify("已返回太阳系全景");
        },
        togglePlanetFavorite(planet) {
          this.toggleFavorite({
            id: planet.id,
            name: planet.name,
            type: planet.type,
            color: planet.color,
          });
        },
        toggleArchiveFavorite(item) {
          this.toggleFavorite({
            id: item.id,
            name: item.name,
            type: item.type,
            color: item.colors?.[0],
          });
        },
        toggleFavorite(item) {
          if (this.isFavorite(item.id)) {
            this.removeFavorite(item.id);
            return;
          }
          this.favorites = [...this.favorites, item].slice(0, 12);
          writeLocal("cosmic-odyssey-favorites", this.favorites);
          this.notify(`${item.name} 已加入收藏`);
        },
        removeFavorite(id) {
          this.favorites = this.favorites.filter((item) => item.id !== id);
          writeLocal("cosmic-odyssey-favorites", this.favorites);
          this.notify("已取消收藏");
        },
        isFavorite(id) {
          return this.favorites.some((item) => item.id === id);
        },
        selectDestination(destination) {
          if (this.isLaunching && !this.isPaused) {
            this.notify("航行中无法切换目的地，请先暂停或重置");
            return;
          }
          this.selectedDestination = destination;
          this.flightProgress = 0;
          this.isLaunching = false;
          this.isPaused = false;
          window.clearInterval(this._flightTimer);
          this._journeyScene?.setDestination(destination);
          this._journeyScene?.setProgress(0);
        },
        async initializeJourneyScene(rootElement) {
          if (this._journeyScene) return;
          const spaceScenes =
            window.__COSMIC_SPACE_SCENES || (await import("./space-scenes.js"));
          window.__COSMIC_SPACE_SCENES = spaceScenes;
          const canvas = rootElement?.querySelector("#journey-scene-canvas");
          if (!canvas) return;
          this._journeyScene = spaceScenes.buildJourneyScene(canvas);
          this._journeyScene.setDestination(this.selectedDestination);
          this._journeyScene.setProgress(this.flightProgress);
        },
        destroyJourneyScene() {
          if (this._journeyScene) {
            this._journeyScene.destroy();
            this._journeyScene = null;
          }
        },
        selectSpeed(speed) {
          if (this.isLaunching && !this.isPaused) return;
          this.selectedSpeed = speed;
          this.notify(`巡航速度已设为 ${speed.label}`);
        },
        toggleFlight() {
          if (this.flightProgress >= 100) {
            this.resetFlight();
            this.launchFlight();
            return;
          }
          if (this.isLaunching) {
            this.isPaused = !this.isPaused;
            this.notify(this.isPaused ? "航行已暂停" : "航行已继续");
            return;
          }
          this.launchFlight();
        },
        launchFlight() {
          if (this.isLaunching) return;
          this.isLaunching = true;
          this.isPaused = false;
          if (this.flightProgress === 0) this.flightProgress = 0.4;
          window.clearInterval(this._flightTimer);
          this._flightTimer = window.setInterval(() => {
            if (this.isPaused) return;
            const increment = 0.34 + this.selectedSpeed.value * 0.72;
            this.flightProgress = Math.min(100, this.flightProgress + increment);
            this._journeyScene?.setProgress(this.flightProgress);
            if (this.flightProgress >= 100) {
              window.clearInterval(this._flightTimer);
              this.isLaunching = false;
              this.isPaused = false;
              this.completeTravel();
              this.notify(`航线模拟完成：${this.selectedDestination.name}`);
            }
          }, 100);
        },
        completeTravel() {
          const record = {
            id: this.selectedDestination.id,
            name: this.selectedDestination.name,
            speed: this.selectedSpeed.label,
            date: new Date().toLocaleDateString("zh-CN"),
          };
          this.travelRecords = [
            record,
            ...this.travelRecords.filter(
              (item) => item.id !== record.id || item.speed !== record.speed
            ),
          ].slice(0, 12);
          writeLocal("cosmic-odyssey-travels", this.travelRecords);
        },
        resetFlight() {
          window.clearInterval(this._flightTimer);
          this.flightProgress = 0;
          this.isLaunching = false;
          this.isPaused = false;
          this._journeyScene?.reset();
          this.notify("航程已重置");
        },
        selectArchive(item, focusScene = true) {
          if (!item) return;
          this.selectedArchive = item;
          this.recordView(item);
          if (focusScene) this._archiveScene?.focus(item.id);
        },
        async initializeArchiveScene(rootElement) {
          if (this._archiveScene) return;
          const spaceScenes =
            window.__COSMIC_SPACE_SCENES || (await import("./space-scenes.js"));
          window.__COSMIC_SPACE_SCENES = spaceScenes;
          const canvas = rootElement?.querySelector("#archive-scene-canvas");
          if (!canvas) return;
          this._archiveScene = spaceScenes.buildArchiveScene(canvas, archive, {
            onSelect: (id) => {
              const item = archive.find((entry) => entry.id === id);
              if (item) this.selectArchive(item, false);
            },
          });
          this.syncArchiveHighlights(this.filteredArchive.map((item) => item.id));
        },
        syncArchiveHighlights(ids) {
          this._archiveScene?.setHighlights(ids);
        },
        destroyArchiveScene() {
          if (this._archiveScene) {
            this._archiveScene.destroy();
            this._archiveScene = null;
          }
        },
        resetArchiveView() {
          this._archiveScene?.reset();
          this.notify("已返回银河系全景");
        },
        async initializeExploreScene(rootElement) {
          if (this._exploreScene) return;
          const spaceScenes =
            window.__COSMIC_SPACE_SCENES || (await import("./space-scenes.js"));
          window.__COSMIC_SPACE_SCENES = spaceScenes;
          const canvas = rootElement?.querySelector("#explore-holo-canvas");
          if (!canvas) return;
          this._exploreScene = spaceScenes.buildExploreScene(canvas);
        },
        destroyExploreScene() {
          if (this._exploreScene) {
            this._exploreScene.destroy();
            this._exploreScene = null;
          }
        },
        openArchive(item) {
          this.selectedArchive = item;
          this.recordView(item);
          this.archiveFocus = item;
          document.body.style.overflow = "hidden";
        },
        closeArchive() {
          this.archiveFocus = null;
          document.body.style.overflow = "";
        },
        toggleSound() {
          const AudioContext = window.AudioContext || window.webkitAudioContext;
          if (!AudioContext) {
            this.notify("当前浏览器不支持环境音");
            return;
          }
          if (this.soundOn) {
            if (this._audioGain && this._audioContext) {
              this._audioGain.gain.exponentialRampToValueAtTime(
                0.0001,
                this._audioContext.currentTime + 0.55
              );
            }
            this.soundOn = false;
            this.notify("环境音已关闭");
            return;
          }
          if (!this._audioContext) {
            this._audioContext = new AudioContext();
            const master = this._audioContext.createGain();
            master.gain.value = 0.0001;
            master.connect(this._audioContext.destination);
            this._audioGain = master;

            const filter = this._audioContext.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.value = 440;
            filter.Q.value = 0.7;
            filter.connect(master);

            [55, 82.41, 110.12].forEach((frequency, index) => {
              const oscillator = this._audioContext.createOscillator();
              const gain = this._audioContext.createGain();
              oscillator.type = index === 1 ? "sine" : "triangle";
              oscillator.frequency.value = frequency;
              gain.gain.value = index === 0 ? 0.12 : 0.045;
              oscillator.connect(gain);
              gain.connect(filter);
              oscillator.start();
            });
          }
          this._audioContext.resume();
          this._audioGain.gain.exponentialRampToValueAtTime(
            0.038,
            this._audioContext.currentTime + 1.2
          );
          this.soundOn = true;
          this.notify("环境音已开启");
        },
      },
    });

      app.use(router);
      router.isReady().then(() => {
        app.mount("#app");
      }).catch((error) => {
        window.__cosmicOdysseyMounted = false;
        throw error;
      });
    } catch (error) {
      window.__cosmicOdysseyMounted = false;
      const tip = document.querySelector(".boot-screen small");
      if (tip) tip.textContent = "三维星图模块载入失败，请检查网络后刷新";
      console.error("Cosmic Odyssey failed to initialise:", error);
    }
  };
  window.bootCosmicOdyssey();
})();
