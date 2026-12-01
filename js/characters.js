/* Hand-built cartoon characters. Local drawing space: 250 units tall, feet at 0,0. */
(function () {
  'use strict';

  const G = window.GameArt;
  const { clamp } = G.helpers;

  function leg(ctx, swing, hipX, back, skin) {
    const dark = back ? 0.82 : 1;
    const kneeX = hipX + swing * 16;
    const kneeY = -46;
    const footX = hipX + swing * 31;
    const footY = -5 - Math.max(0, swing) * 27;
    ctx.save();
    ctx.globalAlpha = back ? 0.78 : 1;
    ctx.strokeStyle = back ? '#20346f' : '#2e4b94';
    ctx.lineWidth = back ? 18 : 20;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, -92);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();
    ctx.strokeStyle = back ? '#18295b' : '#233b7c';
    ctx.lineWidth = back ? 14 : 16;
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();
    // sneaker
    ctx.fillStyle = back ? '#d8c9bd' : '#fff3df';
    ctx.beginPath();
    ctx.ellipse(footX + 5, footY + 1, 14, 7.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5c57';
    ctx.beginPath();
    ctx.ellipse(footX + 1, footY + 2, 7, 4.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 12, 30, .5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(footX - 5, footY - 1);
    ctx.lineTo(footX + 8, footY + 1);
    ctx.stroke();
    ctx.restore();
  }

  function drawYasta(ctx, x, y, height, opts) {
    const o = opts || {};
    const s = height / 250;
    const phase = o.phase || 0;
    const swing = Math.sin(phase);
    const swing2 = Math.sin(phase + Math.PI);
    const bob = -Math.abs(Math.sin(phase)) * 4;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (o.slide) {
      ctx.translate(0, 5);
      ctx.rotate(-0.13);
      ctx.scale(1.08, 0.59);
    } else if (o.air) {
      ctx.translate(0, -2);
      ctx.rotate(0.06);
    }
    ctx.translate(0, bob);

    // back arm
    ctx.save();
    ctx.strokeStyle = '#1c6b76';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, -178);
    ctx.quadraticCurveTo(-44 - swing * 5, -152, -42 - swing * 10, -116);
    ctx.stroke();
    ctx.fillStyle = '#d69262';
    ctx.beginPath();
    ctx.arc(-43 - swing * 11, -112, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    leg(ctx, swing2, -13, true, true);

    // torso
    const jacket = ctx.createLinearGradient(-28, -195, 30, -85);
    jacket.addColorStop(0, '#17616b');
    jacket.addColorStop(0.55, '#11505a');
    jacket.addColorStop(1, '#0a3d48');
    ctx.fillStyle = jacket;
    ctx.beginPath();
    ctx.moveTo(-23, -190);
    ctx.quadraticCurveTo(-35, -158, -27, -88);
    ctx.quadraticCurveTo(-8, -78, 0, -79);
    ctx.quadraticCurveTo(12, -78, 28, -89);
    ctx.quadraticCurveTo(35, -157, 23, -190);
    ctx.quadraticCurveTo(0, -202, -23, -190);
    ctx.closePath();
    ctx.fill();

    // jacket side shading
    ctx.fillStyle = 'rgba(3, 24, 30, .26)';
    ctx.beginPath();
    ctx.moveTo(11, -188);
    ctx.quadraticCurveTo(30, -155, 27, -90);
    ctx.quadraticCurveTo(17, -81, 0, -79);
    ctx.lineTo(6, -186);
    ctx.closePath();
    ctx.fill();

    // cream shoulder stripe + collar
    ctx.strokeStyle = '#ffd269';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, -184);
    ctx.quadraticCurveTo(0, -174, 24, -184);
    ctx.stroke();
    ctx.fillStyle = '#f4e6ca';
    ctx.beginPath();
    ctx.moveTo(-18, -194);
    ctx.quadraticCurveTo(0, -183, 18, -194);
    ctx.quadraticCurveTo(10, -207, 0, -208);
    ctx.quadraticCurveTo(-10, -207, -18, -194);
    ctx.fill();
    ctx.fillStyle = '#0b4651';
    ctx.beginPath();
    ctx.ellipse(0, -194, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // back seam and lightning mark
    ctx.strokeStyle = 'rgba(255, 218, 132, .24)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -176);
    ctx.lineTo(0, -92);
    ctx.stroke();
    ctx.fillStyle = '#ffd15e';
    ctx.beginPath();
    ctx.moveTo(-2, -164);
    ctx.lineTo(-11, -147);
    ctx.lineTo(-3, -148);
    ctx.lineTo(-8, -133);
    ctx.lineTo(8, -153);
    ctx.lineTo(-1, -152);
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = 'rgba(255, 196, 74, .6)';
    ctx.shadowBlur = 7;
    ctx.fill();
    ctx.shadowBlur = 0;

    // gold chain at the neck
    ctx.strokeStyle = '#ffd369';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1, -191, 10, 0.13, Math.PI - 0.13);
    ctx.stroke();

    leg(ctx, swing, 13, false, true);

    // neck and head
    ctx.fillStyle = '#d69262';
    ctx.fillRect(-7, -208, 14, 18);
    ctx.fillStyle = 'rgba(79, 37, 27, .16)';
    ctx.fillRect(-7, -204, 14, 5);

    ctx.save();
    ctx.translate(4, -224);
    // hair silhouette
    ctx.fillStyle = '#140f21';
    ctx.beginPath();
    ctx.ellipse(-2, -3, 27, 28, -0.08, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(-2 + Math.cos(a) * 20, -3 + Math.sin(a) * 20, 9 + (i % 3) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // face, turned slightly toward the road
    ctx.fillStyle = '#e0a06c';
    ctx.beginPath();
    ctx.ellipse(8, 2, 18, 21, 0.06, 0, Math.PI * 2);
    ctx.fill();
    // cheek shade
    ctx.fillStyle = 'rgba(121, 58, 40, .12)';
    ctx.beginPath();
    ctx.ellipse(13, 10, 9, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // sideburn
    ctx.fillStyle = '#1b1325';
    ctx.beginPath();
    ctx.ellipse(-4, 6, 5, 12, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // sunglasses arm and lens peeking
    ctx.strokeStyle = '#17111f';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(8, -2);
    ctx.lineTo(22, -1);
    ctx.stroke();
    ctx.fillStyle = '#17111f';
    ctx.beginPath();
    ctx.ellipse(21, 1, 7, 5, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(86, 231, 255, .55)';
    ctx.beginPath();
    ctx.ellipse(22, 0, 4, 2.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // nose and grin
    ctx.strokeStyle = 'rgba(118, 59, 39, .7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, 6);
    ctx.lineTo(25, 10);
    ctx.stroke();
    ctx.fillStyle = '#fff0d8';
    ctx.beginPath();
    ctx.ellipse(17, 15, 5.8, 2.4, 0.12, 0, Math.PI);
    ctx.fill();
    // earring
    ctx.strokeStyle = '#ffd369';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 13, 4, 0.3, Math.PI * 1.5);
    ctx.stroke();

    // hair front curl
    ctx.fillStyle = '#1a1328';
    ctx.beginPath();
    ctx.ellipse(8, -18, 10, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // front raised arm holding the phone
    ctx.save();
    ctx.strokeStyle = '#14535e';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(22, -181);
    ctx.quadraticCurveTo(40, -204, 42, -236);
    ctx.stroke();
    ctx.strokeStyle = '#ffd269';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(32, -194);
    ctx.quadraticCurveTo(38, -207, 39, -219);
    ctx.stroke();
    ctx.fillStyle = '#d69262';
    ctx.beginPath();
    ctx.arc(43, -242, 8.3, 0, Math.PI * 2);
    ctx.fill();

    // phone glow
    const glow = ctx.createRadialGradient(48, -259, 1, 48, -259, 42);
    glow.addColorStop(0, 'rgba(126, 248, 255, .62)');
    glow.addColorStop(0.34, 'rgba(65, 221, 255, .2)');
    glow.addColorStop(1, 'rgba(65, 221, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(48, -259, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(48, -259);
    ctx.rotate(-0.16);
    ctx.fillStyle = '#0e1424';
    ctx.beginPath();
    ctx.roundRect(-9, -17, 18, 31, 4);
    ctx.fill();
    ctx.strokeStyle = '#9ff5ff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    const screen = ctx.createLinearGradient(-6, -14, 6, 11);
    screen.addColorStop(0, '#e2ffff');
    screen.addColorStop(0.46, '#5fe4ff');
    screen.addColorStop(1, '#258bff');
    ctx.fillStyle = screen;
    ctx.beginPath();
    ctx.roundRect(-6, -14, 12, 24, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, .85)';
    ctx.beginPath();
    ctx.arc(-2, -8, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, .63)';
    ctx.fillRect(-3, -3, 6, 1.2);
    ctx.fillRect(-3, 0, 4, 1.2);
    ctx.fillStyle = 'rgba(0, 15, 40, .7)';
    ctx.beginPath();
    ctx.arc(0, 14, 2, 0, Math.PI * 2);
    ctx.fill();
    // little signal sparks
    ctx.strokeStyle = 'rgba(170, 251, 255, .82)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 3; i++) {
      const a = -1.4 + i * 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, 18 + i * 4, a, a + 0.22);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#d69262';
    ctx.beginPath();
    ctx.arc(43, -242, 7.5, 0.3, Math.PI * 1.8);
    ctx.fill();
    ctx.restore();

    // speed ribbons at the ankles
    if (!o.menu) {
      ctx.strokeStyle = 'rgba(255, 224, 170, .28)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const ox = -31 - i * 7;
        const oy = -8 - i * 2 + Math.sin(phase + i) * 2;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox - 17 - i * 3, oy + 4);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawFalout(ctx, x, y, height, opts) {
    const o = opts || {};
    const s = height / 250;
    const phase = o.phase || 0;
    const swing = Math.sin(phase);
    const swing2 = Math.sin(phase + Math.PI);
    const bob = -Math.abs(Math.sin(phase)) * 4;
    const angry = clamp(o.anger || 0, 0, 1);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.rotate(-0.055);
    ctx.translate(0, bob);
    if (o.grab) ctx.translate(0, -4);

    // motion arcs
    ctx.strokeStyle = 'rgba(255, 152, 112, ' + (0.18 + angry * 0.22) + ')';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, -190, 48 + i * 9, -2.5 + Math.sin(phase + i) * 0.1, -1.9 + Math.sin(phase + i) * 0.1);
      ctx.stroke();
    }

    // back leg
    ctx.globalAlpha = 0.82;
    ctx.strokeStyle = '#293523';
    ctx.lineWidth = backLegWidth(swing2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -91);
    ctx.lineTo(-14 + swing2 * 16, -45);
    ctx.stroke();
    ctx.strokeStyle = '#1e281b';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(-14 + swing2 * 16, -45);
    ctx.lineTo(-16 + swing2 * 34, -5 - Math.max(0, swing2) * 26);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // back arm reaching
    ctx.save();
    ctx.strokeStyle = '#a9333b';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(-23, -178);
    ctx.quadraticCurveTo(-37, -212, -31, -244);
    ctx.stroke();
    ctx.fillStyle = '#c77f51';
    ctx.beginPath();
    ctx.arc(-31, -249, 10, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = '#b46b46';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-37 + i * 5, -255);
      ctx.lineTo(-40 + i * 6, -268 - (i % 2) * 3);
      ctx.stroke();
    }
    ctx.restore();

    // body
    const shirt = ctx.createLinearGradient(-30, -195, 30, -85);
    shirt.addColorStop(0, '#e44d4e');
    shirt.addColorStop(0.5, '#bd353f');
    shirt.addColorStop(1, '#8b2335');
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.moveTo(-30, -188);
    ctx.quadraticCurveTo(-44, -152, -34, -91);
    ctx.quadraticCurveTo(-12, -79, 0, -80);
    ctx.quadraticCurveTo(18, -79, 35, -92);
    ctx.quadraticCurveTo(43, -153, 24, -188);
    ctx.quadraticCurveTo(0, -199, -30, -188);
    ctx.closePath();
    ctx.fill();

    // belly highlight and sweat stains
    ctx.fillStyle = 'rgba(255, 129, 103, .2)';
    ctx.beginPath();
    ctx.ellipse(-8, -118, 23, 32, 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(65, 15, 28, .28)';
    ctx.beginPath();
    ctx.ellipse(18, -142, 8, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-24, -166, 5, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // stretched undershirt / ripped collar
    ctx.fillStyle = '#e9d7b2';
    ctx.beginPath();
    ctx.moveTo(-13, -195);
    ctx.lineTo(2, -185);
    ctx.lineTo(13, -195);
    ctx.lineTo(8, -177);
    ctx.lineTo(-4, -181);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 24, 28, .44)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-30, -184);
    ctx.quadraticCurveTo(-2, -170, 30, -183);
    ctx.stroke();

    // front leg
    ctx.strokeStyle = '#33402b';
    ctx.lineWidth = backLegWidth(swing);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, -91);
    ctx.lineTo(14 + swing * 18, -44);
    ctx.stroke();
    ctx.strokeStyle = '#273321';
    ctx.lineWidth = 19;
    ctx.beginPath();
    ctx.moveTo(14 + swing * 18, -44);
    ctx.lineTo(16 + swing * 37, -4 - Math.max(0, swing) * 29);
    ctx.stroke();
    // slipper
    ctx.fillStyle = '#c28149';
    ctx.beginPath();
    ctx.ellipse(16 + swing * 37 + 7, -3 - Math.max(0, swing) * 29, 16, 6.8, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#603221';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(16 + swing * 37 - 2, -4 - Math.max(0, swing) * 29);
    ctx.quadraticCurveTo(16 + swing * 37 + 9, -10 - Math.max(0, swing) * 29, 16 + swing * 37 + 19, -3 - Math.max(0, swing) * 29);
    ctx.stroke();

    // head
    ctx.save();
    ctx.translate(-2, -224);
    ctx.rotate(-0.08 + swing * 0.02);
    // hair
    ctx.fillStyle = '#3b241b';
    ctx.beginPath();
    ctx.ellipse(-2, -5, 30, 29, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 22, -2 + Math.sin(a) * 21, 7 + (i % 3) * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // hair spikes
    ctx.fillStyle = '#342018';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-20 + i * 12, -31);
      ctx.lineTo(-15 + i * 13, -44 - (i % 2) * 3);
      ctx.lineTo(-9 + i * 12, -29);
      ctx.closePath();
      ctx.fill();
    }
    // face
    ctx.fillStyle = '#cd8655';
    ctx.beginPath();
    ctx.ellipse(-2, 3, 27, 24, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(109, 45, 31, .18)';
    ctx.beginPath();
    ctx.ellipse(-15, 8, 11, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // big nose
    ctx.fillStyle = '#c17b4f';
    ctx.beginPath();
    ctx.ellipse(-29, 4, 10, 8, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(89, 39, 25, .35)';
    ctx.beginPath();
    ctx.arc(-33, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // ear
    ctx.fillStyle = '#c07a4c';
    ctx.beginPath();
    ctx.ellipse(22, 3, 7, 9, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(73, 30, 22, .5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(22, 3, 4, -1, 1.8);
    ctx.stroke();
    // angry eyes
    ctx.fillStyle = '#fff5df';
    ctx.beginPath();
    ctx.ellipse(-15, -8, 8.5, 6.4, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4, -9, 8, 6.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#24120d';
    ctx.beginPath();
    ctx.arc(-18, -7, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1, -8, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    ctx.arc(-19, -8.5, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -9.5, 1, 0, Math.PI * 2);
    ctx.fill();
    // brows
    ctx.strokeStyle = '#2b1712';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-25, -18);
    ctx.lineTo(-9, -14);
    ctx.moveTo(-4, -15);
    ctx.lineTo(12, -19);
    ctx.stroke();
    // moustache
    ctx.fillStyle = '#291710';
    ctx.beginPath();
    ctx.ellipse(-13, 12, 15, 5.5, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1, 12, 11, 5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // open mouth
    ctx.fillStyle = '#541b2b';
    ctx.beginPath();
    ctx.ellipse(-11, 22, 8, 6.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5e8d9';
    ctx.beginPath();
    ctx.ellipse(-11, 19, 6, 2.1, 0.08, 0, Math.PI * 2);
    ctx.fill();
    // stubble
    ctx.fillStyle = 'rgba(47, 25, 20, .35)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-18 + i * 5, 27 + (i % 3), 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // sweat drops
    ctx.fillStyle = 'rgba(118, 221, 255, .8)';
    for (let i = 0; i < 3; i++) {
      const sx = 23 + i * 7;
      const sy = -247 + i * 7 + Math.sin(phase * 1.3 + i) * 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2.6, 4.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // front arm reaching
    ctx.save();
    ctx.strokeStyle = '#db4148';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(25, -178);
    ctx.quadraticCurveTo(39, -211, 34, -245);
    ctx.stroke();
    ctx.fillStyle = '#d18a5a';
    ctx.beginPath();
    ctx.arc(34, -251, 11, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = '#c0784c';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(27 + i * 6, -257);
      ctx.lineTo(23 + i * 7, -271 - (i % 2) * 4);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 211, 166, .25)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(32, -208, 28, -2.7, -1.8);
    ctx.stroke();
    ctx.restore();

    // grab lines when very close
    if (o.grab) {
      ctx.strokeStyle = 'rgba(255, 231, 190, .68)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 5; i++) {
        const a = -2.4 + i * 0.24;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 52, -232 + Math.sin(a) * 50);
        ctx.lineTo(Math.cos(a) * 76, -238 + Math.sin(a) * 74);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function backLegWidth(swing) {
    return 17 + Math.abs(swing) * 2;
  }

  G.drawYasta = drawYasta;
  G.drawFalout = drawFalout;
})();
