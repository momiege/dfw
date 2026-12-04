/* battle.js — 每關可操作的 3D 妖王戰 */
(function () {
  const MG = window.MG, T = MG.THREE, TAU = Math.PI * 2;
  const B = MG.battle = {
    active: false, paused: false, over: false, time: 0, level: null, opts: null,
    player: null, playerObj: null, boss: null, bossHp: 0, bossMax: 0, bossScale: 1,
    hp: 4, maxHp: 4, dmg: 1, super: 0, invuln: 0, dashCd: 0, dashTime: 0,
    fireCd: 0, patternTimer: 0, patternIdx: 0, phase2: false, firing: false,
    shots: [], orbs: [], warnings: [], timers: [], fx: [], group: null,
    bounds: { x: 10, zMin: 0, zMax: 10 }, interval: 2.4, shootInterval: .3,
    bossBase: new T.Vector3(0, 0, -7.2), charge: null, hitFlash: 0, timeAlive: 0
  };

  const key = (c) => MG.input.keys.has(c);

  function cleanupGroup(g) {
    if (!g) return;
    while (g.children.length) {
      const c = g.children[g.children.length - 1];
      MG.disposeGroup(c);
    }
  }

  function arenaTexture(level) {
    return MG.canvasTexture(1024, 1024, (c, w, h) => {
      const cx = 512, cy = 512;
      const g = c.createRadialGradient(cx, cy, 40, cx, cy, 512);
      g.addColorStop(0, '#2e6a58'); g.addColorStop(.55, '#1d4a3e'); g.addColorStop(1, '#0d2522');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      // 同心圈
      for (let i = 1; i <= 5; i++) {
        c.strokeStyle = i === 1 ? 'rgba(240,196,106,.55)' : 'rgba(240,196,106,.22)';
        c.lineWidth = i === 1 ? 9 : 4;
        c.beginPath(); c.arc(cx, cy, 90 + i * 72, 0, TAU); c.stroke();
      }
      // 放射壯錦紋
      c.save(); c.translate(cx, cy);
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * TAU;
        c.rotate(TAU / 24);
        c.strokeStyle = 'rgba(240,196,106,.24)'; c.lineWidth = 5;
        c.beginPath(); c.moveTo(0, 120); c.lineTo(0, 200); c.stroke();
        c.fillStyle = i % 2 ? 'rgba(226,70,47,.4)' : 'rgba(120,255,220,.22)';
        c.beginPath(); c.moveTo(0, 230); c.lineTo(28, 280); c.lineTo(0, 330); c.lineTo(-28, 280); c.closePath(); c.fill();
      }
      c.restore();
      // 中央回紋
      c.strokeStyle = 'rgba(240,196,106,.32)'; c.lineWidth = 6;
      c.strokeRect(cx - 70, cy - 70, 140, 140);
      c.strokeRect(cx - 38, cy - 38, 76, 76);
      c.fillStyle = 'rgba(240,196,106,.5)'; c.font = 'bold 54px "Noto Serif SC","Songti SC",serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('壯', cx, cy + 2);
    });
  }

  B.start = function (level, opts) {
    B.stop();
    B.level = level; B.opts = opts || {};
    B.active = false; B.paused = false; B.over = false; B.time = 0; B.timeAlive = 0;
    B.phase2 = false; B.patternIdx = 0; B.super = 0; B.invuln = 1.5; B.dashCd = 0; B.dashTime = 0;
    B.fireCd = .2; B.firing = false; B.shots = []; B.orbs = []; B.warnings = []; B.timers = []; B.fx = [];
    B.charge = null; B.hitFlash = 0; B.fireSprites = []; B.bokeh = []; B.water = null;
    B.bossBase.set(0, 0, -7.2);

    const g = new T.Group();
    MG.battleGroup.add(g);
    B.group = g;
    B.bossScale = (level.boss.scale || 1) * 1.02;
    const portrait = MG.isPortrait();
    g.scale.setScalar(portrait ? .84 : 1);
    B.bounds = portrait ? { x: 7.4, zMin: .4, zMax: 8.8 } : { x: 10, zMin: 0, zMax: 10 };

    buildArena(g, level);
    buildActors(g, level);
    buildForeground(g, level);
    MG.fixMaterialColors(g);

    B.maxHp = 4 + Math.min(3, MG.board.owned.size) + (B.opts.hp || 0);
    B.hp = B.maxHp;
    B.dmg = 1 + (B.opts.dmg || 0) + (MG.board.owned.size >= 3 ? 1 : 0);
    B.bossMax = level.boss.hp;
    B.bossHp = B.bossMax;
    B.interval = Math.max(1.45, 2.45 - level.id * .065);
    B.patternTimer = 2.7;
    B.shootInterval = .3;

    MG.goMode('battle');
    MG.rig.desiredFov = portrait ? 58 : 46;
    MG.rig.shake = 0;
    MG.scene.background = new T.Color(level.theme.sky);
    MG.scene.fog = new T.FogExp2(level.theme.sky, .008);
    MG.keyLight.color.setHex(0xffd0a0);
    MG.keyLight.intensity = 1.05;
    MG.rimLight.color.setHex(level.theme.accent);
    MG.rimLight.intensity = 1.5;
    MG.warmLight.color.setHex(level.theme.glow);
    MG.warmLight.intensity = .9;

    if (MG.ui && MG.ui.battleStart) MG.ui.battleStart(level, B);
    MG.audio.sfx('boom');
    setTimeout(() => { if (MG.battle === B && !B.over) B.active = true; }, MG.fast ? 200 : 1500);
    MG.toast('妖王「' + level.monster + '」現身！', 'boss', 2400);
  };

  function buildArena(g, level) {
    const R = 13.2;
    const sideMat = new T.MeshStandardMaterial({ color: 0x102421, roughness: .85, flatShading: true });
    const underMat = new T.MeshStandardMaterial({ color: 0x0a1a18, roughness: .95, flatShading: true });
    const plat = new T.Mesh(new T.CylinderGeometry(R, R - .5, 1.5, 72, 1), [sideMat, sideMat, underMat]);
    plat.position.y = -.55; plat.receiveShadow = true; plat.castShadow = true;
    g.add(plat);
    const topMat = new T.MeshStandardMaterial({ map: arenaTexture(level), roughness: .55, metalness: .1 });
    const top = new T.Mesh(new T.CircleGeometry(R - .15, 96), topMat);
    top.rotation.x = -Math.PI / 2; top.position.y = .21; top.receiveShadow = true;
    g.add(top);
    const rim = new T.Mesh(new T.TorusGeometry(R - .08, .12, 10, 120), new T.MeshStandardMaterial({ color: 0xd8ad5a, metalness: .75, roughness: .25, emissive: 0x352004, emissiveIntensity: .4 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = .22; g.add(rim);
    const rim2 = new T.Mesh(new T.TorusGeometry(R - 1.1, .035, 6, 120), new T.MeshBasicMaterial({ color: level.theme.accent, transparent: true, opacity: .28, blending: T.AdditiveBlending }));
    rim2.rotation.x = Math.PI / 2; rim2.position.y = .22; g.add(rim2);

    // 八根燈柱
    const stone = new T.MeshStandardMaterial({ color: 0x1c3732, roughness: .75, flatShading: true });
    const gold = new T.MeshStandardMaterial({ color: 0xd6aa55, metalness: .7, roughness: .3 });
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + .2;
      const px = Math.cos(a) * (R + .8), pz = Math.sin(a) * (R + .8);
      const pole = new T.Mesh(new T.CylinderGeometry(.12, .18, 2.4, 6), stone);
      pole.position.set(px, .6, pz); g.add(pole);
      const cap = new T.Mesh(new T.OctahedronGeometry(.22, 0), gold);
      cap.position.set(px, 1.9, pz); g.add(cap);
      const fire = MG.glowSprite(level.theme.glow, 1.7, .55);
      fire.position.set(px, 2.15, pz); g.add(fire);
      fire.userData = { ph: i, baseY: 2.15 };
      if (!B.fireSprites) B.fireSprites = [];
      B.fireSprites.push(fire);
    }
    // 橫幅
    for (const side of [-1, 1]) {
      const pole = new T.Mesh(new T.CylinderGeometry(.08, .1, 5.5, 6), stone);
      pole.position.set(side * 9.5, 2.4, -9.2); g.add(pole);
      const banner = new T.Mesh(new T.PlaneGeometry(1.5, 2.7), new T.MeshStandardMaterial({ color: 0x8f2019, roughness: .8, side: T.DoubleSide }));
      banner.position.set(side * 9.5, 4.1, -9.15); g.add(banner);
      const sp = MG.makeTextSprite(level.city, { fontSize: 44, height: .9, color: '#ffe7b5', bg: 'rgba(120,24,16,.85)', border: 'rgba(240,196,106,.4)' });
      sp.position.set(side * 9.5, 4.15, -9.05); g.add(sp);
    }
    // 浮岩與霧
    for (let i = 0; i < 6; i++) {
      const rock = new T.Mesh(new T.DodecahedronGeometry(MG.rand(.8, 2.2), 0), underMat);
      const a = MG.rand(0, TAU), rr = MG.rand(8, 16);
      rock.position.set(Math.cos(a) * rr, MG.rand(-9, -4), Math.sin(a) * rr);
      rock.rotation.set(MG.rand(0, 3), MG.rand(0, 3), MG.rand(0, 3));
      g.add(rock);
    }
    for (let i = 0; i < 7; i++) {
      const s = MG.glowSprite(i % 2 ? level.theme.accent : 0xffc078, MG.rand(8, 16), MG.rand(.04, .09));
      s.position.set(MG.rand(-18, 18), MG.rand(-5, 1), MG.rand(-18, 18));
      g.add(s);
    }
    // 暖色補光，照亮妖王正面
    const warm = new T.PointLight(0xffb070, 1.5, 34, 2);
    warm.position.set(0, 6, -1.5);
    g.add(warm);
    // 背景散景
    B.bokeh = [];
    for (let i = 0; i < 12; i++) {
      const s = MG.glowSprite(i % 3 ? 0xffc379 : level.theme.accent, MG.rand(1.5, 5), MG.rand(.12, .3));
      s.position.set(MG.rand(-24, 24), MG.rand(1, 13), MG.rand(-30, -14));
      s.userData = { ph: MG.rand(0, 6), baseY: s.position.y };
      g.add(s); B.bokeh.push(s);
    }
  }

  function buildActors(g, level) {
    const player = MG.createMoNie(MG.save.skin || 0);
    player.group.scale.setScalar(1.5);
    player.group.position.set(0, 0, 7);
    player.group.rotation.y = 0;
    g.add(player.group);
    B.playerObj = player;
    const ring = new T.Mesh(new T.RingGeometry(1.15, 1.4, 48), new T.MeshBasicMaterial({ color: 0xffcf73, transparent: true, opacity: .32, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .04; player.group.add(ring);
    B.playerRing = ring;

    const boss = MG.createMonster(level);
    boss.scale.setScalar(B.bossScale);
    boss.position.copy(B.bossBase);
    boss.rotation.y = 0;
    g.add(boss);
    B.boss = boss;
    if (boss.userData.nameplate) boss.userData.nameplate.visible = false;
    // 妖王腳下法陣
    const circle = new T.Mesh(new T.RingGeometry(2.1, 2.5, 64), new T.MeshBasicMaterial({ color: level.theme.glow, transparent: true, opacity: .35, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
    circle.rotation.x = -Math.PI / 2; circle.position.y = .26; g.add(circle);
    B.bossRing = circle;
    B.player = { x: 0, z: 7, vx: 0, vz: 0, lastX: 0, lastZ: 7 };

    B.shotGeo = new T.SphereGeometry(.22, 12, 10);
    B.shotMat = new T.MeshBasicMaterial({ color: 0xffdd88 });
    B.orbGeo = new T.SphereGeometry(.36, 12, 10);
    B.orbMats = {
      dark: new T.MeshBasicMaterial({ color: 0xff5a45 }),
      purple: new T.MeshBasicMaterial({ color: 0xc07bff }),
      rain: new T.MeshBasicMaterial({ color: 0xffb35e })
    };
  }

  function buildForeground(g, level) {
    // 近景散景
    for (let i = 0; i < 5; i++) {
      const s = MG.glowSprite(i % 2 ? 0xffb066 : 0x8fffe4, MG.rand(2.5, 6), MG.rand(.06, .13));
      s.position.set(MG.rand(-14, 14), MG.rand(2, 8), MG.rand(10, 16));
      g.add(s);
    }
    // 水波（最終關卡象徵運河）
    if (level.id === 15) {
      const water = new T.Mesh(new T.RingGeometry(14, 24, 80), new T.MeshBasicMaterial({ color: 0x3fc7c0, transparent: true, opacity: .12, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
      water.rotation.x = -Math.PI / 2; water.position.y = -.9; g.add(water);
      B.water = water;
    }
  }

  B.stop = function () {
    B.active = false; B.paused = false; B.over = true;
    if (B.group) MG.disposeGroup(B.group);
    B.group = null; B.playerObj = null; B.boss = null;
    B.shots = []; B.orbs = []; B.warnings = []; B.timers = []; B.fx = [];
    B.fireSprites = []; B.bokeh = []; B.water = null;
    MG.scene.background = new T.Color(0x06171a);
    MG.scene.fog = new T.FogExp2(0x06171a, .0052);
    MG.keyLight.color.setHex(0xffdcae);
    MG.keyLight.intensity = 1.25;
    MG.rimLight.color.setHex(0x5fd6c4);
    MG.rimLight.intensity = 1.3;
    MG.warmLight.color.setHex(0xff8d5c);
    MG.warmLight.intensity = 1.1;
    if (MG.ui && MG.ui.battleEnd) MG.ui.battleEnd();
  };

  B.setPaused = function (p) { B.paused = p; };

  /* ---------------- 相機 ---------------- */
  MG.cameraModes.battle = function (dt, t) {
    if (!B.group) { MG.rig.desiredTarget.set(0, 2, 0); MG.rig.desiredPos.set(0, 14, 25); return; }
    const portrait = MG.isPortrait();
    const px = B.player ? B.player.x * .06 : 0;
    MG.rig.desiredTarget.set(px, 2.3, 0);
    MG.rig.desiredPos.set(px * .7, portrait ? 15.2 : 11.7, portrait ? 29.5 : 21.7);
    MG.rig.desiredFov = portrait ? 58 : 46;
  };

  /* ---------------- 輸入 ---------------- */
  addEventListener('keydown', (e) => {
    if (MG.mode !== 'battle' || !B.active || B.paused || B.over) return;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') B.dash();
    if (e.code === 'KeyE') B.useSuper();
  });

  function initTouch() {
    const joy = document.getElementById('joystick');
    const knob = document.getElementById('joystickKnob');
    if (!joy) return;
    let pid = null, cx = 0, cy = 0, radius = 40;
    const reset = () => {
      MG.input.joy.x = 0; MG.input.joy.y = 0; MG.input.joy.active = false;
      knob.style.transform = 'translate(-50%,-50%)';
      pid = null;
    };
    joy.addEventListener('pointerdown', (e) => {
      if (MG.mode !== 'battle') return;
      const r = joy.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2; radius = r.width * .32;
      pid = e.pointerId; MG.input.joy.active = true;
      try { joy.setPointerCapture(pid); } catch (err) { }
      e.preventDefault();
    });
    joy.addEventListener('pointermove', (e) => {
      if (pid !== e.pointerId) return;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > radius) { dx = dx / len * radius; dy = dy / len * radius; }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      MG.input.joy.x = dx / radius;
      MG.input.joy.y = dy / radius;
      e.preventDefault();
    });
    const up = (e) => { if (pid === e.pointerId) reset(); };
    joy.addEventListener('pointerup', up);
    joy.addEventListener('pointercancel', up);

    const fire = document.getElementById('btnFire');
    fire.addEventListener('pointerdown', e => { B.firing = true; e.preventDefault(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => fire.addEventListener(ev, () => { B.firing = false; }));
    document.getElementById('btnDash').addEventListener('pointerdown', e => { B.dash(); e.preventDefault(); });
    document.getElementById('btnSuper').addEventListener('pointerdown', e => { B.useSuper(); e.preventDefault(); });
  }

  function readMove() {
    let x = 0, y = 0;
    if (key('KeyA') || key('ArrowLeft')) x -= 1;
    if (key('KeyD') || key('ArrowRight')) x += 1;
    if (key('KeyW') || key('ArrowUp')) y -= 1;
    if (key('KeyS') || key('ArrowDown')) y += 1;
    x += MG.input.joy.x; y += MG.input.joy.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  /* ---------------- 玩家動作 ---------------- */
  B.dash = function () {
    if (!B.active || B.paused || B.over || B.dashCd > 0) return;
    const m = readMove();
    let dx = m.x, dz = m.y;
    if (!dx && !dz) { dx = 0; dz = -1; }
    const l = Math.hypot(dx, dz) || 1;
    B.dashDir = { x: dx / l, z: dz / l };
    B.dashTime = .19;
    B.dashCd = 2.2;
    B.invuln = Math.max(B.invuln, .38);
    MG.audio.sfx('dash');
    for (let i = 0; i < 6; i++) {
      const s = MG.glowSprite(0xffdc8a, .7, .55);
      s.position.set(B.player.x, 1.1, B.player.z);
      B.group.add(s);
      B.fx.push({ s, life: .3, max: .3, vy: .3 });
    }
    if (MG.ui.setDash) MG.ui.setDash(0, 1);
  };

  B.useSuper = function () {
    if (!B.active || B.paused || B.over || B.super < 100) return;
    B.super = 0;
    if (MG.ui.setSuper) MG.ui.setSuper(0);
    MG.audio.sfx('super');
    MG.rig.shake = .32;
    const from = new T.Vector3(B.player.x, 1.5, B.player.z);
    const to = B.boss.position.clone(); to.y = 1.6;
    const mid = from.clone().add(to).multiplyScalar(.5);
    const dist = from.distanceTo(to);
    const beam = new T.Mesh(new T.CylinderGeometry(.16, .3, dist, 8, 1, true), new T.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }));
    beam.position.copy(mid);
    beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    B.group.add(beam);
    B.fx.push({ s: beam, life: .55, max: .55, fade: true });
    const gl = MG.glowSprite(0xffefb0, 9, .8); gl.position.copy(to); B.group.add(gl);
    B.fx.push({ s: gl, life: .6, max: .6, fade: true });
    B.damageBoss(14 + B.level.id * 1.5);
    B.burst(to, 0xffe39a, 22, 1.4);
  };

  B.damageBoss = function (n) {
    if (B.over || !B.active) return;
    B.bossHp = Math.max(0, B.bossHp - n);
    B.hitFlash = .12;
    if (B.boss) {
      B.boss.scale.multiplyScalar(1.04);
      setTimeout(() => { if (B.boss) B.boss.scale.setScalar(B.bossScale); }, 90);
      B.burst(B.boss.position.clone().setY(1.8), 0xffb060, 7, .8);
    }
    if (MG.ui.setBossHP) MG.ui.setBossHP(B.bossHp, B.bossMax);
    if (B.bossHp <= 0) { B.win(); return; }
    if (B.level.id === 15 && !B.phase2 && B.bossHp <= B.bossMax * .5) {
      B.phase2 = true;
      B.interval = Math.max(1.05, B.interval - .45);
      B.shootInterval = .24;
      if (MG.ui.setPhase) MG.ui.setPhase('怒潮');
      MG.toast('平陸蛟進入怒潮狀態！', 'boss', 2400);
      MG.rig.shake = .4;
      MG.audio.sfx('boom');
      for (let i = 0; i < 20; i++) B.spawnOrb(new T.Vector3(0, 1.4, -7), angVel(i / 20 * TAU, 8), 'dark');
    }
    if (MG.ui.setBossHP) MG.ui.setBossHP(B.bossHp, B.bossMax);
  };

  B.burst = function (pos, color, n, scale) {
    for (let i = 0; i < n; i++) {
      const s = MG.glowSprite(color, MG.rand(.25, .6) * (scale || 1), .9);
      s.position.copy(pos);
      B.group.add(s);
      B.fx.push({
        s, life: MG.rand(.4, .9), max: .9,
        v: new T.Vector3(MG.rand(-2.4, 2.4), MG.rand(.6, 3), MG.rand(-2.4, 2.4)), fade: true
      });
    }
  };

  /* ---------------- 攻擊 ---------------- */
  function angVel(angle, speed) {
    return new T.Vector3(Math.cos(angle) * speed, 0, Math.sin(angle) * speed);
  }

  B.spawnOrb = function (pos, vel, kind) {
    const grp = new T.Group();
    grp.position.copy(pos);
    const mat = B.orbMats[kind] || B.orbMats.dark;
    const orb = new T.Mesh(B.orbGeo, mat);
    grp.add(orb);
    const gl = MG.glowSprite(kind === 'purple' ? 0xc58bff : kind === 'rain' ? 0xffc06a : 0xff6b4a, 1.8, .55);
    grp.add(gl);
    B.group.add(grp);
    B.orbs.push({ obj: grp, pos: grp.position, vel: vel.clone(), life: 7, r: kind === 'rain' ? .5 : .42, falling: vel.y < -1, warned: false });
  };

  function fireBossVolley(count, spread, speed, kind) {
    if (!B.active) return;
    const from = B.boss.position.clone(); from.y = 1.5;
    const target = new T.Vector3(B.player.x, 1.2, B.player.z);
    const base = Math.atan2(target.z - from.z, target.x - from.x);
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * spread;
      const v = angVel(a, speed);
      v.y = 0;
      B.spawnOrb(from, v, kind || 'dark');
    }
  }

  function fireRing(count, speed, kind) {
    const from = B.boss.position.clone(); from.y = 1.4;
    for (let i = 0; i < count; i++) {
      B.spawnOrb(from, angVel(i / count * TAU + B.time * .2, speed), kind || 'purple');
    }
  }

  function rainAttack() {
    const n = 5;
    for (let i = 0; i < n; i++) {
      let x, z;
      if (i === 0) { x = B.player.x; z = B.player.z; }
      else { x = MG.clamp(B.player.x + MG.rand(-6, 6), -9.5, 9.5); z = MG.clamp(B.player.z + MG.rand(-4, 4), -1, 9.5); }
      const ring = new T.Mesh(new T.RingGeometry(.5, .8, 24), new T.MeshBasicMaterial({ color: 0xff8a5a, transparent: true, opacity: .65, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, .27, z);
      B.group.add(ring);
      const warn = { ring, x, z, t: .95, max: .95 };
      B.warnings.push(warn);
    }
    MG.audio.sfx('error');
  }

  function beginCharge() {
    if (!B.active || B.charge) return;
    B.charge = { t: 0, max: 1.9, from: B.boss.position.clone(), to: new T.Vector3(B.player.x, 0, Math.max(1, B.player.z - 1.5)), phase: 'warn', hit: false };
    MG.toast('妖王蓄力衝撞！', 'bad', 1400);
    MG.audio.sfx('error');
    if (B.boss) B.boss.rotation.x = -.12;
  }

  function spiralAttack() {
    for (let w = 0; w < 3; w++) {
      B.timers.push({ t: .35 + w * .22, fn: () => { if (B.active) fireRing(10, 6.6 + w * .4, 'purple'); } });
    }
  }

  function choosePattern() {
    const list = B.level.boss.patterns;
    const p = list[B.patternIdx++ % list.length];
    const sp = 6.8 + B.level.id * .11;
    if (p === 'aimed') fireBossVolley(3, .16, sp, 'dark');
    else if (p === 'fan') fireBossVolley(7, .15, sp - .4, 'dark');
    else if (p === 'ring') fireRing(14, sp - .6, 'purple');
    else if (p === 'rain') rainAttack();
    else if (p === 'charge') beginCharge();
    else if (p === 'spiral') spiralAttack();
    if (B.phase2) B.timers.push({ t: .3, fn: () => { if (B.active && !B.over) fireBossVolley(2, .1, sp + 1, 'dark'); } });
    if (B.boss) {
      const s = B.boss.scale.x;
      B.boss.scale.setScalar(s * 1.06);
      setTimeout(() => { if (B.boss) B.boss.scale.setScalar(B.bossScale); }, 120);
    }
  }

  /* ---------------- 玩家受擊 ---------------- */
  function hurtPlayer() {
    if (B.invuln > 0 || B.over) return;
    B.hp--; B.invuln = 1.35;
    MG.audio.sfx('hurt');
    MG.flash();
    MG.rig.shake = .22;
    if (MG.ui.setHearts) MG.ui.setHearts(B.hp, B.maxHp);
    if (MG.ui.hurtFlash) MG.ui.hurtFlash();
    if (B.hp <= 0) B.lose();
  }

  B.win = function () {
    if (B.over) return;
    B.over = true; B.active = false;
    MG.audio.sfx('win');
    MG.rig.shake = .3;
    if (B.boss) B.burst(B.boss.position.clone().setY(2), 0xffcf7a, 40, 2);
    MG.flash('radial-gradient(circle, rgba(255,220,140,.6), transparent 70%)');
    setTimeout(() => {
      if (MG.ui.battleWon) MG.ui.battleWon({ hp: B.hp, maxHp: B.maxHp, time: B.time, level: B.level });
    }, MG.fast ? 200 : 1500);
  };

  B.lose = function () {
    if (B.over) return;
    B.over = true; B.active = false;
    MG.audio.sfx('lose');
    MG.rig.shake = .45;
    if (MG.boss) {
      const s = B.boss.scale.x;
      B.boss.scale.setScalar(s * 1.15);
    }
    setTimeout(() => {
      if (MG.ui.battleLost) MG.ui.battleLost({ level: B.level, hp: B.hp, maxHp: B.maxHp });
    }, MG.fast ? 200 : 1100);
  };

  /* ---------------- 更新 ---------------- */
  B.update = function (dt, t) {
    if (!B.group || !B.level) return;
    const portrait = MG.isPortrait();
    if (B.group.scale.x !== (portrait ? .84 : 1)) {
      B.group.scale.setScalar(portrait ? .84 : 1);
      B.bounds = portrait ? { x: 7.4, zMin: .4, zMax: 8.8 } : { x: 10, zMin: 0, zMax: 10 };
    }
    // 裝飾動畫
    if (B.fireSprites) for (const f of B.fireSprites) {
      f.position.y = f.userData.baseY + Math.sin(t * 3 + f.userData.ph) * .12;
      f.material.opacity = .38 + Math.sin(t * 4 + f.userData.ph) * .12;
    }
    if (B.bokeh) for (const s of B.bokeh) s.position.y = s.userData.baseY + Math.sin(t * .5 + s.userData.ph) * .4;
    if (B.bossRing) { B.bossRing.rotation.z += dt * .35; B.bossRing.material.opacity = .25 + Math.sin(t * 2) * .1; }
    if (B.playerRing) B.playerRing.rotation.z -= dt * .5;
    if (B.water) B.water.rotation.z += dt * .05;
    if (B.playerObj) B.playerObj.update(dt, t, B.player && (B.player.vx || B.player.vz) ? 'walk' : 'idle');
    if (B.boss) { B.boss.userData.tick(t, true); }
    if (!B.active || B.paused || B.over) return;
    B.time += dt;
    B.timeAlive += dt;
    B.invuln = Math.max(0, B.invuln - dt);
    B.dashCd = Math.max(0, B.dashCd - dt);
    B.fireCd -= dt;
    B.hitFlash = Math.max(0, B.hitFlash - dt);
    if (MG.ui.setDash) MG.ui.setDash(B.dashCd, 2.2);

    const move = readMove();
    let speed = 8.6;
    if (B.dashTime > 0) {
      speed = 24;
      B.dashTime -= dt;
      move.x = B.dashDir.x; move.y = B.dashDir.z;
    }
    const p = B.player;
    p.vx = move.x * speed; p.vz = move.y * speed;
    p.x += p.vx * dt; p.z += p.vz * dt;
    p.x = MG.clamp(p.x, -B.bounds.x, B.bounds.x);
    p.z = MG.clamp(p.z, B.bounds.zMin, B.bounds.zMax);
    // 圓形競技場限制
    const rr = Math.hypot(p.x / 11.2, p.z / 11.2);
    if (rr > 1) { p.x /= rr; p.z /= rr; }
    B.playerObj.group.position.set(p.x, Math.sin(t * 7) * .03, p.z);
    B.playerObj.group.rotation.z = MG.lerp(B.playerObj.group.rotation.z, -move.x * .12, .2);
    B.playerObj.group.rotation.y = 0;

    // 發射
    const wantFire = key('Space') || B.firing;
    if (wantFire && B.fireCd <= 0) {
      B.fireCd = B.shootInterval;
      firePlayerShot();
    }
    updateShots(dt);
    updateOrbs(dt);
    updateWarnings(dt);
    updateTimers(dt);
    updateFx(dt);
    updateCharge(dt, t);

    B.patternTimer -= dt;
    if (B.patternTimer <= 0) {
      choosePattern();
      B.patternTimer = B.interval * MG.rand(.85, 1.15);
    }

    // 接觸妖王（衝撞時）
    if (B.boss) {
      const bx = B.boss.position.x, bz = B.boss.position.z;
      if (Math.hypot(p.x - bx, p.z - bz) < 1.8 && B.invuln <= 0) hurtPlayer();
    }
  };

  function firePlayerShot() {
    if (!B.group) return;
    const p = B.player;
    const from = new T.Vector3(p.x, 1.25, p.z);
    const grp = new T.Group();
    grp.position.copy(from);
    const mesh = new T.Mesh(B.shotGeo, B.shotMat);
    grp.add(mesh);
    const gl = MG.glowSprite(0xffe09a, 1.35, .8);
    grp.add(gl);
    B.group.add(grp);
    const vel = new T.Vector3(0, 0, -28);
    B.shots.push({ obj: grp, pos: grp.position, vel, life: 2.2, r: .32 });
    MG.audio.sfx('shoot');
  }

  function updateShots(dt) {
    const boss = B.boss.position;
    for (let i = B.shots.length - 1; i >= 0; i--) {
      const s = B.shots[i];
      s.life -= dt;
      const target = new T.Vector3(boss.x, 1.4 * B.bossScale, boss.z);
      const dir = target.clone().sub(s.pos);
      const dist = dir.length();
      if (dist > 0.1) dir.normalize();
      // 輕微追蹤，確保手感
      s.vel.lerp(dir.clone().multiplyScalar(30), Math.min(1, dt * 5));
      s.pos.addScaledVector(s.vel, dt);
      s.obj.rotation.y += dt * 8;
      if (dist < 1.9 || s.life <= 0) {
        if (dist < 1.9) {
          B.damageBoss(B.dmg);
          B.super = Math.min(100, B.super + 2.6);
          if (MG.ui.setSuper) MG.ui.setSuper(B.super);
          MG.audio.sfx('bossHit');
        }
        B.group.remove(s.obj);
        MG.disposeGroup(s.obj);
        B.shots.splice(i, 1);
      }
    }
  }

  function updateOrbs(dt) {
    const p = B.player;
    for (let i = B.orbs.length - 1; i >= 0; i--) {
      const o = B.orbs[i];
      o.life -= dt;
      o.pos.addScaledVector(o.vel, dt);
      if (o.falling) {
        if (o.pos.y < 1.4 && !o.warned) {
          o.warned = true;
          B.burst(o.pos.clone(), 0xff9a60, 6, .8);
        }
        if (o.pos.y < -1) { removeOrb(i); continue; }
        if (o.pos.y < 2.2 && Math.hypot(p.x - o.pos.x, p.z - o.pos.z) < 1.25) { hurtPlayer(); removeOrb(i); continue; }
      } else {
        if (Math.hypot(p.x - o.pos.x, p.z - o.pos.z) < 1.1) { hurtPlayer(); removeOrb(i); continue; }
        if (Math.abs(o.pos.x) > 24 || Math.abs(o.pos.z) > 24 || o.life <= 0) { removeOrb(i); continue; }
      }
    }
  }

  function removeOrb(i) {
    const o = B.orbs[i];
    B.group.remove(o.obj); MG.disposeGroup(o.obj);
    B.orbs.splice(i, 1);
  }

  function updateWarnings(dt) {
    for (let i = B.warnings.length - 1; i >= 0; i--) {
      const w = B.warnings[i];
      w.t -= dt;
      const k = 1 - w.t / w.max;
      w.ring.scale.setScalar(.7 + k * 1.3);
      w.ring.material.opacity = .3 + k * .55;
      if (w.t <= 0) {
        B.group.remove(w.ring); MG.disposeGroup(w.ring);
        B.spawnOrb(new T.Vector3(w.x, 14, w.z), new T.Vector3(0, -19, 0), 'rain');
        B.warnings.splice(i, 1);
      }
    }
  }

  function updateTimers(dt) {
    for (let i = B.timers.length - 1; i >= 0; i--) {
      B.timers[i].t -= dt;
      if (B.timers[i].t <= 0) { const fn = B.timers[i].fn; B.timers.splice(i, 1); fn(); }
    }
  }

  function updateFx(dt) {
    for (let i = B.fx.length - 1; i >= 0; i--) {
      const f = B.fx[i];
      f.life -= dt;
      if (f.v) {
        f.s.position.addScaledVector(f.v, dt);
        f.v.y -= 3 * dt;
      }
      if (f.fade) f.s.material.opacity = Math.max(0, f.life / f.max) * .8;
      if (f.life <= 0) { B.group.remove(f.s); MG.disposeGroup(f.s); B.fx.splice(i, 1); }
    }
  }

  function updateCharge(dt) {
    const c = B.charge;
    if (!c) {
      if (B.boss) {
        B.boss.position.x = MG.lerp(B.boss.position.x, Math.sin(B.time * .6) * 1.8, .03);
        B.boss.position.z = B.bossBase.z;
      }
      return;
    }
    c.t += dt;
    if (c.phase === 'warn') {
      if (B.boss) {
        B.boss.position.x = c.from.x + MG.rand(-.06, .06);
        B.boss.rotation.x = -.14;
      }
      if (c.t > .75) {
        c.phase = 'dash'; c.t = 0;
        MG.audio.sfx('dash');
        MG.rig.shake = .15;
      }
    } else if (c.phase === 'dash') {
      const k = Math.min(1, c.t / .36);
      if (B.boss) {
        B.boss.position.x = MG.lerp(c.from.x, c.to.x, MG.ease(k));
        B.boss.position.z = MG.lerp(c.from.z, c.to.z, MG.ease(k));
        B.boss.rotation.x = -.22;
      }
      if (!c.hit && Math.hypot(B.player.x - (B.boss ? B.boss.position.x : 0), B.player.z - (B.boss ? B.boss.position.z : 0)) < 2.2) {
        c.hit = true; hurtPlayer();
      }
      if (k >= 1) { c.phase = 'hold'; c.t = 0; MG.rig.shake = .2; }
    } else if (c.phase === 'hold') {
      if (c.t > .25) { c.phase = 'back'; c.t = 0; }
    } else if (c.phase === 'back') {
      const k = Math.min(1, c.t / .8);
      if (B.boss) {
        B.boss.position.x = MG.lerp(c.to.x, 0, MG.ease(k));
        B.boss.position.z = MG.lerp(c.to.z, B.bossBase.z, MG.ease(k));
        B.boss.rotation.x = -.22 * (1 - k);
      }
      if (k >= 1) { B.charge = null; if (B.boss) B.boss.rotation.x = 0; }
    }
  }

  MG.updaters.push((dt, t) => {
    if (MG.mode === 'battle') B.update(dt, t);
  });

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', initTouch);
  else setTimeout(initTouch, 0);
})();
