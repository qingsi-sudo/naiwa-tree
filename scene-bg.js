(function () {
  "use strict";

  const THEMES = {
    orange:  { name: "暖金橙", lights: ["#ffe6b3", "#ff9f43", "#fff4c7", "#ff6b35", "#ffffff"], star: "#fff0b8", glow: "255,159,67",  aurora: ["rgba(255,140,66,0.22)", "rgba(255,205,112,0.14)", "rgba(130,85,220,0.16)"] },
    lime:    { name: "极光绿", lights: ["#d8f79a", "#b7e04a", "#fff3b0", "#55efc4", "#ffffff"], star: "#f4ffb8", glow: "152,230,90",  aurora: ["rgba(85,239,196,0.22)", "rgba(183,224,74,0.16)",  "rgba(56,189,248,0.15)"] },
    blue:    { name: "星海蓝", lights: ["#bfe0ff", "#5aa2e8", "#ffffff", "#7dd3fc", "#ffd76a"], star: "#eaf6ff", glow: "90,162,232",  aurora: ["rgba(56,189,248,0.24)", "rgba(99,102,241,0.18)",  "rgba(191,224,255,0.14)"] },
    coral:   { name: "珊瑚红", lights: ["#ffc4b0", "#ff7050", "#fff3b0", "#ff9d7a", "#ffffff"], star: "#ffe9b8", glow: "255,112,80",  aurora: ["rgba(255,112,80,0.22)", "rgba(251,146,60,0.16)",  "rgba(244,114,182,0.16)"] },
    magenta: { name: "绯红粉", lights: ["#ffc7e3", "#e84393", "#fff3b0", "#ff8fc0", "#ffffff"], star: "#ffd9ec", glow: "232,67,147",  aurora: ["rgba(232,67,147,0.22)", "rgba(168,85,247,0.18)",  "rgba(251,191,36,0.12)"] },
    cyan:    { name: "冰晶青", lights: ["#c2f6fb", "#2cc8dc", "#ffffff", "#9fe8f2", "#ffd76a"], star: "#e2fdff", glow: "44,200,220",  aurora: ["rgba(44,200,220,0.24)", "rgba(52,211,153,0.16)",  "rgba(129,140,248,0.15)"] },
    teal:    { name: "翡翠青", lights: ["#a7f3d0", "#14b8a6", "#fff3b0", "#34d399", "#ffffff"], star: "#d1fae5", glow: "20,184,166",  aurora: ["rgba(20,184,166,0.24)", "rgba(56,189,248,0.16)",  "rgba(167,243,208,0.14)"] }
  };

  const FILTERS = {
    orig:   { name: "原色", css: "none", dot: "#c8d98b" },
    green:  { name: "绿色", css: "hue-rotate(25deg) saturate(1.45)", dot: "#4ade80" },
    gold:   { name: "金黄", css: "hue-rotate(-32deg) saturate(1.5) brightness(1.08)", dot: "#facc15" },
    red:    { name: "红色", css: "hue-rotate(-88deg) saturate(1.65)", dot: "#f87171" },
    blue:   { name: "蓝色", css: "hue-rotate(135deg) saturate(1.45)", dot: "#60a5fa" },
    purple: { name: "紫色", css: "hue-rotate(195deg) saturate(1.5)", dot: "#c084fc" },
    pink:   { name: "粉色", css: "hue-rotate(238deg) saturate(1.55) brightness(1.06)", dot: "#f472b6" }
  };

  const state = {
    themeKey: "orange",
    filterKey: "orig",
    formMode: "mix",
    snowOn: true,
    heartMode: false,
    heartMix: 0,
    partyUntil: 0,
    introProgress: 0,
    audioEnergy: 0,
    w: window.innerWidth,
    h: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    cam: {
      yaw: 0,
      pitch: 0.14,
      targetPitch: 0.14,
      velYaw: 0.0038,
      zoom: 1,
      targetZoom: 1,
      dragging: false
    },
    starScreen: { x: 0, y: 0, r: 34 },
    hitFrogs: []
  };

  // 3D 透视投影：世界坐标原点在树中心，y 向上为正
  function project(x, y, z) {
    const cY = Math.cos(state.cam.yaw), sY = Math.sin(state.cam.yaw);
    const rx = x * cY - z * sY;
    const rz1 = x * sY + z * cY;

    const cP = Math.cos(state.cam.pitch), sP = Math.sin(state.cam.pitch);
    const ry = y * cP - rz1 * sP;
    const rz = y * sP + rz1 * cP;

    const minDim = Math.min(state.w, state.h);
    const fov = minDim * 1.28;
    const camDist = 760 / state.cam.zoom;
    const depth = camDist + rz;
    if (depth < 60) return null;
    const scale = fov / depth;
    return {
      x: state.w * 0.5 + rx * scale,
      y: state.h * 0.49 - ry * scale,
      s: scale,
      z: rz
    };
  }

  // 深空星海与流星
  const stars = [];
  const meteors = [];
  function initStars() {
    stars.length = 0;
    const count = Math.min(220, Math.floor((state.w * state.h) / 5500));
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.78,
        r: 0.6 + Math.random() * 1.6,
        tw: Math.random() * Math.PI * 2,
        sp: 0.8 + Math.random() * 2.2,
        hue: Math.random() < 0.25 ? "#ffe9b8" : (Math.random() < 0.5 ? "#dbeafe" : "#ffffff")
      });
    }
  }

  function maybeSpawnMeteor() {
    if (meteors.length < 2 && Math.random() < 0.0045) {
      meteors.push({
        x: state.w * (0.15 + Math.random() * 0.7),
        y: state.h * (0.04 + Math.random() * 0.25),
        vx: (Math.random() < 0.5 ? 1 : -1) * (8 + Math.random() * 6),
        vy: 3.5 + Math.random() * 3.5,
        life: 1
      });
    }
  }

  // 三层视差雪花
  const flakes = [];
  function initSnow() {
    flakes.length = 0;
    const count = Math.min(130, Math.floor(state.w / 10));
    for (let i = 0; i < count; i++) {
      const layer = i % 3;
      flakes.push({
        x: Math.random() * state.w,
        y: Math.random() * state.h,
        r: layer === 0 ? 1.1 : (layer === 1 ? 2.1 : 3.4),
        vy: layer === 0 ? 0.35 : (layer === 1 ? 0.75 : 1.3),
        vx: (Math.random() - 0.5) * 0.35,
        ph: Math.random() * Math.PI * 2,
        a: layer === 0 ? 0.35 : (layer === 1 ? 0.6 : 0.85)
      });
    }
  }

  function drawSkyAndAurora(ctx, t) {
    const th = THEMES[state.themeKey];
    const g = ctx.createLinearGradient(0, 0, 0, state.h);
    g.addColorStop(0, "#030510");
    g.addColorStop(0.55, "#081024");
    g.addColorStop(1, "#0b1428");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, state.w, state.h);

    // 动态极光幕布（3 层正弦丝带）
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let b = 0; b < 3; b++) {
      const baseY = state.h * (0.16 + b * 0.085);
      const amp = 26 + b * 14;
      const grad = ctx.createLinearGradient(0, baseY - 90, 0, baseY + 130);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.45, th.aurora[b]);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + 130);
      for (let x = 0; x <= state.w + 40; x += 32) {
        const cx = Math.min(x, state.w);
        const y = baseY
          + Math.sin(cx * 0.0032 + t * (0.45 + b * 0.14) + b * 1.9) * amp
          + Math.cos(cx * 0.007 - t * 0.32 + b) * (amp * 0.45);
        ctx.lineTo(cx, y);
      }
      ctx.lineTo(state.w, baseY + 130);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 星空闪烁
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const alpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.sp + s.tw));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.hue;
      ctx.beginPath();
      ctx.arc(s.x * state.w, s.y * state.h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 流星
    maybeSpawnMeteor();
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life -= 0.024;
      if (m.life <= 0) { meteors.splice(i, 1); continue; }
      const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 8, m.y - m.vy * 8);
      grad.addColorStop(0, "rgba(255,250,225," + m.life + ")");
      grad.addColorStop(1, "rgba(255,250,225,0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 8, m.y - m.vy * 8);
      ctx.stroke();
    }
  }

  // 3D 冰面镜面舞台 + 双层星阵魔法环
  function drawMirrorFloor(ctx, t) {
    const th = THEMES[state.themeKey];
    const center = project(0, -195, 0);
    if (!center) return;

    const pulse = 1 + state.audioEnergy * 0.22;
    const rx = 185 * center.s * pulse;
    const ry = rx * Math.max(0.18, Math.sin(Math.max(0.14, state.cam.pitch)) * 1.15);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 冰面倒影柔光
    const floorGlow = ctx.createRadialGradient(center.x, center.y, 4, center.x, center.y, rx * 1.45);
    floorGlow.addColorStop(0, "rgba(" + th.glow + ",0.34)");
    floorGlow.addColorStop(0.5, "rgba(" + th.glow + ",0.10)");
    floorGlow.addColorStop(1, "rgba(" + th.glow + ",0)");
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, rx * 1.45, ry * 1.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3D 透视双层星阵光环
    const rings = [
      { r: 155, segs: 48, dir: 0.25, dash: true, a: 0.36 },
      { r: 112, segs: 36, dir: -0.4, dash: false, a: 0.26 }
    ];
    rings.forEach(function (ring) {
      ctx.strokeStyle = "rgba(" + th.glow + "," + ring.a + ")";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= ring.segs; i++) {
        const ang = (i / ring.segs) * Math.PI * 2 + t * ring.dir;
        const p = project(Math.cos(ang) * ring.r, -195, Math.sin(ang) * ring.r);
        if (!p) continue;
        if (ring.dash && i % 2 === 1) { started = false; continue; }
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawSnow(ctx, t) {
    if (!state.snowOn) return;
    ctx.save();
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy;
      f.x += f.vx + Math.sin(t * 0.9 + f.ph) * 0.45;
      if (f.y > state.h + 10) { f.y = -10; f.x = Math.random() * state.w; }
      if (f.x < -10) f.x = state.w + 10;
      if (f.x > state.w + 10) f.x = -10;
      ctx.globalAlpha = f.a;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  window.NAIWA = {
    THEMES,
    FILTERS,
    state,
    project,
    initStars,
    initSnow,
    drawSkyAndAurora,
    drawMirrorFloor,
    drawSnow
  };
})();
