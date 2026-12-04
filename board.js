/* board.js — 3D 廣西版圖棋盤、麽乜棋子、骰子與大富翁玩法 */
(function () {
  const MG = window.MG, T = MG.THREE, TAU = Math.PI * 2;

  // 手繪感的廣西輪廓（不規則）
  const OUTLINE = [
    [-0.96, -0.28], [-0.9, -0.56], [-0.68, -0.73], [-0.44, -0.68], [-0.3, -0.9],
    [-0.02, -0.86], [0.16, -0.96], [0.44, -0.84], [0.62, -0.9], [0.88, -0.62],
    [0.86, -0.36], [0.98, -0.08], [0.9, 0.18], [0.96, 0.42], [0.76, 0.61],
    [0.52, 0.58], [0.38, 0.82], [0.12, 0.76], [-0.08, 0.94], [-0.32, 0.78],
    [-0.46, 0.92], [-0.66, 0.7], [-0.88, 0.56], [-0.82, 0.3], [-1.0, 0.08]
  ];

  function makeShape(points, sx, sz, smooth) {
    const vs = points.map(p => new T.Vector3(p[0] * sx, 0, -p[1] * sz));
    let pts;
    if (smooth) {
      const curve = new T.CatmullRomCurve3(vs, true, 'catmullrom', 0.22);
      pts = curve.getPoints(150);
    } else pts = vs;
    const shape = new T.Shape(pts.map(p => new T.Vector2(p.x, p.z)));
    return shape;
  }

  function roundedShape(w, h, r) {
    const s = new T.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function ringShape(w, h, r, t) {
    const outer = roundedShape(w, h, r);
    const inner = roundedShape(w - t * 2, h - t * 2, Math.max(0.05, r - t));
    outer.holes.push(new T.Path(inner.getPoints(24)));
    return outer;
  }

  const board = MG.board = {
    group: null, level: null, tilePos: [], tileObjs: [], current: 0, seals: 0,
    sealTaken: new Set(), owned: new Set(), busy: false, walking: false,
    forceDice: null, bossActive: false, fit: 86, theta: 0, phi: 0.8, zoom: 1,
    playerObj: null, bossObj: null, diceGroup: null, diceFace: null
  };

  /* ---------------- 構建 ---------------- */
  board.build = function (level) {
    const g = MG.boardGroup;
    while (g.children.length) {
      const c = g.children[g.children.length - 1];
      MG.disposeGroup(c);
    }
    board.level = level; board.current = 0; board.seals = 0;
    board.sealTaken = new Set(); board.owned = new Set(); board.busy = false; board.walking = false;
    board.theta = 0; board.phi = 0.8; board.zoom = 1; board.bossActive = false;
    board.tilePos = []; board.tileObjs = [];

    buildIsland(g, level);
    buildRelief(g, level);
    buildTrack(g, level);
    buildToken(g);
    buildBoss(g, level);
    buildDice(g);
    buildBoardDecor(g, level);
    MG.fixMaterialColors(g);

    board.fit = calcFit();
    MG.rig.desiredPos.copy(boardDesiredPos());
    MG.rig.desiredTarget.set(0, 1.6, 0);
    if (MG.ui && MG.ui.updateHUD) MG.ui.updateHUD();
  };

  function calcFit() {
    const aspect = Math.max(0.42, MG.camera.aspect);
    return MG.clamp(80 * Math.pow(1.65 / aspect, 0.5), 80, 166);
  }

  function boardDesiredPos() {
    const r = board.fit * board.zoom;
    const h = Math.sin(board.phi) * r;
    return new T.Vector3(Math.sin(board.theta) * h, Math.cos(board.phi) * r, Math.cos(board.theta) * h);
  }

  board.onResize = function () {
    if (board.level) board.fit = calcFit();
  };

  MG.cameraModes.board = function () {
    MG.rig.desiredTarget.set(0, 1.7, 0);
    MG.rig.desiredPos.copy(boardDesiredPos());
    MG.rig.desiredFov = 42;
  };

  function buildIsland(parent, level) {
    const shape = makeShape(OUTLINE, 30, 23, true);
    // 主體
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 2.7, bevelEnabled: true, bevelSize: 0.48, bevelThickness: 0.42,
      bevelSegments: 3, steps: 1, curveSegments: 64
    });
    const mat = new T.MeshStandardMaterial({ color: 0x081e1a, roughness: .9, metalness: .04, flatShading: true });
    const island = new T.Mesh(geo, mat);
    island.rotation.x = -Math.PI / 2;
    island.position.y = -2.25;
    island.castShadow = true; island.receiveShadow = true;
    parent.add(island);

    // 綠色頂面（頂點色做深淺苔痕）
    const topShape = makeShape(OUTLINE.map(p => [p[0] * .985, p[1] * .985]), 30, 23, true);
    const topGeo = new T.ShapeGeometry(topShape, 24);
    const pos = topGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const n = 0.5 + 0.5 * Math.sin(x * .8 + Math.sin(y * .5) * 2.1) * Math.cos(y * .6) + MG.rand(-.08, .08);
      const c = new T.Color(0x0c2b22).lerp(new T.Color(0x1a4638), MG.clamp(n, 0, 1) * .6);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    topGeo.setAttribute('color', new T.BufferAttribute(colors, 3));
    const topMat = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .9, metalness: .02 });
    const top = new T.Mesh(topGeo, topMat);
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.47;
    top.receiveShadow = true;
    parent.add(top);

    // 金色岸線
    const rimPts = makeShape(OUTLINE, 30.2, 23.2, true).getPoints(150).map(p => new T.Vector3(p.x, 0.52, -p.y));
    const rimGeo = new T.BufferGeometry().setFromPoints(rimPts);
    const rim = new T.LineLoop(rimGeo, new T.LineBasicMaterial({ color: 0xecc370, transparent: true, opacity: .8 }));
    parent.add(rim);

    // 島底岩體
    const rockMat = new T.MeshStandardMaterial({ color: 0x142523, roughness: .95, flatShading: true });
    const under = new T.Mesh(new T.ConeGeometry(16.5, 15, 12, 2), rockMat);
    under.rotation.x = Math.PI;
    under.position.y = -9.9;
    under.castShadow = true;
    parent.add(under);
    for (let i = 0; i < 6; i++) {
      const rock = new T.Mesh(new T.DodecahedronGeometry(MG.rand(1.2, 3.2), 0), rockMat);
      const a = MG.rand(0, TAU), rr = MG.rand(5, 17);
      rock.position.set(Math.cos(a) * rr, MG.rand(-15, -7), Math.sin(a) * rr * .8);
      rock.rotation.set(MG.rand(0, 3), MG.rand(0, 3), MG.rand(0, 3));
      parent.add(rock);
    }
    // 雲霧
    for (let i = 0; i < 7; i++) {
      const s = MG.glowSprite(i % 2 ? 0x9fffe1 : 0xffd59a, MG.rand(14, 26), MG.rand(.05, .11));
      s.position.set(MG.rand(-22, 22), MG.rand(-8, -3), MG.rand(-16, 16));
      parent.add(s);
    }
  }

  function buildRelief(parent, level) {
    const relief = new T.Group();
    relief.position.y = 0.5;
    parent.add(relief);
    const shape = makeShape(OUTLINE, 12.2, 9.3, true);
    const geo = new T.ExtrudeGeometry(shape, { depth: .55, bevelEnabled: true, bevelSize: .12, bevelThickness: .1, bevelSegments: 2, curveSegments: 40 });
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x10352a, roughness: .74, metalness: .1, flatShading: true }));
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true; m.castShadow = true;
    relief.add(m);
    const edgePts = makeShape(OUTLINE, 12.35, 9.45, true).getPoints(120).map(p => new T.Vector3(p.x, .58, -p.y));
    relief.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(edgePts), new T.LineBasicMaterial({ color: 0xe8c477, transparent: true, opacity: .5 })));

    // 小山
    const mtMat = new T.MeshStandardMaterial({ color: 0x245c44, roughness: .82, flatShading: true });
    for (let i = 0; i < 11; i++) {
      const a = MG.rand(0, TAU), rr = MG.rand(1.5, 7.6);
      const x = Math.cos(a) * rr * 1.15, z = Math.sin(a) * rr * .82;
      const mm = new T.Mesh(new T.ConeGeometry(MG.rand(.35, .8), MG.rand(.8, 1.7), 5), mtMat);
      mm.position.set(x, .6 + mm.geometry.parameters.height / 2, z);
      mm.rotation.y = MG.rand(0, TAU);
      relief.add(mm);
    }
    // 河流
    const riverPts = [
      new T.Vector3(-7.5, .64, -2), new T.Vector3(-4, .64, 1.6), new T.Vector3(-1, .64, -.2),
      new T.Vector3(2.5, .64, 2.2), new T.Vector3(6.4, .64, .6), new T.Vector3(8.6, .64, 2.2)
    ];
    const river = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(riverPts), 40, .07, 6), new T.MeshBasicMaterial({ color: 0x63c9d6, transparent: true, opacity: .55 }));
    relief.add(river);

    // 城市標記
    const positions = [];
    const labels = [];
    level.id = level.id;
    MG.MONIE_LEVELS.forEach((lv, i) => {
      let x = lv.mapPos[0] * 9.7, z = lv.mapPos[1] * 7.2;
      if (i === 14) { x += .8; z += .4; }
      if (i === 0) { x -= .4; z -= .2; }
      positions.push(new T.Vector3(x, 1.15, z));
      const isCur = (i === MG.state.levelIndex);
      const col = isCur ? 0xff4a2c : 0xe0bc6e;
      const base = new T.Mesh(new T.CylinderGeometry(.1, .16, .3, 8), new T.MeshStandardMaterial({ color: isCur ? 0x7d2117 : 0x6b5628, roughness: .5, metalness: .3 }));
      base.position.set(x, .72, z); relief.add(base);
      const dot = new T.Mesh(new T.SphereGeometry(isCur ? .26 : .18, 12, 10), new T.MeshBasicMaterial({ color: col }));
      dot.position.set(x, 1.02, z); relief.add(dot);
      if (isCur) {
        const sp = MG.glowSprite(0xffb35e, 2.2, .55); sp.position.set(x, 1.1, z); relief.add(sp);
        const beamMat = new T.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
        const beam = new T.Mesh(new T.CylinderGeometry(.18, .42, 5.4, 12, 1, true), beamMat);
        beam.position.set(x, 3.6, z); relief.add(beam);
        const ring = new T.Mesh(new T.RingGeometry(.4, .56, 32), new T.MeshBasicMaterial({ color: 0xffc77a, transparent: true, opacity: .55, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2; ring.position.set(x, 1.08, z); relief.add(ring);
        board.cityBeacon = { beam, ring, x, z };
      }
      const lab = MG.makeTextSprite(lv.city + (lv.id === 15 ? '·橫州' : ''), {
        fontSize: 36, height: isCur ? .8 : .55, color: isCur ? '#ffd9a0' : 'rgba(238,222,184,.72)',
        bg: isCur ? 'rgba(58,14,10,.88)' : 'rgba(4,18,17,.62)',
        border: isCur ? 'rgba(255,180,110,.55)' : 'rgba(240,196,106,.2)'
      });
      lab.position.set(x, isCur ? 2.05 : 1.48, z);
      lab.visible = isCur;
      relief.add(lab);
      labels.push(lab);
    });
    board.cityPositions = positions;

    // 行程金線
    const curvePts = positions.map(p => new T.Vector3(p.x, 1.02, p.z));
    curvePts.push(curvePts[0].clone());
    const curve = new T.CatmullRomCurve3(curvePts, false, 'catmullrom', .2);
    const route = new T.Mesh(new T.TubeGeometry(curve, 220, .025, 5), new T.MeshBasicMaterial({ color: 0xf0c46a, transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false }));
    relief.add(route);
    board.relief = relief;
  }

  function tileTypeData(level, i) {
    const def = MG.BOARD_LAYOUT[i];
    const lm = level.landmarks;
    switch (def.type) {
      case 'start': return { kind: 'start', name: '歌圩起點', color: 0x6b4f1c, label: '#ffe6a8' };
      case 'property': return { kind: 'property', name: lm[def.slot], color: 0x153d32, label: '#dcf7e8', price: 90 + (level.id - 1) * 12 + def.slot * 14 };
      case 'event': return { kind: 'event', name: MG.EVENT_NAMES[(level.id + i) % MG.EVENT_NAMES.length], color: 0x3c2b0f, label: '#ffe2a3' };
      case 'seal': return { kind: 'seal', name: '壯錦靈珠', color: 0x114a40, label: '#9bffe2' };
      case 'chest': return { kind: 'chest', name: '寶箱·' + lm[def.slot], color: 0x51390f, label: '#ffe6a5' };
      case 'tax': return { kind: 'tax', name: '妖風·' + lm[def.slot], color: 0x2e132b, label: '#f0c0ff' };
      case 'boss': return { kind: 'boss', name: '妖巢·' + level.monster, color: 0x40100c, label: '#ffd0a1' };
    }
  }

  function buildTrack(parent, level) {
    const rx = 19.6, rz = 14.3;
    const tileGeo = new T.ExtrudeGeometry(roundedShape(5.75, 5.75, .55), { depth: .42, bevelEnabled: true, bevelSize: .08, bevelThickness: .06, bevelSegments: 2, curveSegments: 12 });
    const borderGeo = new T.ShapeGeometry(ringShape(6.15, 6.15, .7, .13), 10);
    const group = new T.Group();
    parent.add(group);
    board.trackGroup = group;

    for (let i = 0; i < 16; i++) {
      const a = Math.PI / 2 + i * TAU / 16;
      const x = Math.cos(a) * rx, z = Math.sin(a) * rz;
      const d = tileTypeData(level, i);
      const tg = new T.Group();
      tg.position.set(x, 0.53, z);
      tg.rotation.y = -a + Math.PI / 2;
      group.add(tg);

      const topMat = new T.MeshStandardMaterial({ color: d.color, roughness: .4, metalness: .18, emissive: d.kind === 'boss' || d.kind === 'seal' ? d.color : 0x000000, emissiveIntensity: d.kind === 'boss' ? .22 : .12 });
      const sideMat = new T.MeshStandardMaterial({ color: 0x0c1f1e, roughness: .85, metalness: .06 });
      const tile = new T.Mesh(tileGeo, [topMat, sideMat]);
      tile.rotation.x = -Math.PI / 2;
      tile.receiveShadow = true; tile.castShadow = true;
      tg.add(tile);
      const border = new T.Mesh(borderGeo, new T.MeshBasicMaterial({ color: 0xe8c477, transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false }));
      border.rotation.x = -Math.PI / 2;
      border.position.y = .435;
      tg.add(border);

      const iconY = .55;
      let icon = null;
      if (d.kind === 'property') {
        icon = makeHouse(d.color);
        icon.position.y = iconY;
        tg.add(icon);
      } else if (d.kind === 'event') {
        icon = MG.makeTextSprite('?', { fontSize: 72, height: 1.0, color: '#ffe6a8', glow: 'rgba(255,180,80,.6)' });
        icon.position.y = 1.25;
        tg.add(icon);
      } else if (d.kind === 'seal') {
        icon = new T.Group();
        const orb = new T.Mesh(new T.SphereGeometry(.32, 20, 14), new T.MeshPhysicalMaterial({ color: 0x5ffff0, emissive: 0x1d8f80, emissiveIntensity: .8, roughness: .1, metalness: .2, clearcoat: 1 }));
        icon.add(orb);
        const ring = new T.Mesh(new T.TorusGeometry(.45, .035, 8, 30), new T.MeshBasicMaterial({ color: 0xaffff1, transparent: true, opacity: .8 }));
        ring.rotation.x = Math.PI / 2.5; icon.add(ring);
        const gl = MG.glowSprite(0x63ffe3, 2.1, .55); icon.add(gl);
        icon.position.y = 1.3; tg.add(icon);
        icon.userData = { orb, ring, gl, baseY: 1.3 };
      } else if (d.kind === 'chest') {
        icon = new T.Group();
        const box = new T.Mesh(new T.BoxGeometry(.72, .45, .5), new T.MeshStandardMaterial({ color: 0x9a6a22, roughness: .45, metalness: .35 }));
        box.position.y = .25; icon.add(box);
        const lid = new T.Mesh(new T.CylinderGeometry(.27, .27, .72, 12, 1, false, 0, Math.PI), new T.MeshStandardMaterial({ color: 0xd2a446, roughness: .32, metalness: .55 }));
        lid.rotation.z = Math.PI / 2; lid.position.set(0, .47, 0); lid.scale.set(1, 1, 1.1); icon.add(lid);
        const gl = MG.glowSprite(0xffd77a, 1.5, .32); icon.add(gl);
        icon.position.y = iconY; tg.add(icon);
      } else if (d.kind === 'tax') {
        icon = new T.Group();
        const orb = new T.Mesh(new T.SphereGeometry(.3, 16, 12), new T.MeshStandardMaterial({ color: 0x4b1a4b, emissive: 0x461446, emissiveIntensity: .6, roughness: .3, metalness: .4 }));
        icon.add(orb);
        const gl = MG.glowSprite(0xd46bff, 1.4, .4); icon.add(gl);
        icon.position.y = 1.25; tg.add(icon);
        icon.userData = { orb, baseY: 1.25 };
      } else if (d.kind === 'start') {
        icon = new T.Group();
        const mat = new T.MeshStandardMaterial({ color: 0xd6aa56, roughness: .32, metalness: .55 });
        for (const s of [-1, 1]) {
          const p = new T.Mesh(new T.BoxGeometry(.15, 1.1, .15), mat);
          p.position.set(s * .35, .55, 0); icon.add(p);
        }
        const beam = new T.Mesh(new T.BoxGeometry(1.0, .14, .18), mat);
        beam.position.y = 1.06; icon.add(beam);
        const orb = new T.Mesh(new T.SphereGeometry(.14, 12, 10), new T.MeshBasicMaterial({ color: 0xffe7a4 }));
        orb.position.y = 1.28; icon.add(orb);
        icon.position.y = iconY; tg.add(icon);
      } else if (d.kind === 'boss') {
        icon = new T.Group();
        const mat = new T.MeshStandardMaterial({ color: 0x6d1712, roughness: .5, metalness: .25 });
        for (const s of [-1, 1]) {
          const p = new T.Mesh(new T.CylinderGeometry(.12, .16, 1.5, 6), mat);
          p.position.set(s * .65, .75, 0); icon.add(p);
        }
        const topBeam = new T.Mesh(new T.BoxGeometry(1.8, .2, .25), new T.MeshStandardMaterial({ color: 0xb33827, roughness: .4, metalness: .2, emissive: 0x3d0905, emissiveIntensity: .5 }));
        topBeam.position.y = 1.55; icon.add(topBeam);
        const gl = MG.glowSprite(0xff5a32, 2.4, .4); gl.position.y = .8; icon.add(gl);
        icon.position.y = iconY; tg.add(icon);
      }

      const lab = MG.makeTextSprite(d.name, {
        fontSize: 42, height: 1.02, color: d.label,
        bg: 'rgba(2,12,12,.93)', border: 'rgba(240,196,106,.38)'
      });
      lab.position.set(0, 2.5, 0);
      tg.add(lab);

      const wp = new T.Vector3(x, 1.0, z);
      board.tilePos.push(wp);
      board.tileObjs.push({ group: tg, type: d, border, topMat, label: lab, icon, index: i });
    }
  }

  function makeHouse(color) {
    const g = new T.Group();
    const wall = new T.Mesh(new T.BoxGeometry(.6, .35, .48), new T.MeshStandardMaterial({ color: 0xf0e1bd, roughness: .6 }));
    wall.position.y = .2; g.add(wall);
    const roof = new T.Mesh(new T.ConeGeometry(.52, .38, 4), new T.MeshStandardMaterial({ color: color, roughness: .45, metalness: .1 }));
    roof.rotation.y = Math.PI / 4; roof.position.y = .55; g.add(roof);
    const door = new T.Mesh(new T.BoxGeometry(.16, .2, .02), new T.MeshStandardMaterial({ color: 0x5a3115 }));
    door.position.set(0, .13, .251); g.add(door);
    return g;
  }

  function buildToken(parent) {
    const token = MG.createMoNie(MG.save.skin || 0);
    token.group.scale.setScalar(1.14);
    token.group.position.copy(board.tilePos[0]);
    token.group.position.y += .12;
    token.group.rotation.y = Math.PI;
    parent.add(token.group);
    board.playerObj = token;
    // 脚下光環
    const ring = new T.Mesh(new T.RingGeometry(.78, .95, 40), new T.MeshBasicMaterial({ color: 0xffc86a, transparent: true, opacity: .34, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .03;
    token.group.add(ring);
  }

  function buildBoss(parent, level) {
    const boss = MG.createMonster(level);
    boss.scale.setScalar(.58 * (level.boss.scale || 1));
    boss.position.copy(board.tilePos[15]);
    boss.position.y = 1.35;
    boss.rotation.y = -2.4;
    if (boss.userData.nameplate) boss.userData.nameplate.visible = false;
    parent.add(boss);
    board.bossObj = boss;
    // 妖巢光柱
    const beam = new T.Mesh(new T.CylinderGeometry(.6, 1.4, 8, 16, 1, true), new T.MeshBasicMaterial({ color: 0xff4630, transparent: true, opacity: .13, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
    beam.position.copy(board.tilePos[15]); beam.position.y = 4;
    parent.add(beam);
    board.bossBeam = beam;
  }

  function dieTexture(n) {
    return MG.canvasTexture(256, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#e6cf9c');
      c.fillStyle = g; MG.roundRect(c, 8, 8, w - 16, h - 16, 42); c.fill();
      c.strokeStyle = 'rgba(120,80,20,.35)'; c.lineWidth = 5; c.stroke();
      const pos = {
        1: [[128, 128]],
        2: [[84, 84], [172, 172]],
        3: [[84, 84], [128, 128], [172, 172]],
        4: [[84, 84], [172, 84], [84, 172], [172, 172]],
        5: [[84, 84], [172, 84], [128, 128], [84, 172], [172, 172]],
        6: [[84, 76], [172, 76], [84, 128], [172, 128], [84, 180], [172, 180]]
      }[n];
      for (const [x, y] of pos) {
        const rg = c.createRadialGradient(x - 5, y - 6, 2, x, y, 21);
        rg.addColorStop(0, '#5a3a1a'); rg.addColorStop(1, '#1c0e05');
        c.fillStyle = rg; c.beginPath(); c.arc(x, y, 20, 0, TAU); c.fill();
      }
    });
  }

  function buildDice(parent) {
    const g = new T.Group();
    const vals = [2, 5, 1, 6, 3, 4];
    const mats = vals.map(v => new T.MeshStandardMaterial({ map: dieTexture(v), roughness: .32, metalness: .1 }));
    const die = new T.Mesh(new T.BoxGeometry(2.1, 2.1, 2.1), mats);
    die.castShadow = true;
    g.add(die);
    g.visible = false;
    g.position.set(0, 8, 10);
    parent.add(g);
    board.diceGroup = g; board.diceMesh = die; board.diceFace = 1;
  }

  const FACE_NORMALS = {
    1: new T.Vector3(0, 1, 0), 6: new T.Vector3(0, -1, 0),
    2: new T.Vector3(1, 0, 0), 5: new T.Vector3(-1, 0, 0),
    3: new T.Vector3(0, 0, 1), 4: new T.Vector3(0, 0, -1)
  };

  function diceTargetQuat(v) {
    const n = FACE_NORMALS[v];
    const q = new T.Quaternion();
    q.setFromUnitVectors(n, new T.Vector3(0, 1, 0));
    return q;
  }

  function buildBoardDecor(parent, level) {
    // 燈籠
    board.lanterns = [];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + .2;
      const r = 25.5;
      const lg = new T.Group();
      const body = new T.Mesh(new T.SphereGeometry(.24, 12, 10), new T.MeshStandardMaterial({ color: 0xc8452b, emissive: 0x8a1b0d, emissiveIntensity: .7, roughness: .4 }));
      body.scale.y = 1.25; lg.add(body);
      const cap = new T.Mesh(new T.CylinderGeometry(.09, .11, .1, 8), new T.MeshStandardMaterial({ color: 0xe0b25e, metalness: .6, roughness: .3 }));
      cap.position.y = .32; lg.add(cap);
      const gl = MG.glowSprite(0xff9d5c, 1.6, .45); lg.add(gl);
      lg.position.set(Math.cos(a) * r, 5.2 + (i % 3) * .7, Math.sin(a) * r);
      lg.userData = { baseY: lg.position.y, ph: MG.rand(0, 6) };
      parent.add(lg);
      board.lanterns.push(lg);
    }
    // 浮塵
    const N = 110, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = MG.rand(-28, 28); pos[i * 3 + 1] = MG.rand(.8, 10); pos[i * 3 + 2] = MG.rand(-22, 22);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    board.dust = new T.Points(geo, new T.PointsMaterial({ color: 0xffdc9c, size: .07, transparent: true, opacity: .6, depthWrite: false, blending: T.AdditiveBlending }));
    parent.add(board.dust);
    // 散景
    for (let i = 0; i < 6; i++) {
      const s = MG.glowSprite(i % 2 ? 0x9fffe4 : 0xffbe75, MG.rand(1.5, 3.2), MG.rand(.05, .11));
      s.position.set(MG.rand(-30, 30), MG.rand(3, 12), MG.rand(-24, 24));
      parent.add(s);
    }
    // 暖光
    const warm = new T.PointLight(0xffb678, .75, 45, 2);
    warm.position.set(0, 10, 12);
    parent.add(warm);
  }

  /* ---------------- 相機互動 ---------------- */
  (function initOrbit() {
    let drag = null;
    const canvas = document.getElementById('scene');
    canvas.addEventListener('pointerdown', (e) => {
      if (MG.mode !== 'board' || MG.uiLocked || board.busy) return;
      drag = { x: e.clientX, y: e.clientY, theta: board.theta, phi: board.phi };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || MG.mode !== 'board') return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      board.theta = MG.clamp(drag.theta - dx * .0045, -.62, .62);
      board.phi = MG.clamp(drag.phi + dy * .003, .6, 1.02);
    });
    const end = () => { drag = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => {
      if (MG.mode !== 'board') return;
      e.preventDefault();
      board.zoom = MG.clamp(board.zoom * (1 + Math.sign(e.deltaY) * .06), .8, 1.25);
    }, { passive: false });
  })();

  /* ---------------- 遊戲流程 ---------------- */
  function waitTween(dur, cb) {
    return new Promise(res => {
      const st = performance.now();
      const frame = (now) => {
        const p = Math.min(1, (now - st) / dur);
        cb(p);
        if (p < 1) requestAnimationFrame(frame); else res();
      };
      requestAnimationFrame(frame);
    });
  }

  board.roll = async function () {
    if (board.busy || MG.state.phase !== 'board') return;
    if (board.current === MG.BOSS_INDEX && board.seals >= 3) {
      MG.audio.sfx('click');
      MG.ui.openBattlePrep();
      return;
    }
    board.busy = true;
    MG.ui.setDiceEnabled(false);
    const value = board.forceDice || MG.randInt(1, 6);
    board.forceDice = null;
    MG.audio.sfx('dice');
    await animateDice(value);
    board.diceFace = value;
    MG.ui.setDiceFace(value);
    await MG.wait(180);
    MG.audio.sfx('step');
    const battle = await walk(value);
    if (!battle) {
      board.busy = false;
      MG.ui.setDiceEnabled(true);
    }
    if (MG.ui.updateHUD) MG.ui.updateHUD();
  };

  async function animateDice(value) {
    const g = board.diceGroup;
    g.visible = true;
    g.position.set(0, 8.4, 8.5);
    g.scale.setScalar(1);
    board.diceMesh.quaternion.setFromEuler(new T.Euler(MG.rand(0, 6), MG.rand(0, 6), MG.rand(0, 6)));
    const target = diceTargetQuat(value);
    const start = performance.now();
    const dur = MG.fast ? 300 : 900;
    await waitTween(dur, (p) => {
      if (p < .6) {
        const spin = p / .6;
        board.diceMesh.rotation.x = spin * 13;
        board.diceMesh.rotation.y = spin * 17;
        board.diceMesh.rotation.z = spin * 9;
        g.position.y = 8.4 + Math.sin(p * Math.PI) * 2.3;
      } else {
        const k = (p - .6) / .4;
        board.diceMesh.quaternion.slerp(target, k * .55);
        g.position.y = MG.lerp(8.4 + Math.sin(.6 * Math.PI) * 2.3, 7.2, k);
      }
    });
    board.diceMesh.quaternion.copy(target);
    g.position.y = 7.2;
    MG.audio.sfx('coin');
    await MG.wait(480);
    g.visible = false;
  }

  async function stepToken(from, to) {
    const a = board.tilePos[from], b = board.tilePos[to];
    board.walking = true;
    const dir = new T.Vector3(b.x - a.x, 0, b.z - a.z);
    if (dir.lengthSq() > 0.001) {
      const targetRot = Math.atan2(dir.x, dir.z);
      let diff = targetRot - board.playerObj.group.rotation.y;
      while (diff > Math.PI) diff -= TAU;
      while (diff < -Math.PI) diff += TAU;
      board.playerObj.group.rotation.y += diff * .35;
    }
    await waitTween(MG.fast ? 120 : 250, (p) => {
      const e = MG.ease(p);
      board.playerObj.group.position.lerpVectors(a, b, e);
      board.playerObj.group.position.y = 1.12 + Math.sin(p * Math.PI) * 1.15;
    });
    board.playerObj.group.rotation.y = Math.atan2(dir.x, dir.z);
    board.playerObj.group.position.copy(b);
    board.playerObj.group.position.y = 1.12;
    board.walking = false;
    board.current = to;
    MG.audio.sfx('step');
    burst(b.clone().setY(1.2), 0xffd88a, 5, .9);
  }

  function burst(pos, color, n, scale) {
    const group = new T.Group();
    for (let i = 0; i < n; i++) {
      const s = MG.glowSprite(color, MG.rand(.25, .55) * (scale || 1), .85);
      s.position.copy(pos);
      s.userData = {
        v: new T.Vector3(MG.rand(-1.6, 1.6), MG.rand(.8, 2.4), MG.rand(-1.6, 1.6)),
        life: MG.rand(.4, .9)
      };
      group.add(s);
    }
    MG.boardGroup.add(group);
    const st = performance.now();
    const tick = (now) => {
      const dt = Math.min(.05, (now - st) / 1000);
      let alive = false;
      for (const s of group.children) {
        s.userData.life -= dt;
        if (s.userData.life > 0) {
          alive = true;
          s.position.addScaledVector(s.userData.v, dt);
          s.userData.v.y -= 1.4 * dt;
          s.material.opacity = Math.max(0, s.userData.life * 1.6);
        } else s.visible = false;
      }
      if (alive) requestAnimationFrame(tick);
      else MG.disposeGroup(group);
    };
    requestAnimationFrame(tick);
  }
  board.burst = burst;

  async function walk(steps) {
    for (let k = 0; k < steps; k++) {
      const from = board.current;
      const to = (from + 1) % 16;
      await stepToken(from, to);
      if (to === 0) {
        MG.save.coins += 60;
        MG.toast('經過歌圩起點，鄉親送上 60 銅錢', 'good');
        MG.floatText('+60', innerWidth / 2, innerHeight * .42);
        MG.audio.sfx('coin');
      }
      if (MG.SEAL_INDICES.includes(to) && !board.sealTaken.has(to)) collectSeal(to);
      if (to === MG.BOSS_INDEX) {
        if (board.seals >= 3) {
          board.bossActive = true;
          MG.toast('妖王攔路！結界已破——', 'boss', 3200);
          MG.audio.sfx('boom');
          MG.rig.shake = .35;
          await MG.wait(700);
          return true;
        } else {
          MG.toast('妖巢結界未破，先集齊 3 顆壯錦靈珠', 'bad');
        }
      }
    }
    await resolveLanding(board.current, 0);
    return false;
  }

  function collectSeal(i) {
    board.sealTaken.add(i);
    board.seals++;
    const t = board.tileObjs[i];
    if (t && t.icon && t.icon.userData) {
      t.icon.userData.orb.material.color.setHex(0xffd77a);
      t.icon.userData.orb.material.emissive.setHex(0x7a4a0a);
      t.icon.userData.gl.material.color.setHex(0xffd77a);
      t.icon.scale.setScalar(1.15);
    }
    if (t) {
      t.topMat.emissive.setHex(0x8a5a1a);
      t.topMat.emissiveIntensity = .2;
    }
    burst(board.tilePos[i].clone().setY(1.4), 0x7dffe6, 14, 1.4);
    MG.audio.sfx('seal');
    MG.toast(`獲得壯錦靈珠 ${board.seals}/3`, 'good');
    if (MG.ui.updateHUD) MG.ui.updateHUD();
  }

  async function resolveLanding(i, chain) {
    const t = board.tileObjs[i];
    if (!t) return;
    const kind = t.type.kind;
    const level = board.level;
    if (kind === 'start') {
      MG.save.coins += 60; MG.audio.sfx('coin');
      MG.toast('停在歌圩起點，獲得 60 銅錢', 'good');
    } else if (kind === 'property') {
      if (board.owned.has(i)) {
        MG.save.coins += 40; MG.audio.sfx('coin');
        MG.toast(`${t.type.name} 分紅 +40 銅錢`, 'good');
        MG.floatText('+40', innerWidth / 2, innerHeight * .45);
      } else {
        const price = t.type.price;
        const buy = await MG.ui.offerProperty(t.type.name, price, i);
        if (buy) {
          MG.save.coins -= price;
          board.owned.add(i);
          markOwned(t);
          MG.audio.sfx('buy');
          MG.toast(`買下「${t.type.name}」，戰力 +1`, 'good');
        }
      }
    } else if (kind === 'chest') {
      const gain = MG.randInt(60, 140) + level.id * 4;
      MG.save.coins += gain;
      MG.audio.sfx('coin');
      MG.toast(`打開 ${t.type.name}，獲得 ${gain} 銅錢`, 'good');
      burst(board.tilePos[i].clone().setY(1.3), 0xffd77a, 16, 1.2);
    } else if (kind === 'tax') {
      const loss = Math.min(MG.save.coins, 40 + level.id * 6);
      MG.save.coins -= loss;
      MG.audio.sfx('hurt');
      MG.toast(`遭妖風侵襲，損失 ${loss} 銅錢`, 'bad');
      MG.flash('radial-gradient(circle, rgba(180,80,255,.4), transparent 70%)');
    } else if (kind === 'event') {
      await resolveEvent(i, chain);
    } else if (kind === 'seal') {
      if (!board.sealTaken.has(i)) collectSeal(i);
    } else if (kind === 'boss') {
      if (board.seals >= 3) { board.busy = true; MG.ui.openBattlePrep(); return; }
      MG.toast('靈珠不足，妖巢結界把你彈開', 'bad');
    }
    MG.saveNow();
    if (MG.ui.updateHUD) MG.ui.updateHUD();
  }

  const EVENTS = [
    { tone: 'good', title: '山歌對唱', text: '你與寨老對唱一曲，鄉親們歡呼著往龍珠裡塞銅錢。', coins: [60, 120] },
    { tone: 'good', title: '五色糯米飯', text: '阿婆遞來一團五色糯米飯，吃完渾身是勁，還塞給你一袋盤纏。', coins: [40, 90] },
    { tone: 'bad', title: '走錯山路', text: '霧太大，你在石林裡繞了半天，鞋底磨穿，只好花錢換雙新草鞋。', coins: [-70, -30] },
    { tone: 'bad', title: '妖氣纏身', text: '一團黑氣鑽進袖口，龍珠黯淡了一下，銅錢也掉了幾枚。', coins: [-80, -40] },
    { tone: 'good', title: '竹竿舞', text: '節奏正好，你打著拍子往前跳了兩格。', move: 2 },
    { tone: 'bad', title: '踩到牛糞', text: '一腳踩滑，倒退了兩格，還被路邊的鴨仔笑。', move: -2 },
    { tone: 'good', title: '繡球招親', text: '繡球恰好落在你懷裡，寨子裡的阿妹笑作一團，送你一份賀禮。', coins: [90, 150] }
  ];

  async function resolveEvent(i, chain) {
    if (chain > 2) return;
    const ev = MG.choice(EVENTS);
    await MG.ui.showEvent(ev.title, ev.text, ev.tone);
    if (ev.coins) {
      const amt = MG.randInt(ev.coins[0], ev.coins[1]);
      MG.save.coins = Math.max(0, MG.save.coins + amt);
      MG.audio.sfx(amt > 0 ? 'coin' : 'hurt');
      MG.toast((amt > 0 ? '+' : '') + amt + ' 銅錢', amt > 0 ? 'good' : 'bad');
      if (amt > 0) MG.floatText('+' + amt, innerWidth / 2, innerHeight * .45);
    }
    if (ev.move) {
      const n = Math.abs(ev.move);
      for (let k = 0; k < n; k++) {
        const to = (board.current + (ev.move > 0 ? 1 : 15)) % 16;
        const from = board.current;
        await stepToken(from, to);
        if (to === 0) { MG.save.coins += 60; }
        if (MG.SEAL_INDICES.includes(to) && !board.sealTaken.has(to)) collectSeal(to);
        if (to === MG.BOSS_INDEX && board.seals >= 3) {
          board.busy = true;
          await MG.wait(600);
          MG.ui.openBattlePrep();
          return;
        }
      }
      await resolveLanding(board.current, chain + 1);
    }
    MG.saveNow();
    if (MG.ui.updateHUD) MG.ui.updateHUD();
  }

  function markOwned(t) {
    t.topMat.color.setHex(0x94702c);
    t.topMat.emissive.setHex(0x5a3a08);
    t.topMat.emissiveIntensity = .3;
    const flag = new T.Group();
    const pole = new T.Mesh(new T.CylinderGeometry(.035, .035, 1.5, 5), new T.MeshStandardMaterial({ color: 0xd8b25c, metalness: .6, roughness: .3 }));
    pole.position.y = .75; flag.add(pole);
    const cloth = new T.Mesh(new T.PlaneGeometry(.55, .32), new T.MeshStandardMaterial({ color: 0xe2462f, side: T.DoubleSide, emissive: 0x5a0f08, emissiveIntensity: .4 }));
    cloth.position.set(.28, 1.3, 0); flag.add(cloth);
    flag.position.set(-1.9, .45, 1.9);
    t.group.add(flag);
    t.ownedFlag = flag;
    burst(board.tilePos[t.index].clone().setY(1.3), 0xffd88a, 10, 1.1);
  }

  /* ---------------- 每幀更新 ---------------- */
  board.update = function (dt, t) {
    if (!board.level) return;
    if (board.playerObj) {
      board.playerObj.update(dt, t, board.walking ? 'walk' : 'idle');
      // 棋子輕微浮動，但不覆蓋移動高度
      if (!board.walking) board.playerObj.group.position.y = 1.12 + Math.sin(t * 1.8) * .03;
    }
    if (board.bossObj) {
      board.bossObj.userData.tick(t, true);
      board.bossObj.position.y = 1.35 + Math.sin(t * 1.1) * .08;
      board.bossObj.rotation.y = -2.4 + Math.sin(t * .4) * .12;
    }
    if (board.bossBeam) board.bossBeam.material.opacity = .1 + Math.sin(t * 2) * .045;
    if (board.lanterns) for (const l of board.lanterns) l.position.y = l.userData.baseY + Math.sin(t * .7 + l.userData.ph) * .22;
    if (board.dust) board.dust.rotation.y += dt * .012;
    for (const tile of board.tileObjs) {
      if (tile.icon && tile.icon.userData && tile.icon.userData.baseY !== undefined) {
        const u = tile.icon.userData;
        u.baseY = u.baseY;
        tile.icon.position.y = u.baseY + Math.sin(t * 1.8 + tile.index) * .09;
        if (u.ring) u.ring.rotation.z += dt * .8;
        if (u.orb && tile.type.kind === 'tax') u.orb.rotation.y += dt * .9;
      }
      if (tile.ownedFlag) tile.ownedFlag.rotation.y = Math.sin(t * .8 + tile.index) * .12;
    }
    if (board.cityBeacon) {
      const b = board.cityBeacon;
      b.ring.scale.setScalar(1 + Math.sin(t * 2.2) * .15);
      b.ring.material.opacity = .35 + Math.sin(t * 2.2) * .15;
      b.beam.material.opacity = .18 + Math.sin(t * 1.3) * .05;
    }
    if (MG.mode === 'board') {
      // 迭戈的鏡頭慢速呼吸
      board.theta = board.theta + Math.sin(t * .07) * .00003;
    }
  };

  board.setSkin = function () {
    if (!board.playerObj || !board.level) return;
    const parent = board.playerObj.group.parent;
    const old = board.playerObj.group;
    MG.disposeGroup(old);
    buildToken(parent);
    MG.fixMaterialColors(board.playerObj.group);
    board.playerObj.group.position.copy(board.tilePos[board.current]);
    board.playerObj.group.position.y = 1.12;
    board.playerObj.group.rotation.y = old.rotation.y;
  };

  board.hasSeals = function () { return board.seals >= 3; };

  MG.updaters.push((dt, t) => {
    if (MG.mode === 'board') board.update(dt, t);
  });
})();
