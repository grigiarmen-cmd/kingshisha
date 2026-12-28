/* KING SHISHA LOUNGE — Zero-Lag 60/120fps Hero Turntable Canvas (96 WebP Frames) */
(function () {
  const cv = document.getElementById("heroSpinCanvas");
  const hero = document.getElementById("heroSection");
  if (!cv || !hero) return;
  const ctx = cv.getContext("2d", { alpha: false });
  if (!ctx) return;

  const TOTAL = 96;
  const frames = new Array(TOTAL);
  let readyCount = 0;

  // Load key frames first (every 4th), then fill in the rest for instant readiness
  const order = [];
  for (let step = 4; step >= 1; step = step === 4 ? 1 : 0) {
    for (let i = 0; i < TOTAL; i++) {
      if ((step === 4 && i % 4 === 0) || (step === 1 && i % 4 !== 0)) {
        order.push(i);
      }
    }
    if (step === 1) break;
  }

  let W = 1280, H = 800, DPR = 1;
  function resize() {
    const r = hero.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(resize).observe(hero);

  function drawCover(img) {
    const iw = img.naturalWidth || 1920;
    const ih = img.naturalHeight || 1080;
    const scale = Math.max(W / iw, H / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (W - dw) * 0.5;
    const dy = (H - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // Fallback poster while first frame loads
  const poster = new Image();
  poster.src = "assets/hero-dark-gold.jpg";
  let posterLoaded = false;
  poster.onload = () => { posterLoaded = true; };

  order.forEach((idx, seqPos) => {
    setTimeout(() => {
      const im = new Image();
      im.decoding = "async";
      im.src = `assets/hero-frames/frame_${String(idx + 1).padStart(3, "0")}.webp`;
      im.onload = () => {
        frames[idx] = im;
        readyCount++;
      };
    }, Math.floor(seqPos / 12) * 18);
  });

  let targetP = 0.5;
  let currentP = 0.5;
  let lastInput = 0;
  let autoDir = 1;
  let heroVisible = true;

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => { heroVisible = entries[0].isIntersecting; },
      { threshold: 0.01 }
    ).observe(hero);
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      const r = hero.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      targetP = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      lastInput = performance.now();
    },
    { passive: true }
  );

  let lastFrameIdx = -1;
  let lastNow = performance.now();

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    if (!heroVisible) return;

    if (now - lastInput > 500) {
      targetP += dt * 0.065 * autoDir;
      if (targetP >= 1) { targetP = 1; autoDir = -1; }
      else if (targetP <= 0) { targetP = 0; autoDir = 1; }
    }

    currentP += (targetP - currentP) * 0.14;
    const idx = Math.max(0, Math.min(TOTAL - 1, Math.round(currentP * (TOTAL - 1))));

    // Find nearest loaded frame if exact frame still loading
    let img = frames[idx];
    if (!img) {
      for (let d = 1; d < TOTAL; d++) {
        if (idx - d >= 0 && frames[idx - d]) { img = frames[idx - d]; break; }
        if (idx + d < TOTAL && frames[idx + d]) { img = frames[idx + d]; break; }
      }
    }

    if (img && (idx !== lastFrameIdx || readyCount < TOTAL)) {
      drawCover(img);
      lastFrameIdx = idx;
    } else if (!img && posterLoaded && lastFrameIdx === -1) {
      drawCover(poster);
    }
  }
  requestAnimationFrame(tick);
})();
