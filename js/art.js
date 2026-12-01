/* Procedural 2.5D world art for "Falawt wara El-Yasta". */
(function () {
  'use strict';

  const G = {};
  let V = { w: 1280, h: 720, dpr: 1, cx: 640, horizon: 230, nearY: 800, farHalf: 42, nearHalf: 1080, portrait: false };
  let city = { far: [], mid: [], windows: [], birds: [] };
  let texture = [];

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const lerp = (a, b, t) => a + (b - a) * t;

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function capsule(ctx, x1, y1, x2, y2, width, color) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function charHeight(z) {
    const u = Math.min(V.w, V.h);
    const base = u * 0.105;
    return clamp(base + Math.pow(Math.max(0, z), 1.42) * u * 0.34, u * 0.12, u * 0.43);
  }

  function halfAt(z) {
    const zz = Math.max(0, z);
    return V.farHalf + (V.nearHalf - V.farHalf) * Math.pow(zz, 1.6);
  }

  function yAt(z) {
    const zz = clamp(z, 0, 1.12);
    return V.horizon + (V.nearY - V.horizon) * Math.pow(zz, 2.05);
  }

  function project(z, lane, offset) {
    const zz = clamp(z, 0, 1.14);
    const half = halfAt(zz);
    const x = V.cx + ((lane == null ? 1 : lane) - 1) * half * 0.53 + (offset || 0) * half;
    return { x, y: yAt(zz), h: charHeight(zz), half, z: zz };
  }

  function configure(w, h, dpr) {
    V.w = w;
    V.h = h;
    V.dpr = dpr || 1;
    V.portrait = h > w * 0.92;
    V.cx = w / 2;
    V.horizon = h * (V.portrait ? 0.335 : 0.31);
    V.nearY = h * 1.1;
    V.farHalf = Math.max(24, w * 0.034);
    V.nearHalf = w * (V.portrait ? 0.78 : 0.68);
    buildCity();
    buildTexture();
    return V;
  }

  function buildCity() {
    const rng = mulberry32(98731);
    const w = V.w;
    const h = V.h;
    const horizon = V.horizon;
    city = { far: [], mid: [], windows: [], birds: [] };

    let x = -w * 0.04;
    while (x < w * 1.04) {
      const bw = w * (0.026 + rng() * 0.048);
      const bh = h * (0.035 + rng() * 0.115);
      const style = rng();
      city.far.push({ x, w: bw, h: bh, roof: style, tank: rng() > 0.72, dish: rng() > 0.8 });
      x += bw * (0.76 + rng() * 0.25);
    }

    x = -w * 0.05;
    while (x < w * 1.05) {
      const bw = w * (0.035 + rng() * 0.06);
      const bh = h * (0.055 + rng() * 0.14);
      const dome = rng() > 0.8;
      city.mid.push({ x, w: bw, h: bh, dome, minaret: rng() > 0.88 });
      const cols = Math.max(1, Math.floor(bw / (w * 0.014)));
      const rows = Math.max(2, Math.floor(bh / (h * 0.025)));
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          if (rng() > 0.52) continue;
          city.windows.push({
            x: x + (c + 0.28) * (bw / cols),
            y: horizon - bh + (r + 0.34) * (bh / rows),
            s: Math.max(1, w * 0.0016),
            alpha: 0.16 + rng() * 0.44,
            warm: rng() > 0.35
          });
        }
      }
      x += bw * (0.8 + rng() * 0.3);
    }

    city.birds = [
      { x: w * 0.16, y: h * 0.16, s: 0.9, phase: 0.2 },
      { x: w * 0.23, y: h * 0.11, s: 0.65, phase: 2.1 },
      { x: w * 0.58, y: h * 0.18, s: 0.8, phase: 4.2 },
      { x: w * 0.84, y: h * 0.1, s: 0.55, phase: 1.2 }
    ];
  }

  function buildTexture() {
    const rng = mulberry32(44322);
    texture = [];
    for (let i = 0; i < 46; i++) {
      texture.push({
        z: rng(),
        x: (rng() - 0.5) * 1.55,
        len: 0.005 + rng() * 0.025,
        alpha: 0.03 + rng() * 0.08,
        light: rng() > 0.72
      });
    }
  }

  function drawSky(ctx, time) {
    const w = V.w;
    const h = V.h;
    const horizon = V.horizon;

    const sky = ctx.createLinearGradient(0, 0, 0, horizon + 4);
    sky.addColorStop(0, '#1b103f');
    sky.addColorStop(0.35, '#54245f');
    sky.addColorStop(0.68, '#b84261');
    sky.addColorStop(0.87, '#f4775c');
    sky.addColorStop(1, '#ffc278');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon + 5);

    const sunX = w * 0.73;
    const sunY = horizon * 0.62;
    const sunR = Math.min(w, h) * 0.075;

    const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 4.6);
    glow.addColorStop(0, 'rgba(255, 238, 169, .62)');
    glow.addColorStop(0.16, 'rgba(255, 201, 104, .31)');
    glow.addColorStop(0.52, 'rgba(255, 119, 90, .12)');
    glow.addColorStop(1, 'rgba(255, 102, 85, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - sunR * 4.7, sunY - sunR * 4.7, sunR * 9.4, sunR * 9.4);

    ctx.fillStyle = '#ffe9ae';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 221, .68)';
    ctx.beginPath();
    ctx.arc(sunX - sunR * 0.13, sunY - sunR * 0.14, sunR * 0.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = 0.23;
    ctx.fillStyle = '#ffd9b9';
    const clouds = [
      [w * 0.04, h * 0.12, w * 0.28, h * 0.012],
      [w * 0.29, h * 0.2, w * 0.2, h * 0.008],
      [w * 0.68, h * 0.09, w * 0.3, h * 0.011],
      [w * 0.82, h * 0.25, w * 0.23, h * 0.007]
    ];
    for (const c of clouds) {
      ctx.beginPath();
      ctx.ellipse(c[0], c[1], c[2], c[3], 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(c[0] + c[2] * 0.52, c[1] - c[3] * 1.2, c[2] * 0.42, c[3] * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    for (const bird of city.birds) {
      const flap = Math.sin(time * 2.4 + bird.phase) * 0.5 + 0.5;
      const bx = bird.x + Math.sin(time * 0.16 + bird.phase) * w * 0.012;
      const by = bird.y + Math.cos(time * 0.23 + bird.phase) * h * 0.007;
      const s = Math.max(3, w * 0.006 * bird.s);
      ctx.strokeStyle = 'rgba(32, 14, 44, .55)';
      ctx.lineWidth = Math.max(1, s * 0.23);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx - s, by + s * (0.25 + flap * 0.5));
      ctx.quadraticCurveTo(bx - s * 0.35, by - s * 0.2, bx, by);
      ctx.quadraticCurveTo(bx + s * 0.35, by - s * 0.2, bx + s, by + s * (0.25 + flap * 0.5));
      ctx.stroke();
    }
  }

  function drawCity(ctx) {
    const h = V.h;
    const w = V.w;
    const horizon = V.horizon;

    ctx.save();
    ctx.fillStyle = '#6d376c';
    for (const b of city.far) {
      const top = horizon - b.h;
      ctx.fillRect(b.x, top, b.w, b.h + 4);
      if (b.roof > 0.55) {
        ctx.beginPath();
        ctx.moveTo(b.x, top);
        ctx.lineTo(b.x + b.w * 0.2, top - b.h * 0.08);
        ctx.lineTo(b.x + b.w, top);
        ctx.closePath();
        ctx.fill();
      }
      if (b.tank) {
        ctx.fillRect(b.x + b.w * 0.66, top - b.h * 0.05, b.w * 0.16, b.h * 0.05);
      }
      if (b.dish) {
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.28, top - b.h * 0.03, Math.max(2, b.w * 0.055), Math.PI, 0);
        ctx.lineWidth = Math.max(1, w * 0.001);
        ctx.strokeStyle = '#6d376c';
        ctx.stroke();
      }
    }
    ctx.restore();

    // distant haze
    const haze = ctx.createLinearGradient(0, horizon - h * 0.13, 0, horizon + 2);
    haze.addColorStop(0, 'rgba(255, 136, 96, 0)');
    haze.addColorStop(1, 'rgba(255, 156, 104, .24)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizon - h * 0.14, w, h * 0.14 + 4);

    ctx.save();
    ctx.fillStyle = '#452353';
    for (const b of city.mid) {
      const top = horizon - b.h;
      ctx.fillRect(b.x, top, b.w, b.h + 4);
      if (b.dome) {
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.5, top, b.w * 0.36, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(b.x + b.w * 0.43, top - b.w * 0.5, Math.max(1, b.w * 0.035), b.w * 0.17);
      }
      if (b.minaret) {
        const mx = b.x + b.w * 0.86;
        const mh = b.h * 1.24;
        ctx.fillRect(mx, horizon - mh, Math.max(2, b.w * 0.08), mh);
        ctx.beginPath();
        ctx.moveTo(mx - b.w * 0.07, horizon - mh);
        ctx.lineTo(mx + b.w * 0.04, horizon - mh - b.w * 0.2);
        ctx.lineTo(mx + b.w * 0.15, horizon - mh);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(mx - b.w * 0.045, horizon - mh * 0.72, b.w * 0.17, Math.max(1, b.w * 0.018));
      }
    }
    ctx.restore();

    ctx.save();
    for (const win of city.windows) {
      ctx.globalAlpha = win.alpha;
      ctx.fillStyle = win.warm ? '#ffd484' : '#86d8e8';
      ctx.fillRect(win.x, win.y, win.s * 1.2, win.s);
    }
    ctx.restore();

    // ground beyond the road
    const g = ctx.createLinearGradient(0, horizon, 0, h);
    g.addColorStop(0, '#4a2b52');
    g.addColorStop(0.32, '#342041');
    g.addColorStop(0.68, '#21142f');
    g.addColorStop(1, '#160d24');
    ctx.fillStyle = g;
    ctx.fillRect(0, horizon, w, h - horizon + 2);

    const glowBand = ctx.createLinearGradient(0, horizon, 0, h);
    glowBand.addColorStop(0, 'rgba(255, 163, 101, .18)');
    glowBand.addColorStop(0.2, 'rgba(255, 111, 96, .06)');
    glowBand.addColorStop(1, 'rgba(255, 111, 96, 0)');
    ctx.fillStyle = glowBand;
    ctx.fillRect(0, horizon, w, h - horizon);
  }

  function drawRoad(ctx, state) {
    const w = V.w;
    const h = V.h;
    const nearY = V.nearY;

    // Sidewalk continuation to the screen corners.
    ctx.save();
    const sidewalk = ctx.createLinearGradient(0, V.horizon, 0, nearY);
    sidewalk.addColorStop(0, '#5d365d');
    sidewalk.addColorStop(0.45, '#3e244b');
    sidewalk.addColorStop(1, '#241532');
    ctx.fillStyle = sidewalk;
    ctx.beginPath();
    ctx.moveTo(0, V.horizon);
    ctx.lineTo(V.cx - halfAt(0), V.horizon);
    ctx.lineTo(V.cx - halfAt(1), nearY);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, V.horizon);
    ctx.lineTo(V.cx + halfAt(0), V.horizon);
    ctx.lineTo(V.cx + halfAt(1), nearY);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Warm sidewalk pools of light.
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 6; i++) {
      const z = ((i / 6 + state.roadPhase * 0.15) % 1);
      const p = project(z, 1, -0.76);
      const p2 = project(z, 1, 0.76);
      const r = p.h * 0.17;
      const g1 = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g1.addColorStop(0, 'rgba(255, 189, 102, .32)');
      g1.addColorStop(1, 'rgba(255, 189, 102, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      ctx.fillStyle = g1;
      ctx.fillRect(p2.x - r, p2.y - r, r * 2, r * 2);
    }
    ctx.restore();

    // The road.
    const road = ctx.createLinearGradient(0, V.horizon, 0, nearY);
    road.addColorStop(0, '#3d2b4f');
    road.addColorStop(0.3, '#29213b');
    road.addColorStop(0.72, '#211a32');
    road.addColorStop(1, '#171126');
    ctx.fillStyle = road;
    ctx.beginPath();
    ctx.moveTo(V.cx - halfAt(0), yAt(0));
    ctx.lineTo(V.cx + halfAt(0), yAt(0));
    ctx.lineTo(V.cx + halfAt(1), yAt(1));
    ctx.lineTo(V.cx - halfAt(1), yAt(1));
    ctx.closePath();
    ctx.fill();

    // Warm reflection running up the middle.
    const sheen = ctx.createLinearGradient(0, V.horizon, 0, h);
    sheen.addColorStop(0, 'rgba(255, 178, 114, .17)');
    sheen.addColorStop(0.34, 'rgba(255, 116, 100, .055)');
    sheen.addColorStop(0.76, 'rgba(108, 72, 138, .05)');
    sheen.addColorStop(1, 'rgba(255, 158, 118, .085)');
    ctx.fillStyle = sheen;
    ctx.fillRect(V.cx - w * 0.18, V.horizon, w * 0.36, h - V.horizon);

    // Asphalt flecks.
    ctx.save();
    for (const t of texture) {
      const z = (t.z + state.roadPhase * 0.18) % 1;
      const p = project(z, 1, t.x * 0.7);
      const s = Math.max(1, p.h * t.len);
      ctx.globalAlpha = t.alpha;
      ctx.strokeStyle = t.light ? '#e2c7d7' : '#090611';
      ctx.lineWidth = Math.max(0.5, p.h * 0.006);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + s * 0.65, p.y - s * 0.4);
      ctx.stroke();
    }
    ctx.restore();

    // Curbs.
    for (const side of [-1, 1]) {
      const count = 34;
      for (let i = 0; i < count; i++) {
        const z1 = i / count;
        const z2 = (i + 1) / count;
        const p1 = project(z1, 1, side * 1.016);
        const p2 = project(z2, 1, side * 1.016);
        const x1 = V.cx + side * halfAt(z1);
        const x2 = V.cx + side * halfAt(z2);
        ctx.fillStyle = i % 2 ? '#c69a6d' : '#8c4051';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(x1, p1.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(x2, p2.y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Lane dashes: two dividers between three lanes.
    ctx.save();
    ctx.lineCap = 'butt';
    for (const boundary of [-0.265, 0.265]) {
      const count = 30;
      for (let i = 0; i < count; i++) {
        let z = (i / count + state.roadPhase * 0.88) % 1;
        let z2 = z + 0.017;
        if (z2 > 1) continue;
        const p1 = project(z, 1, boundary);
        const p2 = project(z2, 1, boundary);
        const width = lerp(1, Math.max(2.5, w * 0.0045), Math.pow(z, 1.2));
        ctx.globalAlpha = 0.14 + z * 0.44;
        ctx.strokeStyle = '#ffd47d';
        ctx.lineWidth = width + 3;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.strokeStyle = '#fff4cb';
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Soft edge lines.
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#ffc16f';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 22; i++) {
        const z = i / 22;
        const p = project(z, 1, side);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.lineWidth = Math.max(1, w * 0.0018);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPalm(ctx, x, y, unit, side, time) {
    const sway = Math.sin(time * 1.4 + x * 0.02) * unit * 2.5;
    const height = unit * 168;
    ctx.save();
    ctx.strokeStyle = '#23142d';
    ctx.lineWidth = Math.max(2, unit * 8);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + side * unit * 4, y - height * 0.55, x + sway, y - height);
    ctx.stroke();
    ctx.strokeStyle = '#4e3141';
    ctx.lineWidth = Math.max(1, unit * 2.3);
    for (let i = 0; i < 5; i++) {
      const yy = y - height * (0.16 + i * 0.16);
      ctx.beginPath();
      ctx.moveTo(x + side * unit * 1.5, yy);
      ctx.lineTo(x - side * unit * 2.4, yy - unit * 1.5);
      ctx.stroke();
    }
    const topX = x + sway;
    const topY = y - height;
    for (let i = 0; i < 7; i++) {
      const ang = -Math.PI * 0.9 + (i / 6) * Math.PI * 1.8;
      const len = unit * (34 + (i % 3) * 9);
      ctx.strokeStyle = i % 2 ? '#183e38' : '#24624f';
      ctx.lineWidth = Math.max(2, unit * 6);
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + Math.cos(ang) * len * 0.55, topY + Math.sin(ang) * len * 0.35, topX + Math.cos(ang) * len, topY + Math.sin(ang) * len + unit * 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#c0864d';
    ctx.beginPath();
    ctx.arc(topX + unit * 2, topY + unit * 5, Math.max(2, unit * 4), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLamp(ctx, x, y, unit, side, time) {
    const height = unit * 194;
    ctx.save();
    ctx.strokeStyle = '#1d1228';
    ctx.lineWidth = Math.max(2, unit * 6);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - height);
    ctx.quadraticCurveTo(x, y - height - unit * 7, x - side * unit * 26, y - height - unit * 5);
    ctx.stroke();
    const lx = x - side * unit * 28;
    const ly = y - height - unit * 4;
    const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, unit * 87);
    glow.addColorStop(0, 'rgba(255, 223, 142, .4)');
    glow.addColorStop(0.34, 'rgba(255, 181, 83, .19)');
    glow.addColorStop(1, 'rgba(255, 160, 70, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, unit * 87, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffdb8b';
    ctx.beginPath();
    ctx.ellipse(lx, ly, Math.max(2, unit * 8), Math.max(2, unit * 5), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,230,.85)';
    ctx.beginPath();
    ctx.arc(lx - unit * 2, ly - unit * 1.5, Math.max(1, unit * 2.8), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShopSign(ctx, x, y, unit, side) {
    const width = unit * 58;
    const height = unit * 82;
    const bx = x - (side > 0 ? width : 0);
    const top = y - unit * 126;
    ctx.save();
    ctx.strokeStyle = '#1b1027';
    ctx.lineWidth = Math.max(2, unit * 5);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, top + height);
    ctx.stroke();
    ctx.fillStyle = 'rgba(14, 8, 24, .92)';
    roundRect(ctx, bx, top, width, height, unit * 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 202, 92, .65)';
    ctx.lineWidth = Math.max(1, unit * 1.4);
    ctx.stroke();
    ctx.fillStyle = '#ffd369';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 ' + Math.max(6, unit * 12) + 'px Cairo, sans-serif';
    ctx.fillText('كافيه', bx + width / 2, top + height * 0.36);
    ctx.fillStyle = 'rgba(255, 242, 206, .75)';
    ctx.font = '600 ' + Math.max(4, unit * 7) + 'px Cairo, sans-serif';
    ctx.fillText('اليسطا', bx + width / 2, top + height * 0.67);
    ctx.restore();
  }

  function drawCart(ctx, x, y, unit, side) {
    const w = unit * 75;
    const h = unit * 34;
    ctx.save();
    ctx.fillStyle = '#27172f';
    roundRect(ctx, x - w / 2, y - h, w, h, unit * 5);
    ctx.fill();
    ctx.fillStyle = '#d06f3d';
    roundRect(ctx, x - w * 0.4, y - h * 0.74, w * 0.8, h * 0.34, unit * 3);
    ctx.fill();
    ctx.strokeStyle = '#ffd479';
    ctx.lineWidth = Math.max(1, unit * 1.4);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.34, y - h * 0.57);
    ctx.lineTo(x + w * 0.34, y - h * 0.57);
    ctx.stroke();
    for (const wx of [-w * 0.31, w * 0.31]) {
      ctx.fillStyle = '#110b19';
      ctx.beginPath();
      ctx.arc(x + wx, y - unit * 3, unit * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#63435b';
      ctx.beginPath();
      ctx.arc(x + wx, y - unit * 3, unit * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // umbrella
    const ux = x + side * unit * 13;
    const uy = y - h - unit * 42;
    ctx.strokeStyle = '#22142d';
    ctx.lineWidth = Math.max(1, unit * 2.4);
    ctx.beginPath();
    ctx.moveTo(ux, y - h); ctx.lineTo(ux, uy); ctx.stroke();
    ctx.fillStyle = '#f6b95f';
    ctx.beginPath();
    ctx.moveTo(ux - unit * 36, uy + unit * 2);
    ctx.quadraticCurveTo(ux, uy - unit * 17, ux + unit * 36, uy + unit * 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b7495b';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(ux - unit * 36 + i * unit * 24, uy + unit * 2);
      ctx.quadraticCurveTo(ux - unit * 26 + i * unit * 24, uy - unit * 8, ux - unit * 13 + i * unit * 24, uy + unit * 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSideProps(ctx, props, state, time) {
    const sorted = props.slice().sort((a, b) => a.z - b.z);
    for (const prop of sorted) {
      const p = project(prop.z, 1, prop.side * 1.17);
      const x = p.x + prop.side * V.w * 0.018;
      if (x < -V.w * 0.22 || x > V.w * 1.22) continue;
      const unit = p.h / 250;
      ctx.save();
      ctx.globalAlpha = clamp((1 - Math.max(0, prop.z - 0.94) / 0.06), 0, 1);
      drawShadow(ctx, x, p.y + unit * 2, unit * 33, 0.22);
      if (prop.type === 'palm') drawPalm(ctx, x, p.y, unit, prop.side, time);
      else if (prop.type === 'lamp') drawLamp(ctx, x, p.y, unit, prop.side, time);
      else if (prop.type === 'shop') drawShopSign(ctx, x, p.y, unit, prop.side);
      else drawCart(ctx, x, p.y, unit, prop.side);
      ctx.restore();
    }
  }

  function drawShadow(ctx, x, y, radius, alpha) {
    ctx.save();
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(5, 2, 15, ' + (0.37 * alpha) + ')');
    g.addColorStop(0.55, 'rgba(5, 2, 15, ' + (0.18 * alpha) + ')');
    g.addColorStop(1, 'rgba(5, 2, 15, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCoin(ctx, item, p, time) {
    const r = clamp(V.h * 0.015 + p.h * 0.064, 5, 24);
    const hover = p.h * 0.42 + Math.sin(time * 3 + item.bob) * r * 0.12;
    const x = p.x;
    const y = p.y - hover;
    const spin = Math.cos(time * 4.6 + item.bob);
    ctx.save();
    drawShadow(ctx, p.x, p.y + 2, r * 1.15, 0.45);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.9);
    glow.addColorStop(0, 'rgba(255, 207, 76, .38)');
    glow.addColorStop(0.45, 'rgba(255, 160, 35, .13)');
    glow.addColorStop(1, 'rgba(255, 140, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y);
    ctx.scale(0.26 + Math.abs(spin) * 0.74, 1);
    const coinGrad = ctx.createLinearGradient(-r, -r, r, r);
    coinGrad.addColorStop(0, '#fff6c2');
    coinGrad.addColorStop(0.32, '#ffd35b');
    coinGrad.addColorStop(0.7, '#f49b19');
    coinGrad.addColorStop(1, '#b95e08');
    ctx.fillStyle = coinGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff0a0';
    ctx.lineWidth = Math.max(1, r * 0.11);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148, 72, 0, .65)';
    ctx.lineWidth = Math.max(1, r * 0.075);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(139, 67, 3, .88)';
    ctx.font = '900 ' + Math.max(6, r * 0.88) + 'px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, r * 0.06);
    ctx.fillStyle = 'rgba(255, 255, 224, .75)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.4, r * 0.2, r * 0.09, -0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (Math.sin(time * 5 + item.bob) > 0.88) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 247, 202, .75)';
      ctx.lineWidth = Math.max(1, r * 0.08);
      ctx.beginPath();
      ctx.moveTo(x + r * 1.1, y - r * 0.2);
      ctx.lineTo(x + r * 1.45, y - r * 0.2);
      ctx.moveTo(x + r * 1.28, y - r * 0.38);
      ctx.lineTo(x + r * 1.28, y - r * 0.02);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawLowObstacle(ctx, item, p, time) {
    const w = p.half * 0.31;
    const h = p.h * 0.24;
    const x = p.x;
    const y = p.y;
    ctx.save();
    drawShadow(ctx, x, y + 1, w * 0.6, 0.68);
    // legs
    ctx.fillStyle = '#331d2c';
    ctx.fillRect(x - w * 0.39, y - h * 0.09, w * 0.13, h * 0.13);
    ctx.fillRect(x + w * 0.27, y - h * 0.09, w * 0.13, h * 0.13);
    // board
    const grad = ctx.createLinearGradient(0, y - h, 0, y);
    grad.addColorStop(0, '#ffbd4a');
    grad.addColorStop(1, '#e36c2e');
    ctx.fillStyle = grad;
    roundRect(ctx, x - w / 2, y - h, w, h * 0.72, h * 0.07);
    ctx.fill();
    ctx.save();
    roundRect(ctx, x - w / 2, y - h, w, h * 0.72, h * 0.07);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 249, 220, .84)';
    ctx.lineWidth = h * 0.14;
    for (let i = -1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x - w * 0.55 + i * w * 0.24, y - h * 0.93);
      ctx.lineTo(x - w * 0.35 + i * w * 0.24, y - h * 0.1);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#7c2b1f';
    ctx.lineWidth = Math.max(1, h * 0.055);
    roundRect(ctx, x - w / 2, y - h, w, h * 0.72, h * 0.07);
    ctx.stroke();
    ctx.fillStyle = '#481326';
    ctx.font = '800 ' + Math.max(5, h * 0.24) + 'px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('خلي بالك', x, y - h * 0.53);
    // flashing beacon
    ctx.fillStyle = 'rgba(255, 74, 74, ' + (0.55 + Math.sin(time * 8) * 0.35) + ')';
    ctx.beginPath();
    ctx.arc(x + w * 0.39, y - h * 0.95, Math.max(1.5, h * 0.08), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHighObstacle(ctx, item, p, time) {
    const w = p.half * 0.44;
    const h = p.h * 0.28;
    const x = p.x;
    const ground = p.y;
    const bottom = ground - p.h * 0.68;
    const top = bottom - h;
    ctx.save();
    drawShadow(ctx, x, ground + 1, w * 0.45, 0.3);
    ctx.strokeStyle = 'rgba(235, 205, 199, .27)';
    ctx.lineWidth = Math.max(1, p.h * 0.012);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.34, top);
    ctx.lineTo(x - w * 0.46, ground - p.h * 1.8);
    ctx.moveTo(x + w * 0.34, top);
    ctx.lineTo(x + w * 0.46, ground - p.h * 1.8);
    ctx.stroke();

    const grad = ctx.createLinearGradient(0, top, 0, bottom);
    grad.addColorStop(0, '#2b1848');
    grad.addColorStop(1, '#4f1d45');
    ctx.fillStyle = grad;
    roundRect(ctx, x - w / 2, top, w, h, h * 0.09);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 106, 138, .55)';
    ctx.lineWidth = Math.max(1, p.h * 0.012);
    ctx.stroke();
    ctx.fillStyle = '#ff6b86';
    ctx.font = '800 ' + Math.max(5, h * 0.25) + 'px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↓ اتزحلق', x, top + h * 0.35);
    ctx.fillStyle = 'rgba(255, 241, 210, .68)';
    ctx.font = '700 ' + Math.max(4, h * 0.18) + 'px Cairo, sans-serif';
    ctx.fillText('يافطة واطية', x, top + h * 0.72);
    ctx.strokeStyle = 'rgba(255, 219, 139, .75)';
    ctx.lineWidth = Math.max(1, p.h * 0.01);
    ctx.setLineDash([Math.max(2, h * 0.1), Math.max(2, h * 0.12)]);
    ctx.lineDashOffset = -time * 14;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, top - h * 0.06);
    ctx.lineTo(x + w * 0.5, top - h * 0.06);
    ctx.stroke();
    ctx.restore();
  }

  function drawPowerup(ctx, item, p, time) {
    const r = clamp(p.h * 0.105, 8, 26);
    const hover = p.h * 0.48 + Math.sin(time * 2.8 + item.bob) * r * 0.16;
    const x = p.x;
    const y = p.y - hover;
    const isBoost = item.power === 'boost';
    ctx.save();
    drawShadow(ctx, p.x, p.y + 2, r * 1.2, 0.35);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.8);
    glow.addColorStop(0, isBoost ? 'rgba(255, 195, 73, .44)' : 'rgba(75, 224, 255, .42)');
    glow.addColorStop(1, isBoost ? 'rgba(255, 144, 45, 0)' : 'rgba(75, 224, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 1.9 + item.bob) * 0.12);
    const bubble = ctx.createLinearGradient(-r, -r, r, r);
    bubble.addColorStop(0, isBoost ? 'rgba(255, 238, 165, .98)' : 'rgba(208, 252, 255, .98)');
    bubble.addColorStop(1, isBoost ? 'rgba(255, 145, 45, .92)' : 'rgba(69, 164, 255, .92)');
    ctx.fillStyle = bubble;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, .72)';
    ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.stroke();

    if (isBoost) {
      ctx.fillStyle = '#5e2606';
      roundRect(ctx, -r * 0.42, -r * 0.35, r * 0.7, r * 0.68, r * 0.13);
      ctx.fill();
      ctx.strokeStyle = '#5e2606';
      ctx.lineWidth = Math.max(1.2, r * 0.14);
      ctx.beginPath();
      ctx.arc(r * 0.42, -r * 0.02, r * 0.25, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 247, 210, .8)';
      ctx.beginPath();
      ctx.arc(-r * 0.12, -r * 0.12, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 249, 220, .9)';
      ctx.lineWidth = Math.max(1, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.7);
      ctx.quadraticCurveTo(-r * 0.15, -r * 1.02, r * 0.16, -r * 0.74);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#12365d';
      ctx.lineWidth = Math.max(2, r * 0.3);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -r * 0.08, r * 0.38, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, -r * 0.08); ctx.lineTo(-r * 0.38, r * 0.17);
      ctx.moveTo(r * 0.38, -r * 0.08); ctx.lineTo(r * 0.38, r * 0.17);
      ctx.stroke();
      ctx.strokeStyle = '#f5fbff';
      ctx.lineWidth = Math.max(1, r * 0.12);
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, r * 0.17); ctx.lineTo(-r * 0.31, r * 0.17);
      ctx.moveTo(r * 0.31, r * 0.17); ctx.lineTo(r * 0.45, r * 0.17);
      ctx.stroke();
    }
    ctx.restore();
  }

  G.configure = configure;
  G.project = project;
  G.halfAt = halfAt;
  G.yAt = yAt;
  G.charHeight = charHeight;
  G.drawSky = drawSky;
  G.drawCity = drawCity;
  G.drawRoad = drawRoad;
  G.drawSideProps = drawSideProps;
  G.drawShadow = drawShadow;
  G.drawCoin = drawCoin;
  G.drawLowObstacle = drawLowObstacle;
  G.drawHighObstacle = drawHighObstacle;
  G.drawPowerup = drawPowerup;
  G.roundRect = roundRect;
  G.capsule = capsule;
  G.helpers = { clamp, lerp };
  window.GameArt = G;
})();
