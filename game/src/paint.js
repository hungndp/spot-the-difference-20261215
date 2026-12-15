// paint.js — every brush in the atelier. Scenes are painted, never loaded:
// sky, far hills, ground, then ~70 little motifs per panel, each drawn by
// its own small painter so a difference is a change to one painted thing.

export const PANEL_W = 600;
export const PANEL_H = 450;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

export function paintBackdrop(ctx, scene, seedRand) {
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, scene.sky[0]);
  sky.addColorStop(1, scene.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  paintSunOrMoon(ctx, scene);
  // far silhouette ridge, same ridge in both panels (seeded identically)
  ctx.fillStyle = scene.far;
  ctx.beginPath();
  ctx.moveTo(0, 300);
  for (let x = 0; x <= PANEL_W; x += 40) {
    ctx.lineTo(x, 268 - seedRand() * 62 - Math.sin(x / 90) * 16);
  }
  ctx.lineTo(PANEL_W, PANEL_H);
  ctx.lineTo(0, PANEL_H);
  ctx.closePath();
  ctx.fill();
  // ground with a lighter path sweeping through
  ctx.fillStyle = scene.ground;
  ctx.fillRect(0, 330, PANEL_W, PANEL_H - 330);
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.moveTo(240, PANEL_H); ctx.quadraticCurveTo(300, 380, 268, 330);
  ctx.lineTo(332, 330); ctx.quadraticCurveTo(330, 385, 385, PANEL_H);
  ctx.closePath(); ctx.fill();
  // scattered ground flecks, identical in both panels
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(seedRand() * PANEL_W, 336 + seedRand() * 108, 3 + seedRand() * 5, 1.6, 0, 0, 7);
    ctx.fill();
  }
  // vignette so the panel reads as a framed picture
  const v = ctx.createRadialGradient(300, 225, 240, 300, 225, 430);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

function paintSunOrMoon(ctx, scene) {
  if (scene.sun === 'none') return;
  const x = 492, y = scene.sun === 'high' ? 66 : scene.sun === 'moon' ? 62 : 238;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 86);
  glow.addColorStop(0, scene.sun === 'moon' ? 'rgba(240,240,210,0.75)' : 'rgba(255,214,120,0.85)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 90, y - 90, 180, 180);
  ctx.fillStyle = scene.sun === 'moon' ? '#f2ecd8' : '#ffd166';
  ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
  if (scene.sun === 'moon') {
    ctx.fillStyle = scene.sky[0];
    ctx.beginPath(); ctx.arc(x + 13, y - 7, 22, 0, 7); ctx.fill();
  }
}

// One motif. o = {kind,x,y,s,color,flip,stripe,tilt,lit,hat,pattern}
export function paintMotif(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.tilt || 0);
  ctx.scale((o.flip ? -1 : 1) * o.s, o.s);
  ctx.lineJoin = 'round';
  // soft shadow so every motif sits in the scene
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 16, 17, 4.5, 0, 0, 7); ctx.fill();
  PAINTERS[o.kind](ctx, o);
  if (o.hat) paintHat(ctx, o);
  ctx.restore();
}

function paintHat(ctx, o) {
  ctx.fillStyle = o.hat;
  ctx.fillRect(-11, -30, 22, 4);
  ctx.fillRect(-7, -40, 14, 11);
}

function stripes(ctx, o, w, y0, y1) {
  if (!o.stripe) return;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let y = y0; y < y1; y += 8) ctx.fillRect(-w / 2, y, w, 3.4);
}

const PAINTERS = {
  house(ctx, o) {
    ctx.fillStyle = o.color; ctx.fillRect(-19, -14, 38, 30);
    ctx.fillStyle = shade(o.color, 0.62);
    ctx.beginPath(); ctx.moveTo(-24, -14); ctx.lineTo(0, -34); ctx.lineTo(24, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = o.lit ? '#ffe9a8' : '#33414f';
    ctx.fillRect(-13, -6, 9, 10); ctx.fillRect(5, -6, 9, 10);
    ctx.fillStyle = shade(o.color, 0.45); ctx.fillRect(-4, 2, 9, 14);
    stripes(ctx, o, 38, -12, 14);
  },
  barn(ctx, o) {
    ctx.fillStyle = o.color; ctx.fillRect(-23, -12, 46, 28);
    ctx.fillStyle = shade(o.color, 0.6);
    ctx.beginPath(); ctx.moveTo(-27, -12); ctx.lineTo(-14, -30); ctx.lineTo(14, -30); ctx.lineTo(27, -12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.strokeRect(-10, -4, 20, 20);
    ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(10, 16); ctx.moveTo(10, -4); ctx.lineTo(-10, 16); ctx.stroke();
    stripes(ctx, o, 46, -10, 14);
  },
  tree(ctx, o) {
    ctx.fillStyle = '#6b4a2f'; ctx.fillRect(-3, -2, 6, 18);
    ctx.fillStyle = o.color;
    for (const [x, y, r] of [[0, -24, 17], [-14, -13, 12], [14, -13, 12]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(-6, -28, 5, 0, 7); ctx.fill();
    if (o.stripe) { ctx.fillStyle = '#ff6b57'; for (const [x, y] of [[-10, -16], [7, -22], [12, -8], [-3, -10]]) { ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); } }
  },
  pine(ctx, o) {
    ctx.fillStyle = '#5a3d26'; ctx.fillRect(-3, 4, 6, 12);
    ctx.fillStyle = o.color;
    for (let i = 0; i < 3; i++) {
      const w = 26 - i * 6, y = 6 - i * 14;
      ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(0, y - 20); ctx.lineTo(w / 2, y); ctx.closePath(); ctx.fill();
    }
    if (o.stripe) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-6, -34); ctx.lineTo(0, -42); ctx.lineTo(6, -34); ctx.closePath(); ctx.fill(); }
  },
  palm(ctx, o) {
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(6, -8, 12, -24); ctx.stroke();
    ctx.strokeStyle = o.color; ctx.lineWidth = 4.5;
    for (const a of [-2.6, -1.9, -1.1, -0.3, 0.4]) {
      ctx.beginPath(); ctx.moveTo(12, -24);
      ctx.quadraticCurveTo(12 + Math.cos(a) * 18, -24 + Math.sin(a) * 14 - 6, 12 + Math.cos(a) * 30, -24 + Math.sin(a) * 20 + 8);
      ctx.stroke();
    }
  },
  bamboo(ctx, o) {
    for (const dx of [-9, 0, 9]) {
      ctx.fillStyle = shade(o.color, dx === 0 ? 1 : 0.8);
      ctx.fillRect(dx - 3, -42, 6, 58);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let y = -30; y < 14; y += 13) ctx.fillRect(dx - 3, y, 6, 2);
    }
    ctx.fillStyle = o.color;
    for (const [x, y] of [[-14, -38], [14, -34], [0, -46]]) {
      ctx.beginPath(); ctx.ellipse(x, y, 9, 3.4, x / 18, 0, 7); ctx.fill();
    }
  },
  lamp(ctx, o) {
    ctx.fillStyle = '#2e2a33'; ctx.fillRect(-2, -16, 4, 32);
    if (o.lit) {
      const g = ctx.createRadialGradient(0, -24, 2, 0, -24, 30);
      g.addColorStop(0, 'rgba(255,220,140,0.9)'); g.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = g; ctx.fillRect(-32, -56, 64, 64);
    }
    ctx.fillStyle = o.lit ? '#ffd166' : '#5a5a66';
    ctx.beginPath(); ctx.arc(0, -24, 8.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#2e2a33'; ctx.fillRect(-7, -36, 14, 4);
  },
  lantern(ctx, o) {
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, -26); ctx.stroke();
    if (o.lit) {
      const g = ctx.createRadialGradient(0, -12, 2, 0, -12, 34);
      g.addColorStop(0, 'rgba(255,200,110,0.85)'); g.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = g; ctx.fillRect(-36, -48, 72, 72);
    }
    ctx.fillStyle = o.lit ? o.color : shade(o.color, 0.45);
    ctx.beginPath(); ctx.ellipse(0, -12, 13, 15, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.4;
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.ellipse(0, -12, Math.abs(dx) || 2, 15, 0, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#8a6a2f'; ctx.fillRect(-5, -29, 10, 4); ctx.fillRect(-5, 2, 10, 4);
    ctx.strokeStyle = o.color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 16); ctx.stroke();
  },
  boat(ctx, o) {
    ctx.fillStyle = shade(o.color, 0.7);
    ctx.beginPath(); ctx.moveTo(-24, 2); ctx.lineTo(24, 2); ctx.lineTo(16, 15); ctx.lineTo(-16, 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a3d26'; ctx.fillRect(-1.6, -34, 3.2, 37);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(2, -34); ctx.lineTo(2, -2); ctx.lineTo(21, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath(); ctx.moveTo(-2, -30); ctx.lineTo(-2, -2); ctx.lineTo(-16, -2); ctx.closePath(); ctx.fill();
    if (o.stripe) { ctx.fillStyle = '#ff6b57'; ctx.beginPath(); ctx.moveTo(2, -34); ctx.lineTo(14, -30); ctx.lineTo(2, -26); ctx.closePath(); ctx.fill(); }
  },
  kite(ctx, o) {
    ctx.strokeStyle = 'rgba(60,50,40,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(10, 30, 2, 46); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(16, -4); ctx.lineTo(0, 14); ctx.lineTo(-16, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(16, -4); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill();
    if (o.stripe) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -5, 5, 0, 7); ctx.fill(); }
  },
  balloon(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, -18, 19, 23, 0, 0, 7); ctx.fill();
    if (o.stripe) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.ellipse(0, -18, 7, 23, 0, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(60,40,20,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-6, 12); ctx.moveTo(11, 0); ctx.lineTo(6, 12); ctx.stroke();
    ctx.fillStyle = '#8a5a3b'; ctx.fillRect(-7, 12, 14, 10);
  },
  cloud(ctx, o) {
    ctx.fillStyle = o.color;
    for (const [x, y, r] of [[-16, 2, 12], [0, -6, 16], [17, 2, 12], [0, 5, 14]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    if (o.stripe) { ctx.strokeStyle = '#7ec8e3'; ctx.lineWidth = 2.6; for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(dx, 14); ctx.lineTo(dx - 4, 26); ctx.stroke(); } }
  },
  bird(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 8.5, -0.25, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -7, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = shade(o.color, 0.65);
    ctx.beginPath(); ctx.ellipse(-2, -3, 9, 5, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2b64f';
    ctx.beginPath(); ctx.moveTo(17, -8); ctx.lineTo(25, -5.5); ctx.lineTo(17, -3.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c1c22'; ctx.beginPath(); ctx.arc(13, -8.5, 1.7, 0, 7); ctx.fill();
    ctx.strokeStyle = shade(o.color, 0.7); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12, 1); ctx.lineTo(-22, -4); ctx.stroke();
    if (o.stripe) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(2, 3, 7, 4, -0.25, 0, 7); ctx.fill(); }
  },
  cat(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 6, 13, 10, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -6, 8, 0, 7); ctx.fill();
    for (const dx of [3, 14]) { ctx.beginPath(); ctx.moveTo(dx, -12); ctx.lineTo(dx + 2, -20); ctx.lineTo(dx + 6, -12); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = o.color; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(-12, 8); ctx.quadraticCurveTo(-22, 2, -19, -12); ctx.stroke();
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath(); ctx.arc(6.5, -7, 1.6, 0, 7); ctx.arc(12.5, -7, 1.6, 0, 7); ctx.fill();
    if (o.stripe) { ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2.4; for (const dx of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(dx, -2); ctx.lineTo(dx, 12); ctx.stroke(); } }
  },
  flower(ctx, o) {
    ctx.strokeStyle = '#4a7d3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(2, 4, 0, -6); ctx.stroke();
    ctx.fillStyle = '#5a9a4a';
    ctx.beginPath(); ctx.ellipse(-6, 8, 7, 3, -0.6, 0, 7); ctx.fill();
    ctx.fillStyle = o.color;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8, -12 + Math.sin(a) * 8, 6.4, 4.4, a, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -12, 5, 0, 7); ctx.fill();
  },
  mushroom(ctx, o) {
    ctx.fillStyle = '#f2e8d8'; ctx.fillRect(-6, -4, 12, 19);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, -4, 19, Math.PI, 0); ctx.closePath(); ctx.fill();
    if (o.stripe) { ctx.fillStyle = '#fff'; for (const [x, y, r] of [[-9, -13, 3.4], [4, -18, 4], [11, -9, 2.8]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); } }
  },
  pumpkin(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 2, 19, 14.5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
    for (const dx of [-11, 0, 11]) { ctx.beginPath(); ctx.ellipse(0, 2, Math.abs(dx) || 3, 14.5, 0, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#4a7d3a'; ctx.fillRect(-2.4, -17, 5, 7);
    if (o.lit) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(-4, -2); ctx.lineTo(-7, 3); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(10, -2); ctx.lineTo(7, 3); ctx.closePath(); ctx.fill();
      ctx.fillRect(-8, 7, 16, 3.4);
    }
  },
  cactus(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.roundRect(-6, -30, 12, 46, 6); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-18, -18, 8, 20, 4); ctx.fill();
    ctx.beginPath(); ctx.roundRect(10, -24, 8, 22, 4); ctx.fill();
    ctx.fillRect(-18, -4, 12, 6); ctx.fillRect(6, -8, 12, 6);
    if (o.stripe) { ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.arc(0, -33, 5, 0, 7); ctx.fill(); }
  },
  tent(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(-26, 16); ctx.lineTo(0, -26); ctx.lineTo(26, 16); ctx.closePath(); ctx.fill();
    if (o.stripe) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.moveTo(-13, 16); ctx.lineTo(0, -26); ctx.lineTo(13, 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = o.color;
      ctx.beginPath(); ctx.moveTo(-6, 16); ctx.lineTo(0, -8); ctx.lineTo(6, 16); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.moveTo(-8, 16); ctx.lineTo(0, -6); ctx.lineTo(8, 16); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(13, -21); ctx.lineTo(0, -16); ctx.closePath(); ctx.fill();
  },
  stall(ctx, o) {
    ctx.fillStyle = shade(o.color, 0.75); ctx.fillRect(-20, -2, 40, 18);
    ctx.fillStyle = '#5a3d26'; ctx.fillRect(-22, -24, 4, 26); ctx.fillRect(18, -24, 4, 26);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(-26, -24); ctx.lineTo(0, -36); ctx.lineTo(26, -24); ctx.closePath(); ctx.fill();
    if (o.stripe) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (const dx of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(dx - 5, -24 - (16 - Math.abs(dx)) * 0.4); ctx.lineTo(dx, -35 + Math.abs(dx) * 0.45); ctx.lineTo(dx + 5, -24 - (16 - Math.abs(dx)) * 0.4); ctx.closePath(); ctx.fill(); } }
    for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#ff6b57', '#ffd166', '#39c2a5', '#ff8fa3', '#f2a65a'][i]; ctx.beginPath(); ctx.arc(-15 + i * 7.5, -6, 3.6, 0, 7); ctx.fill(); }
  },
  sign(ctx, o) {
    ctx.fillStyle = '#5a3d26'; ctx.fillRect(-2.4, -12, 4.8, 28);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.roundRect(-17, -30, 34, 19, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    if (o.pattern === 1) { ctx.beginPath(); ctx.arc(0, -20.5, 5.5, 0, 7); ctx.fill(); }
    else if (o.pattern === 2) { ctx.fillRect(-11, -24, 22, 3); ctx.fillRect(-11, -18, 15, 3); }
    else { ctx.beginPath(); ctx.moveTo(-9, -20.5); ctx.lineTo(6, -20.5); ctx.lineTo(6, -25); ctx.lineTo(13, -20.5); ctx.lineTo(6, -16); ctx.lineTo(6, -20.5); ctx.fill(); }
  },
  barrel(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.roundRect(-13, -16, 26, 32, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(-13.5, -9, 27, 3.4); ctx.fillRect(-13.5, 6, 27, 3.4);
    if (o.stripe) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -1, 4.6, 0, 7); ctx.fill(); }
  },
  umbrella(ctx, o) {
    ctx.strokeStyle = '#33414f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 14); ctx.quadraticCurveTo(0, 20, 7, 18); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, -8, 24, Math.PI, 0); ctx.closePath(); ctx.fill();
    if (o.stripe) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(0, -32); ctx.quadraticCurveTo(9, -20, 12, -8); ctx.lineTo(-12, -8); ctx.quadraticCurveTo(-9, -20, 0, -32); ctx.fill(); }
  },
  fish(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 9.5, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-27, -9); ctx.lineTo(-27, 9); ctx.closePath(); ctx.fill();
    if (o.stripe) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-4, -9, 5, 18); ctx.fillRect(6, -8, 4, 16); }
    ctx.fillStyle = '#12303e'; ctx.beginPath(); ctx.arc(11, -2.5, 2.2, 0, 7); ctx.fill();
    ctx.fillStyle = shade(o.color, 0.7);
    ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(5, -15); ctx.lineTo(8, -7); ctx.closePath(); ctx.fill();
  },
  shell(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 8, 16, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) {
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(Math.sin(a) * 16, 8 - Math.cos(a) * 16); ctx.stroke();
    }
    if (o.stripe) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 4, 4.4, 0, 7); ctx.fill(); }
  },
  starfish(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 8 : 18;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const [x, y] of [[0, 0], [0, -10], [-8, 5], [8, 5]]) { ctx.beginPath(); ctx.arc(x, y, 1.9, 0, 7); ctx.fill(); }
  },
  weed(ctx, o) {
    ctx.strokeStyle = o.color; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.moveTo(dx, 16);
      ctx.quadraticCurveTo(dx - 7, 0, dx + (dx === 0 ? 4 : -3), -22 - Math.abs(dx));
      ctx.stroke();
    }
  },
  bubble(ctx, o) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.2;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(13, -12, 6.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(-4, -4, 2.6, 0, 7); ctx.fill();
  },
  star(ctx, o) {
    ctx.fillStyle = o.lit ? o.color : shade(o.color, 0.4);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 6 : 14;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  },
  rocket(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, -10, 11, 24, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff6b57';
    ctx.beginPath(); ctx.moveTo(-11, 6); ctx.lineTo(-20, 18); ctx.lineTo(-9, 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(11, 6); ctx.lineTo(20, 18); ctx.lineTo(9, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#bfe9ff'; ctx.beginPath(); ctx.arc(0, -16, 5.6, 0, 7); ctx.fill();
    if (o.lit) { ctx.fillStyle = '#ffb84f'; ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(0, 30); ctx.lineTo(6, 14); ctx.closePath(); ctx.fill(); }
    if (o.stripe) { ctx.fillStyle = '#39c2a5'; ctx.fillRect(-10.5, -2, 21, 5); }
  },
  lighthouse(ctx, o) {
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath(); ctx.moveTo(-11, 16); ctx.lineTo(-7, -34); ctx.lineTo(7, -34); ctx.lineTo(11, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = o.color;
    ctx.fillRect(-9.6, -22, 19.2, 9); ctx.fillRect(-11, -2, 22, 9);
    ctx.fillStyle = o.lit ? '#ffe9a8' : '#5a5a66'; ctx.fillRect(-6, -44, 12, 10);
    if (o.lit) {
      ctx.fillStyle = 'rgba(255,233,168,0.35)';
      ctx.beginPath(); ctx.moveTo(6, -42); ctx.lineTo(52, -54); ctx.lineTo(52, -28); ctx.lineTo(6, -36); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2e2a33';
    ctx.beginPath(); ctx.moveTo(-9, -44); ctx.lineTo(0, -54); ctx.lineTo(9, -44); ctx.closePath(); ctx.fill();
  },
  rock(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-20, 14); ctx.lineTo(-14, -6); ctx.lineTo(-2, -15); ctx.lineTo(13, -9); ctx.lineTo(20, 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-2, -15); ctx.lineTo(4, -4); ctx.lineTo(-6, 2); ctx.closePath(); ctx.fill();
  },
  stone(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 4, 19, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = shade(o.color, 1.18);
    ctx.beginPath(); ctx.ellipse(-5, -1, 11, 6.5, -0.2, 0, 7); ctx.fill();
    if (o.stripe) { ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 3, 9, 0.3, 2.6); ctx.stroke(); }
  },
  mask(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#241c16';
    ctx.beginPath(); ctx.ellipse(-5.5, -4, 3.4, 2.2, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5.5, -4, 3.4, 2.2, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#241c16'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 4, 6.5, 0.25, Math.PI - 0.25); ctx.stroke();
    if (o.stripe) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -13, 3.6, 0, 7); ctx.fill(); }
  },
  cake(ctx, o) {
    ctx.fillStyle = '#e8d8c8'; ctx.fillRect(-20, 10, 40, 5);
    ctx.fillStyle = o.color; ctx.fillRect(-16, -6, 32, 17);
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(-16, -12, 32, 8);
    ctx.fillStyle = shade(o.color, 0.8); ctx.fillRect(-11, -22, 22, 11);
    ctx.fillStyle = '#ff6b57';
    for (const dx of [-11, 0, 11]) { ctx.beginPath(); ctx.arc(dx, -14, 3.6, 0, 7); ctx.fill(); }
    if (o.lit) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(0, -30, 3.4, 5.4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8a5a3b'; ctx.fillRect(-1, -26, 2, 5); }
  },
  train(ctx, o) {
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.roundRect(-30, -16, 60, 26, 5); ctx.fill();
    ctx.fillStyle = shade(o.color, 0.65); ctx.fillRect(-30, -22, 60, 8);
    ctx.fillStyle = o.lit ? '#ffe9a8' : '#33414f';
    for (const dx of [-22, -8, 6, 20]) ctx.fillRect(dx, -11, 10, 11);
    ctx.fillStyle = '#23232b';
    for (const dx of [-19, 0, 19]) { ctx.beginPath(); ctx.arc(dx, 14, 6.4, 0, 7); ctx.fill(); }
    if (o.stripe) { ctx.fillStyle = '#ffd166'; ctx.fillRect(-30, 3, 60, 4.4); }
  },
  snowman(ctx, o) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 6, 14, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -13, 9.5, 0, 7); ctx.fill();
    ctx.fillStyle = o.color; ctx.fillRect(-9, -8, 18, 5);
    ctx.fillStyle = '#f28c42';
    ctx.beginPath(); ctx.moveTo(2, -13); ctx.lineTo(15, -11); ctx.lineTo(2, -9.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#23232b';
    ctx.beginPath(); ctx.arc(-3.4, -16, 1.7, 0, 7); ctx.arc(3.4, -16, 1.7, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 1, 2, 0, 7); ctx.arc(0, 8, 2, 0, 7); ctx.fill();
  },
  clocktower(ctx, o) {
    ctx.fillStyle = o.color; ctx.fillRect(-13, -26, 26, 42);
    ctx.fillStyle = shade(o.color, 0.62);
    ctx.beginPath(); ctx.moveTo(-17, -26); ctx.lineTo(0, -44); ctx.lineTo(17, -26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fdf6e0'; ctx.beginPath(); ctx.arc(0, -14, 9.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2e2a33'; ctx.lineWidth = 2;
    const a1 = o.pattern === 1 ? -0.6 : 2.4, a2 = o.pattern === 1 ? 1.9 : -1.4;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(Math.cos(a1) * 6, -14 + Math.sin(a1) * 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(Math.cos(a2) * 8, -14 + Math.sin(a2) * 8); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-4.5, 4, 9, 12);
  },
  observatory(ctx, o) {
    ctx.fillStyle = o.color; ctx.fillRect(-20, -4, 40, 20);
    ctx.fillStyle = shade(o.color, 1.25);
    ctx.beginPath(); ctx.arc(0, -4, 20, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#141c38'; ctx.fillRect(-3, -25, 7, 21);
    ctx.save(); ctx.translate(2, -18); ctx.rotate(-0.62);
    ctx.fillStyle = '#c9d4e8'; ctx.fillRect(0, -4, 34, 8);
    ctx.fillStyle = '#6ee7ff'; ctx.fillRect(30, -4, 4, 8);
    ctx.restore();
    ctx.fillStyle = o.lit ? '#ffe9a8' : '#33414f'; ctx.fillRect(-13, 3, 8, 9); ctx.fillRect(6, 3, 8, 9);
  },
  moonrock(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (const [x, y, r] of [[-6, -4, 4], [7, 5, 5], [4, -9, 2.8]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  },
};

export function paintMarker(ctx, x, y, r, colour, pulse) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 6;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 5;
  ctx.beginPath(); ctx.arc(x, y, r + (pulse || 0), 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, r + (pulse || 0) + 3.4, 0, 7); ctx.stroke();
  // check tick at the ring's shoulder: found, settled, satisfying
  ctx.strokeStyle = colour;
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  const tx = x + r * 0.72, ty = y - r * 0.72;
  ctx.beginPath();
  ctx.moveTo(tx - 6, ty);
  ctx.lineTo(tx - 1.5, ty + 5);
  ctx.lineTo(tx + 7, ty - 6);
  ctx.stroke();
  ctx.restore();
}

export function paintCrosshairLens(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 2.4;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 4;
  ctx.beginPath(); ctx.arc(x, y, 21, 0, 7); ctx.stroke();
  for (const [dx, dy] of [[0, -30], [0, 30], [-30, 0], [30, 0]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * 0.72, y + dy * 0.72);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
  ctx.restore();
}
