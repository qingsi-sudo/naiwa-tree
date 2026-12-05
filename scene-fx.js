(function () {
  "use strict";

  const N = window.NAIWA;
  const rockets = [];
  const sparks = [];
  const lanterns = [];

  // 发射一枚升空烟花
  function launchFirework(targetX, targetY) {
    const startX = targetX + (Math.random() - 0.5) * 90;
    const startY = N.state.h + 10;
    const steps = 28 + Math.random() * 12;
    rockets.push({
      x: startX,
      y: startY,
      vx: (targetX - startX) / steps,
      vy: (targetY - startY) / steps,
      ty: targetY,
      trail: []
    });
  }

  // 直接在指定坐标爆开星光烟花
  function burstSparks(x, y, count) {
    const th = N.THEMES[N.state.themeKey];
    const n = count || 42;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.25;
      const spd = 1.6 + Math.random() * 5.2;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.8,
        life: 1,
        decay: 0.014 + Math.random() * 0.012,
        r: 1.6 + Math.random() * 2.2,
        color: th.lights[i % th.lights.length]
      });
    }
  }

  // 放飞一盏许愿孔明灯
  function spawnLantern(text) {
    lanterns.push({
      x: N.state.w * (0.28 + Math.random() * 0.44),
      y: N.state.h * 0.82,
      vy: 0.65 + Math.random() * 0.35,
      ph: Math.random() * Math.PI * 2,
      text: (text || "圣诞快乐 · 平安喜乐").slice(0, 18),
      scale: 0.92 + Math.random() * 0.22,
      alpha: 0
    });
  }

  function drawFireworks(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 8) r.trail.shift();
      r.x += r.vx;
      r.y += r.vy;

      for (let j = 0; j < r.trail.length; j++) {
        const pt = r.trail[j];
        ctx.globalAlpha = (j / r.trail.length) * 0.8;
        ctx.fillStyle = "#fff4c7";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (r.y <= r.ty) {
        burstSparks(r.x, r.y, 48);
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.975;
      s.vy = s.vy * 0.975 + 0.065;
      s.life -= s.decay;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLanterns(ctx, t) {
    for (let i = lanterns.length - 1; i >= 0; i--) {
      const l = lanterns[i];
      l.y -= l.vy;
      l.x += Math.sin(t * 1.1 + l.ph) * 0.45;
      l.alpha = Math.min(1, l.alpha + 0.025);
      if (l.y < -80) { lanterns.splice(i, 1); continue; }

      const fadeOut = l.y < 100 ? Math.max(0, l.y / 100) : 1;
      const a = l.alpha * fadeOut;

      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.scale(l.scale, l.scale);
      ctx.globalAlpha = a;

      // 暖光晕
      ctx.globalCompositeOperation = "lighter";
      const glow = ctx.createRadialGradient(0, 4, 2, 0, 4, 42);
      glow.addColorStop(0, "rgba(255,214,120,0.65)");
      glow.addColorStop(0.5, "rgba(255,140,66,0.22)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 4, 42, 0, Math.PI * 2);
      ctx.fill();

      // 灯身
      ctx.globalCompositeOperation = "source-over";
      const bodyGrad = ctx.createLinearGradient(0, -22, 0, 16);
      bodyGrad.addColorStop(0, "#ff8c42");
      bodyGrad.addColorStop(0.6, "#ffd166");
      bodyGrad.addColorStop(1, "#fff8db");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-14, -18);
      ctx.quadraticCurveTo(0, -24, 14, -18);
      ctx.lineTo(10, 14);
      ctx.quadraticCurveTo(0, 18, -10, 14);
      ctx.closePath();
      ctx.fill();

      // 愿望文字标签
      ctx.font = '600 11px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff7db";
      ctx.shadowColor = "rgba(0,0,0,0.75)";
      ctx.shadowBlur = 6;
      ctx.fillText(l.text, 0, 32);
      ctx.restore();
    }
  }

  // 安全封装的音频节拍分析器
  let analyser = null;
  let freqData = null;
  function connectAudioAnalyser(audioEl) {
    if (analyser || !audioEl) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      const src = ac.createMediaElementSource(audioEl);
      analyser = ac.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      analyser.connect(ac.destination);
      freqData = new Uint8Array(analyser.frequencyBinCount);
      if (ac.state === "suspended") ac.resume();
    } catch (e) {
      analyser = null;
    }
  }

  function updateAudioEnergy(t, audioEl) {
    if (analyser && freqData && audioEl && !audioEl.paused) {
      analyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < 8; i++) sum += freqData[i];
      N.state.audioEnergy = Math.min(1, sum / (8 * 210));
    } else if (audioEl && !audioEl.paused) {
      N.state.audioEnergy = 0.25 + 0.25 * Math.sin(t * 4.2);
    } else {
      N.state.audioEnergy *= 0.92;
    }
  }

  function startLoop(canvas, audioEl) {
    const ctx = canvas.getContext("2d");

    function resize() {
      N.state.w = window.innerWidth;
      N.state.h = window.innerHeight;
      N.state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(N.state.w * N.state.dpr);
      canvas.height = Math.round(N.state.h * N.state.dpr);
      ctx.setTransform(N.state.dpr, 0, 0, N.state.dpr, 0, 0);
      N.initStars();
      N.initSnow();
    }
    resize();
    window.addEventListener("resize", resize);

    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;

      // 开场星尘汇聚进度
      if (N.state.introProgress < 1) {
        N.state.introProgress = Math.min(1, N.state.introProgress + dt * 0.48);
      }

      // 爱心变形平滑插值
      const targetHeart = N.state.heartMode ? 1 : 0;
      N.state.heartMix += (targetHeart - N.state.heartMix) * Math.min(1, dt * 4.2);

      // 相机阻尼与自动旋转（爱心模式自动正对镜头并优雅微摆）
      const cam = N.state.cam;
      if (!cam.dragging) {
        if (N.state.heartMode) {
          const targetYaw = Math.sin(t * 0.75) * 0.24;
          const diff = ((targetYaw - cam.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          cam.yaw += diff * 0.08;
          cam.velYaw *= 0.85;
        } else {
          const baseSpin = N.state.partyUntil > t ? 0.022 : 0.0042;
          cam.velYaw += (baseSpin - cam.velYaw) * 0.04;
          cam.yaw += cam.velYaw;
        }
      }
      cam.pitch += (cam.targetPitch - cam.pitch) * 0.1;
      cam.zoom += (cam.targetZoom - cam.zoom) * 0.1;

      updateAudioEnergy(t, audioEl);

      // 分层渲染
      N.drawSkyAndAurora(ctx, t);
      N.drawMirrorFloor(ctx, t);
      N.drawTreeAndFrogs(ctx, t);
      drawLanterns(ctx, t);
      drawFireworks(ctx);
      N.drawSnow(ctx, t);

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  N.launchFirework = launchFirework;
  N.burstSparks = burstSparks;
  N.spawnLantern = spawnLantern;
  N.connectAudioAnalyser = connectAudioAnalyser;
  N.startLoop = startLoop;
})();
