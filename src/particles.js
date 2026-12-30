(function (GG) {
  'use strict';

  var MAX_PARTICLES = 180;
  var MAX_POPUPS = 18;
  var AMBIENT_COUNT = 26;

  function ParticleSystem() {
    this.list = [];
    this.popups = [];
    this.ambient = [];
    this.initAmbient();
  }

  ParticleSystem.prototype.initAmbient = function () {
    this.ambient = [];
    for (var i = 0; i < AMBIENT_COUNT; i++) {
      this.ambient.push({
        x: Math.random() * 1600 - 160,
        y: 80 + Math.random() * 560,
        r: 1.8 + Math.random() * 3.6,
        vx: -25 - Math.random() * 55,
        vy: -12 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.28 + Math.random() * 0.5
      });
    }
  };

  ParticleSystem.prototype.clear = function () {
    this.list.length = 0;
    this.popups.length = 0;
  };

  ParticleSystem.prototype.spawn = function (p) {
    if (this.list.length >= MAX_PARTICLES) {
      this.list.shift();
    }
    this.list.push({
      x: p.x,
      y: p.y,
      vx: p.vx || 0,
      vy: p.vy || 0,
      life: p.life || 0.5,
      maxLife: p.life || 0.5,
      size: p.size || 6,
      color: p.color || '#ffffff',
      shape: p.shape || 'circle', // circle, star, ring, leaf, shard
      gravity: p.gravity || 0,
      rot: p.rot || Math.random() * Math.PI * 2,
      vrot: p.vrot || 0,
      drag: p.drag !== undefined ? p.drag : 0.96
    });
  };

  ParticleSystem.prototype.burst = function (x, y, count, opts) {
    opts = opts || {};
    var colors = opts.colors || ['#ffd166', '#fff6c2', '#ffffff'];
    for (var i = 0; i < count; i++) {
      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      var spd = (opts.speedMin || 70) + Math.random() * ((opts.speedMax || 240) - (opts.speedMin || 70));
      this.spawn({
        x: x,
        y: y,
        vx: Math.cos(angle) * spd + (opts.biasX || 0),
        vy: Math.sin(angle) * spd + (opts.biasY || 0),
        life: (opts.lifeMin || 0.28) + Math.random() * ((opts.lifeMax || 0.65) - (opts.lifeMin || 0.28)),
        size: (opts.sizeMin || 3.5) + Math.random() * ((opts.sizeMax || 8) - (opts.sizeMin || 3.5)),
        color: colors[i % colors.length],
        shape: opts.shape || 'circle',
        gravity: opts.gravity || 0,
        vrot: (Math.random() - 0.5) * 10
      });
    }
  };

  ParticleSystem.prototype.dustPuff = function (x, y, gravDir, color) {
    for (var i = 0; i < 8; i++) {
      this.spawn({
        x: x + (Math.random() - 0.5) * 34,
        y: y,
        vx: -80 - Math.random() * 140 + (Math.random() - 0.5) * 60,
        vy: -gravDir * (20 + Math.random() * 90),
        life: 0.28 + Math.random() * 0.25,
        size: 6 + Math.random() * 9,
        color: color || 'rgba(255,244,218,0.85)',
        shape: 'circle',
        drag: 0.92
      });
    }
  };

  ParticleSystem.prototype.popup = function (x, y, text, color, scale) {
    if (this.popups.length >= MAX_POPUPS) {
      this.popups.shift();
    }
    this.popups.push({
      x: x,
      y: y,
      vy: -76,
      text: text,
      color: color || '#fff4b8',
      life: 0.85,
      maxLife: 0.85,
      scale: scale || 1
    });
  };

  ParticleSystem.prototype.update = function (dt, speedRatio) {
    var i, p;
    for (i = this.list.length - 1; i >= 0; i--) {
      p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.list.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      var dragF = Math.pow(p.drag, dt * 60);
      p.vx *= dragF;
      p.vy *= dragF;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    for (i = this.popups.length - 1; i >= 0; i--) {
      var pp = this.popups[i];
      pp.life -= dt;
      if (pp.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      pp.y += pp.vy * dt;
      pp.vy *= Math.pow(0.93, dt * 60);
    }

    // Ambient floating pollen / sugar sparkles / stardust
    var mult = 0.6 + (speedRatio || 0.4) * 1.1;
    for (i = 0; i < this.ambient.length; i++) {
      var a = this.ambient[i];
      a.phase += dt * 2.1;
      a.x += a.vx * mult * dt;
      a.y += (a.vy + Math.sin(a.phase) * 18) * dt;
      if (a.x < -220) {
        a.x = 1520;
        a.y = 100 + Math.random() * 520;
      }
      if (a.y < 70) a.y = 630;
      if (a.y > 650) a.y = 85;
    }
  };

  function drawStar(ctx, r) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var ang = (i * Math.PI) / 4;
      var rad = i % 2 === 0 ? r : r * 0.42;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
  }

  ParticleSystem.prototype.drawAmbient = function (ctx, color, time, isStarry) {
    ctx.save();
    for (var i = 0; i < this.ambient.length; i++) {
      var a = this.ambient[i];
      var tw = 0.55 + 0.45 * Math.sin(a.phase * 1.6 + time * 1.2);
      ctx.globalAlpha = a.alpha * tw;
      ctx.fillStyle = color;
      if (isStarry && i % 3 === 0) {
        ctx.save();
        ctx.translate(a.x, a.y);
        drawStar(ctx, a.r * 1.8);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  ParticleSystem.prototype.draw = function (ctx) {
    ctx.save();
    var i, p, t;
    for (i = 0; i < this.list.length; i++) {
      p = this.list[i];
      t = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.shape === 'ring') {
        var rr = p.size * (1 + (1 - t) * 2.8);
        ctx.lineWidth = Math.max(1.2, 4.5 * t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'star') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawStar(ctx, p.size * (0.5 + 0.6 * t));
        ctx.restore();
      } else if (p.shape === 'shard') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        var s = p.size * (0.4 + 0.7 * t);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.75, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.55, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.35 + 0.65 * t), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floating score / status popups
    for (i = 0; i < this.popups.length; i++) {
      var pp = this.popups[i];
      t = Math.max(0, pp.life / pp.maxLife);
      var pop = pp.life > pp.maxLife - 0.14 ? 1 + (1 - (pp.maxLife - pp.life) / 0.14) * 0.35 : 1;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 1.6);
      ctx.translate(pp.x, pp.y);
      ctx.scale(pp.scale * pop, pp.scale * pop);
      ctx.font = '800 22px "Trebuchet MS", "Nunito", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(42, 24, 16, 0.72)';
      ctx.strokeText(pp.text, 0, 0);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };

  GG.Particles = ParticleSystem;
})(window.GG = window.GG || {});
