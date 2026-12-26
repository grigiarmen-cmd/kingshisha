/* KING SHISHA LOUNGE — Interactive 3D Hero Scene (Three.js)
   Three matte-black & brushed-gold shishas with Strawberry, Mango & Kiwi bowls,
   smoked crystal bases, black-gold marble pedestal, rising smoke & 360° mouse spin. */

(function () {
  const canvas = document.getElementById("hero3d");
  if (!canvas || typeof THREE === "undefined") return;

  // 1. Renderer & Scene
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090b10);
  scene.fog = new THREE.FogExp2(0x090b10, 0.048);

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 60);
  camera.position.set(0, 1.85, 8.6);
  camera.lookAt(0, 1.05, 0);

  // 2. Studio Lighting (Dark Luxury Black & Gold)
  const hemi = new THREE.HemisphereLight(0xf6dfb0, 0x10131c, 0.55);
  scene.add(hemi);

  const keyLight = new THREE.SpotLight(0xffe4b5, 2.4, 28, Math.PI / 4.2, 0.55, 1.2);
  keyLight.position.set(3.5, 7.5, 6.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimGold = new THREE.PointLight(0xd4a253, 2.2, 16);
  rimGold.position.set(-4.2, 3.6, -2.8);
  scene.add(rimGold);

  const rimCool = new THREE.PointLight(0x3a4f7a, 1.1, 16);
  rimCool.position.set(4.5, 2.8, -3.5);
  scene.add(rimCool);

  const frontFill = new THREE.DirectionalLight(0xffeed4, 0.55);
  frontFill.position.set(0, 1.5, 6);
  scene.add(frontFill);

  // 3. Procedural Textures (Marble, Strawberry, Mango, Kiwi, Smoke)
  function makeMarbleTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#0b0d12";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 28; i++) {
      g.beginPath();
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      g.moveTo(x, y);
      for (let s = 0; s < 10; s++) {
        x += (Math.random() - 0.35) * 90;
        y += (Math.random() - 0.35) * 90;
        g.lineTo(x, y);
      }
      g.strokeStyle = i % 3 === 0 ? "rgba(212, 162, 83, 0.34)" : "rgba(255, 255, 255, 0.08)";
      g.lineWidth = i % 4 === 0 ? 2.2 : 0.9;
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeStrawberryTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#d91e2a");
    grad.addColorStop(0.55, "#b3121d");
    grad.addColorStop(1, "#700810");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#f5d076";
    for (let y = 12; y < 248; y += 14) {
      const offset = ((y / 14) % 2) * 7;
      for (let x = 8 + offset; x < 248; x += 14) {
        g.beginPath();
        g.ellipse(x, y, 1.5, 2.3, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    return new THREE.CanvasTexture(c);
  }

  function makeMangoTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "#d93b1c");
    grad.addColorStop(0.45, "#f28c18");
    grad.addColorStop(0.85, "#f7c232");
    grad.addColorStop(1, "#9eb832");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  function makeKiwiSkinTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#785836";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = i % 2 === 0 ? "rgba(55, 38, 20, 0.35)" : "rgba(150, 118, 78, 0.25)";
      g.fillRect(Math.random() * 256, Math.random() * 256, 2, 1.5);
    }
    return new THREE.CanvasTexture(c);
  }

  function makeKiwiSliceTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#7eb832";
    g.fillRect(0, 0, 256, 256);
    const rad = g.createRadialGradient(128, 128, 10, 128, 128, 118);
    rad.addColorStop(0, "#eef5c6");
    rad.addColorStop(0.24, "#d4ea7a");
    rad.addColorStop(0.65, "#6fb028");
    rad.addColorStop(0.95, "#4c7d1a");
    rad.addColorStop(1, "#6b4d2e");
    g.fillStyle = rad;
    g.beginPath();
    g.arc(128, 128, 124, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#161812";
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 11) {
      const r = 46 + (a % 0.4) * 12;
      g.beginPath();
      g.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2.2, 3.6, a, 0, Math.PI * 2);
      g.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeSmokeSprite() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    const rad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    rad.addColorStop(0, "rgba(246, 224, 180, 0.28)");
    rad.addColorStop(0.45, "rgba(220, 190, 140, 0.10)");
    rad.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = rad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  // 4. Shared Luxury Materials
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xd9a854,
    metalness: 0.92,
    roughness: 0.22,
  });

  const matBlackAnodized = new THREE.MeshStandardMaterial({
    color: 0x14171f,
    metalness: 0.72,
    roughness: 0.32,
  });

  const matGunmetal = new THREE.MeshStandardMaterial({
    color: 0x3b3f4a,
    metalness: 0.88,
    roughness: 0.28,
  });

  const matSmokedGlass = new THREE.MeshPhysicalMaterial({
    color: 0x1c202a,
    metalness: 0.12,
    roughness: 0.08,
    transparent: true,
    opacity: 0.78,
    reflectivity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const matEmber = new THREE.MeshStandardMaterial({
    color: 0x220804,
    emissive: 0xff4512,
    emissiveIntensity: 2.2,
    roughness: 0.7,
  });

  // 5. Marble Pedestal Stage
  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  const marbleGeo = new THREE.BoxGeometry(8.2, 1.35, 3.6);
  const marbleMat = new THREE.MeshStandardMaterial({
    map: makeMarbleTexture(),
    roughness: 0.22,
    metalness: 0.15,
  });
  const pedestal = new THREE.Mesh(marbleGeo, marbleMat);
  pedestal.position.set(0, -0.68, 0);
  pedestal.receiveShadow = true;
  stageGroup.add(pedestal);

  // Subtle gold trim line around pedestal top
  const trimGeo = new THREE.BoxGeometry(8.24, 0.025, 3.64);
  const trimMesh = new THREE.Mesh(trimGeo, matGold);
  trimMesh.position.set(0, -0.01, 0);
  stageGroup.add(trimMesh);

  // 6. Shisha Builder
  function buildShisha(fruitType, accentColor) {
    const g = new THREE.Group();

    // Smoked glass base (Lathe)
    const basePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.60, 0.12),
      new THREE.Vector2(0.48, 0.42),
      new THREE.Vector2(0.24, 0.85),
      new THREE.Vector2(0.18, 1.15),
      new THREE.Vector2(0.20, 1.24),
    ];
    const baseMesh = new THREE.Mesh(new THREE.LatheGeometry(basePts, 40), matSmokedGlass);
    baseMesh.castShadow = true;
    g.add(baseMesh);

    // Subtle colored liquid glow inside base
    const liqPts = [
      new THREE.Vector2(0.0, 0.03),
      new THREE.Vector2(0.51, 0.03),
      new THREE.Vector2(0.53, 0.14),
      new THREE.Vector2(0.42, 0.36),
      new THREE.Vector2(0.0, 0.36),
    ];
    const liqMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.45,
      roughness: 0.15,
    });
    g.add(new THREE.Mesh(new THREE.LatheGeometry(liqPts, 32), liqMat));

    // Gold base collar + purge ports
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.22, 32), matGold);
    collar.position.y = 1.32;
    collar.castShadow = true;
    g.add(collar);

    for (const side of [-1, 1]) {
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.22, 16), matGold);
      port.position.set(side * 0.18, 1.38, 0);
      port.rotation.z = side * -0.58;
      g.add(port);
    }

    // Matte-black stem + gold accent rings
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 1.08, 28), matBlackAnodized);
    stem.position.y = 1.96;
    stem.castShadow = true;
    g.add(stem);

    for (const ry of [1.62, 1.96, 2.30]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 14, 28), matGold);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      g.add(ring);
    }

    // Brushed gold ash tray
    const trayPts = [
      new THREE.Vector2(0.08, 2.48),
      new THREE.Vector2(0.56, 2.52),
      new THREE.Vector2(0.58, 2.54),
      new THREE.Vector2(0.08, 2.50),
    ];
    const tray = new THREE.Mesh(new THREE.LatheGeometry(trayPts, 40), matGold);
    tray.castShadow = true;
    g.add(tray);

    // Fruit Bowl on Tray
    const fruitGroup = new THREE.Group();
    fruitGroup.position.y = 2.54;
    g.add(fruitGroup);

    if (fruitType === "strawberry") {
      const berryPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.24, 0.08),
        new THREE.Vector2(0.32, 0.24),
        new THREE.Vector2(0.28, 0.38),
        new THREE.Vector2(0.18, 0.44),
        new THREE.Vector2(0.0, 0.44),
      ];
      const berry = new THREE.Mesh(
        new THREE.LatheGeometry(berryPts, 32),
        new THREE.MeshStandardMaterial({
          map: makeStrawberryTexture(),
          roughness: 0.32,
          metalness: 0.05,
        })
      );
      berry.castShadow = true;
      fruitGroup.add(berry);

      // Green leaf calyx around top
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7d24, roughness: 0.45 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), leafMat);
        leaf.position.set(Math.cos(a) * 0.22, 0.41, Math.sin(a) * 0.22);
        leaf.rotation.z = -Math.cos(a) * 1.1;
        leaf.rotation.x = Math.sin(a) * 1.1;
        fruitGroup.add(leaf);
      }
    } else if (fruitType === "mango") {
      const mango = new THREE.Mesh(
        new THREE.SphereGeometry(0.31, 32, 24),
        new THREE.MeshStandardMaterial({
          map: makeMangoTexture(),
          roughness: 0.28,
          metalness: 0.04,
        })
      );
      mango.scale.set(1.12, 0.88, 0.94);
      mango.position.y = 0.24;
      mango.castShadow = true;
      fruitGroup.add(mango);
    } else if (fruitType === "kiwi") {
      const kiwi = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 32, 24),
        new THREE.MeshStandardMaterial({
          map: makeKiwiSkinTexture(),
          roughness: 0.85,
        })
      );
      kiwi.scale.set(0.96, 0.92, 0.96);
      kiwi.position.y = 0.24;
      kiwi.castShadow = true;
      fruitGroup.add(kiwi);

      // Fresh kiwi slice leaning against bowl
      const slice = new THREE.Mesh(
        new THREE.CylinderGeometry(0.20, 0.20, 0.04, 28),
        new THREE.MeshStandardMaterial({ map: makeKiwiSliceTexture(), roughness: 0.35 })
      );
      slice.position.set(0.29, 0.19, 0.14);
      slice.rotation.set(Math.PI / 2.2, 0.25, -0.35);
      fruitGroup.add(slice);
    }

    // Gunmetal/Gold HMD + Glowing Red Coals on top of fruit
    const hmd = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.18, 28), matGunmetal);
    hmd.position.y = 0.52;
    hmd.castShadow = true;
    fruitGroup.add(hmd);

    const hmdRing = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.015, 10, 28), matGold);
    hmdRing.rotation.x = Math.PI / 2;
    hmdRing.position.y = 0.60;
    fruitGroup.add(hmdRing);

    for (const cx of [-0.06, 0.06]) {
      const coal = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.07, 0.085), matEmber);
      coal.position.set(cx, 0.62, 0);
      coal.rotation.y = cx * 3;
      fruitGroup.add(coal);
    }

    // Subtle ember point light above HMD
    const emberLight = new THREE.PointLight(0xff521b, 0.7, 2.2);
    emberLight.position.y = 0.78;
    fruitGroup.add(emberLight);

    // Matching Cocktail Glass beside base
    const glass = new THREE.Group();
    glass.position.set(-0.68, 0, 0.42);
    const stemG = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 12), matSmokedGlass);
    stemG.position.y = 0.19;
    const footG = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.02, 24), matSmokedGlass);
    footG.position.y = 0.01;
    const cupG = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.26, 24, 1, true), matSmokedGlass);
    cupG.rotation.x = Math.PI;
    cupG.position.y = 0.47;
    const drinkG = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.18, 24), liqMat);
    drinkG.rotation.x = Math.PI;
    drinkG.position.y = 0.45;
    glass.add(footG, stemG, cupG, drinkG);
    g.add(glass);

    return g;
  }

  const shishaLeft = buildShisha("strawberry", 0xd91e2a);
  shishaLeft.position.set(-2.35, 0, 0);

  const shishaCenter = buildShisha("mango", 0xf28c18);
  shishaCenter.position.set(0, 0, 0.18);

  const shishaRight = buildShisha("kiwi", 0x6fb028);
  shishaRight.position.set(2.35, 0, 0);

  const shishas = [shishaLeft, shishaCenter, shishaRight];
  shishas.forEach((s) => stageGroup.add(s));

  // 7. Rising Volumetric-Style Smoke Particles
  const smokeTex = makeSmokeSprite();
  const smokeSprites = [];
  const smokeOrigins = [-2.35, 0, 2.35];

  for (let i = 0; i < 36; i++) {
    const spMat = new THREE.SpriteMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(spMat);
    const lane = i % 3;
    sp.userData = {
      ox: smokeOrigins[lane],
      oz: lane === 1 ? 0.18 : 0,
      life: Math.random(),
      speed: 0.18 + Math.random() * 0.14,
      drift: (Math.random() - 0.5) * 0.35,
      baseScale: 0.55 + Math.random() * 0.65,
    };
    stageGroup.add(sp);
    smokeSprites.push(sp);
  }

  // 8. Mouse-Driven 360° Spin + Idle Auto-Spin
  let targetSpin = 0;
  let currentSpin = 0;
  let targetTilt = 0;
  let currentTilt = 0;
  let lastMoveTime = 0;

  window.addEventListener(
    "pointermove",
    (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      targetSpin = nx * Math.PI * 1.45; // Smooth ±130° interactive spin
      targetTilt = ny * 0.25;
      lastMoveTime = performance.now();
    },
    { passive: true }
  );

  // 9. Resize handling
  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = Math.max(1, parent.clientWidth);
    const h = Math.max(1, parent.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 760 ? 11.4 : 8.6;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  // 10. Render Loop
  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Gentle auto-spin when mouse is idle
    if (now - lastMoveTime > 600) {
      targetSpin += dt * 0.22;
    }

    currentSpin += (targetSpin - currentSpin) * 0.085;
    currentTilt += (targetTilt - currentTilt) * 0.07;

    // Spin each shisha individually + subtle stage parallax so all 3 stay nicely framed
    shishas.forEach((s, idx) => {
      s.rotation.y = currentSpin + idx * 0.35;
    });
    stageGroup.rotation.y = Math.sin(currentSpin * 0.35) * 0.14;
    camera.position.y = 1.85 - currentTilt * 0.8;
    camera.lookAt(0, 1.05, 0);

    // Update smoke wisps
    for (const sp of smokeSprites) {
      const u = sp.userData;
      u.life += dt * u.speed;
      if (u.life >= 1) u.life -= 1;
      const y = 3.22 + u.life * 2.15;
      sp.position.set(
        u.ox + Math.sin(u.life * 4.2 + u.ox) * 0.18 + u.drift * u.life,
        y,
        u.oz + Math.cos(u.life * 3.1) * 0.14
      );
      const sc = u.baseScale * (0.65 + u.life * 1.45);
      sp.scale.set(sc, sc, 1);
      sp.material.opacity = Math.sin(u.life * Math.PI) * 0.36;
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
})();
