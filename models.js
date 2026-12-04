/* models.js — 麽乜、妖王、選角舞台 */
(function () {
  const MG = window.MG, T = MG.THREE;
  const TAU = Math.PI * 2;

  MG.canvasTexture = function (w, h, draw, opts) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); draw(ctx, w, h);
    const tex = new T.CanvasTexture(c);
    tex.anisotropy = 4;
    if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    if (opts && opts.repeat) { tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(opts.repeat[0], opts.repeat[1]); }
    return tex;
  };

  MG.makeTextSprite = function (text, o) {
    o = o || {};
    const fs = o.fontSize || 58;
    const pad = o.pad || 26;
    const font = `${o.weight || 600} ${fs}px "Noto Serif SC","Songti SC","STSong",serif`;
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d');
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + pad * 2;
    const h = fs + pad * 2;
    cv.width = w; cv.height = h;
    const c2 = cv.getContext('2d');
    if (o.bg) {
      c2.fillStyle = o.bg;
      MG.roundRect(c2, 2, 2, w - 4, h - 4, h / 2); c2.fill();
      if (o.border) { c2.strokeStyle = o.border; c2.lineWidth = 3; c2.stroke(); }
    }
    c2.font = font; c2.textAlign = 'center'; c2.textBaseline = 'middle';
    if (o.glow) { c2.shadowColor = o.glow; c2.shadowBlur = 18; }
    c2.fillStyle = o.color || '#ffe6b6';
    c2.fillText(text, w / 2, h / 2 + fs * 0.04);
    c2.shadowBlur = 0;
    const tex = new T.CanvasTexture(cv);
    if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: o.depthTest !== false });
    const sp = new T.Sprite(mat);
    const hh = o.height || 1.1;
    sp.scale.set(hh * (w / h), hh, 1);
    return sp;
  };

  MG.roundRect = function (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  MG.mat = function (color, o) {
    o = o || {};
    const params = {
      color: color, roughness: o.rough !== undefined ? o.rough : 0.58,
      metalness: o.metal !== undefined ? o.metal : 0.06,
      flatShading: o.flat !== undefined ? o.flat : true,
      transparent: !!o.transparent, opacity: o.opacity !== undefined ? o.opacity : 1,
      side: o.side || T.FrontSide,
      emissive: o.emissive || 0x000000, emissiveIntensity: o.emissiveIntensity !== undefined ? o.emissiveIntensity : 1
    };
    if (o.clearcoat) {
      const m = new T.MeshPhysicalMaterial(params);
      m.clearcoat = o.clearcoat; m.clearcoatRoughness = o.clearcoatRough || 0.18;
      return m;
    }
    return new T.MeshStandardMaterial(params);
  };

  MG.addMesh = function (parent, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (sx !== undefined) m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz;
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // r128 未啟用色彩管理：把材質的 sRGB 色值轉為線性，避免整體灰白
  MG.fixMaterialColors = function (root) {
    if (!root) return;
    const seen = new WeakSet();
    root.traverse(o => {
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
      if (mats) for (const m of mats) {
        if (!m || seen.has(m)) continue;
        seen.add(m);
        if (m.isSpriteMaterial || m.blending === T.AdditiveBlending) continue;
        if (m.color && m.color.getHex() !== 0xffffff) m.color.convertSRGBToLinear();
        if (m.emissive && m.emissive.getHex() !== 0x000000) m.emissive.convertSRGBToLinear();
      }
    });
  };

  MG.disposeGroup = function (group) {
    if (!group) return;
    group.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(m => {
          for (const k in m) {
            if (m[k] && m[k].isTexture) m[k].dispose();
          }
          m.dispose();
        });
      }
    });
    if (group.parent) group.parent.remove(group);
  };

  /* ---------------- 麽乜 ---------------- */
  const SKINS = [
    { key: 'orange', base: '#cf4726', brocade: ['#f0b64c', '#f6e3b2', '#2f8f78', '#8c2a1d'], bun: '#2856b8', face: '#f5c5a8', cheek: '#df3f2a', trim: '#efc46d', glow: 0xff9447 },
    { key: 'porcelain', base: '#edf5f2', brocade: ['#2e5f9e', '#6f9dc6', '#1d3a68', '#b9d7e8'], bun: '#2f66b0', face: '#f7d2b8', cheek: '#dd5a4a', trim: '#396fa8', glow: 0x8fd8ff },
    { key: 'sachet', base: '#bd3159', brocade: ['#f1b53e', '#3fa08a', '#f7e0b1', '#8f2048'], bun: '#c9302c', face: '#f8cfb4', cheek: '#e2422f', trim: '#f2c25a', glow: 0xff7b9e }
  ];

  function brocadeTexture(skin, withFace) {
    return MG.canvasTexture(512, 512, (c, w, h) => {
      const p = skin.brocade;
      c.fillStyle = skin.base; c.fillRect(0, 0, w, h);
      // 布面細紋
      c.globalAlpha = 0.16; c.strokeStyle = '#000'; c.lineWidth = 1;
      for (let y = 0; y < h; y += 5) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.globalAlpha = 1;
      // 上下壯錦帶
      const band = (y0, hh) => {
        c.fillStyle = p[3]; c.fillRect(0, y0, w, hh);
        c.fillStyle = p[0];
        for (let x = -20; x < w + 20; x += 44) {
          c.beginPath(); c.moveTo(x, y0 + hh); c.lineTo(x + 22, y0); c.lineTo(x + 44, y0 + hh); c.closePath(); c.fill();
        }
        c.strokeStyle = p[1]; c.lineWidth = 3; c.strokeRect(4, y0 + 4, w - 8, hh - 8);
      };
      band(0, 58); band(h - 70, 58);
      // 菱格回紋
      c.strokeStyle = p[0]; c.lineWidth = 4;
      for (let x = 30; x < w; x += 82) {
        for (let y = 96; y < h - 90; y += 82) {
          c.beginPath(); c.moveTo(x, y - 20); c.lineTo(x + 20, y); c.lineTo(x, y + 20); c.lineTo(x - 20, y); c.closePath(); c.stroke();
          c.fillStyle = p[1]; c.globalAlpha = .5;
          c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); c.globalAlpha = 1;
        }
      }
      // 波浪捲草
      c.strokeStyle = p[2]; c.lineWidth = 6; c.globalAlpha = .55;
      for (let y = 120; y < h - 100; y += 110) {
        c.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const yy = y + Math.sin(x / w * TAU * 2 + y) * 16;
          x === 0 ? c.moveTo(x, yy) : c.lineTo(x, yy);
        }
        c.stroke();
      }
      c.globalAlpha = 1;
      if (withFace) drawFaceOnTexture(c, w, h, skin);
    }, withFace ? null : { repeat: [2, 1] });
  }

  // 臉畫在胚體貼圖的正前方（u=0.25），一體成型，不再另貼臉球
  function drawFaceOnTexture(c, w, h, skin) {
    const cx = w * 0.25, cy = 122;
    c.save();
    // 肉粉色臉部，邊緣柔和融入釉面
    const rg = c.createRadialGradient(cx, cy, 10, cx, cy, 88);
    rg.addColorStop(0, skin.face);
    rg.addColorStop(0.72, skin.face);
    rg.addColorStop(0.9, 'rgba(245,197,168,.55)');
    rg.addColorStop(1, 'rgba(245,197,168,0)');
    c.fillStyle = rg;
    c.beginPath(); c.ellipse(cx, cy, 84, 96, 0, 0, TAU); c.fill();
    // 腮紅
    for (const dx of [-40, 40]) {
      const cg = c.createRadialGradient(cx + dx, cy + 32, 3, cx + dx, cy + 32, 30);
      cg.addColorStop(0, 'rgba(224,58,42,.95)');
      cg.addColorStop(.55, 'rgba(224,58,42,.7)');
      cg.addColorStop(1, 'rgba(224,58,42,0)');
      c.fillStyle = cg;
      c.beginPath(); c.arc(cx + dx, cy + 32, 31, 0, TAU); c.fill();
    }
    // 閉眼彎月
    c.strokeStyle = '#fff7e8'; c.lineWidth = 8; c.lineCap = 'round';
    c.shadowColor = 'rgba(90,35,15,.4)'; c.shadowBlur = 5;
    for (const dx of [-38, 38]) {
      c.beginPath(); c.arc(cx + dx, cy - 26, 20, Math.PI * 0.18, Math.PI * 0.82); c.stroke();
    }
    // 微笑
    c.beginPath();
    c.moveTo(cx - 26, cy + 46);
    c.quadraticCurveTo(cx, cy + 71, cx + 26, cy + 46);
    c.lineWidth = 6.5; c.stroke();
    c.beginPath();
    c.moveTo(cx - 27, cy + 46); c.quadraticCurveTo(cx - 31, cy + 38, cx - 23, cy + 33);
    c.moveTo(cx + 27, cy + 46); c.quadraticCurveTo(cx + 31, cy + 38, cx + 23, cy + 33);
    c.lineWidth = 5; c.stroke();
    c.shadowBlur = 0;
    // 眉心小痣
    c.fillStyle = 'rgba(155,65,40,.55)';
    c.beginPath(); c.arc(cx, cy - 68, 3.5, 0, TAU); c.fill();
    c.restore();
  }

  function faceTexture(skin) {
    return MG.canvasTexture(512, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, skin.face); g.addColorStop(1, '#eeb391');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      // 腮紅
      for (const x of [152, 360]) {
        const rg = c.createRadialGradient(x, 158, 4, x, 158, 56);
        rg.addColorStop(0, 'rgba(226,62,44,.92)');
        rg.addColorStop(0.62, 'rgba(226,62,44,.55)');
        rg.addColorStop(1, 'rgba(226,62,44,0)');
        c.fillStyle = rg; c.beginPath(); c.arc(x, 158, 58, 0, TAU); c.fill();
      }
      // 閉眼笑眼（彎月）
      c.strokeStyle = '#fff6e6'; c.lineWidth = 9; c.lineCap = 'round';
      c.shadowColor = 'rgba(80,30,10,.35)'; c.shadowBlur = 4;
      for (const x of [196, 316]) {
        c.beginPath(); c.arc(x, 100, 28, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      }
      // 微笑線（兩端上揚）
      c.beginPath();
      c.moveTo(198, 186); c.quadraticCurveTo(256, 216, 314, 186);
      c.strokeStyle = '#fff8ea'; c.lineWidth = 7; c.stroke();
      c.beginPath(); c.moveTo(196, 186); c.quadraticCurveTo(192, 176, 200, 170);
      c.moveTo(316, 186); c.quadraticCurveTo(320, 176, 312, 170);
      c.lineWidth = 5; c.stroke();
      // 眉心小痣
      c.fillStyle = 'rgba(160,70,40,.5)';
      c.beginPath(); c.arc(256, 72, 3.5, 0, TAU); c.fill();
      c.shadowBlur = 0;
    });
  }

  function medallionTexture(skin, back) {
    return MG.canvasTexture(512, 512, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const cx = 256, cy = 256;
      const p = skin.brocade;
      const gold = skin.trim;
      c.save();
      c.translate(cx, cy);
      // 外圈連珠
      c.strokeStyle = gold; c.lineWidth = 10;
      c.beginPath(); c.arc(0, 0, 224, 0, TAU); c.stroke();
      c.fillStyle = gold;
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * TAU;
        c.beginPath(); c.arc(Math.cos(a) * 238, Math.sin(a) * 238, 6, 0, TAU); c.fill();
      }
      // 火焰蓮瓣
      const petals = back ? 12 : 10;
      for (let i = 0; i < petals; i++) {
        const a = i / petals * TAU - Math.PI / 2;
        c.save(); c.rotate(a);
        const col = [p[0], p[2], '#e7c070', p[1]][i % 4];
        c.fillStyle = col;
        c.strokeStyle = 'rgba(30,12,6,.65)'; c.lineWidth = 4;
        c.beginPath();
        c.moveTo(0, -60);
        c.bezierCurveTo(58, -118, 72, -188, 0, -222);
        c.bezierCurveTo(-72, -188, -58, -118, 0, -60);
        c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,245,215,.5)';
        c.beginPath(); c.ellipse(0, -160, 9, 32, 0, 0, TAU); c.fill();
        c.restore();
      }
      // 內圈
      c.fillStyle = back ? '#8f2048' : '#a62d1e';
      c.beginPath(); c.arc(0, 0, 116, 0, TAU); c.fill();
      c.strokeStyle = gold; c.lineWidth = 9; c.stroke();
      c.fillStyle = p[1];
      c.beginPath(); c.arc(0, 0, 82, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(40,16,8,.45)'; c.lineWidth = 5; c.stroke();
      c.fillStyle = gold;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        c.beginPath(); c.arc(Math.cos(a) * 52, Math.sin(a) * 52, 7, 0, TAU); c.fill();
      }
      c.restore();
    });
  }

  MG.createMoNie = function (skinIndex, opts) {
    opts = opts || {};
    const skin = SKINS[skinIndex % 3];
    const root = new T.Group();
    const body = new T.Group();
    root.add(body);

    // 一體葫蘆/鐘形身體
    const profile = [
      [0.05, 0], [0.6, 0.02], [0.78, 0.1], [0.85, 0.32], [0.82, 0.55],
      [0.78, 0.72], [0.84, 0.92], [0.83, 1.12], [0.68, 1.3], [0.42, 1.43], [0.06, 1.48]
    ].map(p => new T.Vector2(p[0], p[1]));
    const bodyGeo = new T.LatheGeometry(profile, 40);
    bodyGeo.rotateY(-Math.PI / 2);
    const bodyMat = new T.MeshPhysicalMaterial({
      map: brocadeTexture(skin, true), color: 0xffffff, roughness: 0.3, metalness: 0.02,
      clearcoat: 0.85, clearcoatRoughness: 0.16, flatShading: false
    });
    const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
    body.add(bodyMesh);

    // 腰間金帶
    const goldMat = MG.mat(skin.trim, { metal: 0.72, rough: 0.24, flat: false, clearcoat: .5, emissive: 0x3a2405, emissiveIntensity: .35 });
    const band = new T.Mesh(new T.TorusGeometry(0.805, 0.036, 10, 48), goldMat);
    band.rotation.x = Math.PI / 2; band.position.y = 0.7;
    body.add(band);
    const band2 = band.clone(); band2.position.y = 0.135; band2.scale.setScalar(0.92); body.add(band2);

    // 胸前團花 & 背部團花
    const medMat = new T.MeshStandardMaterial({ map: medallionTexture(skin, false), transparent: true, roughness: .42, metalness: .18, side: T.DoubleSide, depthWrite: false });
    const med = new T.Mesh(new T.CircleGeometry(0.5, 48), medMat);
    med.position.set(0, 0.88, 0.805); body.add(med);
    const medBackMat = new T.MeshStandardMaterial({ map: medallionTexture(skin, true), transparent: true, roughness: .45, metalness: .15, side: T.DoubleSide, depthWrite: false });
    const medBack = new T.Mesh(new T.CircleGeometry(0.5, 48), medBackMat);
    medBack.position.set(0, 0.88, -0.805); medBack.rotation.y = Math.PI; body.add(medBack);

    // 短胖手臂，環抱胸前
    const armMat = new T.MeshPhysicalMaterial({ map: brocadeTexture(skin, false), roughness: 0.32, clearcoat: .8, clearcoatRoughness: .2 });
    for (const side of [-1, 1]) {
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(side * 0.66, 0.98, 0.28),
        new T.Vector3(side * 0.74, 0.8, 0.56),
        new T.Vector3(side * 0.5, 0.62, 0.74),
        new T.Vector3(side * 0.24, 0.57, 0.82)
      ]);
      const arm = new T.Mesh(new T.TubeGeometry(curve, 18, 0.115, 10, false), armMat);
      arm.castShadow = true; body.add(arm);
      const cuff = new T.Mesh(new T.TorusGeometry(0.13, 0.026, 8, 24), goldMat);
      cuff.position.set(side * 0.31, 0.585, 0.8);
      cuff.rotation.set(Math.PI / 2, 0, .5);
      body.add(cuff);
      const hand = new T.Mesh(new T.SphereGeometry(0.13, 16, 12), MG.mat(skin.face, { rough: .4, flat: false }));
      hand.position.set(side * 0.2, 0.56, 0.82); body.add(hand);
    }

    // 龍珠（紅珠金環）
    const pearlGroup = new T.Group();
    const pearlMat = new T.MeshPhysicalMaterial({ color: 0xd83227, roughness: 0.16, metalness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, emissive: 0x5c0805, emissiveIntensity: .55 });
    const pearl = new T.Mesh(new T.SphereGeometry(0.255, 28, 20), pearlMat);
    pearl.castShadow = true;
    pearlGroup.add(pearl);
    const ring = new T.Mesh(new T.TorusGeometry(0.285, 0.032, 10, 36), goldMat);
    ring.rotation.x = Math.PI / 2.6;
    pearlGroup.add(ring);
    const gl = MG.glowSprite(skin.glow, 1.4, 0.5);
    pearlGroup.add(gl);
    pearlGroup.position.set(0, 0.58, 0.84);
    body.add(pearlGroup);

    // 小髻
    const bun = new T.Mesh(new T.SphereGeometry(0.135, 20, 16), MG.mat(skin.bun, { rough: .35, metal: .1, flat: false, clearcoat: .6 }));
    bun.position.set(0, 1.555, 0); bun.castShadow = true; body.add(bun);
    const bunRing = new T.Mesh(new T.TorusGeometry(0.095, 0.026, 8, 24), goldMat);
    bunRing.position.set(0, 1.46, 0); bunRing.rotation.x = Math.PI / 2; body.add(bunRing);

    // 短短外八字小腳
    for (const side of [-1, 1]) {
      const leg = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), MG.mat(skin.base, { rough: .4, flat: false }));
      leg.scale.set(1, 0.72, 1.45);
      leg.position.set(side * 0.3, 0.1, 0.22);
      leg.rotation.y = side * 0.32;
      leg.castShadow = true; body.add(leg);
      const toe = new T.Mesh(new T.SphereGeometry(0.1, 12, 10), goldMat);
      toe.scale.set(1, .6, .8); toe.position.set(side * 0.34, 0.08, 0.4); body.add(toe);
    }

    // 刺繡香囊流蘇
    let tassel = null;
    if (skin.key === 'sachet') {
      tassel = new T.Group();
      const tasselMat = MG.mat(0xcf3f67, { rough: .7, flat: true });
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.13;
        const strand = new T.Mesh(new T.CylinderGeometry(0.012, 0.02, 0.36 + (i % 3) * 0.09, 5), tasselMat);
        strand.position.set(Math.sin(a) * 0.1, -0.2, Math.cos(a) * 0.05);
        strand.rotation.z = a;
        tassel.add(strand);
      }
      tassel.position.set(0, 0.42, -0.78);
      body.add(tassel);
    }

    // 腳下光環
    const ringGlow = new T.Mesh(new T.RingGeometry(0.58, 0.72, 48), new T.MeshBasicMaterial({ color: skin.glow, transparent: true, opacity: .32, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
    ringGlow.rotation.x = -Math.PI / 2; ringGlow.position.y = 0.015; root.add(ringGlow);

    let phase = opts.phase || 0;
    const obj = {
      group: root, body, pearl: pearlGroup, actualPearl: pearl, skin: skinIndex, ringGlow,
      update(dt, t, state) {
        state = state || 'idle';
        phase += dt;
        const sway = Math.sin(phase * (state === 'walk' ? 7.2 : 2.1)) * (state === 'walk' ? 0.11 : 0.045);
        body.rotation.z = sway;
        body.rotation.x = state === 'walk' ? -0.06 + Math.sin(phase * 7.2) * 0.03 : Math.sin(phase * 1.7) * 0.015;
        body.position.y = state === 'walk' ? Math.abs(Math.sin(phase * 7.2)) * 0.08 : Math.sin(phase * 1.9) * 0.025;
        pearlGroup.rotation.y += dt * (state === 'walk' ? 2.4 : 0.8);
        pearlGroup.scale.setScalar(1 + Math.sin(phase * 3.1) * 0.035);
        gl.material.opacity = 0.38 + Math.sin(phase * 3.1) * 0.12;
        ringGlow.material.opacity = 0.24 + Math.sin(phase * 2.2) * 0.08;
        ringGlow.rotation.z += dt * 0.35;
      }
    };
    return obj;
  };

  /* ---------------- 選角舞台 ---------------- */
  MG.createMenuStage = function (root) {
    const stage = new T.Group();
    root.add(stage);
    MG.menuStage = stage;

    const floor = new T.Mesh(new T.CylinderGeometry(7.6, 8.2, 0.55, 64, 1, false), MG.mat(0x071a17, { rough: .78, metal: .12, flat: false }));
    floor.position.y = -1.05; floor.receiveShadow = true; stage.add(floor);
    const floorTop = new T.Mesh(new T.CylinderGeometry(7.35, 7.35, 0.1, 64), MG.mat(0x0b2721, { rough: .55, metal: .2, flat: false }));
    floorTop.position.y = -0.76; stage.add(floorTop);
    const goldRing = new T.Mesh(new T.TorusGeometry(7.36, 0.05, 8, 96), MG.mat(0xd9ab55, { metal: .8, rough: .25, flat: false, emissive: 0x2a1a04 }));
    goldRing.rotation.x = Math.PI / 2; goldRing.position.y = -0.72; stage.add(goldRing);
    const halo = MG.glowSprite(0xffc97a, 19, 0.22); halo.position.set(0, -0.5, 0); stage.add(halo);

    // 三種材質的麽乜，如展示品懸浮
    MG.menuDolls = [];
    const xs = [-3.7, 0, 3.7];
    for (let i = 0; i < 3; i++) {
      const stand = new T.Mesh(new T.CylinderGeometry(1.15, 1.28, 0.22, 32), MG.mat(0x13352e, { rough: .5, metal: .25, flat: false }));
      stand.position.set(xs[i], -0.63, i === 1 ? .7 : 0);
      stage.add(stand);
      const standRing = new T.Mesh(new T.TorusGeometry(1.18, .025, 6, 40), MG.mat(0xe0b25f, { metal: .75, rough: .3 }));
      standRing.rotation.x = Math.PI / 2; standRing.position.set(xs[i], -0.5, i === 1 ? .7 : 0);
      stage.add(standRing);
      const gl = MG.glowSprite(i === 0 ? 0x8fc7ff : i === 2 ? 0xff9bb8 : 0xffc06a, 3.4, .16);
      gl.position.set(xs[i], -0.4, i === 1 ? .7 : 0); stage.add(gl);

      const m = MG.createMoNie(i);
      m.group.position.set(xs[i], -0.05 + (i === 1 ? 0.28 : 0), i === 1 ? 0.7 : (i === 0 ? 0.1 : -0.3));
      m.group.scale.setScalar(i === 1 ? 1.9 : 1.68);
      m.group.rotation.y = -0.2 + (i === 0 ? 0.16 : i === 2 ? -0.16 : 0);
      m.baseY = m.group.position.y;
      m.baseRot = m.group.rotation.y;
      stage.add(m.group);
      MG.menuDolls.push(m);
    }
    // 展示光斑
    for (let i = 0; i < 3; i++) {
      const s = MG.glowSprite(i === 0 ? 0x8fc7ff : i === 2 ? 0xff9bb8 : 0xffc06a, 6, 0.18);
      s.position.set(xs[i], 1.6, -1.6); stage.add(s);
    }
    // 浮塵
    const N = 80, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = MG.rand(-7, 7); pos[i * 3 + 1] = MG.rand(-0.5, 6); pos[i * 3 + 2] = MG.rand(-5, 5);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    MG.menuDust = new T.Points(g, new T.PointsMaterial({ color: 0xffdca0, size: 0.08, transparent: true, opacity: .65, depthWrite: false, blending: T.AdditiveBlending }));
    stage.add(MG.menuDust);

    MG.updateMenuStage = function (dt, t) {
      if (!MG.menuGroup.visible) return;
      for (let i = 0; i < MG.menuDolls.length; i++) {
        const d = MG.menuDolls[i];
        d.group.position.y = d.baseY + Math.sin(t * 0.75 + i * 1.7) * 0.16;
        d.group.rotation.y = d.baseRot + Math.sin(t * 0.24 + i) * 0.22 + t * 0.035;
        d.update(dt, t, 'idle');
      }
      if (MG.menuDust) MG.menuDust.rotation.y += dt * 0.03;
      goldRing.rotation.z += dt * 0.02;
    };

    MG.layoutMenuStage = function () {
      const portrait = MG.isPortrait();
      if (portrait) {
        MG.menuGroup.position.set(0, 3.6, 0);
        MG.menuGroup.scale.setScalar(0.82);
        MG.menuStagePos = new T.Vector3(0, 4.8, 0);
      } else {
        MG.menuGroup.position.set(6.9, 3.0, 0);
        MG.menuGroup.scale.setScalar(1);
        MG.menuStagePos = new T.Vector3(6.9, 4.3, 0);
      }
    };
    MG.layoutMenuStage();
    MG.fixMaterialColors(stage);
  };

  /* ---------------- 妖王 ---------------- */
  const dark = (c) => MG.mat(c, { rough: .62, flat: true });
  const glowEye = (parent, x, y, z, color, size) => {
    const m = new T.Mesh(new T.SphereGeometry(size || 0.08, 12, 10), new T.MeshBasicMaterial({ color: color }));
    m.position.set(x, y, z); parent.add(m);
    const s = MG.glowSprite(color, (size || .08) * 9, .7); s.position.set(x, y, z + 0.03); parent.add(s);
    return m;
  };
  const cone = (r, h, seg) => new T.ConeGeometry(r, h, seg || 6);

  MG.createMonster = function (level) {
    const type = level.boss.type;
    const glow = level.theme.glow;
    const g = new T.Group();
    const parts = [];
    const root = new T.Group(); g.add(root);
    const addPart = (o) => { parts.push(o); return o; };
    const eyeColor = 0xff4b32;
    let h = 3;

    if (type === 'baboon') {
      h = 3.3;
      const fur = 0x261f31, fur2 = 0x3b3048, skin = 0x6b4450;
      const body = MG.addMesh(root, new T.SphereGeometry(0.9, 16, 12), dark(fur), 0, 1.55, 0, 1, 1.18, .9);
      MG.addMesh(root, new T.SphereGeometry(0.52, 12, 10), dark(skin), 0, 1.55, .55, 1, .9, .45);
      const head = MG.addMesh(root, new T.SphereGeometry(0.66, 16, 12), dark(fur2), 0, 2.55, .15);
      MG.addMesh(root, new T.SphereGeometry(0.36, 14, 10), dark(skin), 0, 2.42, .66, 1, .82, .8);
      MG.addMesh(root, new T.BoxGeometry(.68, .1, .16), dark(0x120e18), 0, 2.7, .58);
      for (const s of [-1, 1]) {
        eyeColor;
        const e = new T.Mesh(new T.SphereGeometry(.085, 12, 10), new T.MeshBasicMaterial({ color: 0xff4b32 }));
        e.position.set(s * .22, 2.63, .62); root.add(e);
        const gs = MG.glowSprite(0xff4b32, 1.1, .7); gs.position.copy(e.position); root.add(gs);
        const fang = MG.addMesh(root, cone(.07, .34, 5), MG.mat(0xfff0d8, { flat: true }), s * .18, 2.28, .83, 1, 1, 1, Math.PI);
        MG.addMesh(root, cone(.24, .5, 5), dark(fur2), s * .58, 2.62, .1, 1, 1, 1, 0, 0, s * 1.2);
        const arm = MG.addMesh(root, new T.CylinderGeometry(.16, .22, 1.5, 7), dark(fur), s * .85, 1.4, .05, 1, 1, 1, 0, 0, s * .18);
        MG.addMesh(root, new T.SphereGeometry(.26, 10, 8), dark(skin), s * 1.02, .68, .1);
        addPart({ o: arm, type: 'swingZ', amp: .12, sp: 1.5, ph: s });
      }
      for (let i = 0; i < 13; i++) {
        const a = i / 13 * TAU;
        const sp = MG.addMesh(root, cone(.13, .5, 5), dark(0x1b1626), Math.cos(a) * .64, 2.62 + Math.sin(a) * .08, .15 + Math.sin(a) * .55, 1, 1, 1);
        sp.rotation.set(Math.PI / 2 + Math.sin(a) * .3, 0, -a);
      }
      addPart({ o: head, type: 'bob', amp: .04, sp: 1.2 });
      addPart({ o: body, type: 'breathe', amp: .025, sp: 1.4 });
      MG.addMesh(root, new T.SphereGeometry(.3, 10, 8), dark(fur), -.35, .28, -.1);
      MG.addMesh(root, new T.SphereGeometry(.3, 10, 8), dark(fur), .35, .28, -.1);
    } else if (type === 'whale') {
      h = 3.1;
      const body = MG.addMesh(root, new T.SphereGeometry(1, 24, 18), MG.mat(0x11263f, { rough: .35, metal: .1, flat: false }), 0, 1.75, 0, 1.5, 1.05, 2.15);
      MG.addMesh(root, new T.SphereGeometry(.9, 20, 14), MG.mat(0x2d4f6e, { rough: .4, flat: false }), 0, 1.35, .85, 1.25, .75, 1.1);
      for (const s of [-1, 1]) {
        const fin = MG.addMesh(root, new T.SphereGeometry(.55, 12, 8), MG.mat(0x1b3a5d, { flat: true }), s * 1.55, 1.7, .1, 1.2, .22, .75, 0, 0, s * .3);
        addPart({ o: fin, type: 'swingZ', amp: .16, sp: 1.1, ph: s });
        const eye = new T.Mesh(new T.SphereGeometry(.09, 10, 8), new T.MeshBasicMaterial({ color: 0x9fe8ff }));
        eye.position.set(s * 1.16, 2, 1.15); root.add(eye);
      }
      const tail = new T.Group(); tail.position.set(0, 1.9, -2);
      for (const s of [-1, 1]) MG.addMesh(tail, new T.ConeGeometry(.5, 1.4, 4), MG.mat(0x1b3a5d, { flat: true }), s * .35, 0, -.4, 1, 1, 1, Math.PI / 2, 0, s * .35);
      root.add(tail); addPart({ o: tail, type: 'swingY', amp: .2, sp: 1.3 });
      const spout = new T.Group(); spout.position.set(0, 2.85, .1);
      for (let i = 0; i < 6; i++) {
        const s = MG.glowSprite(0x9fe8ff, .7, .5); s.position.set(MG.rand(-.15, .15), i * .25, MG.rand(-.1, .1)); spout.add(s);
      }
      root.add(spout); addPart({ o: spout, type: 'rise', amp: 1.2, sp: 1.1 });
      for (let i = 0; i < 5; i++) MG.addMesh(root, cone(.05, .18, 4), MG.mat(0xfff2d8, { flat: true }), -0.5 + i * .25, 1.75, 1.86, 1, 1, 1, Math.PI);
      addPart({ o: body, type: 'breathe', amp: .02, sp: .9 });
    } else if (type === 'spikyFish') {
      h = 2.9;
      const body = MG.addMesh(root, new T.SphereGeometry(.95, 20, 16), MG.mat(0x1d6c60, { rough: .35, metal: .15, flat: false }), 0, 1.7, 0, 1, 1.12, 1.8);
      MG.addMesh(root, new T.SphereGeometry(.75, 16, 12), MG.mat(0x2b8a78, { transparent: true, opacity: .8, flat: false }), 0, 1.55, 1.0, .9, .8, .8);
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU, yy = 0.9 + (i % 5) * .38;
        const sp = MG.addMesh(root, cone(.12, .7, 4), MG.mat(i % 3 === 0 ? 0x9a6bd6 : 0x2e9c88, { flat: true, metal: .2, rough: .35 }), Math.cos(a) * .92, yy, Math.sin(a) * 1.05, 1, 1, 1);
        sp.rotation.z = -a + Math.PI / 2; sp.rotation.x = Math.PI / 2;
      }
      for (const s of [-1, 1]) {
        const e = new T.Mesh(new T.SphereGeometry(.14, 12, 10), new T.MeshBasicMaterial({ color: 0xfff1b0 }));
        e.position.set(s * .32, 2.05, 1.6); root.add(e);
        const p = new T.Mesh(new T.SphereGeometry(.06, 8, 8), new T.MeshBasicMaterial({ color: 0x1a0a0a })); p.position.set(s * .32, 2.05, 1.72); root.add(p);
        const fin = MG.addMesh(root, new T.SphereGeometry(.4, 10, 8), MG.mat(0x2e9c88, { flat: true }), s * 1.05, 1.4, .1, 1, .25, .6, 0, 0, s * .4);
        addPart({ o: fin, type: 'swingZ', amp: .2, sp: 1.6, ph: s });
      }
      const tail = new T.Group(); tail.position.set(0, 1.7, -1.75); root.add(tail);
      for (const s of [-1, 1]) MG.addMesh(tail, new T.ConeGeometry(.45, 1.1, 4), MG.mat(0x9a6bd6, { flat: true }), s * .4, 0, -.3, 1, 1, 1, Math.PI / 2, 0, s * .4);
      addPart({ o: tail, type: 'swingY', amp: .25, sp: 1.6 });
      for (let i = 0; i < 7; i++) MG.addMesh(root, cone(.05, .2, 4), MG.mat(0xfff1d0, { flat: true }), -.42 + i * .14, 1.28, 1.62, 1, 1, 1, Math.PI);
    } else if (type === 'gorilla') {
      h = 3.5;
      const fur = 0x2a2420, fur2 = 0x3e352c;
      const body = MG.addMesh(root, new T.SphereGeometry(1.05, 16, 14), dark(fur), 0, 1.75, 0, 1.15, 1.1, .9);
      MG.addMesh(root, new T.SphereGeometry(.85, 14, 12), dark(0x55493c), 0, 1.8, .5, 1, .95, .5);
      MG.addMesh(root, new T.BoxGeometry(1.3, .18, .5), dark(0x191512), 0, 2.05, .62);
      const head = MG.addMesh(root, new T.SphereGeometry(.55, 14, 12), dark(fur2), 0, 2.85, .1, 1, .95, .9);
      MG.addMesh(root, new T.SphereGeometry(.36, 12, 10), dark(0x2b211d), 0, 2.65, .55, 1.15, .75, .8);
      for (const s of [-1, 1]) {
        glowEye(root, s * .2, 2.92, .48, 0xff5638, .075);
        MG.addMesh(root, cone(.08, .3, 5), MG.mat(0xffedcf, { flat: true }), s * .17, 2.5, .76, 1, 1, 1, Math.PI);
        const arm = MG.addMesh(root, new T.CylinderGeometry(.25, .34, 1.9, 8), dark(fur), s * 1.08, 1.25, .08, 1, 1, 1, 0, 0, s * .15);
        MG.addMesh(root, new T.SphereGeometry(.38, 10, 8), dark(fur2), s * 1.3, .3, .2);
        addPart({ o: arm, type: 'beat', amp: .35, sp: 2.2, ph: s });
      }
      addPart({ o: body, type: 'breathe', amp: .04, sp: 1.2 });
      addPart({ o: head, type: 'bob', amp: .05, sp: 1.5 });
      MG.addMesh(root, new T.SphereGeometry(.4, 10, 8), dark(fur), -.5, .25, -.15);
      MG.addMesh(root, new T.SphereGeometry(.4, 10, 8), dark(fur), .5, .25, -.15);
    } else if (type === 'duck') {
      h = 3.0;
      const body = MG.addMesh(root, new T.SphereGeometry(1, 20, 16), MG.mat(0xe7b83d, { rough: .4, flat: false }), 0, 1.45, 0, 1.1, 1.15, 1.25);
      MG.addMesh(root, new T.SphereGeometry(.55, 18, 12), MG.mat(0xf2cf62, { rough: .4, flat: false }), 0, 1.3, .85, 1, .8, .9);
      const head = MG.addMesh(root, new T.SphereGeometry(.62, 18, 14), MG.mat(0xf0c646, { rough: .38, flat: false }), 0, 2.5, .2);
      const bill = MG.addMesh(root, new T.SphereGeometry(.34, 14, 10), MG.mat(0xe27422, { rough: .45, flat: false }), 0, 2.42, .78, 1.15, .48, 1.15);
      for (const s of [-1, 1]) {
        glowEye(root, s * .23, 2.65, .7, 0x20140a, .07);
        MG.addMesh(root, new T.BoxGeometry(.28, .07, .08), MG.mat(0x3a2407, { flat: true }), s * .24, 2.78, .7, 1, 1, 1, 0, 0, s * .36);
        const wing = MG.addMesh(root, new T.SphereGeometry(.5, 12, 8), MG.mat(0xdca832, { flat: true }), s * 1.0, 1.55, .1, .35, .9, .8, 0, 0, s * .2);
        addPart({ o: wing, type: 'swingZ', amp: .24, sp: 3, ph: s });
        const leg = MG.addMesh(root, new T.CylinderGeometry(.08, .1, .5, 6), MG.mat(0xe27422, { flat: true }), s * .4, .3, .2);
        addPart({ o: leg, type: 'swingX', amp: .12, sp: 2.4, ph: s });
      }
      const cap = MG.addMesh(root, new T.ConeGeometry(.5, .45, 8), MG.mat(0x2c6b55, { flat: true }), 0, 3.0, .1);
      addPart({ o: head, type: 'tilt', amp: .08, sp: 1.6 });
      addPart({ o: body, type: 'breathe', amp: .03, sp: 1.5 });
      MG.addMesh(root, new T.SphereGeometry(.7, 10, 8), MG.mat(0xe7b83d, { flat: true }), 0, .35, -.2, 1, .35, 1);
    } else if (type === 'carp') {
      h = 2.9;
      const body = MG.addMesh(root, new T.SphereGeometry(.95, 20, 16), MG.mat(0xd86a25, { rough: .35, metal: .15, flat: false }), 0, 1.8, 0, 1, 1.1, 1.85);
      MG.addMesh(root, new T.SphereGeometry(.8, 16, 12), MG.mat(0xf0b05a, { rough: .4, flat: false }), 0, 1.6, .85, .95, .85, .9);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU;
        const sc = MG.addMesh(root, new T.CircleGeometry(.18, 8), MG.mat(0xf7d18a, { flat: true, side: T.DoubleSide }), Math.cos(a) * .78, 1.3 + Math.sin(a) * .5, 1.05, 1, 1, 1);
        sc.rotation.z = a;
      }
      for (const s of [-1, 1]) {
        const e = new T.Mesh(new T.SphereGeometry(.12, 12, 10), new T.MeshBasicMaterial({ color: 0xfff2c0 })); e.position.set(s * .34, 2.05, 1.4); root.add(e);
        const p = new T.Mesh(new T.SphereGeometry(.055, 8, 8), new T.MeshBasicMaterial({ color: 0x180a05 })); p.position.set(s * .34, 2.05, 1.51); root.add(p);
        const fin = MG.addMesh(root, new T.SphereGeometry(.42, 10, 8), MG.mat(0xf0a64c, { flat: true }), s * 1.03, 1.5, -.1, .9, .28, .65, 0, 0, s * .35);
        addPart({ o: fin, type: 'swingZ', amp: .18, sp: 1.5, ph: s });
        // 長鬚
        const curve = new T.CatmullRomCurve3([
          new T.Vector3(s * .3, 1.85, 1.36), new T.Vector3(s * .6, 1.5, 1.6), new T.Vector3(s * .85, 1.0, 1.7)
        ]);
        MG.addMesh(root, new T.TubeGeometry(curve, 12, .025, 6), MG.mat(0xffe0a0, { flat: true }), 0, 0, 0);
      }
      const tail = new T.Group(); tail.position.set(0, 1.85, -1.7); root.add(tail);
      for (const s of [-1, 1]) MG.addMesh(tail, new T.ConeGeometry(.55, 1.3, 4), MG.mat(0xe58a32, { flat: true }), s * .42, 0, -.35, 1, 1, 1, Math.PI / 2, 0, s * .45);
      addPart({ o: tail, type: 'swingY', amp: .28, sp: 1.7 });
      for (let i = 0; i < 6; i++) MG.addMesh(root, cone(.045, .16, 4), MG.mat(0xfff0c8, { flat: true }), -.34 + i * .14, 1.5, 1.72, 1, 1, 1, Math.PI);
    } else if (type === 'horse') {
      h = 3.5;
      const body = MG.addMesh(root, new T.SphereGeometry(.9, 18, 14), MG.mat(0x6d3b22, { rough: .5, flat: true }), 0, 1.75, 0, 1.2, 1, 1.75);
      const neck = MG.addMesh(root, new T.CylinderGeometry(.3, .48, 1.5, 8), MG.mat(0x7a4327, { flat: true }), 0, 2.55, .78, 1, 1, 1, .45);
      const head = MG.addMesh(root, new T.SphereGeometry(.38, 14, 12), MG.mat(0x7a4327, { flat: true }), 0, 3.05, 1.35, .85, .8, 1.45, .15);
      MG.addMesh(root, new T.SphereGeometry(.28, 12, 10), MG.mat(0x3b2013, { flat: true }), 0, 2.95, 1.94, .8, .6, .9);
      for (const s of [-1, 1]) {
        glowEye(root, s * .22, 3.2, 1.68, 0xff5a32, .07);
        const ear = MG.addMesh(root, cone(.1, .4, 4), MG.mat(0x5c301a, { flat: true }), s * .22, 3.42, 1.2, 1, 1, 1, 0, 0, s * .3);
        for (let l = 0; l < 2; l++) {
          const leg = MG.addMesh(root, new T.CylinderGeometry(.11, .13, 1.45, 6), MG.mat(0x5d321c, { flat: true }), s * .55, .75, l === 0 ? .7 : -.7);
          MG.addMesh(root, new T.CylinderGeometry(.16, .18, .18, 6), MG.mat(0x24130a, { flat: true }), s * .55, .08, l === 0 ? .7 : -.7);
          addPart({ o: leg, type: 'swingX', amp: .22, sp: 2.6, ph: s + l });
        }
      }
      for (let i = 0; i < 7; i++) MG.addMesh(root, cone(.1, .5, 4), MG.mat(0x2a160c, { flat: true }), 0, 2.6 + i * .09, .48 - i * .03, 1, 1, 1, -.5);
      const tail = new T.Group(); tail.position.set(0, 2.1, -1.55); root.add(tail);
      MG.addMesh(tail, new T.ConeGeometry(.28, 1.5, 6), MG.mat(0x2a160c, { flat: true }), 0, -.5, -.2, 1, 1, 1, Math.PI / 2 + .4);
      addPart({ o: tail, type: 'swingZ', amp: .3, sp: 1.6 });
      addPart({ o: head, type: 'bob', amp: .06, sp: 1.5 });
      addPart({ o: body, type: 'breathe', amp: .03, sp: 1.2 });
    } else if (type === 'eagle') {
      h = 3.2;
      const body = MG.addMesh(root, new T.SphereGeometry(.85, 18, 14), MG.mat(0x4a3020, { rough: .55, flat: true }), 0, 2.0, 0, 1, 1.15, 1.1);
      const head = MG.addMesh(root, new T.SphereGeometry(.5, 16, 12), MG.mat(0xe8e4d5, { flat: false, rough: .5 }), 0, 2.9, .35);
      const beak = MG.addMesh(root, new T.ConeGeometry(.16, .5, 5), MG.mat(0xe0a12e, { flat: true, metal: .3, rough: .35 }), 0, 2.82, .85, 1, 1, 1, Math.PI / 2);
      for (const s of [-1, 1]) {
        glowEye(root, s * .2, 3.02, .65, 0xffb52e, .07);
        const wing = new T.Group(); wing.position.set(s * .7, 2.25, 0);
        const shape = new T.Shape();
        shape.moveTo(0, 0); shape.quadraticCurveTo(s * 1.6, .5, s * 2.2, -.25); shape.quadraticCurveTo(s * 1.4, -.8, 0, -.45); shape.closePath();
        const wm = new T.Mesh(new T.ShapeGeometry(shape), MG.mat(0x5a3a24, { flat: true, side: T.DoubleSide }));
        wm.castShadow = true; wing.add(wm);
        for (let i = 0; i < 4; i++) {
          const f = MG.addMesh(wing, new T.ConeGeometry(.1, .55, 4), MG.mat(0x3a2517, { flat: true }), s * (0.5 + i * .38), -.45 - i * .02, 0, 1, 1, 1, 0, 0, s * Math.PI / 2);
        }
        root.add(wing);
        addPart({ o: wing, type: 'wing', amp: .35, sp: 2.2, ph: s, side: s });
        const leg = MG.addMesh(root, new T.CylinderGeometry(.07, .09, .7, 5), MG.mat(0xc99a37, { flat: true }), s * .38, .7, .2);
        for (let t = 0; t < 3; t++) MG.addMesh(root, cone(.06, .24, 4), MG.mat(0x3a250f, { flat: true }), s * (.38 + (t - 1) * .12), .28, .35, 1, 1, 1, .5);
      }
      addPart({ o: head, type: 'bob', amp: .04, sp: 1.7 });
      addPart({ o: body, type: 'breathe', amp: .02, sp: 1.1 });
    } else if (type === 'crab') {
      h = 2.8;
      const shell = MG.addMesh(root, new T.SphereGeometry(1.4, 20, 12), MG.mat(0xb83226, { rough: .35, metal: .2, flat: true }), 0, 1.55, 0, 1.25, .72, 1.05);
      MG.addMesh(root, new T.SphereGeometry(1.15, 16, 10), MG.mat(0xd14a35, { rough: .4, flat: true }), 0, 1.28, .12, 1.1, .42, .9);
      for (const s of [-1, 1]) {
        const stalk = MG.addMesh(root, new T.CylinderGeometry(.055, .07, .5, 6), MG.mat(0x8c241c, { flat: true }), s * .32, 2.05, .7, 1, 1, 1, .2, 0, s * .1);
        const eye = new T.Mesh(new T.SphereGeometry(.11, 10, 8), new T.MeshBasicMaterial({ color: 0xffe07a })); eye.position.set(s * .36, 2.3, .78); root.add(eye);
        const pupil = new T.Mesh(new T.SphereGeometry(.05, 8, 8), new T.MeshBasicMaterial({ color: 0x140707 })); pupil.position.set(s * .36, 2.3, .88); root.add(pupil);
        // 大鉗
        const arm = MG.addMesh(root, new T.CylinderGeometry(.12, .18, .9, 6), MG.mat(0xa92b20, { flat: true }), s * 1.35, 1.45, .35, 1, 1, 1, 0, 0, s * .8);
        const claw = new T.Group(); claw.position.set(s * 1.85, 1.05, .5); root.add(claw);
        MG.addMesh(claw, new T.SphereGeometry(.38, 12, 10), MG.mat(0xc93a28, { rough: .35, flat: true }), 0, 0, 0, 1.15, .8, 1);
        const upper = MG.addMesh(claw, new T.ConeGeometry(.2, .75, 5), MG.mat(0xe45a3d, { flat: true }), s * .32, .2, .25, 1, 1, 1, Math.PI / 2, 0, -s * .4);
        addPart({ o: claw, type: 'swingZ', amp: .28, sp: 2.4, ph: s });
        // 蟹腳
        for (let l = 0; l < 3; l++) {
          const leg = MG.addMesh(root, new T.CylinderGeometry(.07, .09, .9, 5), MG.mat(0x93251c, { flat: true }), s * (1.2 + l * .1), .55, -.4 + l * .35, 1, 1, 1, 0, 0, s * 1.0);
          addPart({ o: leg, type: 'swingZ', amp: .12, sp: 2, ph: s + l });
        }
      }
      addPart({ o: shell, type: 'breathe', amp: .03, sp: 1.2 });
    } else if (type === 'shrimp') {
      h = 3.1;
      const segs = [];
      const base = new T.Group(); root.add(base);
      for (let i = 0; i < 5; i++) {
        const s = MG.addMesh(base, new T.SphereGeometry(.55 - i * .055, 14, 10), MG.mat(i % 2 ? 0xd45a55 : 0xe57a68, { rough: .35, metal: .15, flat: false }), 0, 1.4 + i * .32, -i * .35, 1, .75, 1.05);
        segs.push(s);
      }
      for (let i = 0; i < 4; i++) MG.addMesh(base, new T.ConeGeometry(.22, .4, 4), MG.mat(0xffb49a, { flat: true }), 0, 1.4 + i * .32, .48 - i * .35, 1, 1, 1, Math.PI / 2);
      const head = MG.addMesh(base, new T.SphereGeometry(.5, 16, 12), MG.mat(0xc94a44, { rough: .35, flat: false }), 0, 3.0, .6, 1, .9, 1.15);
      for (const s of [-1, 1]) {
        glowEye(root, s * .2, 3.35, 1.0, 0x2a0b08, .09);
        const whisker = new T.CatmullRomCurve3([
          new T.Vector3(s * .25, 3.1, .9), new T.Vector3(s * 1.1, 3.7, 1.4), new T.Vector3(s * 1.9, 4.6, 1.2)
        ]);
        MG.addMesh(base, new T.TubeGeometry(whisker, 20, .022, 5), MG.mat(0xffd2a4, { flat: true }), 0, 0, 0);
        const claw = MG.addMesh(base, new T.CylinderGeometry(.12, .16, .8, 6), MG.mat(0xd9584e, { flat: true }), s * .7, 2.1, .85, 1, 1, 1, 0, 0, s * .7);
        addPart({ o: claw, type: 'swingZ', amp: .2, sp: 2, ph: s });
        const swim = MG.addMesh(base, new T.SphereGeometry(.28, 8, 6), MG.mat(0xffb0a0, { flat: true }), s * .55, 1.4, -.2, .7, .25, .5);
        addPart({ o: swim, type: 'swingZ', amp: .2, sp: 2.5, ph: s });
      }
      const tail = new T.Group(); tail.position.set(0, 1.2, -1.85); base.add(tail);
      for (let i = 0; i < 3; i++) MG.addMesh(tail, new T.ConeGeometry(.3, .85, 4), MG.mat(i % 2 ? 0xe57a68 : 0xffb49a, { flat: true }), (i - 1) * .3, 0, -.35, 1, 1, 1, Math.PI / 2, 0, (i - 1) * .45);
      addPart({ o: tail, type: 'swingY', amp: .25, sp: 1.8 });
      segs.forEach((s, i) => addPart({ o: s, type: 'bob', amp: .03, sp: 1.5, ph: i * .5 }));
      addPart({ o: head, type: 'bob', amp: .05, sp: 1.7 });
    } else if (type === 'bat') {
      h = 3.1;
      const body = MG.addMesh(root, new T.SphereGeometry(.72, 16, 12), MG.mat(0x1e1930, { rough: .45, flat: true }), 0, 2.0, 0, 1, 1.3, .9);
      const head = MG.addMesh(root, new T.SphereGeometry(.48, 14, 12), MG.mat(0x2a2340, { flat: true }), 0, 2.95, .2);
      for (const s of [-1, 1]) {
        glowEye(root, s * .18, 3.0, .6, 0xc08bff, .08);
        MG.addMesh(root, cone(.16, .55, 4), MG.mat(0x2a2340, { flat: true }), s * .32, 3.5, .1, 1, 1, 1, 0, 0, s * .25);
        MG.addMesh(root, cone(.055, .2, 4), MG.mat(0xfff2dc, { flat: true }), s * .12, 2.72, .62, 1, 1, 1, Math.PI);
        const wing = new T.Group(); wing.position.set(s * .5, 2.25, 0); root.add(wing);
        const sh = new T.Shape();
        sh.moveTo(0, 0); sh.quadraticCurveTo(s * 1.7, 1.1, s * 2.7, .2); sh.quadraticCurveTo(s * 1.7, -.4, s * 1.6, -.9); sh.quadraticCurveTo(s * 1.2, -.3, s * .8, -1.0); sh.quadraticCurveTo(s * .45, -.3, 0, -.55); sh.closePath();
        const mem = new T.Mesh(new T.ShapeGeometry(sh), MG.mat(0x3a2b5c, { flat: true, side: T.DoubleSide, transparent: true, opacity: .94 }));
        mem.castShadow = true; wing.add(mem);
        addPart({ o: wing, type: 'wing', amp: .4, sp: 3.2, ph: s, side: s });
      }
      const ear = null;
      addPart({ o: head, type: 'tilt', amp: .1, sp: 1.4 });
      addPart({ o: body, type: 'breathe', amp: .03, sp: 1.6 });
    } else if (type === 'monkey') {
      h = 3.2;
      const body = MG.addMesh(root, new T.SphereGeometry(.8, 16, 12), MG.mat(0x6b4a2f, { rough: .55, flat: true }), 0, 1.7, 0, 1, 1.15, .9);
      const head = MG.addMesh(root, new T.SphereGeometry(.55, 16, 12), MG.mat(0x7c5838, { flat: true }), 0, 2.7, .1);
      MG.addMesh(root, new T.SphereGeometry(.38, 14, 10), MG.mat(0xe8c19a, { flat: true }), 0, 2.62, .5, 1.1, .9, .5);
      for (const s of [-1, 1]) {
        glowEye(root, s * .18, 2.8, .62, 0x2a1408, .063);
        MG.addMesh(root, new T.SphereGeometry(.17, 10, 8), MG.mat(0x6b4a2f, { flat: true }), s * .55, 2.72, .05, .5, 1, .35);
        const earIn = new T.Mesh(new T.SphereGeometry(.09, 8, 8), MG.mat(0xd9a97c, { flat: true })); earIn.position.set(s * .57, 2.72, .06); earIn.scale.set(.5, 1, .3); root.add(earIn);
        const arm = MG.addMesh(root, new T.CylinderGeometry(.12, .15, 1.3, 7), MG.mat(0x5d3f27, { flat: true }), s * .82, 1.55, .1, 1, 1, 1, 0, 0, s * .2);
        addPart({ o: arm, type: 'swingZ', amp: .2, sp: 1.8, ph: s });
        const leg = MG.addMesh(root, new T.CylinderGeometry(.13, .16, .9, 6), MG.mat(0x5d3f27, { flat: true }), s * .4, .55, .1, 1, 1, 1, 0, 0, s * .18);
      }
      const tailCurve = new T.CatmullRomCurve3([
        new T.Vector3(0, 1.4, -.7), new T.Vector3(.9, 1.5, -1.2), new T.Vector3(1.4, 2.3, -.9), new T.Vector3(1.1, 3.0, -.4)
      ]);
      const tail = MG.addMesh(root, new T.TubeGeometry(tailCurve, 24, .09, 6), MG.mat(0x5d3f27, { flat: true }), 0, 0, 0);
      addPart({ o: head, type: 'tilt', amp: .09, sp: 1.5 });
      addPart({ o: body, type: 'breathe', amp: .03, sp: 1.3 });
    } else if (type === 'fox') {
      h = 3.1;
      const body = MG.addMesh(root, new T.SphereGeometry(.8, 18, 14), MG.mat(0xd06a26, { rough: .5, flat: true }), 0, 1.6, 0, 1, 1.15, 1.35);
      MG.addMesh(root, new T.SphereGeometry(.62, 14, 12), MG.mat(0xf2dcc0, { flat: true }), 0, 1.5, .57, 1, .95, .45);
      const head = MG.addMesh(root, new T.SphereGeometry(.55, 16, 12), MG.mat(0xe07628, { flat: true }), 0, 2.62, .4, 1, .9, 1.05);
      MG.addMesh(root, new T.ConeGeometry(.27, .7, 5), MG.mat(0xf0b079, { flat: true }), 0, 2.48, .93, 1, 1, 1, Math.PI / 2);
      MG.addMesh(root, new T.SphereGeometry(.1, 8, 8), MG.mat(0x2a1308, { flat: true }), 0, 2.5, 1.3);
      for (const s of [-1, 1]) {
        glowEye(root, s * .23, 2.78, .75, 0xffb53d, .065);
        MG.addMesh(root, cone(.2, .62, 4), MG.mat(0xd06a26, { flat: true }), s * .28, 3.16, .28, 1, 1, 1, 0, 0, s * .22);
        MG.addMesh(root, cone(.1, .34, 4), MG.mat(0x3b1a0a, { flat: true }), s * .28, 3.24, .32, 1, 1, 1, 0, 0, s * .22);
        const arm = MG.addMesh(root, new T.CylinderGeometry(.1, .13, .8, 6), MG.mat(0xb45620, { flat: true }), s * .68, 1.25, .55, 1, 1, 1, 0, 0, s * .5);
      }
      const tail = new T.Group(); tail.position.set(0, 1.5, -1.3); root.add(tail);
      MG.addMesh(tail, new T.SphereGeometry(.5, 12, 10), MG.mat(0xd06a26, { flat: true }), 0, .3, -.2, .7, .8, 1.6);
      MG.addMesh(tail, new T.SphereGeometry(.32, 10, 8), MG.mat(0xf4ead4, { flat: true }), 0, 1.0, -.55, .6, .7, .9);
      addPart({ o: tail, type: 'swingZ', amp: .25, sp: 1.5 });
      addPart({ o: head, type: 'tilt', amp: .06, sp: 1.3 });
      addPart({ o: body, type: 'breathe', amp: .025, sp: 1.2 });
    } else if (type === 'turtle') {
      h = 2.7;
      const shellMat = MG.mat(0x2b5a3c, { rough: .45, metal: .12, flat: true });
      const shell = MG.addMesh(root, new T.SphereGeometry(1.25, 20, 14), shellMat, 0, 1.25, -.1, 1.15, .8, 1.2);
      const belly = MG.addMesh(root, new T.SphereGeometry(1.1, 18, 12), MG.mat(0xd8c58a, { flat: true }), 0, 1.02, .1, 1.05, .35, 1.05);
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU;
        const sc = MG.addMesh(root, new T.CircleGeometry(.3, 6), MG.mat(0x477a4e, { flat: true, side: T.DoubleSide }), Math.cos(a) * .72, 1.72, Math.sin(a) * .8, 1, 1, 1, -Math.PI / 2 + .3);
      }
      for (const s of [-1, 1]) {
        const flip = MG.addMesh(root, new T.SphereGeometry(.45, 10, 8), MG.mat(0x386b46, { flat: true }), s * 1.2, .55, .35, 1.2, .28, .65, 0, 0, s * .2);
        addPart({ o: flip, type: 'swingZ', amp: .15, sp: 1.2, ph: s });
      }
      const headG = new T.Group(); headG.position.set(0, 1.35, 1.15); root.add(headG);
      MG.addMesh(headG, new T.CylinderGeometry(.2, .3, .75, 8), MG.mat(0x4f7a4a, { flat: true }), 0, 0, -.25, 1, 1, 1, Math.PI / 2);
      MG.addMesh(headG, new T.SphereGeometry(.34, 14, 10), MG.mat(0x5d8a52, { flat: true }), 0, .05, .2, 1, .85, 1.15);
      for (const s of [-1, 1]) glowEye(headG, s * .16, .16, .48, 0xffc85a, .06);
      MG.addMesh(headG, new T.BoxGeometry(.34, .04, .1), MG.mat(0x2c4a24, { flat: true }), 0, -.05, .53);
      addPart({ o: headG, type: 'turtleHead', amp: .22, sp: .6 });
      addPart({ o: shell, type: 'breathe', amp: .02, sp: .8 });
      const tail = MG.addMesh(root, new T.ConeGeometry(.16, .5, 5), MG.mat(0x386b46, { flat: true }), 0, .7, -1.35, 1, 1, 1, Math.PI / 2);
      addPart({ o: tail, type: 'swingZ', amp: .15, sp: 1.2 });
    } else if (type === 'dragon') {
      h = 5.2;
      const dragon = new T.Group(); root.add(dragon);
      const segs = [];
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const s = 0.62 * (1 - t * 0.55);
        const seg = MG.addMesh(dragon, new T.SphereGeometry(s, 14, 10), MG.mat(i % 2 ? 0x8d2b1d : 0xb43a22, { rough: .35, metal: .25, flat: true }), 0, 2.4 + Math.sin(t * 2.2) * 1.1, -t * 4.2 + 1.9, 1, 1, 1);
        segs.push({ m: seg, base: seg.position.clone() });
        // 背鰭
        const fin = MG.addMesh(dragon, cone(.18, .55, 4), MG.mat(0xf0b24a, { flat: true, metal: .4, rough: .3 }), 0, 2.4 + Math.sin(t * 2.2) * 1.1 + s, -t * 4.2 + 1.9, 1, 1, 1);
      }
      const head = new T.Group(); head.position.set(0, 2.85, 2.5); dragon.add(head);
      MG.addMesh(head, new T.SphereGeometry(.72, 16, 12), MG.mat(0xa93222, { rough: .3, metal: .3, flat: true }), 0, 0, 0, 1.05, .9, 1.25);
      MG.addMesh(head, new T.SphereGeometry(.45, 14, 10), MG.mat(0xe0a648, { flat: true }), 0, -.08, .68, 1, .8, .9);
      for (const s of [-1, 1]) {
        glowEye(head, s * .3, .22, .55, 0xffd34a, .09);
        MG.addMesh(head, new T.ConeGeometry(.13, .8, 5), MG.mat(0xf0c25a, { metal: .5, rough: .3, flat: true }), s * .3, .78, -.1, 1, 1, 1, -.3, 0, s * .25);
        MG.addMesh(head, new T.ConeGeometry(.08, .7, 4), MG.mat(0xf0c25a, { metal: .5, rough: .3, flat: true }), s * .55, .45, -.35, 1, 1, 1, -.5, 0, s * .6);
        const whisk = new T.CatmullRomCurve3([
          new T.Vector3(s * .35, -.05, .75), new T.Vector3(s * 1.1, .15, 1.1), new T.Vector3(s * 1.55, .6, 1.3), new T.Vector3(s * 1.35, 1.0, 1.5)
        ]);
        MG.addMesh(head, new T.TubeGeometry(whisk, 18, .028, 5), MG.mat(0xf7d98f, { flat: true }), 0, 0, 0);
        const claw = MG.addMesh(dragon, new T.CylinderGeometry(.1, .14, 1.0, 6), MG.mat(0xa93222, { flat: true }), s * .72, 1.9, 2.0, 1, 1, 1, .4, 0, s * .5);
        for (let c = 0; c < 3; c++) MG.addMesh(dragon, cone(.05, .25, 4), MG.mat(0xf0c25a, { flat: true }), s * (0.9 + c * .08), 1.45, 2.2 + (c - 1) * .08, 1, 1, 1, .8);
        const leg = MG.addMesh(dragon, new T.CylinderGeometry(.09, .13, .8, 6), MG.mat(0x8d2b1d, { flat: true }), s * .55, 1.0, -1.2, 1, 1, 1, .4, 0, s * .4);
      }
      MG.addMesh(dragon, new T.SphereGeometry(.28, 10, 8), MG.mat(0xfff0c8, { flat: true }), 0, -.02, 1.0, 1.4, .55, .5);
      // 龍尾火焰
      const tailGlow = MG.glowSprite(0xff7a35, 4.5, .5); tailGlow.position.set(0, 2.0, -3.3); dragon.add(tailGlow);
      addPart({ o: head, type: 'tilt', amp: .07, sp: .9 });
      dragon.userData.segs = segs;
      addPart({ o: dragon, type: 'dragon', amp: 1, sp: 1.1, segs: segs });
    }

    // 妖氣底環
    const aura = new T.Mesh(new T.RingGeometry(1.0, 1.35, 48), new T.MeshBasicMaterial({ color: glow, transparent: true, opacity: .28, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
    aura.rotation.x = -Math.PI / 2; aura.position.y = .04; root.add(aura);
    const aura2 = MG.glowSprite(glow, 4.6, .16); aura2.position.y = 1; root.add(aura2);

    const tickBase = [];
    g.userData.tick = function (t, active) {
      for (const p of parts) {
        if (!p.o) continue;
        const o = p.o;
        if (p.type === 'bob') o.position.y = (o.userData.by === undefined ? (o.userData.by = o.position.y) : o.userData.by) + Math.sin(t * p.sp + (p.ph || 0)) * p.amp;
        else if (p.type === 'swingZ') o.rotation.z = (p.baseZ === undefined ? (p.baseZ = o.rotation.z) : p.baseZ) + Math.sin(t * p.sp + (p.ph || 0)) * p.amp;
        else if (p.type === 'swingY') o.rotation.y = Math.sin(t * p.sp + (p.ph || 0)) * p.amp;
        else if (p.type === 'swingX') o.rotation.x = (p.baseX === undefined ? (p.baseX = o.rotation.x) : p.baseX) + Math.sin(t * p.sp + (p.ph || 0)) * p.amp;
        else if (p.type === 'breathe') { const s = 1 + Math.sin(t * p.sp) * p.amp; o.scale.y = o.userData.sy === undefined ? (o.userData.sy = o.scale.y, o.scale.y * s) : o.userData.sy * s; }
        else if (p.type === 'wing') o.rotation.z = p.side * (Math.sin(t * p.sp + (p.ph || 0)) * p.amp - .15);
        else if (p.type === 'tilt') o.rotation.z = Math.sin(t * p.sp) * p.amp;
        else if (p.type === 'beat') o.rotation.x = (p.baseX === undefined ? (p.baseX = o.rotation.x) : p.baseX) + Math.sin(t * p.sp + (p.ph || 0)) * p.amp;
        else if (p.type === 'rise') o.position.y = (o.userData.by === undefined ? (o.userData.by = o.position.y) : o.userData.by) + Math.sin(t * p.sp) * p.amp;
        else if (p.type === 'turtleHead') o.position.z = (o.userData.bz === undefined ? (o.userData.bz = o.position.z) : o.userData.bz) + Math.sin(t * p.sp) * p.amp;
        else if (p.type === 'dragon') {
          p.segs.forEach((s, i) => {
            s.m.position.x = Math.sin(t * 1.5 - i * .5) * .55;
            s.m.position.y = s.base.y + Math.sin(t * 1.1 - i * .4) * .2;
          });
        }
      }
      aura.rotation.z += .006;
      aura2.material.opacity = .1 + Math.sin(t * 1.7) * .04;
      g.position.y = Math.sin(t * 1.05) * .045;
    };

    const nameplate = MG.makeTextSprite(level.monster, { fontSize: 54, color: '#ffd9a8', glow: 'rgba(255,80,40,.9)', height: 0.75 });
    nameplate.position.set(0, h + .55, 0);
    nameplate.material.depthTest = false;
    g.add(nameplate);
    g.userData.nameplate = nameplate;
    g.userData.height = h;

    // 妖氣燈
    const pl = new T.PointLight(glow, 1.1, 14, 2);
    pl.position.set(0, h * .6, 1);
    g.add(pl);

    g.userData.update = (t, active) => { g.userData.tick(t, active); };
    return g;
  };

  MG.SKINS = SKINS;
})();
