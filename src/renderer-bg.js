(function (GG) {
  'use strict';

  var CEIL_Y = GG.CONFIG.CEIL_Y;
  var FLOOR_Y = GG.CONFIG.FLOOR_Y;
  var VH = GG.CONFIG.VIRTUAL_H;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpRgb(c1, c2, t) {
    return 'rgb(' +
      Math.round(lerp(c1[0], c2[0], t)) + ',' +
      Math.round(lerp(c1[1], c2[1], t)) + ',' +
      Math.round(lerp(c1[2], c2[2], t)) + ')';
  }

  // Draw deterministic stars for Starry Sky
  var STARS = [];
  for (var si = 0; si < 72; si++) {
    STARS.push({
      x: (si * 197.3) % 1800 - 200,
      y: 70 + ((si * 83.7) % 440),
      r: 1.2 + (si % 4) * 0.85,
      tw: (si * 1.7) % (Math.PI * 2)
    });
  }

  function drawCloud(ctx, x, y, scale, topCol, botCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = botCol;
    ctx.beginPath();
    ctx.ellipse(0, 12, 68, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = topCol;
    ctx.beginPath();
    ctx.arc(-32, 4, 26, 0, Math.PI * 2);
    ctx.arc(0, -10, 34, 0, Math.PI * 2);
    ctx.arc(34, 2, 27, 0, Math.PI * 2);
    ctx.arc(54, 12, 18, 0, Math.PI * 2);
    ctx.arc(-52, 12, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmLayer(ctx, scroll, time, minX, maxX, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Warm golden sun with soft halo & volumetric rays
    var sunX = minX + (maxX - minX) * 0.72;
    var sunY = 215;
    var sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 270);
    sunGlow.addColorStop(0, 'rgba(255, 251, 214, 0.96)');
    sunGlow.addColorStop(0.22, 'rgba(255, 228, 148, 0.65)');
    sunGlow.addColorStop(0.55, 'rgba(255, 198, 112, 0.18)');
    sunGlow.addColorStop(1, 'rgba(255, 198, 112, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 270, 0, Math.PI * 2);
    ctx.fill();

    // Soft rotating god-rays
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(time * 0.035);
    for (var r = 0; r < 8; r++) {
      ctx.rotate(Math.PI / 4);
      var rayGrad = ctx.createLinearGradient(0, 0, 0, 560);
      rayGrad.addColorStop(0, 'rgba(255, 248, 200, 0.15)');
      rayGrad.addColorStop(1, 'rgba(255, 248, 200, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(-26, 40);
      ctx.lineTo(26, 40);
      ctx.lineTo(110, 560);
      ctx.lineTo(-110, 560);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sun core
    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
    ctx.fill();

    // Puffy sunlit clouds
    var cSpan = 1900;
    for (var ci = 0; ci < 5; ci++) {
      var cx = ((ci * 390 - scroll * 0.06) % cSpan + cSpan) % cSpan + minX - 200;
      var cy = 148 + (ci % 3) * 46;
      drawCloud(ctx, cx, cy, 0.85 + (ci % 2) * 0.35, 'rgba(255,253,246,0.92)', 'rgba(255,222,179,0.72)');
    }

    // Far sage rolling hills + distant windmills
    ctx.fillStyle = '#8ec97e';
    ctx.beginPath();
    ctx.moveTo(minX, FLOOR_Y);
    for (var x = minX; x <= maxX + 80; x += 60) {
      var wx = x + scroll * 0.12;
      var hy = 468 + Math.sin(wx * 0.0042) * 42 + Math.cos(wx * 0.009) * 18;
      ctx.lineTo(x, hy);
    }
    ctx.lineTo(maxX + 80, FLOOR_Y);
    ctx.closePath();
    ctx.fill();

    // Distant rotating farm windmill
    var wmSpan = 980;
    for (var wi = 0; wi < 3; wi++) {
      var wmX = ((wi * 360 - scroll * 0.14) % wmSpan + wmSpan) % wmSpan + minX - 100;
      var wmBaseY = 468 + Math.sin((wmX + scroll * 0.12) * 0.0042) * 38;
      ctx.save();
      ctx.translate(wmX, wmBaseY);
      ctx.fillStyle = '#b97a56';
      ctx.beginPath();
      ctx.moveTo(-14, 16);
      ctx.lineTo(-8, -46);
      ctx.lineTo(8, -46);
      ctx.lineTo(14, 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d9534f';
      ctx.beginPath();
      ctx.arc(0, -46, 9, Math.PI, 0);
      ctx.fill();
      ctx.translate(0, -46);
      ctx.rotate(time * 0.9 + wi);
      ctx.strokeStyle = '#fff5dc';
      ctx.lineWidth = 4;
      for (var bl = 0; bl < 4; bl++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -34);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,244,214,0.8)';
        ctx.fillRect(2, -32, 8, 22);
      }
      ctx.restore();
    }

    // Mid golden-green pasture hills with cozy red barn & trees
    var midGrad = ctx.createLinearGradient(0, 460, 0, FLOOR_Y);
    midGrad.addColorStop(0, '#72b84c');
    midGrad.addColorStop(1, '#4d9434');
    ctx.fillStyle = midGrad;
    ctx.beginPath();
    ctx.moveTo(minX, FLOOR_Y);
    for (var mx = minX; mx <= maxX + 80; mx += 50) {
      var mwx = mx + scroll * 0.28;
      var mhy = 528 + Math.sin(mwx * 0.0055 + 1.2) * 32 + Math.cos(mwx * 0.011) * 14;
      ctx.lineTo(mx, mhy);
    }
    ctx.lineTo(maxX + 80, FLOOR_Y);
    ctx.closePath();
    ctx.fill();

    // Red barns along midground
    var bSpan = 1560;
    for (var bi = 0; bi < 2; bi++) {
      var bx = ((bi * 820 - scroll * 0.28) % bSpan + bSpan) % bSpan + minX - 180;
      var by = 525 + Math.sin((bx + scroll * 0.28) * 0.0055 + 1.2) * 26;
      ctx.save();
      ctx.translate(bx, by);
      // Silo
      ctx.fillStyle = '#e8dfd1';
      ctx.fillRect(36, -66, 26, 76);
      ctx.fillStyle = '#9aa6b2';
      ctx.beginPath();
      ctx.arc(49, -66, 13, Math.PI, 0);
      ctx.fill();
      // Barn body
      ctx.fillStyle = '#d14c3b';
      ctx.fillRect(-44, -42, 82, 56);
      // Barn roof
      ctx.fillStyle = '#8b2f24';
      ctx.beginPath();
      ctx.moveTo(-52, -40);
      ctx.lineTo(-3, -72);
      ctx.lineTo(46, -40);
      ctx.closePath();
      ctx.fill();
      // White trim & cross door
      ctx.strokeStyle = '#fff8ea';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(-18, -22, 30, 34);
      ctx.beginPath();
      ctx.moveTo(-18, -22);
      ctx.lineTo(12, 12);
      ctx.moveTo(12, -22);
      ctx.lineTo(-18, 12);
      ctx.stroke();
      ctx.fillStyle = '#ffe59c';
      ctx.fillRect(-10, -52, 14, 14);
      ctx.restore();
    }

    // Round storybook farm trees
    var tSpan = 1600;
    for (var ti = 0; ti < 7; ti++) {
      var tx = ((ti * 235 + 90 - scroll * 0.36) % tSpan + tSpan) % tSpan + minX - 100;
      var ty = FLOOR_Y - 18;
      ctx.fillStyle = '#6f482b';
      ctx.fillRect(tx - 6, ty - 56, 12, 60);
      ctx.fillStyle = '#3f8a36';
      ctx.beginPath();
      ctx.arc(tx, ty - 70, 30, 0, Math.PI * 2);
      ctx.arc(tx - 18, ty - 58, 22, 0, Math.PI * 2);
      ctx.arc(tx + 18, ty - 58, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#73c754';
      ctx.beginPath();
      ctx.arc(tx - 6, ty - 80, 16, 0, Math.PI * 2);
      ctx.arc(tx + 12, ty - 70, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    // Charming pasture wooden fence scrolling behind rails
    var fStep = 92;
    var fOff = -((scroll * 0.62) % fStep);
    ctx.fillStyle = '#b9834d';
    ctx.fillRect(minX, FLOOR_Y - 38, maxX - minX, 7);
    ctx.fillRect(minX, FLOOR_Y - 22, maxX - minX, 7);
    ctx.fillStyle = '#996534';
    for (var fx = minX + fOff - fStep; fx < maxX + fStep; fx += fStep) {
      ctx.fillRect(fx, FLOOR_Y - 48, 12, 50);
      ctx.fillStyle = '#c9945d';
      ctx.fillRect(fx, FLOOR_Y - 48, 12, 5);
      ctx.fillStyle = '#996534';
    }

    ctx.restore();
  }

  function drawCandyLayer(ctx, scroll, time, minX, maxX, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Dreamy cotton candy glow sun
    var sunX = minX + (maxX - minX) * 0.68;
    var sunY = 230;
    var g = ctx.createRadialGradient(sunX, sunY, 15, sunX, sunY, 260);
    g.addColorStop(0, 'rgba(255, 250, 240, 0.95)');
    g.addColorStop(0.28, 'rgba(255, 198, 224, 0.65)');
    g.addColorStop(0.6, 'rgba(218, 168, 255, 0.22)');
    g.addColorStop(1, 'rgba(218, 168, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 260, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5f8';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();

    // Meringue pastel clouds
    var cSpan = 1900;
    for (var ci = 0; ci < 5; ci++) {
      var cx = ((ci * 390 - scroll * 0.07) % cSpan + cSpan) % cSpan + minX - 200;
      var cy = 152 + (ci % 3) * 44;
      drawCloud(ctx, cx, cy, 0.9 + (ci % 2) * 0.3, 'rgba(255,245,250,0.92)', 'rgba(245,176,220,0.68)');
    }

    // Far pastel frosted peaks
    ctx.fillStyle = '#d98ac4';
    ctx.beginPath();
    ctx.moveTo(minX, FLOOR_Y);
    for (var x = minX; x <= maxX + 100; x += 90) {
      var wx = x + scroll * 0.14;
      var h = 395 + Math.abs(Math.sin(wx * 0.0038)) * 95 + Math.cos(wx * 0.009) * 20;
      ctx.lineTo(x, h);
    }
    ctx.lineTo(maxX + 100, FLOOR_Y);
    ctx.closePath();
    ctx.fill();

    // Midground waffle-cone mesas with frosting caps
    var mSpan = 1640;
    for (var mi = 0; mi < 6; mi++) {
      var mx = ((mi * 280 - scroll * 0.27) % mSpan + mSpan) % mSpan + minX - 120;
      var mw = 110 + (mi % 3) * 38;
      var mh = 150 + (mi % 2) * 70;
      ctx.fillStyle = mi % 2 === 0 ? '#e3a572' : '#d68c5a';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.65, FLOOR_Y);
      ctx.lineTo(mx - mw * 0.42, FLOOR_Y - mh);
      ctx.lineTo(mx + mw * 0.42, FLOOR_Y - mh);
      ctx.lineTo(mx + mw * 0.65, FLOOR_Y);
      ctx.closePath();
      ctx.fill();
      // Frosting drip cap
      ctx.fillStyle = mi % 3 === 0 ? '#fff5f9' : '#ff9cc8';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.44, FLOOR_Y - mh);
      ctx.lineTo(mx + mw * 0.44, FLOOR_Y - mh);
      ctx.lineTo(mx + mw * 0.48, FLOOR_Y - mh + 26);
      for (var d = 3; d >= -3; d--) {
        ctx.quadraticCurveTo(mx + d * (mw * 0.13), FLOOR_Y - mh + (d % 2 === 0 ? 48 : 20), mx + (d - 0.5) * (mw * 0.12), FLOOR_Y - mh + 28);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Giant lollipop grove silhouettes
    var lSpan = 1560;
    var lolliCols = ['#ff6ba9', '#5ce1e6', '#ffd166', '#b388ff'];
    for (var li = 0; li < 6; li++) {
      var lx = ((li * 265 + 40 - scroll * 0.42) % lSpan + lSpan) % lSpan + minX - 100;
      var ly = FLOOR_Y - (115 + (li % 3) * 32);
      ctx.fillStyle = '#fff5f0';
      ctx.fillRect(lx - 5, ly, 10, FLOOR_Y - ly);
      ctx.fillStyle = lolliCols[li % lolliCols.length];
      ctx.beginPath();
      ctx.arc(lx, ly, 32, 0, Math.PI * 2);
      ctx.fill();
      // Swirl highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(lx, ly, 19, time * 0.5 + li, time * 0.5 + li + Math.PI * 1.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lx, ly, 9, time * 0.5 + li + 2, time * 0.5 + li + Math.PI * 1.4 + 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawStarryLayer(ctx, scroll, time, minX, maxX, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Soft glowing aurora ribbons
    for (var ai = 0; ai < 2; ai++) {
      ctx.save();
      var aGrad = ctx.createLinearGradient(minX, 140 + ai * 90, maxX, 340 + ai * 60);
      aGrad.addColorStop(0, 'rgba(72, 232, 224, 0)');
      aGrad.addColorStop(0.3, ai === 0 ? 'rgba(92, 240, 214, 0.22)' : 'rgba(182, 128, 255, 0.2)');
      aGrad.addColorStop(0.7, ai === 0 ? 'rgba(130, 180, 255, 0.2)' : 'rgba(90, 230, 230, 0.16)');
      aGrad.addColorStop(1, 'rgba(72, 232, 224, 0)');
      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.moveTo(minX, 260 + ai * 70);
      for (var ax = minX; ax <= maxX + 80; ax += 80) {
        ctx.lineTo(ax, 190 + ai * 80 + Math.sin(ax * 0.005 + time * 0.65 + ai * 2) * 44);
      }
      for (var ax2 = maxX + 80; ax2 >= minX; ax2 -= 80) {
        ctx.lineTo(ax2, 305 + ai * 75 + Math.cos(ax2 * 0.0045 + time * 0.5 + ai) * 34);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Twinkling stars
    var sSpan = 1800;
    for (var i = 0; i < STARS.length; i++) {
      var st = STARS[i];
      var sx = ((st.x - scroll * 0.04) % sSpan + sSpan) % sSpan + minX - 180;
      var tw = 0.45 + 0.55 * Math.sin(time * 2.4 + st.tw);
      ctx.fillStyle = i % 5 === 0 ? 'rgba(170,255,248,' + tw + ')' : 'rgba(255,250,224,' + tw + ')';
      ctx.beginPath();
      ctx.arc(sx, st.y, st.r * (0.8 + 0.3 * tw), 0, Math.PI * 2);
      ctx.fill();
    }

    // Crescent moon with soft dreamy halo
    var moonX = minX + (maxX - minX) * 0.74;
    var moonY = 205;
    var mg = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 210);
    mg.addColorStop(0, 'rgba(255, 248, 200, 0.55)');
    mg.addColorStop(0.45, 'rgba(140, 210, 255, 0.16)');
    mg.addColorStop(1, 'rgba(140, 210, 255, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5cb';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f3673';
    ctx.beginPath();
    ctx.arc(moonX + 16, moonY - 10, 38, 0, Math.PI * 2);
    ctx.fill();

    // Distant ringed pastel planet
    var px = minX + (maxX - minX) * 0.24;
    var py = 200;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 12, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    var pGrad = ctx.createRadialGradient(-10, -10, 4, 0, 0, 28);
    pGrad.addColorStop(0, '#ffd8b5');
    pGrad.addColorStop(1, '#8c6ed6');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 12, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    // Occasional gentle shooting star
    var shootPhase = (time % 5.5) / 5.5;
    if (shootPhase < 0.16) {
      var stT = shootPhase / 0.16;
      var shX = maxX - stT * 780;
      var shY = 120 + stT * 210;
      var shGrad = ctx.createLinearGradient(shX, shY, shX + 110, shY - 30);
      shGrad.addColorStop(0, 'rgba(255,255,230,' + (1 - stT) + ')');
      shGrad.addColorStop(1, 'rgba(255,255,230,0)');
      ctx.strokeStyle = shGrad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(shX + 110, shY - 30);
      ctx.stroke();
    }

    // Floating sky-islands with tiny glowing spires
    var iSpan = 1680;
    for (var ii = 0; ii < 5; ii++) {
      var ix = ((ii * 340 - scroll * 0.22) % iSpan + iSpan) % iSpan + minX - 160;
      var iy = 385 + (ii % 3) * 58 + Math.sin(time * 1.1 + ii * 1.5) * 10;
      ctx.fillStyle = '#334d92';
      ctx.beginPath();
      ctx.moveTo(ix - 56, iy);
      ctx.lineTo(ix + 56, iy);
      ctx.lineTo(ix + 24, iy + 36);
      ctx.lineTo(ix, iy + 48);
      ctx.lineTo(ix - 28, iy + 32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5ee8dc';
      ctx.beginPath();
      ctx.ellipse(ix, iy, 58, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Little glowing crystal tower
      ctx.fillStyle = '#8efcf5';
      ctx.beginPath();
      ctx.moveTo(ix - 10, iy - 2);
      ctx.lineTo(ix, iy - 34);
      ctx.lineTo(ix + 10, iy - 2);
      ctx.closePath();
      ctx.fill();
    }

    // Rolling luminous cloud banks along horizon
    var cbSpan = 1800;
    for (var cbi = 0; cbi < 6; cbi++) {
      var cbx = ((cbi * 310 - scroll * 0.35) % cbSpan + cbSpan) % cbSpan + minX - 200;
      drawCloud(ctx, cbx, FLOOR_Y - 32 + (cbi % 2) * 14, 1.4, 'rgba(130, 178, 232, 0.34)', 'rgba(66, 98, 168, 0.28)');
    }

    ctx.restore();
  }

  function drawRails(ctx, scroll, worldId, minX, maxX, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    var w = maxX - minX;

    if (worldId === 'farm') {
      // Floor: warm soil + lush sunlit grass
      var soilG = ctx.createLinearGradient(0, FLOOR_Y, 0, VH);
      soilG.addColorStop(0, '#8d5529');
      soilG.addColorStop(1, '#5c3416');
      ctx.fillStyle = soilG;
      ctx.fillRect(minX, FLOOR_Y + 12, w, VH - FLOOR_Y);

      // Soil pebbles
      ctx.fillStyle = 'rgba(255,220,165,0.16)';
      var step = 96;
      var off = -(scroll % step);
      for (var px = minX + off - step; px < maxX + step; px += step) {
        ctx.beginPath();
        ctx.ellipse(px + 20, FLOOR_Y + 42, 16, 7, 0, 0, Math.PI * 2);
        ctx.ellipse(px + 68, FLOOR_Y + 64, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Grass rim
      ctx.fillStyle = '#5eb83d';
      ctx.fillRect(minX, FLOOR_Y, w, 20);
      ctx.fillStyle = '#92e05a';
      ctx.fillRect(minX, FLOOR_Y, w, 7);
      // Grass tufts + tiny daisies
      ctx.fillStyle = '#5eb83d';
      for (var gx = minX + off - step; gx < maxX + step; gx += 48) {
        ctx.beginPath();
        ctx.arc(gx + 12, FLOOR_Y + 20, 12, 0, Math.PI);
        ctx.arc(gx + 34, FLOOR_Y + 18, 10, 0, Math.PI);
        ctx.fill();
        if (((Math.round(gx)) & 1) === 0) {
          ctx.fillStyle = '#fff9d6';
          ctx.beginPath();
          ctx.arc(gx + 22, FLOOR_Y + 6, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffbf3b';
          ctx.beginPath();
          ctx.arc(gx + 22, FLOOR_Y + 6, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#5eb83d';
        }
      }

      // Ceiling: cozy timber barn-beam pergola with ivy vines
      var beamG = ctx.createLinearGradient(0, 0, 0, CEIL_Y);
      beamG.addColorStop(0, '#5c3416');
      beamG.addColorStop(1, '#9c6230');
      ctx.fillStyle = beamG;
      ctx.fillRect(minX, 0, w, CEIL_Y - 8);
      ctx.fillStyle = '#c4864b';
      ctx.fillRect(minX, CEIL_Y - 12, w, 12);
      // Trailing sunlit ivy
      ctx.fillStyle = '#5eb83d';
      for (var ix = minX + off - step; ix < maxX + step; ix += 64) {
        ctx.beginPath();
        ctx.ellipse(ix + 16, CEIL_Y - 2, 18, 7, 0.15, 0, Math.PI * 2);
        ctx.ellipse(ix + 46, CEIL_Y - 4, 15, 6, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8d5529';
      for (var bx = minX + off - step; bx < maxX + step; bx += 96) {
        ctx.fillRect(bx, 0, 14, CEIL_Y - 10);
      }
    } else if (worldId === 'candy') {
      var stepC = 96;
      var offC = -(scroll % stepC);
      // Cocoa wafer floor
      ctx.fillStyle = '#733d32';
      ctx.fillRect(minX, FLOOR_Y + 12, w, VH - FLOOR_Y);
      // Wafer grid
      ctx.strokeStyle = 'rgba(255, 200, 160, 0.18)';
      ctx.lineWidth = 3;
      for (var wx = minX + offC - stepC; wx < maxX + stepC; wx += 48) {
        ctx.beginPath();
        ctx.moveTo(wx, FLOOR_Y + 18);
        ctx.lineTo(wx + 48, VH);
        ctx.moveTo(wx + 48, FLOOR_Y + 18);
        ctx.lineTo(wx, VH);
        ctx.stroke();
      }
      // Glossy strawberry frosting top
      ctx.fillStyle = '#ff7eb6';
      ctx.fillRect(minX, FLOOR_Y, w, 18);
      ctx.fillStyle = '#ffd1e6';
      ctx.fillRect(minX, FLOOR_Y, w, 6);
      for (var dx = minX + offC - stepC; dx < maxX + stepC; dx += 48) {
        ctx.fillStyle = '#ff7eb6';
        ctx.beginPath();
        ctx.arc(dx + 14, FLOOR_Y + 18, 12, 0, Math.PI);
        ctx.arc(dx + 38, FLOOR_Y + 15, 9, 0, Math.PI);
        ctx.fill();
        // Pastel sprinkles
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(dx + 10, FLOOR_Y + 8, 7, 3);
        ctx.fillStyle = '#72efdd';
        ctx.fillRect(dx + 30, FLOOR_Y + 10, 7, 3);
      }

      // Ceiling: chocolate & vanilla striped wafer beam
      ctx.fillStyle = '#68352f';
      ctx.fillRect(minX, 0, w, CEIL_Y - 12);
      ctx.fillStyle = '#fff1f7';
      ctx.fillRect(minX, CEIL_Y - 14, w, 14);
      ctx.fillStyle = '#ff6ba9';
      for (var sx = minX + offC - stepC; sx < maxX + stepC; sx += 48) {
        ctx.beginPath();
        ctx.moveTo(sx, CEIL_Y - 14);
        ctx.lineTo(sx + 20, CEIL_Y - 14);
        ctx.lineTo(sx + 10, CEIL_Y);
        ctx.lineTo(sx - 10, CEIL_Y);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Starry Sky: luminous cloud-stone walkway with golden lantern trim
      var stepS = 110;
      var offS = -(scroll % stepS);
      var stG = ctx.createLinearGradient(0, FLOOR_Y, 0, VH);
      stG.addColorStop(0, '#2c4180');
      stG.addColorStop(1, '#182452');
      ctx.fillStyle = stG;
      ctx.fillRect(minX, FLOOR_Y, w, VH - FLOOR_Y);
      ctx.fillStyle = '#5ee8dc';
      ctx.fillRect(minX, FLOOR_Y, w, 7);
      ctx.fillStyle = 'rgba(255, 232, 140, 0.72)';
      ctx.fillRect(minX, FLOOR_Y + 7, w, 3);

      // Glowing star rune plates
      for (var rx = minX + offS - stepS; rx < maxX + stepS; rx += stepS) {
        ctx.fillStyle = 'rgba(130, 240, 255, 0.25)';
        ctx.fillRect(rx + 18, FLOOR_Y + 24, 68, 22);
        ctx.fillStyle = '#ffe89c';
        ctx.beginPath();
        ctx.arc(rx + 52, FLOOR_Y + 35, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ceiling starlight arch beam
      var stCG = ctx.createLinearGradient(0, 0, 0, CEIL_Y);
      stCG.addColorStop(0, '#16224d');
      stCG.addColorStop(1, '#2c4180');
      ctx.fillStyle = stCG;
      ctx.fillRect(minX, 0, w, CEIL_Y - 7);
      ctx.fillStyle = '#6cf0e6';
      ctx.fillRect(minX, CEIL_Y - 7, w, 7);
      ctx.fillStyle = 'rgba(255, 232, 140, 0.72)';
      ctx.fillRect(minX, CEIL_Y - 10, w, 3);
      for (var crx = minX + offS - stepS; crx < maxX + stepS; crx += stepS) {
        ctx.fillStyle = '#ffe89c';
        ctx.beginPath();
        ctx.arc(crx + 55, CEIL_Y - 36, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  GG.drawBackground = function (ctx, scroll, time, minX, maxX, fromIdx, toIdx, blend) {
    var wA = GG.WORLDS[fromIdx] || GG.WORLDS[0];
    var wB = GG.WORLDS[toIdx] || wA;
    var t = Math.max(0, Math.min(1, blend));

    // Smooth blended sky gradient
    var sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, lerpRgb(wA.skyTop, wB.skyTop, t));
    sky.addColorStop(0.55, lerpRgb(wA.skyMid, wB.skyMid, t));
    sky.addColorStop(1, lerpRgb(wA.skyBot, wB.skyBot, t));
    ctx.fillStyle = sky;
    ctx.fillRect(minX, 0, maxX - minX, VH);

    var drawWorld = function (idx, a) {
      if (idx === 0) drawFarmLayer(ctx, scroll, time, minX, maxX, a);
      else if (idx === 1) drawCandyLayer(ctx, scroll, time, minX, maxX, a);
      else drawStarryLayer(ctx, scroll, time, minX, maxX, a);
    };

    if (fromIdx === toIdx || t >= 0.999) {
      drawWorld(toIdx, 1);
    } else if (t <= 0.001) {
      drawWorld(fromIdx, 1);
    } else {
      drawWorld(fromIdx, 1);
      drawWorld(toIdx, t);
    }
  };

  GG.drawTrackRails = function (ctx, scroll, minX, maxX, fromIdx, toIdx, blend) {
    var t = Math.max(0, Math.min(1, blend));
    var wA = GG.WORLDS[fromIdx] || GG.WORLDS[0];
    var wB = GG.WORLDS[toIdx] || wA;
    if (fromIdx === toIdx || t >= 0.999) {
      drawRails(ctx, scroll, wB.id, minX, maxX, 1);
    } else if (t <= 0.001) {
      drawRails(ctx, scroll, wA.id, minX, maxX, 1);
    } else {
      drawRails(ctx, scroll, wA.id, minX, maxX, 1);
      drawRails(ctx, scroll, wB.id, minX, maxX, t);
    }
  };
})(window.GG = window.GG || {});
