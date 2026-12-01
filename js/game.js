/* Main game: input, spawning, chasing, scoring, and the 2.5D camera. */
(function () {
  'use strict';

  const A = window.GameArt;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const audio = new window.GameAudio();
  const clamp = A.helpers.clamp;
  const lerp = A.helpers.lerp;

  const ui = {
    start: document.getElementById('startScreen'),
    startBtn: document.getElementById('startBtn'),
    startBest: document.getElementById('startBest'),
    hud: document.getElementById('hud'),
    score: document.getElementById('scoreValue'),
    coins: document.getElementById('coinValue'),
    distance: document.getElementById('distanceValue'),
    chaseCard: document.getElementById('chaseCard'),
    chaseFill: document.getElementById('chaseFill'),
    chaseState: document.getElementById('chaseState'),
    powerStack: document.getElementById('powerupStack'),
    combo: document.getElementById('combo'),
    comboHint: document.getElementById('comboHint'),
    toast: document.getElementById('toast'),
    speedLines: document.getElementById('speedLines'),
    pauseScreen: document.getElementById('pauseScreen'),
    pauseBtn: document.getElementById('pauseBtn'),
    resumeBtn: document.getElementById('resumeBtn'),
    pauseHomeBtn: document.getElementById('pauseHomeBtn'),
    overScreen: document.getElementById('overScreen'),
    overKicker: document.getElementById('overKicker'),
    overTitle: document.getElementById('overTitle'),
    overSub: document.getElementById('overSub'),
    finalScore: document.getElementById('finalScore'),
    finalDistance: document.getElementById('finalDistance'),
    finalCoins: document.getElementById('finalCoins'),
    newRecord: document.getElementById('newRecord'),
    retryBtn: document.getElementById('retryBtn'),
    homeBtn: document.getElementById('homeBtn'),
    muteBtn: document.getElementById('muteBtn'),
    soundOn: document.getElementById('soundOnIcon'),
    soundOff: document.getElementById('soundOffIcon'),
    touch: document.getElementById('touchControls')
  };

  const PLAYER_Z = 0.75;
  const view = { w: 1280, h: 720, dpr: 1 };
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const fmt = n => Math.max(0, Math.round(n)).toLocaleString('en-US');
  const storage = {
    get(key, fallback) {
      try {
        const value = Number(localStorage.getItem(key));
        return Number.isFinite(value) ? value : fallback;
      } catch (_) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, String(value)); } catch (_) {}
    }
  };

  const state = {
    mode: 'menu',
    time: 0,
    animTime: 0,
    runTime: 0,
    distance: 0,
    score: 0,
    coins: 0,
    wallet: storage.get('falawt-wallet', 0),
    best: storage.get('falawt-best', 0),
    lane: 1,
    laneVisual: 0,
    laneVelocity: 0,
    jumpTime: -1,
    jumpHeight: 0,
    slideTime: 0,
    chase: 0.28,
    invuln: 0,
    magnet: 0,
    boost: 0,
    slowTimer: 0,
    shake: 0,
    flash: 0,
    catchTime: 0,
    caught: false,
    roadPhase: 0,
    combo: 1,
    chain: 0,
    comboTimer: 0,
    spawnCoin: 0.7,
    spawnObstacle: 1.25,
    spawnPower: 9,
    objects: [],
    props: [],
    particles: [],
    floats: [],
    motes: [],
    pending: null,
    lastPowerKey: '',
    banked: false,
    warned: 0,
    hintUntil: 0
  };

  let toastTimer = 0;
  let swipe = null;
  let lastTime = performance.now();
  let lastMenuPaint = 0;
  let menuPainted = 0;
  let muted = audio.muted;

  /* ---------------- persistence + UI chrome ---------------- */
  function syncBest() {
    ui.startBest.textContent = fmt(state.best);
  }

  function syncMute() {
    ui.soundOn.classList.toggle('hidden', muted);
    ui.soundOff.classList.toggle('hidden', !muted);
    ui.muteBtn.classList.toggle('is-muted', muted);
    ui.muteBtn.setAttribute('aria-label', muted ? 'تشغيل الصوت' : 'كتم الصوت');
    ui.muteBtn.title = muted ? 'تشغيل الصوت' : 'كتم الصوت';
  }

  function showToast(text, tone, duration) {
    ui.toast.textContent = text;
    if (tone) ui.toast.style.color = tone;
    ui.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove('show'), duration || 1450);
  }

  function bankRun() {
    if (state.banked) return;
    state.banked = true;
    state.wallet += state.coins;
    storage.set('falawt-wallet', state.wallet);
  }

  /* ---------------- world setup ---------------- */
  function resetMenuPaints() {
    menuPainted = 0;
    lastMenuPaint = 0;
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    view.w = w;
    view.h = h;
    view.dpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    A.configure(w, h, dpr);
    makeMotes();
    resetMenuPaints();
  }

  function resetProps() {
    const types = ['lamp', 'palm', 'shop', 'cart', 'lamp', 'palm'];
    state.props = [];
    for (let i = 0; i < 16; i++) {
      state.props.push({
        z: 0.035 + i * 0.062 + rand(-0.012, 0.012),
        side: i % 2 ? -1 : 1,
        type: types[i % types.length],
        variant: Math.random()
      });
    }
  }

  function resetProp(prop, near) {
    prop.z = near ? rand(0.015, 0.055) : rand(0.78, 0.98);
    prop.side = Math.random() > 0.5 ? -1 : 1;
    prop.type = ['lamp', 'palm', 'shop', 'cart'][randInt(0, 3)];
  }

  function makeMotes() {
    state.motes = [];
    const count = Math.round(clamp(view.w / 30, 24, 58));
    for (let i = 0; i < count; i++) {
      state.motes.push({
        x: Math.random() * view.w,
        y: Math.random() * view.h * 0.8,
        vx: rand(-4, 9),
        vy: rand(2, 10),
        r: rand(0.6, 1.8),
        a: rand(0.07, 0.3),
        phase: rand(0, 6.28)
      });
    }
  }

  function resetRun() {
    state.runTime = 0;
    state.distance = 0;
    state.score = 0;
    state.coins = 0;
    state.lane = 1;
    state.laneVisual = 0;
    state.laneVelocity = 0;
    state.jumpTime = -1;
    state.jumpHeight = 0;
    state.slideTime = 0;
    state.chase = 0.27;
    state.invuln = 0;
    state.magnet = 0;
    state.boost = 0;
    state.slowTimer = 0;
    state.shake = 0;
    state.flash = 0;
    state.catchTime = 0;
    state.caught = false;
    state.combo = 1;
    state.chain = 0;
    state.comboTimer = 0;
    state.spawnCoin = 0.45;
    state.spawnObstacle = 1.15;
    state.spawnPower = 8;
    state.objects = [];
    state.particles = [];
    state.floats = [];
    state.banked = false;
    state.warned = 0;
    state.hintUntil = 7;
    state.lastPowerKey = '';
    state.pending = null;
    resetProps();
    // A friendly opening line of coins.
    for (let i = 0; i < 5; i++) {
      state.objects.push(makeCoin(1, 0.1 + i * 0.085, i * 0.7, i % 2 ? 0.055 : -0.055));
    }
    state.spawnCoin = 0.9;
  }

  /* ---------------- object factories ---------------- */
  function makeCoin(lane, z, bob, off) {
    return { kind: 'coin', lane, z, bob: bob || rand(0, 6.28), off: off || 0, dead: false };
  }

  function spawnCoins() {
    const startLane = randInt(0, 2);
    const count = randInt(3, 6);
    const style = Math.random();
    for (let i = 0; i < count; i++) {
      let lane = startLane;
      if (style > 0.62) lane = (startLane + (i % 2 ? 1 : 0) + (i > 3 ? 2 : 0)) % 3;
      if (style < 0.25) lane = clamp(startLane + Math.round((i - count / 2) * 0.24), 0, 2);
      state.objects.push(makeCoin(lane, 0.03 + i * 0.088, i * 0.8, (i % 2 ? 1 : -1) * (0.045 + (i % 3) * 0.012)));
    }
  }

  function spawnObstacle() {
    const difficulty = clamp(state.runTime / 85, 0, 1);
    const lane = randInt(0, 2);
    const type = Math.random() < 0.55 ? 'low' : 'high';
    state.objects.push({
      kind: 'obstacle', lane, z: 0.018, type,
      resolved: false, wobble: rand(0, 6.28), dead: false
    });
    if (difficulty > 0.28 && Math.random() < difficulty * 0.28) {
      const safe = randInt(0, 2);
      const lanes = [0, 1, 2].filter(l => l !== safe);
      const extra = lanes[randInt(0, 1)];
      state.objects.push({
        kind: 'obstacle', lane: extra, z: 0.018 + rand(0.01, 0.035),
        type: Math.random() < 0.5 ? 'low' : 'high',
        resolved: false, wobble: rand(0, 6.28), dead: false
      });
    }
  }

  function spawnPower() {
    const lane = randInt(0, 2);
    state.objects.push({
      kind: 'power', power: Math.random() < 0.5 ? 'magnet' : 'boost',
      lane, z: 0.025, bob: rand(0, 6.28), dead: false
    });
  }

  /* ---------------- game flow ---------------- */
  function startGame() {
    audio.ensure();
    radioResumeAudio();
    ui.start.classList.add('hidden');
    ui.overScreen.classList.add('hidden');
    ui.pauseScreen.classList.add('hidden');
    ui.hud.classList.add('is-live');
    ui.touch.classList.remove('hidden');
    resetRun();
    state.mode = 'playing';
    lastTime = performance.now();
    audio.startMusic();
    setTimeout(() => {
      if (state.mode === 'playing') showToast('فلعوط وراك… اجري يا يسطا!', '#ffd369', 1700);
    }, 550);
  }

  function radioResumeAudio() {
    // Kept separate so audio can be resumed from a real gesture on iOS.
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
  }

  function pauseGame() {
    if (state.mode !== 'playing') return;
    state.mode = 'paused';
    ui.pauseScreen.classList.remove('hidden');
    ui.touch.classList.add('hidden');
    audio.duckMusic(true);
  }

  function resumeGame() {
    if (state.mode !== 'paused') return;
    state.mode = 'playing';
    ui.pauseScreen.classList.add('hidden');
    ui.touch.classList.remove('hidden');
    audio.startMusic();
    audio.duckMusic(false);
    lastTime = performance.now();
  }

  function triggerCatch() {
    if (state.mode !== 'playing') return;
    state.mode = 'caught';
    state.chase = 1;
    state.catchTime = 0;
    state.caught = true;
    state.shake = 24;
    state.flash = 0.7;
    audio.sfx('over');
    audio.stopMusic();
    ui.touch.classList.add('hidden');
    showToast('فلعوط لحقك!', '#ff9d8a', 900);
    if (navigator.vibrate) navigator.vibrate([70, 40, 130]);
  }

  function showGameOver() {
    if (state.mode === 'over') return;
    state.mode = 'over';
    state.flash = 0;
    bankRun();
    const isRecord = state.score > state.best;
    if (isRecord) {
      state.best = Math.round(state.score);
      storage.set('falawt-best', state.best);
    }
    syncBest();
    ui.finalScore.textContent = fmt(state.score);
    ui.finalDistance.textContent = fmt(state.distance) + 'م';
    ui.finalCoins.textContent = fmt(state.coins);
    ui.newRecord.classList.add('hidden');
    if (isRecord) {
      ui.overKicker.textContent = 'رقم قياسي جديد';
      ui.overTitle.innerHTML = 'عاش يا <span>يسطا!</span>';
      ui.overSub.textContent = 'جريت زي الوحش… بس فلعوط لسه عايز التليفون. جرّب تكسر رقمك؟';
      audio.sfx('record');
    } else {
      ui.overKicker.textContent = 'انتهت المطاردة';
      ui.overTitle.innerHTML = 'فلعوط خد <span>التليفون!</span>';
      const lines = [
        'بس جامد يا يسطا… جرّب تاني وابعد عنه أكتر.',
        'التليفون راح… لكن كرامتك لسه! العب تاني.',
        'فلعوط كان أسرع المرة دي. خد نفسك وارجع.'
      ];
      ui.overSub.textContent = lines[randInt(0, lines.length - 1)];
    }
    ui.overScreen.classList.remove('hidden');
    ui.hud.classList.remove('is-live');
  }

  function goHome() {
    if (state.mode === 'playing' || state.mode === 'paused' || state.mode === 'caught') bankRun();
    state.mode = 'menu';
    state.time = 0;
    state.chase = 0.28;
    state.objects = [];
    state.particles = [];
    state.floats = [];
    ui.hud.classList.remove('is-live');
    ui.pauseScreen.classList.add('hidden');
    ui.overScreen.classList.add('hidden');
    ui.touch.classList.add('hidden');
    ui.start.classList.remove('hidden');
    audio.stopMusic();
    syncBest();
    resetMenuPaints();
    lastTime = performance.now();
    ui.startBtn.focus({ preventScroll: true });
  }

  /* ---------------- input ---------------- */
  function doAction(action) {
    if (state.mode !== 'playing') return;
    audio.ensure();
    if (action === 'left' || action === 'right') {
      const next = clamp(state.lane + (action === 'left' ? -1 : 1), 0, 2);
      if (next !== state.lane) {
        state.lane = next;
        audio.sfx('whoosh');
        navigator.vibrate && navigator.vibrate(7);
      }
    } else if (action === 'jump') {
      if (state.jumpTime < 0 && state.slideTime <= 0.08) {
        state.jumpTime = 0;
        state.jumpHeight = 0;
        audio.sfx('jump');
      }
    } else if (action === 'slide') {
      if (state.slideTime <= 0) {
        state.slideTime = 0.66;
        state.jumpTime = -1;
        state.jumpHeight = 0;
        audio.sfx('slide');
      }
    }
  }

  function onKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (state.mode === 'menu' && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      startGame();
      return;
    }
    if (state.mode === 'over' && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      startGame();
      return;
    }
    if (state.mode === 'paused' && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      resumeGame();
      return;
    }
    if (key === 'm' || key === 'M') {
      toggleMute();
      return;
    }
    if (key === 'p' || key === 'P' || key === 'Escape') {
      if (state.mode === 'playing') pauseGame();
      else if (state.mode === 'paused') resumeGame();
      return;
    }
    if (state.mode !== 'playing') return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(key)) event.preventDefault();
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') doAction('left');
    else if (key === 'ArrowRight' || key === 'd' || key === 'D') doAction('right');
    else if (key === 'ArrowUp' || key === 'w' || key === 'W' || key === ' ') doAction('jump');
    else if (key === 'ArrowDown' || key === 's' || key === 'S') doAction('slide');
  }

  function toggleMute() {
    audio.ensure();
    muted = audio.toggleMute();
    syncMute();
    if (!muted) audio.startMusic();
  }

  canvas.addEventListener('pointerdown', event => {
    if (state.mode !== 'playing') return;
    swipe = { x: event.clientX, y: event.clientY, t: performance.now(), id: event.pointerId };
    try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
  });

  canvas.addEventListener('pointerup', event => {
    if (!swipe || state.mode !== 'playing') { swipe = null; return; }
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    const elapsed = performance.now() - swipe.t;
    swipe = null;
    if (elapsed > 700) return;
    if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) * 1.05) {
      doAction(dx > 0 ? 'right' : 'left');
    } else if (dy < -28) {
      doAction('jump');
    } else if (dy > 28) {
      doAction('slide');
    }
  });

  canvas.addEventListener('pointercancel', () => { swipe = null; });

  document.querySelectorAll('[data-action]').forEach(button => {
    const action = button.getAttribute('data-action');
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      event.stopPropagation();
      button.classList.add('pressed');
      doAction(action);
    });
    const release = () => button.classList.remove('pressed');
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', release);
    button.addEventListener('click', event => event.preventDefault());
  });

  ui.startBtn.addEventListener('click', startGame);
  ui.retryBtn.addEventListener('click', startGame);
  ui.homeBtn.addEventListener('click', goHome);
  ui.pauseBtn.addEventListener('click', pauseGame);
  ui.resumeBtn.addEventListener('click', resumeGame);
  ui.pauseHomeBtn.addEventListener('click', goHome);
  ui.muteBtn.addEventListener('click', toggleMute);

  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.mode === 'playing') pauseGame();
  });
  window.addEventListener('pagehide', bankRun);
  document.addEventListener('pointerdown', () => { audio.ensure(); radioResumeAudio(); }, { once: true });

  /* ---------------- update ---------------- */
  function difficulty() {
    return clamp(state.runTime / 100, 0, 1.2);
  }

  function worldSpeed() {
    let speed = 0.165 + difficulty() * 0.1;
    if (state.boost > 0) speed *= 1.36;
    if (state.slowTimer > 0) speed *= 0.58;
    return speed;
  }

  function updateLane(dt) {
    const target = state.lane - 1;
    const prev = state.laneVisual;
    const stiffness = 17;
    const next = lerp(state.laneVisual, target, 1 - Math.exp(-stiffness * dt));
    state.laneVelocity = (next - prev) / Math.max(dt, 0.001);
    state.laneVisual = next;
  }

  function updateJump(dt) {
    if (state.jumpTime >= 0) {
      state.jumpTime += dt / 0.62;
      if (state.jumpTime >= 1) {
        state.jumpTime = -1;
        state.jumpHeight = 0;
      } else {
        state.jumpHeight = Math.sin(state.jumpTime * Math.PI);
      }
    }
  }

  function updateGame(dt) {
    state.runTime += dt;
    state.animTime += dt;
    updateLane(dt);
    updateJump(dt);
    if (state.slideTime > 0) state.slideTime = Math.max(0, state.slideTime - dt);
    if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
    if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);
    if (state.magnet > 0) state.magnet = Math.max(0, state.magnet - dt);
    if (state.boost > 0) state.boost = Math.max(0, state.boost - dt);

    const speed = worldSpeed();
    state.distance += speed * dt * 47;
    state.score += speed * dt * 56;
    state.roadPhase = (state.roadPhase + speed * dt * 3.0) % 1;

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 1;
        state.chain = 0;
      }
    }

    // Falout's pressure ramps slowly; mistakes are what really close the gap.
    const pressure = (0.003 + difficulty() * 0.0045) * (state.boost > 0 ? 0.15 : 1);
    state.chase = clamp(state.chase + pressure * dt - (state.boost > 0 ? 0.018 * dt : 0), 0, 1);
    if (state.chase > 0.76 && state.runTime > state.warned + 7) {
      state.warned = state.runTime;
      showToast('فلعوط قرب أوي… اجمع عملات أكتر!', '#ff9f95', 1300);
    }

    // Side scenery keeps flowing.
    for (const prop of state.props) {
      prop.z += speed * dt * 0.92;
      if (prop.z > 1.08) resetProp(prop, true);
    }

    // Timers.
    state.spawnCoin -= dt;
    if (state.spawnCoin <= 0) {
      spawnCoins();
      state.spawnCoin = lerp(1.12, 0.68, difficulty());
    }
    state.spawnObstacle -= dt;
    if (state.spawnObstacle <= 0) {
      spawnObstacle();
      state.spawnObstacle = lerp(1.72, 0.84, difficulty()) * rand(0.84, 1.14);
    }
    state.spawnPower -= dt;
    if (state.spawnPower <= 0) {
      spawnPower();
      state.spawnPower = rand(13, 21);
    }

    // Move objects and resolve them against the player.
    const playerLane = state.laneVisual;
    const playerJump = state.jumpHeight;
    const sliding = state.slideTime > 0.08;
    for (const obj of state.objects) {
      if (obj.dead) continue;
      const prev = obj.z;
      obj.z += speed * dt;
      if (obj.z > 1.16) { obj.dead = true; continue; }

      if (obj.kind === 'coin') {
        const laneDiff = Math.abs((obj.lane) - (playerLane + 1));
        const inRange = obj.z > PLAYER_Z - (state.magnet > 0 ? 0.23 : 0.145) && obj.z < PLAYER_Z + 0.07;
        if (inRange && !obj.dead && (laneDiff < 0.49 || (state.magnet > 0 && laneDiff < 1.35))) {
          collectCoin(obj);
        }
        continue;
      }

      if (obj.kind === 'power') {
        const laneDiff = Math.abs((obj.lane) - (playerLane + 1));
        if (obj.z > PLAYER_Z - 0.17 && obj.z < PLAYER_Z + 0.06 && laneDiff < 0.55) {
          collectPower(obj);
        }
        continue;
      }

      if (!obj.resolved && prev < PLAYER_Z && obj.z >= PLAYER_Z) {
        obj.resolved = true;
        const laneDiff = Math.abs(obj.lane - (playerLane + 1));
        if (laneDiff < 0.47) {
          if (obj.type === 'low' && playerJump > 0.3) {
            state.score += 14;
            addFloatAt(obj.lane, PLAYER_Z, '+14', '#ffe27c');
          } else if (obj.type === 'high' && sliding) {
            state.score += 14;
            addFloatAt(obj.lane, PLAYER_Z, '+14', '#ffe27c');
          } else {
            hitObstacle(obj);
          }
        } else if (laneDiff < 1.0) {
          state.score += 5;
        }
      }
    }
    if (state.objects.length > 90) state.objects = state.objects.filter(o => !o.dead && o.z < 0.95);

    // Particles / floats.
    updateParticles(dt);

    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 42);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.8);
    if (state.chase >= 0.999) triggerCatch();
  }

  function updateCaught(dt) {
    state.animTime += dt;
    state.catchTime += dt;
    state.shake = Math.max(0, state.shake - dt * 20);
    state.flash = Math.max(0, state.flash - dt * 2.2);
    updateParticles(dt);
    if (state.catchTime > 1.35) showGameOver();
  }

  function updateMenu(dt) {
    state.animTime += dt;
    state.time += dt;
    state.roadPhase = (state.roadPhase + dt * 0.032) % 1;
    for (const prop of state.props) {
      prop.z += dt * 0.022;
      if (prop.z > 1.08) resetProp(prop, true);
    }
    state.chase = 0.3 + Math.sin(state.time * 1.2) * 0.015;
    updateParticles(dt);
  }

  function updateParticles(dt) {
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= 0.985;
    }
    state.particles = state.particles.filter(p => p.life > 0);
    for (const f of state.floats) {
      f.life -= dt;
      f.y -= 35 * dt;
    }
    state.floats = state.floats.filter(f => f.life > 0);

    for (const mote of state.motes) {
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt + Math.sin(state.time * 0.5 + mote.phase) * 2 * dt;
      if (mote.y > view.h * 0.82) { mote.y = -4; mote.x = Math.random() * view.w; }
      if (mote.x > view.w + 5) mote.x = -5;
      if (mote.x < -5) mote.x = view.w + 5;
    }
  }

  function collectCoin(obj) {
    obj.dead = true;
    state.coins += 1;
    state.chain += 1;
    state.comboTimer = 2.15;
    const nextCombo = Math.min(5, 1 + Math.floor(state.chain / 6));
    if (nextCombo !== state.combo) {
      state.combo = nextCombo;
      if (nextCombo >= 2) {
        audio.sfx('power');
        showToast('كومبو ×' + nextCombo + '!', '#ffd66e', 900);
      }
    }
    const earned = 10 * state.combo;
    state.score += earned;
    state.chase = Math.max(0, state.chase - 0.0042);
    audio.sfx('coin', state.chain % 9);
    addFloatAt(obj.lane, obj.z, '+' + earned, '#ffe27c');
    const p = A.project(obj.z, obj.lane, 0);
    spawnBurst(p.x, p.y - p.h * 0.42, '#ffd35b', 5, 65);
    ui.coins.classList.remove('bump');
    // Retrigger the tiny counter animation.
    void ui.coins.offsetWidth;
    ui.coins.classList.add('bump');
  }

  function collectPower(obj) {
    obj.dead = true;
    if (obj.power === 'magnet') {
      state.magnet = 7;
      showToast('مغناطيس! العملات بتيجي لوحدها', '#8ff3ff', 1600);
    } else {
      state.boost = 6.5;
      state.chase = Math.max(0.02, state.chase - 0.09);
      state.score += 40;
      showToast('قهوة يسطا! فلعوط بعيد عنك', '#ffe27c', 1600);
    }
    audio.sfx('power');
    const p = A.project(obj.z, obj.lane, 0);
    spawnBurst(p.x, p.y - p.h * 0.45, obj.power === 'boost' ? '#ffd35b' : '#6fe8ff', 16, 120);
  }

  function hitObstacle(obj) {
    if (state.invuln > 0) return;
    state.invuln = 1.05;
    state.slowTimer = 0.6;
    state.chase = clamp(state.chase + 0.17, 0, 1);
    state.shake = 19;
    state.flash = 0.54;
    state.chain = 0;
    state.combo = 1;
    state.comboTimer = 0;
    audio.sfx('hit');
    if (navigator.vibrate) navigator.vibrate([45, 30, 70]);
    const p = A.project(PLAYER_Z, 1 + state.laneVisual, 0);
    spawnBurst(p.x, p.y - p.h * 0.45, '#ff766d', 18, 155);
    const lines = ['خد بالك يا يسطا!', 'فلعوط شمّك!', 'أهلاً! الحارة دي مقفولة', 'قرب منك أوي… ركّز!'];
    showToast(lines[randInt(0, lines.length - 1)], '#ffb0a1', 1150);
    if (state.chase >= 0.999) triggerCatch();
  }

  function addFloatAt(lane, z, text, color) {
    const p = A.project(z, lane, 0);
    state.floats.push({ x: p.x + rand(-8, 8), y: p.y - p.h * 0.63, text, color, life: 0.9, max: 0.9 });
  }

  function spawnBurst(x, y, color, count, power) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const speed = rand(power * 0.28, power);
      state.particles.push({
        x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - rand(10, 55),
        gravity: rand(40, 130), life: rand(0.25, 0.7), max: 0.7,
        r: rand(1.4, 4.4), color
      });
    }
  }

  /* ---------------- HUD ---------------- */
  function updateHud(dt) {
    ui.score.textContent = fmt(state.score);
    ui.coins.textContent = fmt(state.coins);
    ui.distance.textContent = fmt(state.distance) + 'م';
    const danger = state.chase > 0.66;
    const chasePct = clamp((state.chase - 0.12) / 0.88 * 100, 4, 100);
    ui.chaseFill.style.width = chasePct + '%';
    ui.chaseCard.classList.toggle('is-danger', danger);
    if (state.chase > 0.86) ui.chaseState.textContent = 'هيمسكك!';
    else if (state.chase > 0.66) ui.chaseState.textContent = 'قرب أوي';
    else if (state.chase > 0.45) ui.chaseState.textContent = 'لازم تجري';
    else ui.chaseState.textContent = 'لسه بعيد';

    const powerKey = (state.magnet > 0 ? 'm' + Math.ceil(state.magnet) : '') + (state.boost > 0 ? 'b' + Math.ceil(state.boost) : '');
    if (powerKey !== state.lastPowerKey) {
      state.lastPowerKey = powerKey;
      let html = '';
      if (state.magnet > 0) html += '<div class="power-chip"><i></i>مغناطيس ' + Math.ceil(state.magnet) + 'ث</div>';
      if (state.boost > 0) html += '<div class="power-chip boost"><i></i>قهوة ' + Math.ceil(state.boost) + 'ث</div>';
      ui.powerStack.innerHTML = html;
    }

    const showCombo = state.combo > 1 && state.comboTimer > 0 && state.mode === 'playing';
    ui.combo.classList.toggle('show', showCombo);
    if (showCombo) ui.combo.textContent = '×' + state.combo;
    ui.speedLines.classList.toggle('hot', state.boost > 0 && state.mode === 'playing');

    const showHint = state.mode === 'playing' && state.runTime < state.hintUntil && state.chain === 0;
    ui.comboHint.classList.toggle('show', showHint);
    ui.hud.classList.toggle('is-live', state.mode === 'playing' || state.mode === 'paused' || state.mode === 'caught');
  }

  /* ---------------- rendering ---------------- */
  function render() {
    const dpr = view.dpr;
    const w = view.w;
    const h = view.h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();

    if (state.shake > 0.3) {
      ctx.translate(rand(-state.shake, state.shake), rand(-state.shake * 0.7, state.shake * 0.7));
    }

    A.drawSky(ctx, state.animTime);
    A.drawCity(ctx);
    A.drawRoad(ctx, state);
    A.drawSideProps(ctx, state.props, state, state.animTime);

    const player = getPlayerPose();
    const chaser = getChaserPose();
    const drawables = [];
    for (const obj of state.objects) {
      if (obj.dead || obj.z < 0.008 || obj.z > 1.06) continue;
      drawables.push({
        z: obj.z,
        draw() {
          const p = A.project(obj.z, obj.lane, obj.off || 0);
          if (obj.kind === 'coin') A.drawCoin(ctx, obj, p, state.animTime);
          else if (obj.kind === 'power') A.drawPowerup(ctx, obj, p, state.animTime);
          else if (obj.type === 'low') A.drawLowObstacle(ctx, obj, p, state.animTime);
          else A.drawHighObstacle(ctx, obj, p, state.animTime);
        }
      });
    }
    drawables.push({ z: PLAYER_Z, draw: () => drawPlayer(player) });
    drawables.push({ z: chaser.z, draw: () => drawChaser(chaser) });
    drawables.sort((a, b) => a.z - b.z);
    for (const item of drawables) item.draw();

    drawParticles();
    drawFloats();
    drawMotes();
    ctx.restore();

    if (state.flash > 0) {
      ctx.save();
      ctx.globalAlpha = state.flash * 0.6;
      ctx.fillStyle = state.flash > 0.36 ? '#ffb1a4' : '#ff6a70';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    if (state.chase > 0.5) drawDanger();
  }

  function getPlayerPose() {
    // On phones the start screen text fills the lower half, so the menu hero
    // steps further up the road where he stays visible above the title.
    const menuPortrait = state.mode === 'menu' && view.w < view.h * 0.92;
    const z = menuPortrait ? 0.58 : PLAYER_Z;
    const off = menuPortrait ? 0.055 : 0;
    const p = A.project(z, 1 + state.laneVisual, off);
    const jumpPx = state.jumpHeight * p.h * 0.46;
    return { p, x: p.x, y: p.y - jumpPx, groundY: p.y, h: p.h, jumpPx };
  }

  function getChaserPose() {
    const chase = clamp(state.chase, 0, 1);
    const catching = state.mode === 'caught' || state.mode === 'over';
    const catchT = clamp(state.catchTime / 0.8, 0, 1);
    const ease = catchT * catchT * (3 - 2 * catchT);

    // Smaller z = further up the road, so Falout starts behind El-Yasta and
    // closes the visual gap as the chase meter fills.
    let z = PLAYER_Z - 0.305 + 0.29 * Math.pow(chase, 1.4);
    if (catching) z = lerp(0.4, PLAYER_Z + 0.004, ease);

    const sideDir = state.laneVisual >= 0 ? -1 : 1;
    const side = (view.w < view.h * 0.92 ? 0.42 : 0.34) * (1 - chase * 0.62) * (catching ? 1 - ease : 1);
    const wobble = Math.sin(state.animTime * 2.1) * 0.028;
    const lane = 1 + state.laneVisual + side * sideDir + wobble;
    const p = A.project(z, lane, 0);
    return { p, x: p.x, y: p.y, h: p.h, z, lane };
  }

  function drawPlayer(pose) {
    const bob = state.jumpHeight > 0 ? 0 : 0;
    A.drawShadow(ctx, pose.p.x, pose.groundY + 2, pose.h * 0.28, 1 - state.jumpHeight * 0.45);
    A.drawYasta(ctx, pose.x, pose.y + bob, pose.h, {
      phase: state.mode === 'menu' ? state.animTime * 5.8 : state.animTime * (12.4 + (state.boost > 0 ? 3.8 : 0)),
      slide: state.slideTime > 0.08,
      air: state.jumpHeight > 0,
      menu: state.mode === 'menu'
    });
    if (state.invuln > 0 && state.mode === 'playing') {
      ctx.save();
      ctx.globalAlpha = 0.38 + Math.sin(state.animTime * 30) * 0.18;
      ctx.strokeStyle = '#ffb5a4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(pose.p.x, pose.groundY - pose.h * 0.46, pose.h * 0.33, pose.h * 0.54, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawChaser(pose) {
    const grabbing = state.mode === 'caught' || state.chase > 0.94;
    A.drawShadow(ctx, pose.p.x + pose.h * 0.04, pose.y + 2, pose.h * 0.3, 1);
    A.drawFalout(ctx, pose.x, pose.y, pose.h, {
      phase: state.animTime * (13.5 + state.chase * 3.4),
      anger: state.chase,
      grab: grabbing
    });
  }

  function drawParticles() {
    ctx.save();
    for (const p of state.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + a * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFloats() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of state.floats) {
      const a = clamp(f.life / f.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = '900 ' + Math.max(13, view.w * 0.015) + 'px Cairo, sans-serif';
      ctx.lineWidth = Math.max(2, view.w * 0.003);
      ctx.strokeStyle = 'rgba(16, 8, 36, .8)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function drawMotes() {
    ctx.save();
    for (const m of state.motes) {
      ctx.globalAlpha = m.a * (0.7 + Math.sin(state.animTime + m.phase) * 0.3);
      ctx.fillStyle = '#ffdca7';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDanger() {
    const t = clamp((state.chase - 0.5) / 0.5, 0, 1);
    const pulse = 0.74 + Math.sin(state.animTime * 5) * 0.26;
    const g = ctx.createRadialGradient(view.w * 0.5, view.h * 0.58, Math.min(view.w, view.h) * 0.22, view.w * 0.5, view.h * 0.58, Math.max(view.w, view.h) * 0.78);
    g.addColorStop(0, 'rgba(255, 42, 68, 0)');
    g.addColorStop(0.62, 'rgba(255, 38, 62, 0)');
    g.addColorStop(1, 'rgba(218, 22, 55, ' + (t * 0.34 * pulse) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w, view.h);
  }

  /* ---------------- main loop ---------------- */
  // The start screen is a hero shot. Painting it a handful of times gives it a
  // live entrance, then it holds as a still image so the page stays responsive
  // even on software renderers (and the Start button is instantly clickable).
  const MENU_PAINT_INTERVAL = 90;
  const MENU_PAINT_BUDGET = 1;

  function frame(now) {
    const raw = (now - lastTime) / 1000;
    const dt = Math.min(0.045, Math.max(0.001, raw));
    lastTime = now;

    if (state.mode === 'playing') {
      updateGame(dt);
    } else if (state.mode === 'caught') {
      updateCaught(dt);
    } else if (state.mode === 'menu') {
      updateMenu(dt);
    } else if (state.mode === 'over') {
      state.animTime += dt * 0.24;
      updateParticles(dt);
    }

    if (state.mode !== 'paused') state.time += dt;

    let paint = state.mode !== 'menu';
    if (state.mode === 'menu') {
      if (menuPainted < MENU_PAINT_BUDGET && now - lastMenuPaint >= MENU_PAINT_INTERVAL) {
        menuPainted += 1;
        lastMenuPaint = now;
        paint = true;
      }
    }
    if (paint) {
      updateHud(dt);
      const started = performance.now();
      render();
      // If this renderer is slow, stop the intro repaint burst right away so
      // the page becomes interactive instead of queuing up heavy frames.
      if (state.mode === 'menu' && performance.now() - started > 200) {
        menuPainted = MENU_PAINT_BUDGET;
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- boot ---------------- */
  syncBest();
  syncMute();
  resize();
  resetProps();
  state.roadPhase = 0;
  requestAnimationFrame(frame);
})();
