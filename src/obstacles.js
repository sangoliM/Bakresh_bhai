(function (GG) {
  'use strict';

  var CEIL_Y = GG.CONFIG.CEIL_Y;
  var FLOOR_Y = GG.CONFIG.FLOOR_Y;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function Spawner() {
    this.nextX = 760;
    this.patternIndex = 0;
  }

  Spawner.prototype.reset = function (startTutorial) {
    this.nextX = startTutorial ? 660 : 720;
    this.patternIndex = 0;
  };

  Spawner.prototype.addCornLine = function (cornList, x0, y0, x1, y1, count, arcH, allowGolden) {
    for (var i = 0; i < count; i++) {
      var t = count === 1 ? 0.5 : i / (count - 1);
      var x = x0 + (x1 - x0) * t;
      var y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * (arcH || 0);
      var isGold = allowGolden && i === Math.floor(count / 2) && Math.random() < 0.28;
      cornList.push({
        x: x,
        y: y,
        baseY: y,
        r: isGold ? 21 : 15,
        golden: isGold,
        phase: i * 0.55 + x * 0.01,
        collected: false
      });
    }
  };

  Spawner.prototype.spawnNext = function (obstacles, cornList, pickups, worldIdx, meters, speed, isFirstRun, goatHasShield) {
    var diff = Math.min(1, meters / 1400);
    var minGapX = Math.max(305, 440 - diff * 125) * (speed / 360) * 0.78;
    minGapX = Math.max(295, Math.min(480, minGapX));
    var x = this.nextX;
    var wId = GG.WORLDS[worldIdx].id;

    // Curated gentle first-time patterns so player masters Gravity Goat in 5 seconds!
    if (this.patternIndex === 0) {
      // Gentle first floor obstacle + inviting corn arc leading UP!
      obstacles.push({
        kind: 'pillar', worldId: wId, x: x + 180, y: FLOOR_Y - 125, w: 68, h: 125,
        side: 'floor', moving: false, passed: false, closeChecked: false
      });
      this.addCornLine(cornList, x - 30, FLOOR_Y - 58, x + 160, CEIL_Y + 95, 5, -35, false);
      this.nextX = x + 460;
      this.patternIndex++;
      return;
    }

    if (this.patternIndex === 1) {
      // Ceiling obstacle + corn line dropping back down
      obstacles.push({
        kind: 'pillar', worldId: wId, x: x + 140, y: CEIL_Y, w: 68, h: 138,
        side: 'ceil', moving: false, passed: false, closeChecked: false
      });
      this.addCornLine(cornList, x - 10, CEIL_Y + 95, x + 230, FLOOR_Y - 68, 5, 30, false);
      // Place an early guaranteed Shield pickup for instant delight!
      if (!goatHasShield) {
        pickups.push({
          kind: 'shield', x: x + 365, y: FLOOR_Y - 72, baseY: FLOOR_Y - 72, r: 24, phase: 0, collected: false
        });
      }
      this.nextX = x + 520;
      this.patternIndex++;
      return;
    }

    if (this.patternIndex === 2) {
      // Gentle vertical gate with huge gap
      obstacles.push({
        kind: 'pillar', worldId: wId, x: x + 80, y: FLOOR_Y - 155, w: 72, h: 155,
        side: 'floor', moving: false, passed: false, closeChecked: false
      });
      obstacles.push({
        kind: 'pillar', worldId: wId, x: x + 330, y: CEIL_Y, w: 72, h: 155,
        side: 'ceil', moving: false, passed: false, closeChecked: false
      });
      this.addCornLine(cornList, x + 80, CEIL_Y + 86, x + 310, FLOOR_Y - 82, 5, 0, true);
      this.nextX = x + 590;
      this.patternIndex++;
      return;
    }

    // Dynamic endless pattern mix with fair clearances
    var allowMoving = meters >= 75 || this.patternIndex >= 4;
    var roll = Math.random();
    var pAdvance = minGapX + 210;

    if (allowMoving && roll < 0.28 + diff * 0.16) {
      // MOVING: Oscillating hazard wheel/orb/lollipop patrolling vertically on a clear guide rail
      var topLim = CEIL_Y + 95;
      var botLim = FLOOR_Y - 95;
      var midY = (topLim + botLim) * 0.5;
      var amp = 115 + diff * 55;
      obstacles.push({
        kind: 'orb',
        worldId: wId,
        x: x + 90,
        y: midY,
        baseY: midY,
        amp: Math.min(168, amp),
        freq: 1.55 + diff * 0.75 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
        r: 34,
        trackTop: midY - Math.min(168, amp),
        trackBot: midY + Math.min(168, amp),
        moving: true,
        passed: false,
        closeChecked: false
      });
      // Safe corn ribbon high or low
      var goHigh = Math.random() < 0.5;
      this.addCornLine(cornList, x - 40, goHigh ? CEIL_Y + 56 : FLOOR_Y - 56, x + 210, goHigh ? CEIL_Y + 56 : FLOOR_Y - 56, 4, 0, true);
      pAdvance = minGapX + 200;
    } else if (allowMoving && roll < 0.48 + diff * 0.12) {
      // MOVING: Sliding gate pair moving slowly up & down keeping a guaranteed >= 210px gap!
      var gapH = Math.max(202, 248 - diff * 34);
      var centerBase = (CEIL_Y + FLOOR_Y) * 0.5;
      var slideAmp = 62 + diff * 26;
      obstacles.push({
        kind: 'sliderGate',
        worldId: wId,
        x: x + 120,
        w: 64,
        gapH: gapH,
        baseCenter: centerBase,
        center: centerBase,
        amp: slideAmp,
        freq: 1.35 + diff * 0.55,
        phase: Math.random() * Math.PI * 2,
        moving: true,
        passed: false,
        closeChecked: false
      });
      this.addCornLine(cornList, x + 20, centerBase, x + 220, centerBase, 4, 0, true);
      pAdvance = minGapX + 250;
    } else if (roll < 0.68) {
      // Classic alternating floor/ceiling pillars with generous diagonal flip arc
      var startFloor = Math.random() < 0.5;
      var h1 = 128 + Math.random() * (65 + diff * 48);
      var h2 = 128 + Math.random() * (65 + diff * 48);
      obstacles.push({
        kind: 'pillar', worldId: wId, x: x + 40,
        y: startFloor ? FLOOR_Y - h1 : CEIL_Y,
        w: 68, h: h1, side: startFloor ? 'floor' : 'ceil',
        moving: false, passed: false, closeChecked: false
      });
      obstacles.push({
        kind: 'pillar', worldId: wId, x: x + 310,
        y: startFloor ? CEIL_Y : FLOOR_Y - h2,
        w: 68, h: h2, side: startFloor ? 'ceil' : 'floor',
        moving: false, passed: false, closeChecked: false
      });
      this.addCornLine(cornList,
        x + 20, startFloor ? CEIL_Y + 86 : FLOOR_Y - 86,
        x + 320, startFloor ? FLOOR_Y - 86 : CEIL_Y + 86,
        5, startFloor ? -18 : 18, true
      );
      pAdvance = minGapX + 360;
    } else if (roll < 0.85) {
      // Twin gate (static) with central safe lane + big golden corn opportunity
      var gH = Math.max(198, 240 - diff * 36);
      var gTop = CEIL_Y + 75 + Math.random() * (GG.CONFIG.CORRIDOR_H - gH - 150);
      obstacles.push({
        kind: 'pillar', worldId: wId, x: x + 100,
        y: CEIL_Y, w: 72, h: gTop - CEIL_Y, side: 'ceil',
        moving: false, passed: false, closeChecked: false
      });
      obstacles.push({
        kind: 'pillar', worldId: wId, x: x + 100,
        y: gTop + gH, w: 72, h: FLOOR_Y - (gTop + gH), side: 'floor',
        moving: false, passed: false, closeChecked: false
      });
      this.addCornLine(cornList, x + 20, gTop + gH * 0.5, x + 250, gTop + gH * 0.5, 4, 0, true);
      pAdvance = minGapX + 230;
    } else {
      // Floating mid-lane spinning windmill/lollipop/star-spinner with both top & bottom routes!
      var my = CEIL_Y + GG.CONFIG.CORRIDOR_H * (0.4 + Math.random() * 0.2);
      obstacles.push({
        kind: 'spinner',
        worldId: wId,
        x: x + 110,
        y: my,
        r: 42,
        rot: 0,
        vrot: (Math.random() < 0.5 ? 1 : -1) * (2.6 + diff * 1.4),
        moving: true,
        passed: false,
        closeChecked: false
      });
      var topRoute = Math.random() < 0.5;
      this.addCornLine(cornList,
        x - 10, topRoute ? CEIL_Y + 62 : FLOOR_Y - 62,
        x + 230, topRoute ? CEIL_Y + 62 : FLOOR_Y - 62,
        5, 0, true
      );
      pAdvance = minGapX + 240;
    }

    // Occasional Shield pickup (keeps game exciting & rewarding!)
    if (!goatHasShield && Math.random() < 0.16 && pickups.length < 2) {
      pickups.push({
        kind: 'shield',
        x: x + pAdvance * 0.62,
        y: Math.random() < 0.5 ? CEIL_Y + 95 : FLOOR_Y - 95,
        baseY: 0,
        r: 24,
        phase: Math.random() * Math.PI * 2,
        collected: false
      });
      pickups[pickups.length - 1].baseY = pickups[pickups.length - 1].y;
    }

    this.nextX = x + pAdvance;
    this.patternIndex++;
  };

  GG.ObstacleSpawner = Spawner;

  // --- Rendering ---
  function drawPillarBody(ctx, x, y, w, h, worldId, side) {
    if (h <= 2) return;
    ctx.save();
    if (worldId === 'farm') {
      // Stacked golden hay bales with warm wooden straps!
      var baleG = ctx.createLinearGradient(x, y, x + w, y);
      baleG.addColorStop(0, '#f7c954');
      baleG.addColorStop(0.5, '#e5a332');
      baleG.addColorStop(1, '#b87619');
      ctx.fillStyle = baleG;
      roundRect(ctx, x, y, w, h, 10);
      ctx.fill();
      ctx.strokeStyle = '#754611';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Straps
      ctx.fillStyle = '#8b4513';
      ctx.fillRect(x + 12, y, 7, h);
      ctx.fillRect(x + w - 19, y, 7, h);
      // Hay segment lines
      ctx.strokeStyle = 'rgba(120, 68, 12, 0.5)';
      ctx.lineWidth = 2.5;
      for (var sy = y + 48; sy < y + h - 18; sy += 48) {
        ctx.beginPath();
        ctx.moveTo(x + 3, sy);
        ctx.lineTo(x + w - 3, sy);
        ctx.stroke();
      }
      // Subtle warning rim on active hazard face
      ctx.fillStyle = '#ff6b4a';
      if (side === 'floor') roundRect(ctx, x - 3, y - 4, w + 6, 12, 6);
      else roundRect(ctx, x - 3, y + h - 8, w + 6, 12, 6);
      ctx.fill();
    } else if (worldId === 'candy') {
      // Giant striped wafer + peppermint frosting pillar
      var cG = ctx.createLinearGradient(x, y, x + w, y);
      cG.addColorStop(0, '#fff5f8');
      cG.addColorStop(0.5, '#ff8fc2');
      cG.addColorStop(1, '#d94889');
      ctx.fillStyle = cG;
      roundRect(ctx, x, y, w, h, 14);
      ctx.fill();
      ctx.save();
      roundRect(ctx, x, y, w, h, 14);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (var cy = y - 20; cy < y + h + 30; cy += 36) {
        ctx.beginPath();
        ctx.moveTo(x - 10, cy);
        ctx.lineTo(x + w + 10, cy + 20);
        ctx.lineTo(x + w + 10, cy + 34);
        ctx.lineTo(x - 10, cy + 14);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = '#99265b';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, w, h, 14);
      ctx.stroke();
    } else {
      // Luminous Starry Crystal Pillar
      var sG = ctx.createLinearGradient(x, y, x + w, y);
      sG.addColorStop(0, '#8ffcf5');
      sG.addColorStop(0.45, '#468ef2');
      sG.addColorStop(1, '#313d96');
      ctx.fillStyle = sG;
      roundRect(ctx, x, y, w, h, 12);
      ctx.fill();
      ctx.strokeStyle = '#ffe694';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // Crystal facet sheen
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.fillRect(x + 10, y + 10, 10, Math.max(0, h - 20));
      ctx.fillStyle = '#ffe694';
      if (side === 'floor') roundRect(ctx, x - 3, y - 4, w + 6, 10, 5);
      else roundRect(ctx, x - 3, y + h - 6, w + 6, 10, 5);
      ctx.fill();
    }
    ctx.restore();
  }

  GG.drawObstacle = function (ctx, o, time) {
    if (o.kind === 'pillar') {
      drawPillarBody(ctx, o.x, o.y, o.w, o.h, o.worldId, o.side);
    } else if (o.kind === 'sliderGate') {
      var topH = Math.max(0, o.center - o.gapH * 0.5 - CEIL_Y);
      var botY = o.center + o.gapH * 0.5;
      var botH = Math.max(0, FLOOR_Y - botY);
      // Subtle glowing guide track
      ctx.save();
      ctx.strokeStyle = o.worldId === 'starry' ? 'rgba(130,255,245,0.4)' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(o.x + o.w * 0.5, CEIL_Y);
      ctx.lineTo(o.x + o.w * 0.5, FLOOR_Y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      drawPillarBody(ctx, o.x, CEIL_Y, o.w, topH, o.worldId, 'ceil');
      drawPillarBody(ctx, o.x, botY, o.w, botH, o.worldId, 'floor');
    } else if (o.kind === 'orb') {
      // Clear motion rail telegraphing exact patrol range!
      ctx.save();
      ctx.strokeStyle = o.worldId === 'starry' ? 'rgba(120,255,245,0.38)' : 'rgba(255,245,220,0.48)';
      ctx.lineWidth = 5;
      ctx.setLineDash([10, 9]);
      ctx.beginPath();
      ctx.moveTo(o.x, o.trackTop);
      ctx.lineTo(o.x, o.trackBot);
      ctx.stroke();
      ctx.setLineDash([]);
      // End caps
      ctx.fillStyle = 'rgba(255,245,220,0.6)';
      ctx.beginPath();
      ctx.arc(o.x, o.trackTop, 5, 0, Math.PI * 2);
      ctx.arc(o.x, o.trackBot, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(o.x, o.y);
      ctx.rotate(time * 2.8);
      if (o.worldId === 'farm') {
        // Spinning wooden farm barrel/hay wheel
        ctx.fillStyle = '#c97c36';
        ctx.strokeStyle = '#5c310f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ff6b4a';
        ctx.lineWidth = 5;
        for (var i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(-o.r + 6, 0);
          ctx.lineTo(o.r - 6, 0);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.worldId === 'candy') {
        // Giant bouncy peppermint jawbreaker!
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#c92a6a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ff4d94';
        for (var p = 0; p < 6; p++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, o.r - 2, 0, 0.55);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#fff5f8';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Glowing comet star-orb
        var cg = ctx.createRadialGradient(-8, -8, 4, 0, 0, o.r + 8);
        cg.addColorStop(0, '#fff7cc');
        cg.addColorStop(0.55, '#ff7799');
        cg.addColorStop(1, 'rgba(255, 90, 130, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, o.r + 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff85a2';
        ctx.strokeStyle = '#fff2b0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (var s = 0; s < 12; s++) {
          var a = (s * Math.PI) / 6;
          var rad = s % 2 === 0 ? o.r + 3 : o.r * 0.68;
          if (s === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (o.kind === 'spinner') {
      // Mid-lane spinning hazard with clear central hub and soft glow
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.rot);
      var bladeCol = o.worldId === 'farm' ? '#d9534f' : (o.worldId === 'candy' ? '#ff5ca8' : '#7af7f0');
      var trimCol = o.worldId === 'starry' ? '#2c3d94' : '#fff5de';
      for (var b = 0; b < 4; b++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = bladeCol;
        ctx.strokeStyle = trimCol;
        ctx.lineWidth = 3;
        roundRect(ctx, -10, -o.r, 20, o.r, 8);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#5c3416';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  };

  GG.drawCorn = function (ctx, c, time) {
    if (c.collected) return;
    var bob = Math.sin(time * 4.2 + c.phase) * 5;
    var s = c.golden ? 1.32 : 1;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(Math.sin(time * 2.8 + c.phase) * 0.14);
    ctx.scale(s, s);

    // Warm appetizing glow behind corn
    var glow = ctx.createRadialGradient(0, 0, 2, 0, 0, c.golden ? 30 : 22);
    glow.addColorStop(0, c.golden ? 'rgba(255, 240, 120, 0.85)' : 'rgba(255, 224, 96, 0.48)');
    glow.addColorStop(1, 'rgba(255, 224, 96, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, c.golden ? 30 : 22, 0, Math.PI * 2);
    ctx.fill();

    // Green husk leaves at bottom
    ctx.fillStyle = '#5ec443';
    ctx.beginPath();
    ctx.ellipse(-7, 10, 5.5, 11, -0.55, 0, Math.PI * 2);
    ctx.ellipse(7, 10, 5.5, 11, 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Golden corn cob body
    var cobG = ctx.createLinearGradient(-8, -10, 8, 10);
    cobG.addColorStop(0, c.golden ? '#fff9a8' : '#ffe97d');
    cobG.addColorStop(0.55, c.golden ? '#ffc929' : '#f7ba2b');
    cobG.addColorStop(1, c.golden ? '#e68a00' : '#d98a16');
    ctx.fillStyle = cobG;
    ctx.strokeStyle = c.golden ? '#8f4d00' : '#85510e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -1, 9.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Kernel lines
    ctx.strokeStyle = 'rgba(180, 105, 12, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -11); ctx.lineTo(-4, 9);
    ctx.moveTo(4, -11); ctx.lineTo(4, 9);
    ctx.moveTo(-8, -4); ctx.lineTo(8, -4);
    ctx.moveTo(-8, 3); ctx.lineTo(8, 3);
    ctx.stroke();

    // Specular shine
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-3, -6, 2.5, 5, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Tiny star sparkle on giant Golden Corn
    if (c.golden) {
      ctx.fillStyle = '#ffffff';
      ctx.save();
      ctx.translate(10, -11);
      ctx.rotate(time * 2.5);
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var a = (i * Math.PI) / 4;
        var r = i % 2 === 0 ? 6 : 2.2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  };

  GG.drawPickup = function (ctx, p, time) {
    if (p.collected) return;
    var bob = Math.sin(time * 3.8 + p.phase) * 7;
    ctx.save();
    ctx.translate(p.x, p.y + bob);

    // Outer halo pulse
    var pulse = 1 + Math.sin(time * 5.2) * 0.12;
    var halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 38 * pulse);
    halo.addColorStop(0, 'rgba(130, 248, 255, 0.85)');
    halo.addColorStop(0.55, 'rgba(72, 202, 255, 0.32)');
    halo.addColorStop(1, 'rgba(72, 202, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 38 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Bubble glass sphere
    ctx.fillStyle = 'rgba(180, 252, 255, 0.32)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute shield emblem inside
    ctx.fillStyle = '#38c8ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(12, -8);
    ctx.quadraticCurveTo(12, 7, 0, 14);
    ctx.quadraticCurveTo(-12, 7, -12, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Specular bubble glint
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.ellipse(-8, -9, 4.5, 2.5, -0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };
})(window.GG = window.GG || {});
