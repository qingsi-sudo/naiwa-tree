(function () {
  "use strict";

  const N = window.NAIWA;
  const FORM_KEYS = ["stand", "laugh", "peace", "wave", "hug"];
  const rawImgs = {};
  const spriteCache = {};

  function loadAssets() {
    FORM_KEYS.forEach(function (k) {
      const img = new Image();
      img.src = "assets/" + k + ".webp";
      img.onload = function () {
        rawImgs[k] = img;
        clearSpriteCache();
      };
    });
  }

  function clearSpriteCache() {
    Object.keys(spriteCache).forEach(function (k) { delete spriteCache[k]; });
  }

  function getSprite(formKey, filterKey) {
    const img = rawImgs[formKey];
    if (!img) return null;
    const ck = formKey + "_" + filterKey;
    if (spriteCache[ck]) return spriteCache[ck];

    const c = document.createElement("canvas");
    const size = 128;
    const ratio = img.width / img.height;
    c.width = ratio >= 1 ? size : Math.round(size * ratio);
    c.height = ratio >= 1 ? Math.round(size / ratio) : size;
    const g = c.getContext("2d");
    const flt = N.FILTERS[filterKey] ? N.FILTERS[filterKey].css : "none";
    g.filter = flt;
    g.drawImage(img, 0, 0, c.width, c.height);
    spriteCache[ck] = c;
    return c;
  }

  // 3D 立体爱心参数方程
  function heartPos3D(u, v, scale) {
    const s = Math.sin(u);
    const hx = 16 * s * s * s;
    const hy = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u);
    const hz = Math.sin(v) * 4.5 * Math.abs(Math.sin(u));
    return { x: hx * scale, y: hy * scale + 18, z: hz * scale };
  }

  // 520 颗体积松树粒子
  const treeParticles = [];
  function initTreeParticles() {
    treeParticles.length = 0;
    const total = 520;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < total; i++) {
      const p = i / total; // 0 = 底部, 1 = 树顶
      const y = -185 + p * 355;
      const maxR = (1 - p) * 145 * (0.85 + 0.15 * Math.sin(p * Math.PI * 10));
      const r = maxR * (0.45 + 0.55 * Math.sqrt(Math.random()));
      const ang = i * golden;
      const u = (i / total) * Math.PI * 2;
      const hp = heartPos3D(u, (i % 13) * 0.5, 9.2 + (i % 5) * 0.35);
      treeParticles.push({
        tx: Math.cos(ang) * r,
        ty: y,
        tz: Math.sin(ang) * r,
        sx: (Math.random() - 0.5) * 680,
        sy: (Math.random() - 0.5) * 520,
        sz: (Math.random() - 0.5) * 680,
        hx: hp.x, hy: hp.y, hz: hp.z,
        size: 1.5 + Math.random() * 2.8,
        ci: i % 5,
        tw: Math.random() * Math.PI * 2,
        sp: 1.5 + Math.random() * 2.5
      });
    }
  }

  // 52 只 3D 奶蛙
  const frogs = [];
  function initFrogs() {
    frogs.length = 0;
    const layers = [
      { y: -158, r: 128, n: 12, sz: 46 },
      { y: -108, r: 108, n: 10, sz: 44 },
      { y: -56,  r: 88,  n: 9,  sz: 42 },
      { y: -4,   r: 68,  n: 8,  sz: 40 },
      { y: 48,   r: 50,  n: 6,  sz: 38 },
      { y: 98,   r: 33,  n: 4,  sz: 36 },
      { y: 142,  r: 17,  n: 3,  sz: 34 }
    ];
    let idx = 0;
    const total = layers.reduce(function (a, b) { return a + b.n; }, 0);
    layers.forEach(function (L, li) {
      for (let j = 0; j < L.n; j++) {
        const ang = (j / L.n) * Math.PI * 2 + li * 0.52;
        const u = (idx / total) * Math.PI * 2;
        const hp = heartPos3D(u, (idx % 7) * 0.9, 8.6);
        frogs.push({
          id: idx,
          ang: ang,
          r: L.r,
          y: L.y,
          sz: L.sz,
          hx: hp.x, hy: hp.y, hz: hp.z,
          form: FORM_KEYS[idx % FORM_KEYS.length],
          ph: Math.random() * Math.PI * 2,
          hopEnd: 0,
          hopAmp: 0,
          nextIdleHop: 1.5 + Math.random() * 6
        });
        idx++;
      }
    });
  }

  function applyFormMode(mode) {
    N.state.formMode = mode;
    frogs.forEach(function (f, i) {
      f.form = mode === "mix" ? FORM_KEYS[i % FORM_KEYS.length] : mode;
      f.hopEnd = performance.now() * 0.001 + 0.55;
      f.hopAmp = 18;
    });
  }

  function hopFrog(frog, now, amp) {
    frog.hopEnd = now + 0.65;
    frog.hopAmp = amp || 28;
  }

  function triggerParty(now) {
    N.state.partyUntil = now + 5.5;
    frogs.forEach(function (f) {
      f.hopEnd = now + 0.8 + Math.random() * 0.6;
      f.hopAmp = 34;
    });
  }

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
  }

  function drawSpiralRibbons(ctx, t, intro, hm) {
    if (hm > 0.85) return;
    const th = N.THEMES[N.state.themeKey];
    const alphaScale = (1 - hm) * intro;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let strand = 0; strand < 2; strand++) {
      const phaseOffset = strand * Math.PI;
      const steps = 84;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= steps; i++) {
        const p = i / steps;
        const y = -182 + p * 356;
        const r = (1 - p) * 142 + 6;
        const ang = p * Math.PI * 7.5 + phaseOffset - t * 0.65;
        const pt = N.project(Math.cos(ang) * r, y, Math.sin(ang) * r);
        if (!pt) { started = false; continue; }
        if (!started) { ctx.moveTo(pt.x, pt.y); started = true; }
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = "rgba(" + th.glow + "," + (0.38 * alphaScale) + ")";
      ctx.lineWidth = 2.4 + N.state.audioEnergy * 2.5;
      ctx.stroke();

      // 沿彩带上升的流光彗星珠
      for (let c = 0; c < 4; c++) {
        const p = (t * 0.22 + c * 0.25 + strand * 0.125) % 1;
        const y = -182 + p * 356;
        const r = (1 - p) * 142 + 6;
        const ang = p * Math.PI * 7.5 + phaseOffset - t * 0.65;
        const pt = N.project(Math.cos(ang) * r, y, Math.sin(ang) * r);
        if (!pt) continue;
        const rad = 7 * pt.s * (1 + N.state.audioEnergy * 0.4);
        const gr = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, rad);
        gr.addColorStop(0, "rgba(255,255,255," + (0.95 * alphaScale) + ")");
        gr.addColorStop(0.45, "rgba(" + th.glow + "," + (0.6 * alphaScale) + ")");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTreeStar(ctx, t, intro, hm) {
    const th = N.THEMES[N.state.themeKey];
    const y = 186 * (1 - hm) + 125 * hm;
    const pt = N.project(0, y, 0);
    if (!pt) return;
    const beat = 1 + N.state.audioEnergy * 0.35 + (N.state.partyUntil > t ? 0.22 * Math.sin(t * 16) : 0);
    const r = 24 * pt.s * intro * beat;
    N.state.starScreen = { x: pt.x, y: pt.y, r: Math.max(28, r * 1.4) };

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    // 外层体积辉光
    const halo = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, r * 3.4);
    halo.addColorStop(0, "rgba(255,255,235,0.95)");
    halo.addColorStop(0.28, "rgba(" + th.glow + ",0.55)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();

    // 旋转十字星芒
    ctx.translate(pt.x, pt.y);
    ctx.rotate(t * 0.35);
    ctx.fillStyle = th.star;
    for (let k = 0; k < 2; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -r * 2.1);
      ctx.quadraticCurveTo(r * 0.16, 0, 0, r * 2.1);
      ctx.quadraticCurveTo(-r * 0.16, 0, 0, -r * 2.1);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTreeAndFrogs(ctx, t) {
    const th = N.THEMES[N.state.themeKey];
    const intro = easeOutCubic(N.state.introProgress);
    const hm = N.state.heartMix;
    const heartbeat = hm > 0.1 ? (1 + 0.055 * hm * Math.pow(Math.max(0, Math.sin(t * 3.6)), 3)) : 1;
    const isParty = N.state.partyUntil > t;

    // 1. 先画双螺旋流光彩带
    drawSpiralRibbons(ctx, t, intro, hm);

    // 2. 收集所有粒子 + 奶蛙进行统一 3D 深度排序
    const drawList = [];

    for (let i = 0; i < treeParticles.length; i++) {
      const p = treeParticles[i];
      const bx = p.sx + (p.tx - p.sx) * intro;
      const by = p.sy + (p.ty - p.sy) * intro;
      const bz = p.sz + (p.tz - p.sz) * intro;
      const x = (bx * (1 - hm) + p.hx * hm) * heartbeat;
      const y = (by * (1 - hm) + p.hy * hm) * heartbeat;
      const z = (bz * (1 - hm) + p.hz * hm) * heartbeat;
      const pt = N.project(x, y, z);
      if (!pt) continue;
      drawList.push({ type: "p", z: pt.z, pt: pt, p: p });
    }

    N.state.hitFrogs.length = 0;
    for (let i = 0; i < frogs.length; i++) {
      const f = frogs[i];
      if (t > f.nextIdleHop && f.hopEnd < t) {
        f.hopEnd = t + 0.55;
        f.hopAmp = 14;
        f.nextIdleHop = t + 2.8 + Math.random() * 6.5;
      }
      let hopY = 0;
      if (f.hopEnd > t) {
        const u = 1 - (f.hopEnd - t) / 0.65;
        hopY = Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * f.hopAmp;
      } else if (isParty) {
        hopY = Math.abs(Math.sin(t * 9 + f.ph)) * 22;
      }

      const tx = Math.cos(f.ang) * f.r;
      const tz = Math.sin(f.ang) * f.r;
      const bx = tx * intro;
      const by = (f.y - (1 - intro) * 180) + hopY;
      const bz = tz * intro;
      const x = (bx * (1 - hm) + f.hx * hm) * heartbeat;
      const y = (by * (1 - hm) + (f.hy + hopY * 0.5) * hm) * heartbeat;
      const z = (bz * (1 - hm) + f.hz * hm) * heartbeat;
      const pt = N.project(x, y, z);
      if (!pt) continue;
      drawList.push({ type: "f", z: pt.z, pt: pt, f: f });
    }

    // 远到近排序（z 越大越远）
    drawList.sort(function (a, b) { return b.z - a.z; });

    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      if (item.type === "p") {
        const p = item.p;
        const pt = item.pt;
        const tw = 0.45 + 0.55 * Math.sin(t * p.sp + p.tw + (isParty ? t * 6 : 0));
        const rad = p.size * pt.s * (0.9 + tw * 0.45 + N.state.audioEnergy * 0.35);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.45 + 0.55 * tw;
        ctx.fillStyle = th.lights[p.ci];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(0.9, rad), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        const f = item.f;
        const pt = item.pt;
        const sp = getSprite(f.form, N.state.filterKey);
        const breath = 1 + 0.04 * Math.sin(t * 2.6 + f.ph);
        const drawH = f.sz * pt.s * breath * intro;
        const drawW = sp ? drawH * (sp.width / sp.height) : drawH;
        const depthFade = Math.max(0.52, Math.min(1, 1 - (pt.z + 80) / 520));

        // 柔和主题暖光边缘晕（让贴纸融入暗夜场景）
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const glowR = drawH * 0.72;
        const gr = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, glowR);
        gr.addColorStop(0, "rgba(" + th.glow + "," + (0.28 * depthFade) + ")");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (sp) {
          ctx.save();
          ctx.globalAlpha = depthFade;
          const sway = Math.sin(t * (isParty ? 11 : 2.1) + f.ph) * (isParty ? 0.16 : 0.05);
          ctx.translate(pt.x, pt.y);
          ctx.rotate(sway);
          ctx.drawImage(sp, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
          ctx.restore();
        }
        N.state.hitFrogs.push({ frog: f, x: pt.x, y: pt.y, r: Math.max(18, drawH * 0.48) });
      }
    }

    // 3. 树顶体积星芒
    drawTreeStar(ctx, t, intro, hm);
  }

  N.loadAssets = loadAssets;
  N.initTreeParticles = initTreeParticles;
  N.initFrogs = initFrogs;
  N.applyFormMode = applyFormMode;
  N.hopFrog = hopFrog;
  N.triggerParty = triggerParty;
  N.drawTreeAndFrogs = drawTreeAndFrogs;
})();
