(function () {
  "use strict";

  const N = window.NAIWA;
  const canvas = document.getElementById("scene");
  const speech = document.getElementById("speech");
  const introPill = document.getElementById("introPill");
  const bgMusic = document.getElementById("bgMusic");
  const musicBtn = document.getElementById("musicBtn");
  const snowBtn = document.getElementById("snowBtn");
  const heartBtn = document.getElementById("heartBtn");
  const styleBtn = document.getElementById("styleBtn");
  const drawer = document.getElementById("styleDrawer");
  const wishWrap = document.getElementById("wishWrap");
  const wishText = document.getElementById("wishText");
  const lanternInput = document.getElementById("lanternInput");

  const FROG_LINES = [
    "圣诞快乐！呱！🎄",
    "这棵树是我守着的，专门送给你 ✨",
    "给你摘一颗树顶星星 ★",
    "点一下夜空就能放烟花哦 🎆",
    "今年所有的好运都在往你跑来 🍀",
    "点下面「♡ 变爱心」，我们给你变个魔术！",
    "天冷了，记得多穿点，开心每一天 💛",
    "呱呱～ 许个愿放盏孔明灯吧 🏮"
  ];

  const WISHES = [
    "愿你这个冬天被温柔和好运紧紧包围，所念皆所愿，所行皆坦途。",
    "愿你新的一年烦恼清零、快乐翻倍，每天都有值得笑出声的小确幸。",
    "愿所有奔赴都值得，所有等待都有回响，圣诞快乐，平安喜乐。",
    "愿你眼里总有星光，心里常住暖阳，日子闪闪发光。",
    "愿你吃得香、睡得甜、学得顺、玩得开心，永远做最自在的自己！"
  ];

  let speechTimer = null;
  function showSpeech(msg) {
    speech.textContent = msg;
    speech.classList.add("show");
    clearTimeout(speechTimer);
    speechTimer = setTimeout(function () {
      speech.classList.remove("show");
    }, 2600);
  }

  function applyTheme(key) {
    if (!N.THEMES[key]) return;
    N.state.themeKey = key;
    document.documentElement.style.setProperty("--accent-rgb", N.THEMES[key].glow);
    document.querySelectorAll(".tdot").forEach(function (el) {
      el.classList.toggle("on", el.dataset.theme === key);
    });
  }

  // 自动淡出开场气泡
  setTimeout(function () {
    if (introPill) introPill.classList.add("hide");
  }, 6500);

  // 画布交互：拖动旋转 + 俯仰 + 缩放 + 点击奶蛙/树顶星/夜空烟花
  let downX = 0, downY = 0, lastX = 0, lastY = 0, moved = false;
  let pinchDist = 0;

  canvas.addEventListener("pointerdown", function (e) {
    N.state.cam.dragging = true;
    downX = lastX = e.clientX;
    downY = lastY = e.clientY;
    moved = false;
    canvas.setPointerCapture(e.pointerId);
    tryUnlockAudio();
  });

  canvas.addEventListener("pointermove", function (e) {
    if (!N.state.cam.dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;
    N.state.cam.yaw += dx * 0.008;
    N.state.cam.velYaw = dx * 0.005;
    N.state.cam.targetPitch = Math.max(-0.22, Math.min(0.62, N.state.cam.targetPitch + dy * 0.0045));
    lastX = e.clientX;
    lastY = e.clientY;
  });

  canvas.addEventListener("pointerup", function (e) {
    N.state.cam.dragging = false;
    if (moved) return;

    const x = e.clientX, y = e.clientY;
    const now = performance.now() * 0.001;

    // 1. 点中树顶星 -> 全员蹦迪 + 烟花秀
    const st = N.state.starScreen;
    if (Math.hypot(x - st.x, y - st.y) <= st.r) {
      N.triggerParty(now);
      for (let i = 0; i < 4; i++) {
        setTimeout(function () {
          N.launchFirework(N.state.w * (0.2 + Math.random() * 0.6), N.state.h * (0.16 + Math.random() * 0.25));
        }, i * 240);
      }
      showSpeech("★ 全员蹦迪烟花秀开启！圣诞快乐！");
      return;
    }

    // 2. 点中奶蛙 -> 弹跳 + 说话 + 星光
    const hits = N.state.hitFrogs;
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if (Math.hypot(x - h.x, y - h.y) <= h.r) {
        N.hopFrog(h.frog, now, 32);
        N.burstSparks(h.x, h.y, 18);
        showSpeech(FROG_LINES[Math.floor(Math.random() * FROG_LINES.length)]);
        return;
      }
    }

    // 3. 点中空夜空 -> 放一枚升空烟花
    N.launchFirework(x, Math.min(y, N.state.h * 0.55));
  });

  canvas.addEventListener("wheel", function (e) {
    e.preventDefault();
    N.state.cam.targetZoom = Math.max(0.65, Math.min(1.85, N.state.cam.targetZoom - e.deltaY * 0.001));
  }, { passive: false });

  canvas.addEventListener("touchstart", function (e) {
    if (e.touches.length === 2) {
      pinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  }, { passive: true });

  canvas.addEventListener("touchmove", function (e) {
    if (e.touches.length === 2 && pinchDist > 0) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      N.state.cam.targetZoom = Math.max(0.65, Math.min(1.85, N.state.cam.targetZoom * (d / pinchDist)));
      pinchDist = d;
    }
  }, { passive: true });

  // 音乐播放与解锁
  let audioUnlocked = false;
  function updateMusicUI() {
    const playing = bgMusic && !bgMusic.paused;
    musicBtn.classList.toggle("on", playing);
    musicBtn.classList.toggle("playing", playing);
    musicBtn.title = playing ? "暂停音乐：雨爱（司凤版）" : "播放音乐：雨爱（司凤版）";
  }

  function tryUnlockAudio() {
    if (audioUnlocked || !bgMusic) return;
    audioUnlocked = true;
    N.connectAudioAnalyser(bgMusic);
    bgMusic.play().then(updateMusicUI).catch(function () { audioUnlocked = false; });
  }

  musicBtn.addEventListener("click", function () {
    if (!bgMusic) return;
    N.connectAudioAnalyser(bgMusic);
    if (bgMusic.paused) {
      bgMusic.play().then(updateMusicUI).catch(function () {});
    } else {
      bgMusic.pause();
      updateMusicUI();
    }
  });

  snowBtn.addEventListener("click", function () {
    N.state.snowOn = !N.state.snowOn;
    snowBtn.classList.toggle("on", N.state.snowOn);
  });

  // 底部 Dock 按钮
  heartBtn.addEventListener("click", function () {
    N.state.heartMode = !N.state.heartMode;
    heartBtn.classList.toggle("on", N.state.heartMode);
    heartBtn.textContent = N.state.heartMode ? "🎄 变回圣诞树" : "♡ 变爱心";
    N.burstSparks(N.state.w * 0.5, N.state.h * 0.45, 36);
    showSpeech(N.state.heartMode ? "整棵树的奶蛙都为你排成了爱心 💛" : "奶蛙们回到圣诞树上啦 🎄");
  });

  document.getElementById("fireworkBtn").addEventListener("click", function () {
    for (let i = 0; i < 3; i++) {
      setTimeout(function () {
        N.launchFirework(N.state.w * (0.22 + Math.random() * 0.56), N.state.h * (0.16 + Math.random() * 0.24));
      }, i * 220);
    }
  });

  styleBtn.addEventListener("click", function () {
    const open = drawer.classList.toggle("open");
    styleBtn.classList.toggle("on", open);
  });

  // 外观抽屉：形象 / 滤镜 / 主题
  document.querySelectorAll("[data-form]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const m = btn.dataset.form;
      N.applyFormMode(m);
      document.querySelectorAll("[data-form]").forEach(function (b) {
        b.classList.toggle("on", b === btn);
      });
    });
  });

  document.querySelectorAll("[data-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      N.state.filterKey = btn.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach(function (b) {
        b.classList.toggle("on", b === btn);
      });
    });
  });

  document.querySelectorAll("[data-theme]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyTheme(btn.dataset.theme);
    });
  });

  // 许愿卡片 + 放飞孔明灯
  function drawWish() {
    wishText.textContent = WISHES[Math.floor(Math.random() * WISHES.length)];
  }
  document.getElementById("wishBtn").addEventListener("click", function () {
    drawWish();
    wishWrap.classList.add("open");
  });
  document.getElementById("wishAgain").addEventListener("click", drawWish);
  document.getElementById("wishClose").addEventListener("click", function () {
    wishWrap.classList.remove("open");
  });
  wishWrap.addEventListener("click", function (e) {
    if (e.target === wishWrap) wishWrap.classList.remove("open");
  });

  document.getElementById("sendLanternBtn").addEventListener("click", function () {
    const txt = lanternInput.value.trim() || "圣诞快乐 · 平安喜乐";
    N.spawnLantern(txt);
    lanternInput.value = "";
    wishWrap.classList.remove("open");
    showSpeech("🏮 愿望孔明灯已放飞到极光夜空！");
  });

  // 启动！
  applyTheme("orange");
  N.loadAssets();
  N.initTreeParticles();
  N.initFrogs();
  N.startLoop(canvas, bgMusic);
})();
