(function (GG) {
  'use strict';

  var CFG = GG.CONFIG;
  var CEIL_Y = CFG.CEIL_Y;
  var FLOOR_Y = CFG.FLOOR_Y;

  function circleRectHit(cx, cy, cr, rx, ry, rw, rh) {
    var nx = Math.max(rx, Math.min(cx, rx + rw));
    var ny = Math.max(ry, Math.min(cy, ry + rh));
    var dx = cx - nx;
    var dy = cy - ny;
    return (dx * dx + dy * dy) <= (cr * cr);
  }

  function createGoat() {
    var scarf = [];
    for (var i = 0; i < 6; i++) {
      scarf.push({ x: CFG.GOAT_X - i * 11, y: FLOOR_Y - 34 });
    }
    return {
      x: CFG.GOAT_X,
      y: FLOOR_Y - 34,
      vy: 0,
      gravDir: 1, // 1 = floor (down), -1 = ceiling (up)
      grounded: true,
      runCycle: 0,
      scaleX: 1,
      scaleY: 1,
      scaleVx: 0,
      scaleVy: 0,
      flipVisual: 1, // smoothly eases 1 -> -1
      earAngle: 0,
      earVel: 0,
      scarf: scarf,
      hasShield: false,
      invulnTimer: 0,
      happyTimer: 0,
      closeTimer: 0,
      flipCooldown: 0,
      dead: false
    };
  }

  function Game() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.particles = new GG.Particles();
    this.spawner = new GG.ObstacleSpawner();

    this.state = 'intro'; // intro, title, playing, paused, gameover
    this.time = 0;
    this.introTime = 0;
    this.scroll = 0;
    this.speed = CFG.BASE_SPEED;
    this.meters = 0;
    this.startMetersOffset = 0;
    this.runCorn = 0;
    this.runGolden = 0;
    this.runFlips = 0;
    this.runClose = 0;
    this.runMovingPassed = 0;
    this.cornStreak = 0;
    this.streakTimer = 0;
    this.newBest = false;

    this.worldFrom = 0;
    this.worldTo = 0;
    this.worldBlend = 1;
    this.lastWorldIdx = 0;

    this.goat = createGoat();
    this.obstacles = [];
    this.corn = [];
    this.pickups = [];

    this.shakeTime = 0;
    this.shakeMag = 0;
    this.hitstop = 0;
    this.gameoverGuard = 0;
    this.flashAlpha = 0;

    // Tutorial step (0 = flip prompt, 1 = corn prompt, 2 = shield prompt, 3 = done)
    this.tutStep = 3;
    this.tutTimer = 0;

    // Toast queue for world banners, mission completions, unlocks
    this.toastTimer = 0;
    this.toasts = [];

    // Viewport virtual coordinates
    this.viewScale = 1;
    this.viewMinX = 0;
    this.viewMaxX = CFG.VIRTUAL_W;
    this.cssW = CFG.VIRTUAL_W;
    this.cssH = CFG.VIRTUAL_H;

    // Title idle demo timer
    this.demoFlipTimer = 2.6;
    this.activeModal = null;
    this.skinCanvases = [];
    this.lastTs = 0;
    this.rafId = null;

    // Load save
    this.saveData = GG.Storage.load();
    GG.Audio.setMuted(this.saveData.muted);
    this.worldFrom = this.worldTo = this.getSelectedWorldIndex();
    this.worldBlend = 1;

    this.bindUI();
    this.resize();
    this.updateHUDVisibility();
    this.syncMuteButtons();
    this.updateTopCurrencies();
    this.startLoop();
  }

  Game.prototype.getSelectedWorldIndex = function () {
    var wId = this.saveData.selectedWorld;
    if (this.saveData.unlockedWorlds.indexOf(wId) === -1) return 0;
    for (var i = 0; i < GG.WORLDS.length; i++) {
      if (GG.WORLDS[i].id === wId) return i;
    }
    return 0;
  };

  Game.prototype.resize = function () {
    if (!this.canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 720;
    this.cssW = w;
    this.cssH = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';

    this.viewScale = h / CFG.VIRTUAL_H;
    var visW = w / this.viewScale;
    // Keep goat clearly visible on the left even on narrow aspect ratios
    var padLeft = Math.max(0, (visW - CFG.VIRTUAL_W) * 0.5);
    this.viewMinX = -padLeft;
    this.viewMaxX = visW - padLeft;

    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Soft mobile portrait orientation notice
    var rot = document.getElementById('rotateHint');
    if (rot) {
      var isPortrait = h > w * 1.12 && w < 640;
      rot.classList.toggle('visible', isPortrait);
    }
  };

  Game.prototype.bindUI = function () {
    var self = this;

    window.addEventListener('resize', function () { self.resize(); });
    window.addEventListener('orientationchange', function () {
      window.setTimeout(function () { self.resize(); }, 120);
    });

    // Keyboard controls
    window.addEventListener('keydown', function (e) {
      var code = e.code || e.key;
      if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'KeyW' || code === 'KeyS') {
        e.preventDefault();
        if (e.repeat) return;
        GG.Audio.unlock();
        if (self.state === 'intro') {
          self.finishIntro();
        } else if (self.state === 'playing') {
          self.flipGravity();
        } else if (self.state === 'gameover' && self.gameoverGuard <= 0) {
          self.startRun();
        } else if (self.state === 'title' && !self.activeModal) {
          self.startRun();
        }
      } else if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        if (self.state === 'intro') {
          self.finishIntro();
        } else if (self.activeModal) {
          self.closeModals();
        } else if (self.state === 'playing') {
          self.pauseGame();
        } else if (self.state === 'paused') {
          self.resumeGame();
        }
      } else if (code === 'Enter') {
        if (self.state === 'intro') {
          self.finishIntro();
        } else if (self.state === 'gameover' && self.gameoverGuard <= 0) {
          self.startRun();
        } else if (self.state === 'title' && !self.activeModal) {
          self.startRun();
        }
      } else if (code === 'KeyM') {
        self.toggleMute();
      }
    });

    // Canvas pointer/touch controls
    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        GG.Audio.unlock();
        if (self.state === 'intro') {
          self.finishIntro();
        } else if (self.state === 'playing') {
          self.flipGravity();
        }
      }, { passive: false });
    }

    // Prevent iOS/Android rubber-band scrolling & pinch/double-tap zoom during play
    document.addEventListener('touchmove', function (e) {
      if (e.target === self.canvas || self.state === 'playing') {
        e.preventDefault();
      }
    }, { passive: false });

    document.addEventListener('gesturestart', function (e) {
      e.preventDefault();
    });

    // Request landscape lock on supported mobile browsers when pressing Play
    var playBtn = document.getElementById('btnPlay');
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch(function () {});
        }
      });
    }

    // Auto-pause when tab loses visibility
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && self.state === 'playing') {
        self.pauseGame();
      }
      if (document.hidden) {
        GG.Audio.setMusicDuck(true);
      } else if (self.state === 'playing') {
        GG.Audio.setMusicDuck(false);
      }
    });

    // Wire buttons
    var onClick = function (id, fn) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        GG.Audio.unlock();
        GG.Audio.playButton();
        fn();
      });
    };

    onClick('btnSkipIntro', function () { self.finishIntro(); });
    var introEl = document.getElementById('introOverlay');
    if (introEl) {
      introEl.addEventListener('pointerdown', function (e) {
        if (e.target && e.target.id === 'btnSkipIntro') return;
        GG.Audio.unlock();
        self.finishIntro();
      });
    }
    onClick('btnPlay', function () { self.startRun(); });
    onClick('btnSkins', function () { self.openModal('skinsModal'); });
    onClick('btnMissions', function () { self.openModal('missionsModal'); });
    onClick('btnWorlds', function () { self.openModal('worldsModal'); });
    onClick('btnReplayIntro', function () { self.replayIntro(); });

    onClick('btnPause', function () { self.pauseGame(); });
    onClick('btnResume', function () { self.resumeGame(); });
    onClick('btnPauseRestart', function () { self.startRun(); });
    onClick('btnPauseHome', function () { self.goTitle(); });

    onClick('btnRetry', function () { self.startRun(); });
    onClick('btnGameOverHome', function () { self.goTitle(); });
    onClick('btnGameOverSkins', function () { self.goTitle(); self.openModal('skinsModal'); });

    var muteIds = ['btnMuteTitle', 'btnMuteHud', 'btnMutePause'];
    muteIds.forEach(function (mid) {
      var el = document.getElementById(mid);
      if (el) {
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          GG.Audio.unlock();
          self.toggleMute();
        });
      }
    });

    // Close modal buttons & backdrop
    var closes = document.querySelectorAll('[data-close-modal]');
    for (var i = 0; i < closes.length; i++) {
      closes[i].addEventListener('click', function (e) {
        e.stopPropagation();
        GG.Audio.unlock();
        GG.Audio.playButton();
        self.closeModals();
      });
    }
  };

  Game.prototype.replayIntro = function () {
    this.closeModals();
    this.state = 'intro';
    this.introTime = 0;
    this.goat = createGoat();
    this.particles.clear();
    this.updateHUDVisibility();
  };

  Game.prototype.finishIntro = function () {
    if (this.state !== 'intro') return;
    this.state = 'title';
    this.worldFrom = this.worldTo = this.getSelectedWorldIndex();
    this.worldBlend = 1;
    this.goat = createGoat();
    this.goat.grounded = true;
    this.goat.y = FLOOR_Y - 34;
    this.particles.burst(this.goat.x, this.goat.y, 12, {
      colors: ['#fff6c2', '#ffd166', '#ffffff'],
      shape: 'star',
      speedMax: 180
    });
    GG.Audio.startMusic();
    GG.Audio.setMusicDuck(true);
    this.updateHUDVisibility();
    this.updateTopCurrencies();
  };

  Game.prototype.goTitle = function () {
    this.closeModals();
    this.state = 'title';
    this.worldFrom = this.worldTo = this.getSelectedWorldIndex();
    this.worldBlend = 1;
    GG.Audio.setWorld(this.worldTo);
    GG.Audio.setMusicDuck(true);
    this.goat = createGoat();
    this.obstacles = [];
    this.corn = [];
    this.pickups = [];
    this.particles.clear();
    this.updateHUDVisibility();
    this.updateTopCurrencies();
  };

  Game.prototype.startRun = function () {
    this.closeModals();
    var startIdx = this.getSelectedWorldIndex();
    var startW = GG.WORLDS[startIdx];

    this.state = 'playing';
    this.speed = CFG.BASE_SPEED + startIdx * 55;
    this.startMetersOffset = startW.startMeters;
    this.meters = startW.startMeters;
    this.runCorn = 0;
    this.runGolden = 0;
    this.runFlips = 0;
    this.runClose = 0;
    this.runMovingPassed = 0;
    this.cornStreak = 0;
    this.streakTimer = 0;
    this.newBest = false;

    this.worldFrom = startIdx;
    this.worldTo = startIdx;
    this.worldBlend = 1;
    this.lastWorldIdx = startIdx;

    this.goat = createGoat();
    this.goat.y = FLOOR_Y - 34;
    this.goat.grounded = true;
    this.goat.gravDir = 1;
    this.goat.flipVisual = 1;

    this.obstacles = [];
    this.corn = [];
    this.pickups = [];
    this.particles.clear();
    this.toasts = [];
    this.toastTimer = 0;
    this.shakeTime = 0;
    this.hitstop = 0;
    this.flashAlpha = 0;

    this.spawner.reset(!this.saveData.tutorialDone);
    this.tutStep = this.saveData.tutorialDone ? 3 : 0;
    this.tutTimer = 0;

    this.saveData.totalRuns++;
    GG.Storage.save();

    // Seed initial patterns ahead
    while (this.spawner.nextX < this.viewMaxX + 900) {
      this.spawner.spawnNext(
        this.obstacles, this.corn, this.pickups,
        this.worldTo, this.meters, this.speed,
        !this.saveData.tutorialDone, this.goat.hasShield
      );
    }

    GG.Audio.setWorld(startIdx);
    GG.Audio.startMusic();
    GG.Audio.setMusicDuck(false);
    this.queueToast(startW.name, startW.subtitle, startW.accent);
    this.updateHUDVisibility();
    this.updateHUDValues();
  };

  Game.prototype.pauseGame = function () {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    GG.Audio.setMusicDuck(true);
    this.updateHUDVisibility();
  };

  Game.prototype.resumeGame = function () {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.lastTs = 0; // prevent dt jump
    GG.Audio.setMusicDuck(false);
    this.updateHUDVisibility();
  };

  Game.prototype.toggleMute = function () {
    this.saveData.muted = !this.saveData.muted;
    GG.Audio.setMuted(this.saveData.muted);
    GG.Storage.save();
    this.syncMuteButtons();
  };

  Game.prototype.syncMuteButtons = function () {
    var muted = this.saveData.muted;
    var ids = ['btnMuteTitle', 'btnMuteHud', 'btnMutePause'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      el.classList.toggle('is-muted', muted);
      el.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
      el.setAttribute('title', muted ? 'Unmute' : 'Mute');
      var onIcon = el.querySelector('.icon-sound-on');
      var offIcon = el.querySelector('.icon-sound-off');
      if (onIcon) onIcon.style.display = muted ? 'none' : 'block';
      if (offIcon) offIcon.style.display = muted ? 'block' : 'none';
    }
  };

  Game.prototype.flipGravity = function () {
    var g = this.goat;
    if (g.dead || g.flipCooldown > 0) return;

    g.gravDir = -g.gravDir;
    g.grounded = false;
    g.flipCooldown = CFG.FLIP_COOLDOWN;
    // Snappy initial launch impulse in new direction for crisp game feel!
    g.vy = g.gravDir * Math.max(255, Math.abs(g.vy) * 0.18 + 245);
    // Squash & stretch anticipation
    g.scaleX = 0.78;
    g.scaleY = 1.32;
    g.earVel = -g.gravDir * 7.5;

    this.runFlips++;
    if (this.tutStep === 0) {
      this.tutStep = 1;
      this.tutTimer = 0;
    }

    var skin = GG.getSkin(this.saveData.selectedSkin);
    this.particles.burst(g.x, g.y, 7, {
      colors: [skin.trail, '#ffffff', skin.scarfB],
      shape: 'circle',
      speedMin: 40,
      speedMax: 135,
      lifeMin: 0.2,
      lifeMax: 0.42,
      biasX: -85
    });
    this.particles.spawn({
      x: g.x, y: g.y, size: 22, life: 0.3, color: skin.trail, shape: 'ring'
    });

    GG.Audio.playFlip(g.gravDir === -1);
  };

  Game.prototype.triggerShake = function (mag, dur) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, dur);
  };

  Game.prototype.queueToast = function (title, sub, color) {
    this.toasts.push({ title: title, sub: sub || '', color: color || '#ffd166' });
    this.showNextToastIfIdle();
  };

  Game.prototype.showNextToastIfIdle = function () {
    var el = document.getElementById('gameToast');
    if (!el || this.toastTimer > 0 || this.toasts.length === 0) return;
    var t = this.toasts.shift();
    el.querySelector('.toast-title').textContent = t.title;
    el.querySelector('.toast-sub').textContent = t.sub;
    el.style.setProperty('--toast-accent', t.color);
    el.classList.add('show');
    this.toastTimer = 2.4;
  };

  Game.prototype.getMissionProgress = function (m) {
    var d = this.saveData;
    switch (m.type) {
      case 'run_corn': return this.runCorn;
      case 'run_flips': return this.runFlips;
      case 'run_dist': return Math.floor(this.meters);
      case 'run_close': return this.runClose;
      case 'run_moving': return this.runMovingPassed;
      case 'total_corn': return d.totalCorn;
      case 'total_golden': return d.totalGolden;
      case 'total_shields_used': return d.totalShieldsUsed;
      default: return 0;
    }
  };

  Game.prototype.checkMissions = function () {
    var d = this.saveData;
    var changed = false;
    for (var i = d.activeMissions.length - 1; i >= 0; i--) {
      var id = d.activeMissions[i];
      var m = null;
      for (var j = 0; j < GG.MISSIONS.length; j++) {
        if (GG.MISSIONS[j].id === id) { m = GG.MISSIONS[j]; break; }
      }
      if (!m) continue;
      if (this.getMissionProgress(m) >= m.target) {
        d.completedMissions.push(m.id);
        d.activeMissions.splice(i, 1);
        d.corn += m.reward;
        changed = true;
        this.queueToast('Mission Complete!', m.title + ' (+' + m.reward + ' corn)', '#72efdd');
        GG.Audio.playMissionComplete();
      }
    }
    if (changed) {
      GG.Storage.refillMissions();
      GG.Storage.save();
      this.updateTopCurrencies();
    }
  };

  Game.prototype.handleCrash = function (hitX, hitY) {
    var g = this.goat;
    if (g.hasShield) {
      // Dramatic shield shatter saves the day!
      g.hasShield = false;
      g.invulnTimer = CFG.INVULN_TIME;
      this.hitstop = 0.07;
      this.flashAlpha = 0.36;
      this.triggerShake(13, 0.32);
      this.saveData.totalShieldsUsed++;
      GG.Storage.save();
      this.particles.burst(g.x, g.y, 20, {
        colors: ['#8efcff', '#38c8ff', '#ffffff'],
        shape: 'shard',
        speedMin: 120,
        speedMax: 360,
        lifeMin: 0.35,
        lifeMax: 0.72,
        gravity: 340
      });
      this.particles.popup(g.x + 12, g.y - 44, 'SAVED!', '#9ffcff', 1.25);
      GG.Audio.playShieldBreak();
      this.checkMissions();
      return;
    }

    // Actual Game Over
    g.dead = true;
    g.vy = -g.gravDir * 290;
    this.state = 'gameover';
    this.gameoverGuard = CFG.RETRY_GUARD_TIME;
    this.hitstop = 0.095;
    this.flashAlpha = 0.45;
    this.triggerShake(18, 0.45);
    GG.Audio.playCrash();
    GG.Audio.setMusicDuck(true);

    this.particles.burst(hitX, hitY, 18, {
      colors: ['#ffe066', '#ff8c69', '#ffffff'],
      shape: 'star',
      speedMin: 90,
      speedMax: 300,
      lifeMin: 0.35,
      lifeMax: 0.75,
      gravity: 420
    });

    // Save high score & check newly unlocked worlds
    var dist = Math.floor(this.meters);
    if (dist > this.saveData.bestDist) {
      this.saveData.bestDist = dist;
      this.newBest = true;
    }
    var unlockedW = GG.Storage.unlockWorldIfReached(dist);
    if (unlockedW.length) {
      this.queueToast('World Unlocked!', unlockedW[0].name + ' is now selectable!', unlockedW[0].accent);
    }
    this.checkMissions();
    GG.Storage.save();

    this.populateGameOver();
    this.updateHUDVisibility();
    this.updateTopCurrencies();
  };

  Game.prototype.updateGoatPhysics = function (dt, isPlaying) {
    var g = this.goat;
    if (g.flipCooldown > 0) g.flipCooldown -= dt;
    if (g.invulnTimer > 0) g.invulnTimer -= dt;
    if (g.happyTimer > 0) g.happyTimer -= dt;
    if (g.closeTimer > 0) g.closeTimer -= dt;

    if (!g.dead) {
      g.vy += CFG.GRAVITY * g.gravDir * dt;
      g.vy = Math.max(-CFG.MAX_FALL_SPEED, Math.min(CFG.MAX_FALL_SPEED, g.vy));
      g.y += g.vy * dt;

      var minY = CEIL_Y + 34;
      var maxY = FLOOR_Y - 34;
      var wasGrounded = g.grounded;

      if (g.y >= maxY) {
        g.y = maxY;
        if (g.gravDir === 1 && !wasGrounded && Math.abs(g.vy) > 160) {
          g.scaleX = 1.32;
          g.scaleY = 0.72;
          g.earVel = 6.2;
          if (isPlaying) GG.Audio.playLand();
          this.particles.dustPuff(g.x, FLOOR_Y - 4, 1);
        }
        g.vy = 0;
        g.grounded = true;
      } else if (g.y <= minY) {
        g.y = minY;
        if (g.gravDir === -1 && !wasGrounded && Math.abs(g.vy) > 160) {
          g.scaleX = 1.32;
          g.scaleY = 0.72;
          g.earVel = -6.2;
          if (isPlaying) GG.Audio.playLand();
          this.particles.dustPuff(g.x, CEIL_Y + 4, -1);
        }
        g.vy = 0;
        g.grounded = true;
      } else {
        g.grounded = false;
      }

      // Running gallop cycle
      var cycleSpeed = (isPlaying ? this.speed : 310) * 0.044;
      g.runCycle += dt * cycleSpeed;
    } else {
      // Gentle tumble bounce after bonk
      g.vy += 1200 * dt;
      g.y = Math.max(CEIL_Y + 34, Math.min(FLOOR_Y - 34, g.y + g.vy * dt));
    }

    // Spring squash & stretch recovery
    var stiffness = 210;
    var damping = 14;
    g.scaleVx += ((1 - g.scaleX) * stiffness - g.scaleVx * damping) * dt;
    g.scaleVy += ((1 - g.scaleY) * stiffness - g.scaleVy * damping) * dt;
    g.scaleX += g.scaleVx * dt;
    g.scaleY += g.scaleVy * dt;

    // Smooth flip orientation (1 upright on floor, -1 upright on ceiling!)
    var targetFlip = g.gravDir;
    g.flipVisual += (targetFlip - g.flipVisual) * Math.min(1, dt * 16);

    // Floppy ear spring physics
    var targetEar = g.grounded ? Math.sin(g.runCycle * 1.1) * 0.22 : (g.vy * 0.0005 * g.gravDir);
    g.earVel += ((targetEar - g.earAngle) * 110 - g.earVel * 9) * dt;
    g.earAngle += g.earVel * dt;

    // Scarf ribbon trailing simulation
    var neckX = g.x + 12;
    var neckY = g.y + (-4 * g.flipVisual);
    g.scarf[0].x = neckX;
    g.scarf[0].y = neckY;
    var windX = -(isPlaying ? this.speed : 260) * 0.036;
    for (var i = 1; i < g.scarf.length; i++) {
      var prev = g.scarf[i - 1];
      var cur = g.scarf[i];
      cur.x = prev.x - 11;
      var wave = Math.sin(this.time * 13 - i * 0.9) * (3.2 + i * 0.9);
      cur.y += ((prev.y + wave + (g.vy * -0.012)) - cur.y) * Math.min(1, dt * 18);
      cur.x += windX * dt * 2;
    }
  };

  Game.prototype.update = function (rawDt) {
    var dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.time += dt;

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) this.shakeMag = 0;
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        var el = document.getElementById('gameToast');
        if (el) el.classList.remove('show');
        this.showNextToastIfIdle();
      }
    }

    if (this.state === 'intro') {
      this.introTime += dt;
      this.scroll += 160 * dt;
      this.particles.update(dt, 0.35);
      // Cute animated intro hop & mini gravity flip!
      this.goat.x = CFG.GOAT_X + Math.sin(Math.min(1, this.introTime / 1.4) * Math.PI * 0.5) * 20 - 20;
      if (this.introTime > 0.85 && this.introTime < 0.92 && this.goat.gravDir === 1) {
        this.goat.gravDir = -1;
        this.goat.vy = -420;
        this.goat.scaleX = 0.8;
        this.goat.scaleY = 1.28;
        this.particles.burst(this.goat.x, this.goat.y, 10, { colors: ['#fff6c2', '#ffd166', '#ffffff'], shape: 'star' });
      }
      if (this.introTime > 1.75 && this.introTime < 1.82 && this.goat.gravDir === -1) {
        this.goat.gravDir = 1;
        this.goat.vy = 420;
        this.goat.scaleX = 0.8;
        this.goat.scaleY = 1.28;
        this.particles.burst(this.goat.x, this.goat.y, 10, { colors: ['#fff6c2', '#ffd166', '#ffffff'], shape: 'star' });
      }
      this.updateGoatPhysics(dt, false);
      if (this.introTime >= CFG.INTRO_DURATION) {
        this.finishIntro();
      }
      return;
    }

    if (this.state === 'title') {
      this.scroll += 235 * dt;
      this.particles.update(dt, 0.42);
      // Cheerful autonomous gravity flips on title backdrop
      this.demoFlipTimer -= dt;
      if (this.demoFlipTimer <= 0 && !this.activeModal) {
        this.demoFlipTimer = 2.8 + Math.random() * 1.4;
        this.goat.gravDir = -this.goat.gravDir;
        this.goat.vy = this.goat.gravDir * 280;
        this.goat.scaleX = 0.8;
        this.goat.scaleY = 1.28;
      }
      this.updateGoatPhysics(dt, false);
      return;
    }

    if (this.state === 'paused') {
      return;
    }

    if (this.state === 'gameover') {
      if (this.gameoverGuard > 0) this.gameoverGuard -= dt;
      this.particles.update(dt, 0.15);
      this.updateGoatPhysics(dt, false);
      return;
    }

    // Hitstop freeze frame for juicy impact feel!
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    // --- Active Gameplay Update ---
    var distSinceStart = this.meters - this.startMetersOffset;
    var targetSpeed = CFG.BASE_SPEED + (CFG.MAX_SPEED - CFG.BASE_SPEED) *
      (1 - Math.exp(-(this.meters) / (CFG.SPEED_RAMP_DIST * 0.55)));
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 2.5);

    var dx = this.speed * dt;
    this.scroll += dx;
    this.meters += dx / CFG.PX_PER_METER;
    this.spawner.nextX -= dx;

    // Streak timer decay
    if (this.streakTimer > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) this.cornStreak = 0;
    }

    // Smooth World Transition checks
    var targetWorldIdx = GG.getWorldIndexAtDistance(this.meters);
    if (targetWorldIdx !== this.lastWorldIdx && targetWorldIdx > this.lastWorldIdx) {
      this.worldFrom = this.worldTo;
      this.worldTo = targetWorldIdx;
      this.worldBlend = 0;
      this.lastWorldIdx = targetWorldIdx;
      var nw = GG.WORLDS[targetWorldIdx];
      GG.Audio.setWorld(targetWorldIdx);
      GG.Audio.playWorldChange();
      GG.Storage.unlockWorldIfReached(this.meters);
      this.queueToast('Entering ' + nw.name + '!', nw.subtitle, nw.accent);
      this.particles.burst(this.goat.x + 120, 360, 22, {
        colors: [nw.accent, '#ffffff', '#ffe999'],
        shape: 'star',
        speedMin: 110,
        speedMax: 340,
        lifeMin: 0.45,
        lifeMax: 0.9
      });
    }
    if (this.worldBlend < 1) {
      this.worldBlend = Math.min(1, this.worldBlend + dt / 2.2);
    }

    // Tutorial gentle auto-advance
    if (this.tutStep < 3) {
      this.tutTimer += dt;
      if (this.tutStep === 1 && this.tutTimer > 4.2) {
        this.tutStep = 2;
        this.tutTimer = 0;
      } else if ((this.tutStep === 2 && this.tutTimer > 5.0) || distSinceStart > 160) {
        this.tutStep = 3;
        this.saveData.tutorialDone = true;
        GG.Storage.save();
      }
    }

    // Update goat
    this.updateGoatPhysics(dt, true);

    // Subtle trail sparkles while flipping mid-air
    if (!this.goat.grounded && Math.random() < 0.45) {
      var skin = GG.getSkin(this.saveData.selectedSkin);
      this.particles.spawn({
        x: this.goat.x - 16 + (Math.random() - 0.5) * 14,
        y: this.goat.y + (Math.random() - 0.5) * 18,
        vx: -this.speed * 0.25,
        vy: (Math.random() - 0.5) * 20,
        size: 4 + Math.random() * 4,
        life: 0.28,
        color: skin.trail,
        shape: skin.id === 'astral' || skin.id === 'sunbeam' ? 'star' : 'circle'
      });
    }

    // Spawn ahead
    while (this.spawner.nextX < this.viewMaxX + 750) {
      this.spawner.spawnNext(
        this.obstacles, this.corn, this.pickups,
        this.worldTo, this.meters, this.speed,
        !this.saveData.tutorialDone, this.goat.hasShield
      );
    }

    // Generous forgiving goat hitbox
    var gx = this.goat.x + 2;
    var gy = this.goat.y;
    var gr = 24;

    // Update & collide obstacles
    var i, o;
    for (i = this.obstacles.length - 1; i >= 0; i--) {
      o = this.obstacles[i];
      o.x -= dx;

      if (o.kind === 'orb') {
        o.phase += o.freq * dt;
        o.y = o.baseY + Math.sin(o.phase) * o.amp;
      } else if (o.kind === 'sliderGate') {
        o.phase += o.freq * dt;
        o.center = o.baseCenter + Math.sin(o.phase) * o.amp;
      } else if (o.kind === 'spinner') {
        o.rot += o.vrot * dt;
      }

      if (o.x < this.viewMinX - 220) {
        this.obstacles.splice(i, 1);
        continue;
      }

      var hit = false;
      var closeHit = false;
      var pad = 6; // forgiving inset
      var nearPad = 32;

      if (o.kind === 'pillar') {
        hit = circleRectHit(gx, gy, gr, o.x + pad, o.y + pad, o.w - pad * 2, o.h - pad * 2);
        if (!hit && !o.closeChecked) {
          closeHit = circleRectHit(gx, gy, gr + nearPad, o.x, o.y, o.w, o.h);
        }
      } else if (o.kind === 'sliderGate') {
        var topH = Math.max(0, o.center - o.gapH * 0.5 - CEIL_Y);
        var botY = o.center + o.gapH * 0.5;
        var botH = Math.max(0, FLOOR_Y - botY);
        hit = circleRectHit(gx, gy, gr, o.x + pad, CEIL_Y, o.w - pad * 2, Math.max(0, topH - pad)) ||
              circleRectHit(gx, gy, gr, o.x + pad, botY + pad, o.w - pad * 2, Math.max(0, botH - pad));
      } else if (o.kind === 'orb' || o.kind === 'spinner') {
        var ddx = gx - o.x;
        var ddy = gy - o.y;
        var hitR = (o.r * 0.8) + gr;
        var closeR = o.r + gr + 32;
        var d2 = ddx * ddx + ddy * ddy;
        hit = d2 <= hitR * hitR;
        if (!hit && !o.closeChecked && d2 <= closeR * closeR) {
          closeHit = true;
        }
      }

      if (hit && this.goat.invulnTimer <= 0) {
        this.handleCrash(gx, gy);
        return;
      }

      if (closeHit && o.x + (o.w || o.r) < gx + 45) {
        o.closeChecked = true;
        this.runClose++;
        this.runCorn += 1;
        this.saveData.corn += 1;
        this.saveData.totalCorn += 1;
        this.goat.closeTimer = 0.45;
        this.particles.popup(gx + 10, gy - 44, 'CLOSE! +1', '#a8fffa', 0.95);
        GG.Audio.playCloseCall();
      }

      if (!o.passed && o.x + (o.w || o.r) < gx - 24) {
        o.passed = true;
        if (o.moving) this.runMovingPassed++;
      }
    }

    // Update & collect corn
    for (i = this.corn.length - 1; i >= 0; i--) {
      var c = this.corn[i];
      c.x -= dx;
      if (c.collected || c.x < this.viewMinX - 80) {
        this.corn.splice(i, 1);
        continue;
      }
      var cdx = gx - c.x;
      var cdy = gy - (c.y + Math.sin(this.time * 4.2 + c.phase) * 5);
      var dist = Math.hypot(cdx, cdy);

      // Gentle magnet pull when close!
      if (dist < CFG.CORN_MAGNET_R + 28 && dist > 1) {
        var pull = (1 - dist / (CFG.CORN_MAGNET_R + 28)) * 420 * dt;
        c.x += (cdx / dist) * pull;
        c.y += (cdy / dist) * pull;
      }

      if (dist < c.r + gr + 16) {
        c.collected = true;
        var val = c.golden ? 5 : 1;
        this.runCorn += val;
        this.saveData.corn += val;
        this.saveData.totalCorn += val;
        this.goat.happyTimer = 0.28;
        this.streakTimer = 1.4;
        this.cornStreak++;

        if (c.golden) {
          this.runGolden++;
          this.saveData.totalGolden++;
          GG.Audio.playGoldenCorn();
          this.particles.burst(c.x, c.y, 16, {
            colors: ['#fff6a0', '#ffd166', '#ffffff'],
            shape: 'star',
            speedMin: 80,
            speedMax: 250
          });
          this.particles.popup(c.x, c.y - 24, '+5 GOLD!', '#fff07c', 1.25);
        } else {
          GG.Audio.playCorn(this.cornStreak - 1);
          this.particles.burst(c.x, c.y, 7, {
            colors: ['#ffe97d', '#ffb703', '#ffffff'],
            shape: 'circle',
            speedMin: 50,
            speedMax: 150,
            lifeMin: 0.22,
            lifeMax: 0.44
          });
        }

        if (this.tutStep === 1) {
          this.tutStep = 2;
          this.tutTimer = 0;
        }
        this.corn.splice(i, 1);
      }
    }

    // Update & collect Shield pickups
    for (i = this.pickups.length - 1; i >= 0; i--) {
      var p = this.pickups[i];
      p.x -= dx;
      if (p.collected || p.x < this.viewMinX - 80) {
        this.pickups.splice(i, 1);
        continue;
      }
      var pdx = gx - p.x;
      var pdy = gy - (p.baseY + Math.sin(this.time * 3.8 + p.phase) * 7);
      if (Math.hypot(pdx, pdy) < p.r + gr + 16) {
        p.collected = true;
        this.goat.hasShield = true;
        this.goat.happyTimer = 0.5;
        GG.Audio.playShieldPickup();
        this.particles.burst(p.x, p.baseY, 16, {
          colors: ['#9ffcff', '#38c8ff', '#ffffff'],
          shape: 'star',
          speedMin: 80,
          speedMax: 240
        });
        this.particles.popup(p.x, p.baseY - 32, 'SHIELD ON!', '#9ffcff', 1.2);
        if (this.tutStep === 2) {
          this.tutStep = 3;
          this.saveData.tutorialDone = true;
          GG.Storage.save();
        }
        this.pickups.splice(i, 1);
      }
    }

    this.particles.update(dt, (this.speed - CFG.BASE_SPEED) / (CFG.MAX_SPEED - CFG.BASE_SPEED));
    this.checkMissions();
    this.updateHUDValues();
  };

  Game.prototype.renderTutorialOverlay = function (ctx) {
    if (this.state !== 'playing' || this.tutStep >= 3) return;
    ctx.save();
    var pulse = 1 + Math.sin(this.time * 6) * 0.06;
    var cx = Math.max(this.goat.x + 155, 420);
    var cy = this.tutStep === 0 ? 310 : (this.tutStep === 1 ? 260 : 340);
    var title = this.tutStep === 0 ? 'TAP / SPACE TO FLIP!' :
                (this.tutStep === 1 ? 'COLLECT CORN FOR SKINS!' : 'SHIELD SAVES YOU!');
    var sub = this.tutStep === 0 ? 'Flip between floor & ceiling' :
              (this.tutStep === 1 ? 'Grab golden cobs for +5!' : 'Protects against 1 hit');

    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);

    // Friendly pill badge
    ctx.fillStyle = 'rgba(28, 19, 14, 0.72)';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-165, -42, 330, 84, 24) : ctx.rect(-165, -42, 330, 84);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 22px "Trebuchet MS", "Nunito", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffe985';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 0, -11);

    ctx.font = '600 15px "Trebuchet MS", "Nunito", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#fff8ea';
    ctx.fillText(sub, 0, 18);

    // Animated upward flip arrow on step 0
    if (this.tutStep === 0) {
      var ay = -68 - Math.abs(Math.sin(this.time * 6)) * 14;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(0, ay - 22);
      ctx.lineTo(18, ay);
      ctx.lineTo(7, ay);
      ctx.lineTo(7, ay + 16);
      ctx.lineTo(-7, ay + 16);
      ctx.lineTo(-7, ay);
      ctx.lineTo(-18, ay);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  Game.prototype.render = function () {
    var ctx = this.ctx;
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Screen shake
    var sx = 0, sy = 0;
    if (this.shakeTime > 0 && this.shakeMag > 0) {
      sx = (Math.random() - 0.5) * this.shakeMag * 2;
      sy = (Math.random() - 0.5) * this.shakeMag * 2;
    }

    ctx.translate(sx, sy);
    ctx.scale(this.viewScale, this.viewScale);
    ctx.translate(-this.viewMinX, 0);

    // 1. Cinematic Parallax Background
    GG.drawBackground(ctx, this.scroll, this.time, this.viewMinX, this.viewMaxX, this.worldFrom, this.worldTo, this.worldBlend);

    // 2. Ambient Floating Pollen / Sugar Sparkles / Stardust
    var activeWorld = GG.WORLDS[this.worldTo] || GG.WORLDS[0];
    this.particles.drawAmbient(ctx, activeWorld.particleColor, this.time, activeWorld.id === 'starry');

    // 3. Floor & Ceiling Rails
    GG.drawTrackRails(ctx, this.scroll, this.viewMinX, this.viewMaxX, this.worldFrom, this.worldTo, this.worldBlend);

    // 4. Corn & Shield Pickups
    var i;
    for (i = 0; i < this.corn.length; i++) GG.drawCorn(ctx, this.corn[i], this.time);
    for (i = 0; i < this.pickups.length; i++) GG.drawPickup(ctx, this.pickups[i], this.time);

    // 5. Obstacles
    for (i = 0; i < this.obstacles.length; i++) GG.drawObstacle(ctx, this.obstacles[i], this.time);

    // 6. Soft Contact Shadow on active surface
    var shadowSurfY = this.goat.gravDir === 1 ? FLOOR_Y + 3 : CEIL_Y - 2;
    var distSurf = this.goat.gravDir === 1 ? Math.max(0, (FLOOR_Y - 34) - this.goat.y) : Math.max(0, this.goat.y - (CEIL_Y + 34));
    GG.drawGoatShadow(ctx, this.goat.x, shadowSurfY, distSurf, 1);

    // 7. Hero Goat!
    var skin = GG.getSkin(this.saveData.selectedSkin);
    GG.drawGoat(ctx, this.goat, skin, this.time);

    // 8. World-space Particles & Popups
    this.particles.draw(ctx);

    // 9. Diegetic First-time Tutorial Prompt
    this.renderTutorialOverlay(ctx);

    // 10. Subtle Impact Flash
    if (this.flashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(this.viewMinX - 40, -40, this.viewMaxX - this.viewMinX + 80, CFG.VIRTUAL_H + 80);
      ctx.restore();
    }

    // 11. Warm Cinematic Soft Vignette
    var vg = ctx.createRadialGradient(
      (this.viewMinX + this.viewMaxX) * 0.5, CFG.VIRTUAL_H * 0.5, 360,
      (this.viewMinX + this.viewMaxX) * 0.5, CFG.VIRTUAL_H * 0.5, 860
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, activeWorld.id === 'starry' ? 'rgba(6, 10, 32, 0.34)' : 'rgba(54, 30, 12, 0.16)');
    ctx.fillStyle = vg;
    ctx.fillRect(this.viewMinX, 0, this.viewMaxX - this.viewMinX, CFG.VIRTUAL_H);

    ctx.restore();

    // Update live mini skin canvases if Skins modal is open
    if (this.activeModal === 'skinsModal') {
      for (i = 0; i < this.skinCanvases.length; i++) {
        var sc = this.skinCanvases[i];
        var sctx = sc.canvas.getContext('2d');
        sctx.clearRect(0, 0, sc.canvas.width, sc.canvas.height);
        sctx.save();
        var dummy = {
          x: sc.canvas.width * 0.46, y: sc.canvas.height * 0.56, vy: 0,
          gravDir: 1, flipVisual: 1, grounded: true, runCycle: this.time * 6,
          scaleX: 1, scaleY: 1, earAngle: Math.sin(this.time * 4) * 0.1,
          hasShield: false, invulnTimer: 0, happyTimer: 0, closeTimer: 0, dead: false
        };
        GG.drawGoat(sctx, dummy, sc.skin, this.time, { preview: true, scale: 1.05 });
        sctx.restore();
      }
    }
  };

  Game.prototype.updateHUDVisibility = function () {
    var map = {
      introOverlay: this.state === 'intro',
      titleOverlay: this.state === 'title',
      hudOverlay: this.state === 'playing' || this.state === 'paused',
      pauseOverlay: this.state === 'paused',
      gameoverOverlay: this.state === 'gameover'
    };
    for (var id in map) {
      var el = document.getElementById(id);
      if (el) el.classList.toggle('active', map[id]);
    }
  };

  Game.prototype.updateHUDValues = function () {
    var dEl = document.getElementById('hudDist');
    var cEl = document.getElementById('hudCorn');
    var bEl = document.getElementById('hudBest');
    var wEl = document.getElementById('hudWorld');
    var sEl = document.getElementById('hudShield');
    if (dEl) dEl.textContent = Math.floor(this.meters) + 'm';
    if (cEl) cEl.textContent = String(this.runCorn);
    if (bEl) bEl.textContent = Math.max(this.saveData.bestDist, Math.floor(this.meters)) + 'm';
    if (wEl) wEl.textContent = GG.WORLDS[this.worldTo].name;
    if (sEl) sEl.classList.toggle('active', this.goat.hasShield);
  };

  Game.prototype.updateTopCurrencies = function () {
    var tc = document.getElementById('titleCorn');
    var tb = document.getElementById('titleBest');
    var sc = document.getElementById('skinsCorn');
    if (tc) tc.textContent = String(this.saveData.corn);
    if (tb) tb.textContent = this.saveData.bestDist + 'm';
    if (sc) sc.textContent = String(this.saveData.corn);
  };

  Game.prototype.populateGameOver = function () {
    var dist = Math.floor(this.meters);
    document.getElementById('goDist').textContent = dist + 'm';
    document.getElementById('goBest').textContent = this.saveData.bestDist + 'm';
    document.getElementById('goCorn').textContent = '+' + this.runCorn;
    document.getElementById('goWorld').textContent = GG.WORLDS[this.worldTo].name;
    var badge = document.getElementById('goNewBest');
    if (badge) badge.style.display = this.newBest ? 'inline-block' : 'none';

    // Show mini mission progress inside game over card
    var list = document.getElementById('goMissions');
    if (list) {
      list.innerHTML = '';
      var self = this;
      this.saveData.activeMissions.slice(0, 3).forEach(function (id) {
        var m = GG.MISSIONS.filter(function (x) { return x.id === id; })[0];
        if (!m) return;
        var val = Math.min(m.target, self.getMissionProgress(m));
        var pct = Math.round((val / m.target) * 100);
        var row = document.createElement('div');
        row.className = 'mini-mission';
        row.innerHTML =
          '<div class="mm-top"><span>' + m.title + '</span><span class="mm-val">' + val + '/' + m.target + '</span></div>' +
          '<div class="mm-bar"><div class="mm-fill" style="width:' + pct + '%"></div></div>';
        list.appendChild(row);
      });
    }
  };

  Game.prototype.openModal = function (id) {
    this.closeModals();
    var el = document.getElementById(id);
    if (!el) return;
    this.activeModal = id;
    el.classList.add('active');
    if (id === 'skinsModal') this.renderSkinsModal();
    if (id === 'missionsModal') this.renderMissionsModal();
    if (id === 'worldsModal') this.renderWorldsModal();
  };

  Game.prototype.closeModals = function () {
    var mods = document.querySelectorAll('.modal-backdrop');
    for (var i = 0; i < mods.length; i++) mods[i].classList.remove('active');
    this.activeModal = null;
    this.skinCanvases = [];
  };

  Game.prototype.renderSkinsModal = function () {
    var grid = document.getElementById('skinsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    this.skinCanvases = [];
    this.updateTopCurrencies();
    var self = this;
    var d = this.saveData;

    GG.SKINS.forEach(function (skin) {
      var owned = d.unlockedSkins.indexOf(skin.id) !== -1;
      var equipped = d.selectedSkin === skin.id;
      var card = document.createElement('div');
      card.className = 'skin-card' + (equipped ? ' equipped' : (owned ? ' owned' : ' locked'));

      var cv = document.createElement('canvas');
      cv.width = 160;
      cv.height = 112;
      cv.className = 'skin-preview';
      self.skinCanvases.push({ canvas: cv, skin: skin });

      var name = document.createElement('div');
      name.className = 'skin-name';
      name.textContent = skin.name;

      var desc = document.createElement('div');
      desc.className = 'skin-desc';
      desc.textContent = skin.desc;

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-small ' + (equipped ? 'btn-mint' : (owned ? 'btn-sky' : 'btn-gold'));
      if (equipped) {
        btn.textContent = 'EQUIPPED';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = 'EQUIP';
        btn.addEventListener('click', function () {
          GG.Audio.playButton();
          d.selectedSkin = skin.id;
          GG.Storage.save();
          self.renderSkinsModal();
        });
      } else {
        var canBuy = d.corn >= skin.cost;
        btn.textContent = '🌽 ' + skin.cost;
        btn.disabled = !canBuy;
        btn.addEventListener('click', function () {
          if (d.corn < skin.cost) return;
          d.corn -= skin.cost;
          d.unlockedSkins.push(skin.id);
          d.selectedSkin = skin.id;
          GG.Storage.save();
          GG.Audio.playUnlock();
          self.updateTopCurrencies();
          self.renderSkinsModal();
        });
      }

      card.appendChild(cv);
      card.appendChild(name);
      card.appendChild(desc);
      card.appendChild(btn);
      grid.appendChild(card);
    });
  };

  Game.prototype.renderMissionsModal = function () {
    var list = document.getElementById('missionsList');
    if (!list) return;
    list.innerHTML = '';
    var self = this;
    var d = this.saveData;

    var countEl = document.getElementById('missionsDoneCount');
    if (countEl) countEl.textContent = d.completedMissions.length + ' / ' + GG.MISSIONS.length;

    if (d.activeMissions.length === 0) {
      var doneMsg = document.createElement('div');
      doneMsg.className = 'all-done-msg';
      doneMsg.textContent = 'Amazing! You completed every Gravity Goat mission!';
      list.appendChild(doneMsg);
      return;
    }

    d.activeMissions.forEach(function (id) {
      var m = GG.MISSIONS.filter(function (x) { return x.id === id; })[0];
      if (!m) return;
      var val = Math.min(m.target, self.getMissionProgress(m));
      var pct = Math.round((val / m.target) * 100);
      var row = document.createElement('div');
      row.className = 'mission-card';
      row.innerHTML =
        '<div class="mc-info">' +
          '<div class="mc-title">' + m.title + '</div>' +
          '<div class="mc-desc">' + m.desc + '</div>' +
          '<div class="mc-bar"><div class="mc-fill" style="width:' + pct + '%"></div></div>' +
        '</div>' +
        '<div class="mc-right">' +
          '<div class="mc-progress">' + val + ' / ' + m.target + '</div>' +
          '<div class="mc-reward">+' + m.reward + ' 🌽</div>' +
        '</div>';
      list.appendChild(row);
    });
  };

  Game.prototype.renderWorldsModal = function () {
    var grid = document.getElementById('worldsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    var self = this;
    var d = this.saveData;

    GG.WORLDS.forEach(function (w, idx) {
      var unlocked = d.unlockedWorlds.indexOf(w.id) !== -1;
      var selected = d.selectedWorld === w.id;
      var card = document.createElement('div');
      card.className = 'world-card' + (selected ? ' selected' : (unlocked ? '' : ' locked'));
      card.innerHTML =
        '<div class="wc-banner" style="background:' + w.badgeBg + '">' +
          '<span class="wc-num">WORLD ' + (idx + 1) + '</span>' +
          '<div class="wc-name">' + w.name + '</div>' +
          '<div class="wc-sub">' + w.subtitle + '</div>' +
        '</div>';

      var footer = document.createElement('div');
      footer.className = 'wc-footer';
      if (unlocked) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-small ' + (selected ? 'btn-mint' : 'btn-sky');
        btn.textContent = selected ? 'SELECTED' : 'START HERE';
        btn.disabled = selected;
        btn.addEventListener('click', function () {
          GG.Audio.playButton();
          d.selectedWorld = w.id;
          GG.Storage.save();
          self.worldFrom = self.worldTo = idx;
          self.worldBlend = 1;
          GG.Audio.setWorld(idx);
          self.renderWorldsModal();
        });
        footer.appendChild(btn);
      } else {
        var lockText = document.createElement('div');
        lockText.className = 'wc-lock';
        lockText.textContent = 'Reach ' + w.unlockMeters + 'm to unlock';
        footer.appendChild(lockText);
      }
      card.appendChild(footer);
      grid.appendChild(card);
    });
  };

  Game.prototype.startLoop = function () {
    var self = this;
    function frame(ts) {
      if (!self.lastTs) self.lastTs = ts;
      var dt = (ts - self.lastTs) / 1000;
      self.lastTs = ts;
      self.update(dt);
      self.render();
      self.rafId = window.requestAnimationFrame(frame);
    }
    this.rafId = window.requestAnimationFrame(frame);
  };

  window.addEventListener('DOMContentLoaded', function () {
    window.GG_GAME = new Game();
  });
})(window.GG = window.GG || {});
