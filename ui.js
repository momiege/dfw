/* ui.js — 流程、介面、旅程地圖、存檔與自動驗證接口 */
(function () {
  const MG = window.MG, $ = (id) => document.getElementById(id);
  const LEVELS = MG.MONIE_LEVELS;
  const DICE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const SKIN_NAMES = ['橙彩繪', '青花瓷', '刺繡香囊'];
  const ui = MG.ui = {};
  const els = {};
  let lastWin = null;

  MG.state = { levelIndex: 0, phase: 'menu', battleUpgrades: { hp: 0, dmg: 0 } };
  MG.save = MG.loadSave();
  MG.uiLocked = false;

  const SCREENS = ['menuScreen', 'journeyScreen', 'introScreen', 'victoryScreen', 'defeatScreen', 'endingScreen'];

  function cache() {
    ['hud', 'hudLevelNo', 'hudCity', 'hudArena', 'hudCoins', 'hudSeals', 'hudProps', 'boardDock', 'diceBtn', 'dieFace',
      'battleHUD', 'bossName', 'bossTag', 'bossPhase', 'bossHpFill', 'bossHpText', 'hearts', 'superFill', 'btnSuper',
      'btnDash', 'btnFire', 'joystick', 'battleHint', 'btnBattlePause', 'modalLayer', 'modalCard', 'loading',
      'menuScreen', 'journeyScreen', 'introScreen', 'victoryScreen', 'defeatScreen', 'endingScreen',
      'btnStart', 'btnContinue', 'btnSkin', 'btnHelpMenu', 'btnMenuSound', 'btnEnterLevel', 'btnJourneyMenu',
      'introNo', 'introArena', 'introTitle', 'introBoss', 'introEpithet', 'introStory', 'introTip',
      'btnIntroGo', 'btnIntroBack', 'victoryBoss', 'victoryLine', 'victoryCoins', 'victoryHp', 'victoryProps',
      'btnNextLevel', 'btnVictoryMap', 'defeatBoss', 'btnRetryBattle', 'btnBackToBoard',
      'btnRestart', 'btnEndingMenu', 'endCoins', 'endBosses', 'btnSound', 'btnHelp', 'btnPause',
      'journeyMap', 'jpLevel', 'jpCity', 'jpBoss', 'jpStory', 'jpCoins', 'jpCleared', 'journeyCount',
      'toastArea', 'flash', 'floatLayer'].forEach(id => { els[id] = $(id); });
    els.questText = document.querySelector('.qs-text');
    els.diceTitle = document.querySelector('.dice-copy b');
    els.diceSub = document.querySelector('.dice-copy em');
  }

  /* ---------- 通用介面 ---------- */
  function showScreen(id) {
    SCREENS.forEach(s => {
      const el = $(s);
      if (el) el.classList.toggle('active', s === id);
    });
    if (els.btnMenuSound) els.btnMenuSound.style.display = (id === 'menuScreen' || id === 'journeyScreen') ? 'grid' : 'none';
  }
  function hideScreens() {
    SCREENS.forEach(s => $(s).classList.remove('active'));
    if (els.btnMenuSound) els.btnMenuSound.style.display = 'none';
  }
  function setHUD(on) { els.hud.classList.toggle('hidden', !on); }
  function setDock(on) { els.boardDock.classList.toggle('hidden', !on); }
  function setBattleHUD(on) { els.battleHUD.classList.toggle('hidden', !on); }

  function openModal(html, actions) {
    els.modalCard.innerHTML = html + '<div class="modal-actions"></div>';
    const bar = els.modalCard.querySelector('.modal-actions');
    (actions || []).forEach(a => {
      const b = document.createElement('button');
      b.className = 'btn ' + (a.cls || 'text');
      b.textContent = a.label;
      b.disabled = !!a.disabled;
      b.addEventListener('click', () => { MG.audio.sfx('click'); if (a.onClick) a.onClick(); });
      bar.appendChild(b);
    });
    els.modalLayer.classList.remove('hidden');
    MG.uiLocked = true;
    return els.modalCard;
  }
  function closeModal() {
    els.modalLayer.classList.add('hidden');
    els.modalCard.innerHTML = '';
    MG.uiLocked = false;
  }

  /* ---------- HUD ---------- */
  ui.updateHUD = function () {
    const lv = LEVELS[MG.state.levelIndex] || LEVELS[0];
    const b = MG.board;
    els.hudLevelNo.textContent = '第 ' + lv.id + ' 關';
    els.hudCity.textContent = lv.label;
    els.hudArena.textContent = lv.arena;
    els.hudCoins.textContent = MG.save.coins;
    els.hudSeals.textContent = (b ? b.seals : 0) + '/3';
    els.hudProps.textContent = b ? b.owned.size : 0;
    const ready = b && b.current === MG.BOSS_INDEX && b.seals >= 3 && MG.state.phase === 'board';
    if (els.diceTitle) els.diceTitle.textContent = ready ? '挑戰妖王' : '擲骰前進';
    if (els.diceSub) els.diceSub.textContent = ready ? '妖巢就在眼前' : '空白鍵 / 點擊';
    if (els.questText) {
      els.questText.innerHTML = (b && b.seals >= 3)
        ? '靈珠已集齊 — 前往 <b>妖巢</b> 挑戰妖王'
        : '集齊 <b>3</b> 顆壯錦靈珠，抵達妖巢擊敗妖王';
    }
    if (MG.state.phase === 'board') ui.setDiceEnabled(!(b && b.busy));
  };

  ui.setDiceEnabled = function (on) {
    if (!els.diceBtn) return;
    els.diceBtn.disabled = !on || MG.state.phase !== 'board' || MG.uiLocked;
  };
  ui.setDiceFace = function (v) { if (els.dieFace) els.dieFace.textContent = DICE[v - 1] || '?'; };
  ui.setDiceFaceRaw = function (c) { if (els.dieFace) els.dieFace.textContent = c; };

  /* ---------- 主選單 ---------- */
  function refreshMenu() {
    els.btnContinue.classList.toggle('hidden', !MG.save.started);
    els.btnContinue.textContent = MG.save.level > 15 ? '查看終章' : '繼續旅程';
    els.btnSkin.textContent = '麽乜換裝 · ' + SKIN_NAMES[MG.save.skin % 3];
    updateSoundBtn();
  }
  function updateSoundBtn() {
    const t = MG.save.muted ? '静' : '♪';
    if (els.btnSound) els.btnSound.textContent = t;
    if (els.btnMenuSound) els.btnMenuSound.textContent = t;
  }

  function newGame() {
    const skin = MG.save.skin, muted = MG.save.muted;
    MG.save = MG.defaultSave();
    MG.save.skin = skin; MG.save.muted = muted; MG.save.started = true;
    MG.saveNow();
    MG.state.levelIndex = 0; MG.state.battleUpgrades = { hp: 0, dmg: 0 };
    refreshMenu();
    goJourney();
    MG.toast('新的旅程開始了', 'good');
  }

  function askNewGame() {
    if (!MG.save.started) { newGame(); return; }
    openModal(`
      <div class="modal-kicker">重新出發</div>
      <h3>已有旅程紀錄</h3>
      <div class="modal-body">
        <p>目前走到第 <span class="hl">${Math.min(MG.save.level, 15)}</span> 關，已通關 <span class="hl">${MG.save.cleared}</span> 關。</p>
        <p>重新開始會清空銅錢與通關進度，確定要重走一遍八桂嗎？</p>
      </div>`, [
      { label: '重新開始', cls: 'primary', onClick: () => { closeModal(); newGame(); } },
      { label: '取消', cls: 'text', onClick: closeModal }
    ]);
  }

  function continueGame() {
    if (MG.save.level > 15) { showEnding(); return; }
    goJourney();
  }

  /* ---------- 旅程地圖 ---------- */
  const OUTLINE = [
    [-0.96, -0.28], [-0.9, -0.56], [-0.68, -0.73], [-0.44, -0.68], [-0.3, -0.9],
    [-0.02, -0.86], [0.16, -0.96], [0.44, -0.84], [0.62, -0.9], [0.88, -0.62],
    [0.86, -0.36], [0.98, -0.08], [0.9, 0.18], [0.96, 0.42], [0.76, 0.61],
    [0.52, 0.58], [0.38, 0.82], [0.12, 0.76], [-0.08, 0.94], [-0.32, 0.78],
    [-0.46, 0.92], [-0.66, 0.7], [-0.88, 0.56], [-0.82, 0.3], [-1.0, 0.08]
  ];
  const LABEL_OFFSET = { 0: [0, 24], 14: [16, 22], 3: [-8, -18], 4: [10, 20], 5: [-20, 18] };
  let mapCoords = [];

  function buildJourneyMap() {
    const svg = els.journeyMap;
    mapCoords = LEVELS.map(l => [450 + l.mapPos[0] * 300, 320 + l.mapPos[1] * 228]);
    const outlinePts = OUTLINE.map(p => [450 + p[0] * 330, 320 + p[1] * 252]);
    const outline = 'M' + outlinePts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ') + ' Z';
    const route = 'M' + mapCoords.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ');
    let nodes = '';
    LEVELS.forEach((lv, i) => {
      const [x, y] = mapCoords[i];
      const off = LABEL_OFFSET[i] || [0, 24];
      const label = i === 14 ? '橫州' : lv.city;
      nodes += `<g class="map-node" data-i="${i}">
        <line class="beam" x1="${x}" y1="${y}" x2="${x}" y2="${y - 30}"/>
        <circle class="pulse" cx="${x}" cy="${y}" r="9"/>
        <circle class="dot" cx="${x}" cy="${y}" r="${i === 14 ? 5.2 : 6}"/>
        <text class="num" x="${x}" y="${y - 13}" text-anchor="middle">${String(lv.id).padStart(2, '0')}</text>
        <text x="${x + off[0]}" y="${y + off[1]}" text-anchor="${off[0] < -4 ? 'end' : off[0] > 4 ? 'start' : 'middle'}">${label}</text>
      </g>`;
    });
    svg.innerHTML = `
      <defs>
        <radialGradient id="provGrad" cx="42%" cy="36%" r="75%">
          <stop offset="0%" stop-color="#1c4a40"/>
          <stop offset="55%" stop-color="#12352f"/>
          <stop offset="100%" stop-color="#0a211e"/>
        </radialGradient>
        <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>
        <filter id="soft"><feGaussianBlur stdDeviation="3"/></filter>
      </defs>
      <g opacity=".34">
        <circle cx="450" cy="320" r="268" fill="none" stroke="rgba(240,196,106,.18)" stroke-dasharray="3 9"/>
        <circle cx="450" cy="320" r="208" fill="none" stroke="rgba(240,196,106,.1)" stroke-dasharray="2 12"/>
        <path d="M 120 90 L 150 90 L 150 120" fill="none" stroke="rgba(240,196,106,.25)"/>
        <path d="M 780 90 L 750 90 L 750 120" fill="none" stroke="rgba(240,196,106,.25)"/>
        <path d="M 120 550 L 150 550 L 150 520" fill="none" stroke="rgba(240,196,106,.25)"/>
        <path d="M 780 550 L 750 550 L 750 520" fill="none" stroke="rgba(240,196,106,.25)"/>
      </g>
      <path class="map-outline" d="${outline}" filter="url(#rough)"/>
      <path d="${outline}" fill="none" stroke="rgba(240,196,106,.12)" stroke-width="14" filter="url(#soft)"/>
      <path class="map-route" d="${route}"/>
      <path class="map-route-done" id="journeyRouteDone" d=""/>
      <g id="journeyNodes">${nodes}</g>
      <g id="journeyToken" class="monie-map-token">
        <circle r="15" fill="rgba(226,70,47,.18)" stroke="rgba(255,210,140,.7)"/>
        <circle r="9.5" fill="url(#provGrad)" stroke="#ffd88a" stroke-width="1.5"/>
        <text y="4" text-anchor="middle" font-family="Noto Serif SC,Songti SC,serif" font-size="11" fill="#ffe6b3">麽</text>
      </g>
      <text x="744" y="590" class="map-stamp" text-anchor="end">手繪八桂 · 十五城</text>
      <g transform="translate(148,536)" opacity=".55">
        <circle r="17" fill="none" stroke="rgba(240,196,106,.4)"/>
        <path d="M0 -12 L4 0 L0 12 L-4 0 Z" fill="rgba(240,196,106,.7)"/>
        <text y="-23" text-anchor="middle" font-family="Noto Sans SC,sans-serif" font-size="8" fill="rgba(240,196,106,.55)">北</text>
      </g>`;
  }

  function renderJourney() {
    const completed = MG.save.cleared;
    const current = MG.clamp(MG.save.level - 1, 0, 14);
    document.querySelectorAll('#journeyNodes .map-node').forEach((el, i) => {
      el.classList.toggle('done', i + 1 <= completed);
      el.classList.toggle('current', i === current && MG.save.level <= 15);
    });
    const doneEl = $('journeyRouteDone');
    if (doneEl) {
      const upto = Math.min(completed, 15);
      const pts = mapCoords.slice(0, upto + 1);
      doneEl.setAttribute('d', pts.length ? 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ') : '');
    }
    const token = $('journeyToken');
    if (token) {
      const p = mapCoords[MG.save.level > 15 ? 14 : current];
      token.setAttribute('transform', `translate(${p[0]},${p[1] - 2})`);
    }
    els.journeyCount.textContent = completed;
    const lv = LEVELS[current];
    if (MG.save.level > 15) {
      els.jpLevel.textContent = '全 15 關';
      els.jpCity.textContent = '八桂通關';
      els.jpBoss.textContent = '妖王盡退';
      els.jpStory.textContent = '十五座城池的鼓聲次第響起，平陸運河的零公里處，第一艘船正鳴笛啟航。';
      els.jpCoins.textContent = MG.save.coins;
      els.jpCleared.textContent = MG.save.cleared;
      els.btnEnterLevel.textContent = '查看終章';
    } else {
      els.jpLevel.textContent = '第 ' + lv.id + ' 關';
      els.jpCity.textContent = lv.label;
      els.jpBoss.textContent = lv.monster;
      els.jpStory.textContent = lv.story;
      els.jpCoins.textContent = MG.save.coins;
      els.jpCleared.textContent = completed;
      els.btnEnterLevel.textContent = '出發 · ' + lv.city;
    }
  }

  function goJourney() {
    closeModal();
    if (MG.mode === 'battle' || MG.battle.active) MG.battle.stop();
    MG.state.phase = 'journey';
    setHUD(false); setDock(false); setBattleHUD(false); hideScreens();
    renderJourney();
    showScreen('journeyScreen');
    MG.goMode('menu');
    if (MG.menuGroup) MG.menuGroup.visible = false;
  }

  /* ---------- 關卡 ---------- */
  function enterIntro(index) {
    const lv = LEVELS[index];
    if (!lv) return;
    closeModal();
    if (MG.mode === 'battle' || MG.battle.active) MG.battle.stop();
    MG.state.levelIndex = index;
    MG.state.phase = 'intro';
    MG.state.battleUpgrades = { hp: 0, dmg: 0 };
    MG.save.level = lv.id; MG.save.started = true; MG.saveNow();
    els.introNo.textContent = '第 ' + lv.id + ' 關 / 15';
    els.introArena.textContent = lv.arena;
    els.introTitle.textContent = lv.label;
    els.introBoss.textContent = lv.monster;
    els.introEpithet.textContent = lv.epithet;
    els.introStory.textContent = lv.story;
    els.introTip.textContent = lv.tip;
    setHUD(false); setDock(false); setBattleHUD(false); hideScreens();
    showScreen('introScreen');
    MG.goMode('menu');
    if (MG.menuGroup) MG.menuGroup.visible = false;
    refreshMenu();
  }

  function startLevel(index, resetUpgrades) {
    const lv = LEVELS[index];
    if (!lv) return;
    MG.state.levelIndex = index;
    MG.save.level = lv.id; MG.save.started = true;
    if (resetUpgrades !== false) MG.state.battleUpgrades = { hp: 0, dmg: 0 };
    MG.saveNow();
    closeModal();
    hideScreens();
    setHUD(true); setDock(true); setBattleHUD(false);
    MG.state.phase = 'board';
    MG.board.build(lv);
    MG.goMode('board');
    ui.setDiceFaceRaw('?');
    ui.updateHUD();
    ui.setDiceEnabled(true);
    MG.audio.sfx('click');
    MG.toast(`第 ${lv.id} 關 · ${lv.label} — 妖王「${lv.monster}」`, 'boss', 2800);
    refreshMenu();
  }

  /* ---------- 地產 / 事件 ---------- */
  ui.offerProperty = function (name, price, index) {
    return new Promise(resolve => {
      const coins = MG.save.coins;
      const poor = coins < price;
      openModal(`
        <div class="modal-kicker">地產機遇 · 壯錦地塊</div>
        <h3>${name}</h3>
        <div class="property-swatch"><i></i> 本關置業 · 戰鬥加成</div>
        <div class="modal-body">
          <p>買下這塊壯錦地產，本關妖王戰的<span class="hl">生命上限 +1</span>；再次停留可收 <span class="hl">40 銅錢</span> 分紅。</p>
          <div class="stat-line"><span>地塊售價</span><b>${price} 銅錢</b></div>
          <div class="stat-line"><span>你的銅錢</span><b>${coins}</b></div>
          ${poor ? '<p class="bad" style="margin-top:8px">銅錢不足，這次只能路過了。</p>' : ''}
        </div>`, [
        { label: '買下地產', cls: 'primary', disabled: poor, onClick: () => { closeModal(); resolve(true); } },
        { label: '路過', cls: 'text', onClick: () => { closeModal(); resolve(false); } }
      ]);
    });
  };

  ui.showEvent = function (title, text, tone) {
    return new Promise(resolve => {
      openModal(`
        <div class="modal-kicker">山野奇遇</div>
        <h3>${title}</h3>
        <div class="modal-body"><p>${text}</p></div>`, [
        { label: '繼續前行', cls: 'primary', onClick: () => { closeModal(); resolve(); } }
      ]);
    });
  };

  /* ---------- 妖巢決戰準備 ---------- */
  function prepStats() {
    const b = MG.board, lv = LEVELS[MG.state.levelIndex];
    const owned = b.owned.size;
    const up = MG.state.battleUpgrades;
    return {
      lv, owned,
      hp: 4 + Math.min(3, owned) + up.hp,
      dmg: 1 + up.dmg + (owned >= 3 ? 1 : 0),
      hpCost: 110 + lv.id * 8,
      dmgCost: 140 + lv.id * 10
    };
  }

  ui.openBattlePrep = function () {
    const b = MG.board;
    if (!b.level) return;
    b.busy = true;
    ui.setDiceEnabled(false);
    renderPrep();
  };

  function renderPrep() {
    const s = prepStats();
    const b = MG.board;
    const up = MG.state.battleUpgrades;
    const card = openModal(`
      <div class="modal-kicker">妖巢決戰 · ${s.lv.label}</div>
      <h3>${s.lv.monster}</h3>
      <div class="modal-body">
        <p class="hl" style="font-size:11px">${s.lv.epithet}</p>
        <div class="stat-line"><span>妖王生命</span><b>${s.lv.boss.hp}</b></div>
        <div class="stat-line"><span>你的生命</span><b>${s.hp} ♥</b></div>
        <div class="stat-line"><span>龍珠傷害</span><b>${s.dmg}</b></div>
        <div class="stat-line"><span>地產加成</span><b>${s.owned} 處 · +${Math.min(3, s.owned)} 生命${s.owned >= 3 ? ' · +1 傷害' : ''}</b></div>
        <p style="margin:14px 0 0;font-size:9px;letter-spacing:.12em;color:#86a899">戰前補給（只在本關有效）</p>
        <div class="shop-grid">
          <button class="shop-item" data-shop="hp" ${up.hp >= 3 || MG.save.coins < s.hpCost ? 'disabled' : ''}>
            <b>龍珠護體 ${up.hp}/3</b><span>生命上限 +1</span><em>${s.hpCost} 銅錢</em>
          </button>
          <button class="shop-item" data-shop="dmg" ${up.dmg >= 3 || MG.save.coins < s.dmgCost ? 'disabled' : ''}>
            <b>壯錦淬鍊 ${up.dmg}/3</b><span>龍珠傷害 +1</span><em>${s.dmgCost} 銅錢</em>
          </button>
        </div>
        <p style="margin-top:12px;font-size:10px;color:#8fb2a2;line-height:1.7">${s.lv.tip}</p>
      </div>`, [
      { label: '開戰', cls: 'primary', onClick: () => { closeModal(); startBattle(); } },
      { label: '再繞一圈', cls: 'text', onClick: () => { closeModal(); b.busy = false; ui.setDiceEnabled(true); ui.updateHUD(); MG.toast('妖巢仍在等你，可先繞行累積銅錢', '', 2200); } }
    ]);
    card.querySelectorAll('[data-shop]').forEach(btn => {
      btn.addEventListener('click', () => {
        const kind = btn.getAttribute('data-shop');
        const st = prepStats();
        if (kind === 'hp' && MG.state.battleUpgrades.hp < 3 && MG.save.coins >= st.hpCost) {
          MG.save.coins -= st.hpCost; MG.state.battleUpgrades.hp++; MG.saveNow(); MG.audio.sfx('buy'); renderPrep();
        } else if (kind === 'dmg' && MG.state.battleUpgrades.dmg < 3 && MG.save.coins >= st.dmgCost) {
          MG.save.coins -= st.dmgCost; MG.state.battleUpgrades.dmg++; MG.saveNow(); MG.audio.sfx('buy'); renderPrep();
        }
      });
    });
  }

  /* ---------- 戰鬥 ---------- */
  function startBattle() {
    const lv = LEVELS[MG.state.levelIndex];
    closeModal();
    hideScreens();
    setHUD(false); setDock(false);
    setBattleHUD(true);
    MG.state.phase = 'battle';
    MG.uiLocked = false;
    MG.battle.start(lv, MG.state.battleUpgrades);
  }
  ui.startBattleNow = startBattle;

  ui.battleStart = function (lv, B) {
    setHUD(false); setDock(false); hideScreens(); setBattleHUD(true);
    els.bossName.textContent = lv.monster;
    els.bossTag.textContent = lv.id === 15 ? '最終妖王' : '妖王';
    els.bossPhase.textContent = lv.id === 15 ? '零公里 · 蛟王' : '';
    els.bossHpFill.style.width = '100%';
    els.bossHpText.textContent = lv.boss.hp + ' / ' + lv.boss.hp;
    ui.setHearts(B.hp, B.maxHp);
    ui.setSuper(0);
    ui.setDash(0, 1);
    els.btnSuper.classList.remove('ready');
    MG.state.phase = 'battle';
  };

  ui.setHearts = function (hp, max) {
    let html = '';
    for (let i = 0; i < max; i++) html += `<span class="heart ${i < hp ? 'on' : ''}"></span>`;
    els.hearts.innerHTML = html;
  };
  ui.setBossHP = function (cur, max) {
    const p = Math.max(0, cur / max) * 100;
    els.bossHpFill.style.width = p + '%';
    els.bossHpText.textContent = Math.max(0, Math.ceil(cur)) + ' / ' + max;
  };
  ui.setSuper = function (v) {
    els.superFill.style.width = MG.clamp(v, 0, 100) + '%';
    els.btnSuper.classList.toggle('ready', v >= 100);
  };
  let lastDashCool = null;
  ui.setDash = function (cd, max) {
    const cool = cd > 0;
    if (lastDashCool !== cool) {
      els.btnDash.classList.toggle('cool', cool);
      lastDashCool = cool;
    }
  };
  ui.setPhase = function (txt) { els.bossPhase.textContent = txt; };
  ui.hurtFlash = function () { };

  ui.battleEnd = function () {
    setBattleHUD(false);
  };

  ui.battleWon = function (info) {
    const lv = info.level;
    MG.state.phase = 'victory';
    setBattleHUD(false);
    const reward = 120 + lv.id * 18 + info.hp * 12;
    MG.save.coins += reward;
    MG.save.wins++;
    MG.save.cleared = Math.max(MG.save.cleared, lv.id);
    MG.save.level = Math.min(16, Math.max(MG.save.level, lv.id + 1));
    if (lv.id === 15) { MG.save.level = 16; MG.save.cleared = 15; }
    MG.save.started = true;
    MG.saveNow();
    lastWin = { lv, reward, hp: info.hp };
    els.victoryBoss.textContent = lv.monster;
    els.victoryLine.textContent = lv.id === 15
      ? '平陸運河 0 公里處，第一艘船鳴笛啟航。麽乜懷裡的龍珠，安靜地亮著。'
      : `${lv.arena} 的妖氣散去，${lv.city}的鼓聲重新響起。下一站，已在版圖上發亮。`;
    els.victoryCoins.textContent = '+' + reward;
    els.victoryHp.textContent = info.hp + ' / ' + info.maxHp;
    els.victoryProps.textContent = MG.board.owned.size;
    els.btnNextLevel.textContent = lv.id === 15 ? '查看終章' : '前往下一站';
    showScreen('victoryScreen');
    refreshMenu();
  };

  ui.battleLost = function (info) {
    MG.state.phase = 'defeat';
    setBattleHUD(false);
    els.defeatBoss.textContent = info.level.monster;
    showScreen('defeatScreen');
  };

  function backToBoard() {
    closeModal();
    if (MG.mode === 'battle') MG.battle.stop();
    hideScreens();
    setHUD(true); setDock(true); setBattleHUD(false);
    MG.state.phase = 'board';
    MG.goMode('board');
    MG.board.busy = false;
    ui.updateHUD();
    ui.setDiceEnabled(true);
    MG.toast('調整好心態，妖王還在妖巢等你', '', 2200);
  }

  function retryBattle() {
    closeModal();
    hideScreens();
    setBattleHUD(true);
    MG.state.phase = 'battle';
    MG.uiLocked = false;
    MG.battle.start(LEVELS[MG.state.levelIndex], MG.state.battleUpgrades);
  }

  /* ---------- 結局 ---------- */
  function showEnding() {
    closeModal();
    if (MG.mode === 'battle' || MG.battle.active) MG.battle.stop();
    MG.save.level = Math.max(MG.save.level, 16);
    MG.save.cleared = 15;
    MG.saveNow();
    MG.state.phase = 'ending';
    setHUD(false); setDock(false); setBattleHUD(false); hideScreens();
    MG.goMode('menu');
    els.endCoins.textContent = MG.save.coins;
    els.endBosses.textContent = MG.save.cleared;
    showScreen('endingScreen');
    if (MG.menuGroup) MG.menuGroup.visible = false;
    MG.audio.sfx('win');
  }

  /* ---------- 暫停 / 幫助 ---------- */
  function pauseBoard() {
    if (MG.state.phase !== 'board' || MG.uiLocked) return;
    if (MG.board.busy) { MG.toast('骰子還在轉，稍等一下', '', 1500); return; }
    openModal(`
      <div class="modal-kicker">旅程暫停</div>
      <h3>八桂鼓聲未歇</h3>
      <div class="modal-body">
        <p>目標：集齊 3 顆壯錦靈珠，抵達妖巢擊敗妖王。</p>
        <p>目前銅錢 <span class="hl">${MG.save.coins}</span> · 地產 <span class="hl">${MG.board.owned.size}</span> 處 · 靈珠 <span class="hl">${MG.board.seals}/3</span></p>
      </div>`, [
      { label: '繼續旅程', cls: 'primary', onClick: closeModal },
      { label: '操作說明', cls: 'text', onClick: () => { closeModal(); openHelp(); } },
      { label: '重新開始本關', cls: 'text', onClick: () => { closeModal(); startLevel(MG.state.levelIndex, true); } },
      { label: '回到行程', cls: 'text', onClick: () => { closeModal(); goJourney(); } }
    ]);
  }

  function pauseBattle() {
    if (MG.state.phase !== 'battle' || MG.battle.over || MG.uiLocked) return;
    MG.battle.setPaused(true);
    openModal(`
      <div class="modal-kicker">妖王戰 · 暫停</div>
      <h3>${LEVELS[MG.state.levelIndex].monster}</h3>
      <div class="modal-body">
        <p>WASD / 方向鍵移動，長按空白或「珠」鍵射擊，Shift 衝刺，E 釋放龍珠爆發。</p>
        <p>妖王生命 <span class="hl">${Math.ceil(MG.battle.bossHp)} / ${MG.battle.bossMax}</span> · 你的生命 <span class="hl">${MG.battle.hp} / ${MG.battle.maxHp}</span></p>
      </div>`, [
      { label: '繼續戰鬥', cls: 'primary', onClick: () => { closeModal(); MG.battle.setPaused(false); } },
      { label: '重新挑戰', cls: 'text', onClick: retryBattle },
      { label: '回到棋盤', cls: 'text', onClick: backToBoard }
    ]);
  }

  function openHelp() {
    openModal(`
      <div class="modal-kicker">操作說明</div>
      <h3>怎麽玩</h3>
      <div class="modal-body">
        <div class="help-grid">
          <div class="help-cell"><b>棋盤 · 擲骰</b><span>點擊骰子或按空白鍵前進。經過靈珠格自動收集，集齊 3 顆後妖巢結界解除。</span></div>
          <div class="help-cell"><b>地產 · 銅錢</b><span>停留地產可購買，本關戰鬥生命 +1；再次停留收 40 銅錢。妖風格會扣錢。</span></div>
          <div class="help-cell"><b>戰鬥 · 移動</b><span>WASD / 方向鍵，或手機左側虛擬搖桿。衝刺可短暫無敵。</span></div>
          <div class="help-cell"><b>戰鬥 · 攻擊</b><span>長按空白 / 手機「珠」鍵自動追擊妖王；E 或「爆」鍵滿槽時釋放龍珠爆發。</span></div>
        </div>
        <p class="help-note">棋盤可拖動旋轉視角、滾輪縮放。進度會自動存在本機瀏覽器；通關 15 關後可從主選單查看終章。</p>
      </div>`, [
      { label: '知道了', cls: 'primary', onClick: closeModal }
    ]);
  }

  function toggleSound() {
    MG.save.muted = !MG.save.muted;
    MG.saveNow();
    MG.audio.init();
    MG.audio.setMuted(MG.save.muted);
    updateSoundBtn();
    MG.audio.sfx('click');
  }

  function cycleSkin() {
    MG.save.skin = (MG.save.skin + 1) % 3;
    MG.saveNow();
    refreshMenu();
    if (MG.board.level) MG.board.setSkin();
    MG.audio.sfx('seal');
    MG.toast('麽乜換上「' + SKIN_NAMES[MG.save.skin] + '」', 'good', 1800);
  }

  /* ---------- 事件綁定 ---------- */
  function bind() {
    els.btnStart.addEventListener('click', () => { MG.audio.sfx('click'); askNewGame(); });
    els.btnContinue.addEventListener('click', () => { MG.audio.sfx('click'); continueGame(); });
    els.btnSkin.addEventListener('click', cycleSkin);
    els.btnHelpMenu.addEventListener('click', () => { MG.audio.sfx('click'); openHelp(); });
    els.btnMenuSound.addEventListener('click', toggleSound);
    els.btnEnterLevel.addEventListener('click', () => {
      MG.audio.sfx('click');
      if (MG.save.level > 15) showEnding();
      else enterIntro(MG.clamp(MG.save.level - 1, 0, 14));
    });
    els.btnJourneyMenu.addEventListener('click', () => { MG.audio.sfx('click'); showMenu(); });
    els.btnIntroGo.addEventListener('click', () => { MG.audio.sfx('click'); startLevel(MG.state.levelIndex, true); });
    els.btnIntroBack.addEventListener('click', () => { MG.audio.sfx('click'); goJourney(); });
    els.btnNextLevel.addEventListener('click', () => {
      MG.audio.sfx('click');
      if (!lastWin) return;
      if (lastWin.lv.id === 15) { showEnding(); return; }
      const next = lastWin.lv.id; // 0-based index of next level
      if (MG.mode === 'battle') MG.battle.stop();
      enterIntro(next);
    });
    els.btnVictoryMap.addEventListener('click', () => { MG.audio.sfx('click'); goJourney(); });
    els.btnRetryBattle.addEventListener('click', () => { MG.audio.sfx('click'); retryBattle(); });
    els.btnBackToBoard.addEventListener('click', backToBoard);
    els.btnRestart.addEventListener('click', () => { MG.audio.sfx('click'); newGame(); });
    els.btnEndingMenu.addEventListener('click', () => { MG.audio.sfx('click'); showMenu(); });
    els.btnSound.addEventListener('click', toggleSound);
    els.btnHelp.addEventListener('click', () => { MG.audio.sfx('click'); openHelp(); });
    els.btnPause.addEventListener('click', pauseBoard);
    els.btnBattlePause.addEventListener('click', pauseBattle);
    els.diceBtn.addEventListener('click', () => {
      if (MG.state.phase === 'board' && !MG.uiLocked && !MG.board.busy) MG.board.roll();
    });

    addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (MG.state.phase === 'board' && !MG.uiLocked && !MG.board.busy) {
          e.preventDefault();
          MG.board.roll();
        }
      }
      if (e.code === 'Escape') {
        if (MG.state.phase === 'board' && !MG.uiLocked) pauseBoard();
        else if (MG.state.phase === 'battle' && !MG.uiLocked) pauseBattle();
      }
      if (e.code === 'KeyM') toggleSound();
    });
    addEventListener('resize', () => { if (MG.layoutMenuStage) MG.layoutMenuStage(); });
  }

  function showMenu() {
    closeModal();
    if (MG.mode === 'battle' || MG.battle.active) MG.battle.stop();
    MG.state.phase = 'menu';
    setHUD(false); setDock(false); setBattleHUD(false); hideScreens();
    showScreen('menuScreen');
    MG.goMode('menu');
    refreshMenu();
  }

  /* ---------- 自動驗證接口 ---------- */
  function jumpToLevel(n) {
    const lv = LEVELS[n - 1];
    if (!lv) return false;
    closeModal();
    if (MG.mode === 'battle' || MG.battle.active) MG.battle.stop();
    MG.state.levelIndex = n - 1;
    MG.state.battleUpgrades = { hp: 0, dmg: 0 };
    MG.save.level = n; MG.save.started = true; MG.saveNow();
    hideScreens();
    setHUD(true); setDock(true); setBattleHUD(false);
    MG.state.phase = 'board';
    MG.board.build(lv);
    MG.goMode('board');
    ui.setDiceFaceRaw('?');
    ui.updateHUD();
    ui.setDiceEnabled(true);
    return true;
  }

  MG.test = {
    jumpToLevel,
    armBoss() {
      const b = MG.board;
      if (!b.level || !b.playerObj) return false;
      b.seals = 3;
      MG.SEAL_INDICES.forEach(i => b.sealTaken.add(i));
      b.current = MG.BOSS_INDEX;
      b.playerObj.group.position.copy(b.tilePos[MG.BOSS_INDEX]);
      b.playerObj.group.position.y = 1.12;
      b.busy = false;
      ui.updateHUD();
      ui.openBattlePrep();
      return true;
    },
    killBoss() {
      if (!MG.battle.level) return false;
      MG.battle.active = true;
      MG.battle.damageBoss(999999);
      return true;
    },
    getState() {
      return {
        phase: MG.state.phase, levelIndex: MG.state.levelIndex,
        save: JSON.parse(JSON.stringify(MG.save)),
        battle: { hp: MG.battle.hp, bossHp: MG.battle.bossHp, bossMax: MG.battle.bossMax, active: MG.battle.active, over: MG.battle.over },
        board: { current: MG.board.current, seals: MG.board.seals, owned: MG.board.owned.size }
      };
    },
    startBattleNow: startBattle,
    goJourney
  };

  /* ---------- 啟動 ---------- */
  function boot() {
    cache();
    MG.save = MG.loadSave();
    MG.state.levelIndex = MG.clamp(MG.save.level - 1, 0, 14);
    MG.state.phase = 'menu';
    MG.state.battleUpgrades = { hp: 0, dmg: 0 };
    MG.uiLocked = false;
    if (!MG.initScene()) return;
    bind();
    buildJourneyMap();
    refreshMenu();
    renderJourney();
    showScreen('menuScreen');
    MG.goMode('menu');
    setTimeout(() => els.loading.classList.add('done'), 900);
    MG.ready = true;
  }

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
})();
