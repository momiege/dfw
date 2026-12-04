/* core.js — 場景、相機、輸入、音效、存檔 */
(function () {
  const MG = window.MG = window.MG || {};
  const T = MG.THREE = window.THREE;
  const $ = MG.$ = (id) => document.getElementById(id);
  MG.fast = new URLSearchParams(location.search).has('fast');
  MG.TAU = Math.PI * 2;
  MG.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  MG.lerp = (a, b, t) => a + (b - a) * t;
  MG.rand = (a = 0, b = 1) => a + Math.random() * (b - a);
  MG.randInt = (a, b) => Math.floor(MG.rand(a, b + 1));
  MG.choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
  MG.ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  MG.wait = (ms) => new Promise(r => setTimeout(r, MG.fast ? Math.min(ms, 45) : ms));
  MG.isPortrait = () => innerWidth / Math.max(innerHeight, 1) < 0.95;

  /* ---------- 存檔 ---------- */
  const KEY = 'monie_guangxi_save_v1';
  MG.defaultSave = () => ({ level: 1, coins: 320, cleared: 0, skin: 0, muted: false, started: false, wins: 0 });
  MG.loadSave = function () {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return MG.defaultSave();
      return Object.assign(MG.defaultSave(), JSON.parse(raw));
    } catch (e) { return MG.defaultSave(); }
  };
  MG.saveNow = function () {
    const s = MG.save;
    if (!s) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { }
  };
  MG.wipeSave = function () {
    MG.save = MG.defaultSave(); MG.saveNow();
  };

  /* ---------- 相機 / 場景 ---------- */
  MG.mode = 'menu';
  MG.rig = {
    mode: 'menu', pos: new T.Vector3(0, 6, 32), target: new T.Vector3(0, 4, 0),
    desiredPos: new T.Vector3(0, 6, 32), desiredTarget: new T.Vector3(0, 4, 0),
    menuTime: 0, shake: 0, fov: 42, desiredFov: 42
  };
  MG.cameraModes = {};
  MG.updaters = [];

  MG.glowTexture = (function () {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,244,214,.9)');
    g.addColorStop(0.45, 'rgba(255,200,120,.28)');
    g.addColorStop(1, 'rgba(255,180,90,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  })();

  MG.glowSprite = function (color, size, opacity) {
    const m = new T.SpriteMaterial({
      map: MG.glowTexture, color: color, transparent: true, opacity: opacity,
      blending: T.AdditiveBlending, depthWrite: false
    });
    const s = new T.Sprite(m); s.scale.set(size, size, 1);
    return s;
  };

  MG.initScene = function () {
    const canvas = $('scene');
    try {
      MG.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) {
      document.body.innerHTML = '<div style="color:#f8ecd2;font-family:sans-serif;padding:40px;line-height:2">你的瀏覽器暫時無法啟動 WebGL。請更新 Chrome / Safari，或開啟硬體加速後再試。</div>';
      return false;
    }
    const R = MG.renderer;
    R.setPixelRatio(MG.fast ? 0.75 : Math.min(window.devicePixelRatio || 1, 2));
    R.setSize(innerWidth, innerHeight, false);
    R.shadowMap.enabled = !MG.fast;
    R.shadowMap.type = T.PCFSoftShadowMap;
    if (T.sRGBEncoding) R.outputEncoding = T.sRGBEncoding;
    if (T.ACESFilmicToneMapping) { R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .94; }

    MG.scene = new T.Scene();
    MG.scene.background = new T.Color(0x06171a);
    MG.scene.fog = new T.FogExp2(0x06171a, 0.0038);

    MG.camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 500);
    MG.camera.position.set(0, 6, 32);

    const hemi = new T.HemisphereLight(0x86bfb5, 0x23130a, 0.48);
    MG.scene.add(hemi);
    MG.hemi = hemi;
    const key = new T.DirectionalLight(0xffdcae, 1.02);
    key.position.set(-26, 44, 22);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -50; key.shadow.camera.right = 50;
    key.shadow.camera.top = 50; key.shadow.camera.bottom = -50;
    key.shadow.camera.near = 1; key.shadow.camera.far = 130;
    key.shadow.bias = -0.0004;
    MG.scene.add(key);
    MG.keyLight = key;
    const rim = new T.PointLight(0x5fd6c4, 1.3, 130, 2);
    rim.position.set(36, 20, -24);
    MG.scene.add(rim);
    MG.rimLight = rim;
    const warm = new T.PointLight(0xff8d5c, 1.1, 90, 2);
    warm.position.set(-30, 8, 18);
    MG.scene.add(warm);
    MG.warmLight = warm;

    MG.menuGroup = new T.Group();
    MG.boardGroup = new T.Group();
    MG.battleGroup = new T.Group();
    MG.boardGroup.visible = false;
    MG.battleGroup.visible = false;
    MG.scene.add(MG.menuGroup, MG.boardGroup, MG.battleGroup);

    MG.buildBackdrop();
    MG.buildMenuStage();

    addEventListener('resize', MG.onResize);
    MG.onResize();
    MG.initInput();
    MG.loop();
    return true;
  };

  MG.onResize = function () {
    if (!MG.renderer) return;
    const w = innerWidth, h = innerHeight;
    MG.renderer.setPixelRatio(MG.fast ? 0.75 : Math.min(window.devicePixelRatio || 1, 2));
    MG.renderer.setSize(w, h, false);
    MG.camera.aspect = w / h;
    MG.camera.updateProjectionMatrix();
    MG.viewport = { w, h, aspect: w / h, portrait: w / h < 0.95 };
    if (MG.layoutMenuStage) MG.layoutMenuStage();
    if (MG.board && MG.board.onResize) MG.board.onResize();
    if (MG.onResizeExtra) MG.onResizeExtra();
  };

  MG.buildBackdrop = function () {
    const g = MG.backdrop = new T.Group();
    const rand = MG.rand;

    // 星子
    const N = 620, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const palette = [new T.Color(0xffddaa), new T.Color(0x9fffe4), new T.Color(0xa9d9ff), new T.Color(0xffffff)];
    for (let i = 0; i < N; i++) {
      const r = 150 + rand(0, 80), th = rand(0, MG.TAU), ph = Math.acos(rand(-0.12, 1));
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph) + 10;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = palette[i % palette.length];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    const starMat = new T.PointsMaterial({ size: 0.9, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false, blending: T.AdditiveBlending });
    const stars = new T.Points(geo, starMat);
    stars.name = 'stars';
    g.add(stars);

    // 月
    const moon = new T.Mesh(new T.SphereGeometry(7.5, 32, 20), new T.MeshBasicMaterial({ color: 0xffedd0 }));
    moon.position.set(58, 54, -110);
    g.add(moon);
    const halo = MG.glowSprite(0xffdba0, 78, 0.34);
    halo.position.copy(moon.position);
    g.add(halo);

    // 遠山
    const mountainMat = [0x0a2626, 0x0c2d2b, 0x071f20].map(c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 }));
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * MG.TAU + rand(-0.1, 0.1);
      const r = 95 + rand(0, 55);
      const h = rand(14, 42);
      const m = new T.Mesh(new T.ConeGeometry(rand(8, 20), h, 5 + (i % 4), 1), mountainMat[i % 3]);
      m.position.set(Math.cos(a) * r, -22 + h * 0.36, Math.sin(a) * r);
      m.rotation.y = rand(0, MG.TAU);
      m.rotation.z = rand(-0.08, 0.08);
      g.add(m);
    }

    // 雲 / 霧
    MG.clouds = [];
    for (let i = 0; i < 9; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({
        map: MG.glowTexture, color: i % 3 === 0 ? 0xffd9a2 : 0x8fd8cf, transparent: true,
        opacity: rand(0.035, 0.08), blending: T.AdditiveBlending, depthWrite: false
      }));
      s.position.set(rand(-70, 70), rand(-2, 24), rand(-60, 25));
      s.scale.set(rand(30, 60), rand(9, 18), 1);
      s.userData = { vx: rand(-0.7, 0.7), vy: rand(0.03, 0.12), base: s.position.y };
      g.add(s);
      MG.clouds.push(s);
    }

    // 散景光斑（淺景深氛圍）
    MG.bokeh = [];
    for (let i = 0; i < 16; i++) {
      const warm = i % 3 !== 0;
      const s = MG.glowSprite(warm ? 0xffc982 : 0x87e7ff, rand(2, 7), rand(0.12, 0.32));
      s.position.set(rand(-55, 55), rand(-4, 30), rand(-45, -6));
      s.userData = { base: s.position.y, sp: rand(0.1, 0.4), ph: rand(0, 6) };
      g.add(s);
      MG.bokeh.push(s);
    }
  };

  MG.updateBackdrop = function (dt, t) {
    if (!MG.backdrop) return;
    const stars = MG.backdrop.getObjectByName('stars');
    if (stars) stars.rotation.y += dt * 0.004;
    for (const c of MG.clouds) {
      c.position.x += c.userData.vx * dt;
      c.position.y = c.userData.base + Math.sin(t * 0.12 + c.position.x * 0.05) * 0.8;
      if (c.position.x > 80) c.position.x = -80;
      if (c.position.x < -80) c.position.x = 80;
    }
    for (const b of MG.bokeh) {
      b.position.y = b.userData.base + Math.sin(t * b.userData.sp + b.userData.ph) * 0.7;
    }
  };

  MG.buildMenuStage = function () {
    // 由 models.js 提供；若尚未載入則留空
    if (MG.createMenuStage) MG.createMenuStage(MG.menuGroup);
  };

  MG.goMode = function (mode) {
    MG.rig.mode = mode;
    MG.mode = mode;
    if (MG.menuGroup) MG.menuGroup.visible = mode === 'menu';
    if (MG.boardGroup) MG.boardGroup.visible = mode === 'board';
    if (MG.battleGroup) MG.battleGroup.visible = mode === 'battle';
    if (mode === 'menu') { MG.rig.menuTime = 0; MG.rig.desiredFov = 42; }
    if (mode === 'board') MG.rig.desiredFov = 42;
    if (mode === 'battle') MG.rig.desiredFov = MG.isPortrait() ? 56 : 46;
    const c = MG.$('curtain');
    if (c) { c.classList.add('on'); setTimeout(() => c.classList.remove('on'), 380); }
  };

  MG.transition = async function (fn) {
    const c = MG.$('curtain');
    if (c) c.classList.add('on');
    await MG.wait(380);
    await fn();
    await MG.wait(70);
    if (c) c.classList.remove('on');
  };

  MG.updateCamera = function (dt, t) {
    const rig = MG.rig;
    if (rig.mode === 'menu') {
      rig.menuTime += dt;
      const cycle = 30;
      const p = (rig.menuTime % cycle) / cycle;
      const stage = MG.menuStagePos || new T.Vector3(0, 4.2, 0);
      const portrait = MG.isPortrait();
      let z, y, tx, ty, tz;
      if (!portrait) {
        const phase = p < 0.55 ? p / 0.55 : 1;
        const e = MG.ease(phase);
        z = 33 - e * 16.5;
        y = 2.4 + e * 3.9;
        tx = stage.x * 0.9; ty = 4.25; tz = 0;
        rig.desiredPos.set(stage.x * 0.28, y, z);
        rig.desiredTarget.set(tx, ty, tz);
      } else {
        const e = MG.ease(Math.min(1, p / 0.6));
        rig.desiredPos.set(0, 3.0 + e * 2.7, 30 - e * 9);
        rig.desiredTarget.set(0, 5.1, 0);
      }
      rig.desiredPos.x += Math.sin(rig.menuTime * 0.13) * 0.5;
      rig.pos.lerp(rig.desiredPos, 1 - Math.pow(0.0001, dt));
      rig.target.lerp(rig.desiredTarget, 1 - Math.pow(0.02, dt));
    } else if (MG.cameraModes[rig.mode]) {
      MG.cameraModes[rig.mode](dt, t);
      rig.pos.lerp(rig.desiredPos, 1 - Math.pow(0.0008, dt));
      rig.target.lerp(rig.desiredTarget, 1 - Math.pow(0.002, dt));
    } else {
      rig.pos.copy(rig.desiredPos); rig.target.copy(rig.desiredTarget);
    }
    rig.fov = MG.lerp(rig.fov, rig.desiredFov, 1 - Math.pow(0.01, dt));
    MG.camera.fov = rig.fov;
    MG.camera.updateProjectionMatrix();
    const sh = rig.shake;
    MG.camera.position.copy(rig.pos);
    if (sh > 0.001) {
      MG.camera.position.x += MG.rand(-sh, sh);
      MG.camera.position.y += MG.rand(-sh, sh) * 0.7;
      MG.camera.position.z += MG.rand(-sh, sh) * 0.4;
      rig.shake = Math.max(0, sh - dt * sh * 4.5 - 0.01);
    }
    MG.camera.lookAt(rig.target);
  };

  MG.loop = function () {
    const clock = new T.Clock();
    const render = () => {
      requestAnimationFrame(render);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      MG.updateBackdrop(dt, t);
      MG.updateCamera(dt, t);
      if (MG.updateMenuStage) MG.updateMenuStage(dt, t);
      for (const fn of MG.updaters) fn(dt, t);
      if (MG.renderer) MG.renderer.render(MG.scene, MG.camera);
    };
    render();
  };

  /* ---------- 輸入 ---------- */
  MG.input = { keys: new Set(), joy: { x: 0, y: 0, active: false } };
  MG.initInput = function () {
    addEventListener('keydown', (e) => {
      MG.input.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    }, { passive: false });
    addEventListener('keyup', (e) => MG.input.keys.delete(e.code));
    addEventListener('blur', () => MG.input.keys.clear());
    if ('ontouchstart' in window || matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
    addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
    addEventListener('contextmenu', (e) => {
      if (e.target.id === 'scene') e.preventDefault();
    });
    // 首次互動啟動音效
    const kick = () => { MG.audio.init(); MG.audio.ambient(); };
    addEventListener('pointerdown', kick, { once: true });
    addEventListener('keydown', kick, { once: true });
  };

  /* ---------- 音效 ---------- */
  MG.audio = {
    ctx: null, master: null, ambientGain: null, timer: null, noise: null,
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = MG.save && MG.save.muted ? 0 : 0.85;
        this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 0.7;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.noise = buf;
      } catch (e) { }
    },
    setMuted(m) {
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.08);
    },
    tone(freq, dur, type, vol, slideTo, delay) {
      if (!this.ctx || !this.master) return;
      const t0 = this.ctx.currentTime + (delay || 0);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.06, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.03);
    },
    noiseHit(dur, vol, freq) {
      if (!this.ctx || !this.noise) return;
      const t0 = this.ctx.currentTime;
      const s = this.ctx.createBufferSource(); s.buffer = this.noise;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 800; f.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start(t0); s.stop(t0 + dur);
    },
    sfx(name) {
      if (!this.ctx || (MG.save && MG.save.muted)) return;
      switch (name) {
        case 'click': this.tone(640, 0.06, 'triangle', 0.05); break;
        case 'dice': for (let i = 0; i < 5; i++) this.tone(240 + i * 55, 0.05, 'square', 0.025, null, i * 0.075); break;
        case 'step': this.tone(190, 0.08, 'sine', 0.05, 130); break;
        case 'coin': this.tone(920, 0.08, 'triangle', 0.055); this.tone(1380, 0.16, 'triangle', 0.045, null, 0.07); break;
        case 'seal': [660, 880, 1100, 1320].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.05, null, i * 0.055)); break;
        case 'buy': [520, 660, 780].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.055, null, i * 0.06)); break;
        case 'shoot': this.tone(760, 0.09, 'triangle', 0.035, 330); break;
        case 'hit': this.noiseHit(0.12, 0.05, 1400); this.tone(120, 0.1, 'sine', 0.04); break;
        case 'bossHit': this.tone(150, 0.12, 'sawtooth', 0.03, 80); this.noiseHit(0.07, 0.025, 600); break;
        case 'hurt': this.noiseHit(0.22, 0.1, 320); this.tone(180, 0.25, 'sawtooth', 0.05, 65); break;
        case 'dash': this.noiseHit(0.18, 0.05, 1800); break;
        case 'super': [330, 440, 550, 660, 880].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.055, null, i * 0.045)); this.noiseHit(0.5, 0.05, 1200); break;
        case 'boom': this.noiseHit(0.7, 0.16, 260); this.tone(90, 0.6, 'sine', 0.08, 40); break;
        case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.06, null, i * 0.11)); break;
        case 'lose': [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.6, 'sawtooth', 0.035, null, i * 0.15)); break;
        case 'error': this.tone(180, 0.12, 'square', 0.04, 120); break;
      }
    },
    ambient() {
      if (!this.ctx || this.ambientGain) return;
      const g = this.ctx.createGain();
      g.gain.value = 0.55;
      g.connect(this.master);
      this.ambientGain = g;
      const drone = this.ctx.createOscillator();
      const dg = this.ctx.createGain();
      drone.type = 'sine'; drone.frequency.value = 73.4;
      dg.gain.value = 0.018;
      drone.connect(dg); dg.connect(g); drone.start();
      const notes = [293.66, 349.23, 392.0, 440.0, 523.25, 392.0, 349.23];
      let i = 0;
      const delay = this.ctx.createDelay(0.5);
      const fb = this.ctx.createGain(); fb.gain.value = 0.22;
      delay.delayTime.value = 0.32; delay.connect(fb); fb.connect(delay);
      const wet = this.ctx.createGain(); wet.gain.value = 0.32;
      delay.connect(wet); wet.connect(g);
      const pluck = () => {
        if (!this.ctx) return;
        const t0 = this.ctx.currentTime;
        const f = notes[i++ % notes.length] * (i % 5 === 0 ? 2 : 1);
        const o = this.ctx.createOscillator(); const eg = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        eg.gain.setValueAtTime(0.0001, t0);
        eg.gain.exponentialRampToValueAtTime(0.045, t0 + 0.02);
        eg.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
        o.connect(eg); eg.connect(g); eg.connect(delay);
        o.start(t0); o.stop(t0 + 1.7);
      };
      setTimeout(pluck, 1200);
      this.timer = setInterval(pluck, 2600);
    }
  };

  /* ---------- UI 小工具 ---------- */
  MG.toast = function (text, type, ms) {
    const area = $('toastArea'); if (!area) return;
    const d = document.createElement('div');
    d.className = 'toast' + (type ? ' ' + type : '');
    d.textContent = text;
    area.appendChild(d);
    setTimeout(() => d.remove(), ms || 2600);
  };
  MG.flash = function (color) {
    const f = $('flash'); if (!f) return;
    f.style.background = color || 'radial-gradient(circle, rgba(255,90,60,.5), rgba(255,60,30,0) 70%)';
    f.classList.add('on');
    setTimeout(() => f.classList.remove('on'), 130);
  };
  MG.floatText = function (text, x, y, cls) {
    const layer = $('floatLayer'); if (!layer) return;
    const d = document.createElement('div');
    d.className = 'float-coin' + (cls ? ' ' + cls : '');
    d.textContent = text;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    layer.appendChild(d);
    setTimeout(() => d.remove(), 1250);
  };
  MG.project = function (v3) {
    if (!MG.camera) return null;
    const v = v3.clone().project(MG.camera);
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, visible: v.z < 1 };
  };
})();
