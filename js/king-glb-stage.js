/* KING SHISHA LOUNGE — 3D GLB Hookah Stage ("Neu bei KING?") */
(function () {
  const canvas = document.getElementById("kingGlbCanvas");
  const stage = document.getElementById("jStage");
  if (!canvas || !stage || typeof THREE === "undefined" || !THREE.GLTFLoader) return;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();

  // Studio environment reflections for metallic & glass PBR materials
  if (THREE.RoomEnvironment && THREE.PMREMGenerator) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  }

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.6, 5.2);

  // Dark-Gold Studio Lighting
  const hemi = new THREE.HemisphereLight(0xf6dfb0, 0x10131c, 0.6);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe7bd, 1.8);
  keyLight.position.set(3.5, 5.5, 4.5);
  scene.add(keyLight);

  const goldRim = new THREE.PointLight(0xd4a253, 2.4, 14);
  goldRim.position.set(-3.2, 2.2, -2.5);
  scene.add(goldRim);

  const backRim = new THREE.PointLight(0x6088c8, 1.0, 14);
  backRim.position.set(3.2, 1.8, -2.8);
  scene.add(backRim);

  const pivot = new THREE.Group();
  scene.add(pivot);

  let modelLoaded = false;
  const loader = new THREE.GLTFLoader();
  loader.load(
    "assets/blue-hookah.glb",
    (gltf) => {
      const root = gltf.scene;

      // Auto-center and normalize scale to ~2.45 units tall
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 2.45 / maxDim;
      root.scale.setScalar(scale);

      root.position.set(-center.x * scale, -center.y * scale - 0.1, -center.z * scale);

      pivot.add(root);
      modelLoaded = true;
    },
    undefined,
    (err) => {
      console.warn("GLB load error:", err);
    }
  );

  // Mouse interaction + gentle idle spin
  let targetRotY = 0;
  let currentRotY = 0;
  let targetTiltX = 0.06;
  let currentTiltX = 0.06;
  let lastPointer = 0;

  window.addEventListener(
    "pointermove",
    (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      targetRotY = nx * Math.PI * 1.4;
      targetTiltX = 0.06 + ny * 0.2;
      lastPointer = performance.now();
    },
    { passive: true }
  );

  function resize() {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 760 ? 6.4 : 5.0;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  // Sync visibility/opacity with #jHkTable so it fades out cleanly when scrolling into Signatures
  const hkTable = document.getElementById("jHkTable");

  let stageVisible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      stageVisible = entries[0].isIntersecting;
    }, { threshold: 0.01 }).observe(stage);
  }
  let lastT = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (hkTable) {
      const op = parseFloat(getComputedStyle(hkTable).opacity || "1");
      canvas.style.opacity = String(op);
      if (op < 0.02) return;
    }

    if (!stageVisible || !modelLoaded) return;

    if (now - lastPointer > 700) {
      targetRotY += dt * 0.35;
    }
    currentRotY += (targetRotY - currentRotY) * 0.08;
    currentTiltX += (targetTiltX - currentTiltX) * 0.07;

    pivot.rotation.y = currentRotY;
    pivot.rotation.x = currentTiltX;

    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
})();
