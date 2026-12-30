(function (GG) {
  'use strict';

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

  function drawHorns(ctx, skin, style) {
    ctx.save();
    if (style === 'sprout') {
      // Cute leafy meadow sprouts
      ctx.strokeStyle = '#3d8242';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6, -15);
      ctx.quadraticCurveTo(4, -29, 14, -33);
      ctx.stroke();
      ctx.fillStyle = '#6fd45b';
      ctx.beginPath();
      ctx.ellipse(15, -35, 9, 5, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(2, -31, 7, 4, 0.55, 0, Math.PI * 2);
      ctx.fill();
      // Back tiny horn
      ctx.fillStyle = '#8ee37c';
      ctx.beginPath();
      ctx.arc(14, -21, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'swirl') {
      // Curved butterscotch swirl horns
      drawSingleHorn(ctx, -4, -13, -15, -31, -2, -35, skin.hornColor, '#8f5222');
      drawSingleHorn(ctx, 8, -14, 1, -33, 13, -34, skin.hornColor, '#a4642c');
      // Swirl stripes
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(1, -22);
      ctx.lineTo(8, -24);
      ctx.moveTo(3, -28);
      ctx.lineTo(10, -29);
      ctx.stroke();
    } else if (style === 'candy') {
      // Striped peppermint horns
      drawSingleHorn(ctx, -4, -13, -12, -32, 0, -36, '#ffffff', '#e04f8a');
      drawSingleHorn(ctx, 8, -14, 4, -35, 16, -33, '#ffffff', '#ff70a6');
      ctx.strokeStyle = '#ff4d94';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(4, -20);
      ctx.lineTo(12, -23);
      ctx.moveTo(7, -27);
      ctx.lineTo(14, -29);
      ctx.stroke();
    } else if (style === 'star') {
      // Glowing crescent starlight horns
      drawSingleHorn(ctx, -5, -13, -16, -31, -3, -36, '#6bf7ef', '#2f7ab8');
      drawSingleHorn(ctx, 8, -14, 2, -34, 16, -35, '#9ffcf7', '#428cd4');
      ctx.fillStyle = '#fff08a';
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var ang = (i * Math.PI) / 4;
        var rad = i % 2 === 0 ? 6.5 : 2.6;
        if (i === 0) ctx.moveTo(15 + Math.cos(ang) * rad, -36 + Math.sin(ang) * rad);
        else ctx.lineTo(15 + Math.cos(ang) * rad, -36 + Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (style === 'crown') {
      // Cute golden horns + tiny floating crown
      drawSingleHorn(ctx, -4, -13, -14, -29, -3, -31, '#f7b731', '#a66509');
      drawSingleHorn(ctx, 8, -14, 3, -31, 14, -30, '#ffe37a', '#b87612');
      // Mini royal crown
      ctx.fillStyle = '#ffd54f';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, -24);
      ctx.lineTo(-9, -36);
      ctx.lineTo(-1, -30);
      ctx.lineTo(4, -39);
      ctx.lineTo(9, -30);
      ctx.lineTo(16, -36);
      ctx.lineTo(13, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff5d6c';
      ctx.beginPath();
      ctx.arc(4, -29, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Classic rounded adorable goat horns
      drawSingleHorn(ctx, -4, -13, -13, -28, -2, -31, skin.hornColor, '#825f36');
      drawSingleHorn(ctx, 8, -14, 2, -30, 13, -31, skin.hornColor, '#946d3d');
    }
    ctx.restore();
  }

  function drawSingleHorn(ctx, x0, y0, cx, cy, x1, y1, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0 - 4.5, y0);
    ctx.quadraticCurveTo(cx - 3.5, cy, x1, y1);
    ctx.quadraticCurveTo(cx + 5, cy + 2, x0 + 4.5, y0 + 1);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawLegs(ctx, skin, runCycle, grounded, vy, flipDir) {
    var legSets = [
      { x: -21, phase: 0, back: true },
      { x: 11, phase: Math.PI * 0.75, back: true },
      { x: -16, phase: Math.PI, back: false },
      { x: 16, phase: Math.PI * 1.75, back: false }
    ];
    for (var i = 0; i < legSets.length; i++) {
      var leg = legSets[i];
      var swing = grounded ? Math.sin(runCycle + leg.phase) * 0.58 : (leg.x < 0 ? -0.45 : 0.42);
      var lift = grounded ? Math.max(0, -Math.cos(runCycle + leg.phase)) * 6 : 4;
      if (!grounded) {
        // Tuck hooves slightly during mid-air superhero swoop
        lift = 5;
      }
      ctx.save();
      ctx.translate(leg.x, 12);
      ctx.rotate(swing);
      ctx.fillStyle = leg.back ? skin.furDark : skin.furMid;
      ctx.strokeStyle = 'rgba(72,44,24,0.32)';
      ctx.lineWidth = 1.6;
      roundRect(ctx, -5.5, -2, 11, 21 - lift * 0.45, 5);
      ctx.fill();
      ctx.stroke();
      // Cute dark hoof
      ctx.fillStyle = skin.hoof;
      roundRect(ctx, -6, 15 - lift * 0.45, 12, 8.5, 4);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawScarf(ctx, skin, trailPts, gravDir, time) {
    if (!trailPts || trailPts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Base ribbon
    ctx.strokeStyle = skin.scarfA;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(trailPts[0].x, trailPts[0].y);
    for (var i = 1; i < trailPts.length; i++) {
      ctx.lineTo(trailPts[i].x, trailPts[i].y);
    }
    ctx.stroke();

    // Accent dashed stripe
    ctx.strokeStyle = skin.scarfB;
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 9]);
    ctx.lineDashOffset = -time * 40;
    ctx.beginPath();
    ctx.moveTo(trailPts[0].x, trailPts[0].y);
    for (var j = 1; j < trailPts.length; j++) {
      ctx.lineTo(trailPts[j].x, trailPts[j].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Knot dot on neck
    ctx.fillStyle = skin.scarfA;
    ctx.beginPath();
    ctx.arc(trailPts[0].x, trailPts[0].y, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawExpressionEye(ctx, skin, expr, blink, time) {
    var ex = 21, ey = -5;
    if (expr === 'dizzy') {
      // Spiral dizzy eyes after bonk
      ctx.save();
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var t = 0; t < 18; t++) {
        var ang = t * 0.55 + time * 7;
        var rad = t * 0.44;
        var px = ex + Math.cos(ang) * rad;
        var py = ey + Math.sin(ang) * rad;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expr === 'happy') {
      // Joyful squint crescent when munching corn!
      ctx.save();
      ctx.strokeStyle = '#3a2214';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 7.2, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      // Rosy happy cheek
      ctx.fillStyle = 'rgba(255, 118, 128, 0.55)';
      ctx.beginPath();
      ctx.ellipse(ex - 3, ey + 9, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (blink) {
      ctx.save();
      ctx.strokeStyle = '#3a2214';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 7, ey + 1);
      ctx.quadraticCurveTo(ex, ey + 4, ex + 7, ey + 1);
      ctx.stroke();
      ctx.restore();
      return;
    }

    var eyeR = expr === 'flip' || expr === 'close' ? 9.8 : 8.6;
    // Soft eye socket glow
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(62, 36, 20, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(ex, ey, eyeR, eyeR * 1.06, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big warm animated-film iris
    var lookX = expr === 'close' ? 3 : 2.2;
    var lookY = expr === 'flip' ? 0.5 : 0.2;
    var irisR = expr === 'close' ? 4.4 : 5.4;
    ctx.fillStyle = skin.iris;
    ctx.beginPath();
    ctx.arc(ex + lookX, ey + lookY, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Deep pupil
    ctx.fillStyle = '#1b0f08';
    ctx.beginPath();
    ctx.arc(ex + lookX + 0.6, ey + lookY, irisR * 0.58, 0, Math.PI * 2);
    ctx.fill();

    // Sparkling double catchlight!
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + lookX - 1.5, ey + lookY - 2, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + lookX + 2.2, ey + lookY + 1.8, 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Subtle rosy cheek
    ctx.fillStyle = 'rgba(255, 130, 135, 0.36)';
    ctx.beginPath();
    ctx.ellipse(ex - 4, ey + 9.5, 5.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  GG.drawGoatShadow = function (ctx, x, surfaceY, distFromSurface, scale) {
    var t = Math.max(0, 1 - distFromSurface / 380);
    if (t <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = 0.28 * t * t;
    ctx.fillStyle = '#241712';
    ctx.beginPath();
    ctx.ellipse(x, surfaceY, (38 + 10 * t) * (scale || 1), 8 * t + 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  GG.drawGoat = function (ctx, goat, skin, time, opts) {
    opts = opts || {};
    var blink = (time % 3.7) > 3.57;
    var expr = goat.dead ? 'dizzy' : (goat.happyTimer > 0 ? 'happy' : (goat.closeTimer > 0 ? 'close' : (!goat.grounded ? 'flip' : 'normal')));

    // Invulnerability blink after shield break
    if (goat.invulnTimer > 0 && Math.floor(goat.invulnTimer * 14) % 2 === 0 && !opts.preview) {
      ctx.save();
      ctx.globalAlpha = 0.52;
    } else {
      ctx.save();
    }

    // Scarf drawn behind/around body in world coords (skipped if preview icon uses inline mini scarf)
    if (!opts.preview && goat.scarf && goat.scarf.length > 1) {
      drawScarf(ctx, skin, goat.scarf, goat.gravDir, time);
    }

    ctx.translate(goat.x, goat.y);

    // Gentle running bob
    var bob = goat.grounded && !goat.dead ? Math.abs(Math.sin(goat.runCycle)) * -3.5 : 0;
    ctx.translate(0, bob * goat.gravDir);

    // Smooth tilt based on vertical velocity
    var tilt = opts.preview ? Math.sin(time * 2.6) * 0.04 : Math.max(-0.26, Math.min(0.26, goat.vy * 0.00024 * goat.gravDir));
    if (goat.dead) tilt = -0.35 * goat.gravDir;

    // Squash & stretch + smooth vertical gravity flip scale
    var sx = goat.scaleX * (opts.scale || 1);
    var sy = goat.scaleY * goat.flipVisual * (opts.scale || 1);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);

    // Subtle warm outer glow on golden/astral skins
    if (skin.id === 'sunbeam' || skin.id === 'astral') {
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.08 * Math.sin(time * 5);
      ctx.fillStyle = skin.id === 'sunbeam' ? '#ffe066' : '#68f0e8';
      ctx.beginPath();
      ctx.ellipse(2, 0, 50, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Back legs + wagging tail
    var tailWag = Math.sin(time * 12) * 0.28;
    ctx.save();
    ctx.translate(-31, -4);
    ctx.rotate(-0.4 + tailWag);
    ctx.fillStyle = skin.furDark;
    ctx.beginPath();
    ctx.ellipse(-6, -3, 10, 6.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.furLight;
    ctx.beginPath();
    ctx.ellipse(-7, -5, 7, 4.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawLegs(ctx, skin, goat.runCycle, goat.grounded, goat.vy, goat.gravDir);

    // Plump soft animated-film body with volumetric gradient
    var bodyGrad = ctx.createRadialGradient(-4, -10, 6, 0, 4, 42);
    bodyGrad.addColorStop(0, skin.furLight);
    bodyGrad.addColorStop(0.6, skin.furMid);
    bodyGrad.addColorStop(1, skin.furDark);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = 'rgba(72, 44, 24, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-2, 1, 33, 22, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft cream belly patch
    ctx.fillStyle = skin.belly;
    ctx.beginPath();
    ctx.ellipse(2, 11, 21, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute skin spots/stars
    if (skin.spots) {
      ctx.fillStyle = skin.spots;
      if (skin.id === 'astral') {
        // Little twinkling star freckles
        var stars = [[-16, -6, 4.2], [-4, -11, 3], [6, -2, 3.6]];
        for (var si = 0; si < stars.length; si++) {
          ctx.save();
          ctx.translate(stars[si][0], stars[si][1]);
          ctx.beginPath();
          for (var k = 0; k < 8; k++) {
            var a = (k * Math.PI) / 4;
            var rr = k % 2 === 0 ? stars[si][2] : stars[si][2] * 0.4;
            if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.globalAlpha = opts.preview ? 0.85 : 0.72;
        ctx.beginPath();
        ctx.ellipse(-15, -5, 9, 6.5, 0.3, 0, Math.PI * 2);
        ctx.ellipse(-3, -12, 6, 4.5, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Scarf collar on neck
    ctx.fillStyle = skin.scarfA;
    roundRect(ctx, 11, -13, 14, 24, 6);
    ctx.fill();
    ctx.fillStyle = skin.scarfB;
    roundRect(ctx, 12, -5, 12, 6, 2.5);
    ctx.fill();
    if (opts.preview) {
      // Cute fluttering scarf tail for skin preview cards
      ctx.save();
      ctx.strokeStyle = skin.scarfA;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(12, 4);
      ctx.quadraticCurveTo(-2, 10 + Math.sin(time * 6) * 3, -14, 4 + Math.cos(time * 6) * 4);
      ctx.stroke();
      ctx.strokeStyle = skin.scarfB;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // --- Head ---
    ctx.save();
    ctx.translate(22, -16);
    var headBob = goat.grounded ? Math.sin(goat.runCycle * 1.0 - 0.5) * 0.05 : -0.06;
    ctx.rotate(headBob);

    // Back ear
    ctx.save();
    ctx.translate(-3, -10);
    ctx.rotate(-0.45 + Math.sin(time * 8) * 0.06);
    ctx.fillStyle = skin.furDark;
    ctx.beginPath();
    ctx.ellipse(-10, 0, 12, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Horns!
    drawHorns(ctx, skin, skin.hornStyle);

    // Fluffy head shape
    var headGrad = ctx.createRadialGradient(0, -10, 4, 4, 0, 30);
    headGrad.addColorStop(0, skin.furLight);
    headGrad.addColorStop(0.7, skin.furMid);
    headGrad.addColorStop(1, skin.furDark);
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = 'rgba(72, 44, 24, 0.36)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(4, -2, 23, 20, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Adorable chin tuft / mini beard
    ctx.fillStyle = skin.furLight;
    ctx.beginPath();
    ctx.moveTo(15, 13);
    ctx.quadraticCurveTo(18, 25, 11, 23);
    ctx.quadraticCurveTo(8, 19, 10, 13);
    ctx.closePath();
    ctx.fill();

    // Rounded snout / muzzle
    ctx.fillStyle = skin.muzzle;
    ctx.strokeStyle = 'rgba(72, 44, 24, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(21, 5, 13, 10.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute heart-ish nose & smile
    ctx.fillStyle = '#5a3826';
    ctx.beginPath();
    ctx.ellipse(29, 2, 4.2, 3, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffccd2';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(28.5, 1.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Smile line
    ctx.strokeStyle = '#5a3826';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (expr === 'flip' || expr === 'close') {
      // Cute surprised "o" mouth
      ctx.fillStyle = '#8b3e3e';
      ctx.beginPath();
      ctx.ellipse(25, 10, 3.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === 'happy') {
      ctx.arc(24, 8, 5, 0.1, Math.PI * 0.85);
      ctx.stroke();
    } else if (expr === 'dizzy') {
      ctx.moveTo(20, 10);
      ctx.quadraticCurveTo(24, 7, 28, 11);
      ctx.stroke();
    } else {
      ctx.moveTo(21, 9);
      ctx.quadraticCurveTo(25, 13, 29, 8.5);
      ctx.stroke();
    }

    // Fluffy forehead hair tuft
    ctx.fillStyle = skin.furLight;
    ctx.beginPath();
    ctx.moveTo(-2, -19);
    ctx.quadraticCurveTo(8, -29, 15, -18);
    ctx.quadraticCurveTo(6, -15, -2, -19);
    ctx.closePath();
    ctx.fill();

    // Big expressive animated-film eye!
    ctx.save();
    ctx.translate(-9, 1); // align properly relative to head ellipse
    drawExpressionEye(ctx, skin, expr, blink, time);
    ctx.restore();

    // Front floppy ear with secondary spring angle
    ctx.save();
    ctx.translate(-8, -7);
    ctx.rotate((goat.earAngle || 0) - 0.15);
    ctx.fillStyle = skin.furMid;
    ctx.strokeStyle = 'rgba(72, 44, 24, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-12, 3, 14, 7.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Soft pink inner ear
    ctx.fillStyle = skin.earInner;
    ctx.beginPath();
    ctx.ellipse(-12, 3.5, 9, 3.8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end head

    // Soft rim highlight across back edge for cinematic animated lighting
    ctx.strokeStyle = 'rgba(255, 252, 232, 0.65)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-4, 0, 29, Math.PI * 1.15, Math.PI * 1.7);
    ctx.stroke();

    ctx.restore(); // end main goat transform

    // Glowing Shimmering Bubble Shield Aura!
    if (goat.hasShield && !opts.preview) {
      ctx.save();
      ctx.translate(goat.x + 2, goat.y - 2);
      var pulse = 1 + Math.sin(time * 6) * 0.045;
      var sr = 54 * pulse;
      var sg = ctx.createRadialGradient(-14, -18, 6, 0, 0, sr);
      sg.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      sg.addColorStop(0.62, 'rgba(92, 234, 255, 0.16)');
      sg.addColorStop(0.88, 'rgba(76, 206, 255, 0.52)');
      sg.addColorStop(1, 'rgba(180, 255, 245, 0.85)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(210, 255, 255, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      // Rotating specular arcs
      ctx.rotate(time * 1.6);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, sr - 8, -0.9, -0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, sr - 10, 2.1, 2.55);
      ctx.stroke();
      ctx.restore();
    }
  };
})(window.GG = window.GG || {});
