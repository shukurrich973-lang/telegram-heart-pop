// "My Musical Day" — a code-drawn kids cartoon. renderFrame(t) draws time t (seconds).
// Timeline: intro 0-8, scenes 1-12 at 8 + 16*(i-1), outro 200-208. 120 BPM (beat = 0.5 s).
const W = 1280, H = 720, TOTAL = 208, BEAT = 0.5;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const FONT = 'Fredoka, "DejaVu Sans", sans-serif';

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const on = (t, a, b) => t >= a && t < b;
const TAU = Math.PI * 2;
function mixColor(c1, c2, k) {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1), b = p(c2);
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], clamp(k)))).join(',') + ')';
}
function hash(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

// ---------- primitives ----------
function circle(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
function ellipse(x, y, rx, ry, fill, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
function rr(x, y, w, h, r, fill, stroke, lw = 4) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function rect(x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
function line(x1, y1, x2, y2, w, color) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke();
}
function poly(pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function text(str, x, y, size, fill, o = {}) {
  ctx.font = `${o.weight || 600} ${size}px ${FONT}`;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  if (o.stroke) { ctx.lineWidth = o.sw || size / 6; ctx.strokeStyle = o.stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
}
function heart(x, y, s, fill = '#FF5D8F') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 20, s / 20);
  ctx.beginPath(); ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-20, -8, -10, -22, 0, -10);
  ctx.bezierCurveTo(10, -22, 20, -8, 0, 6);
  ctx.fillStyle = fill; ctx.fill(); ctx.restore();
}
function star(x, y, r, fill, rot = 0, pts = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / pts, rr_ = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr_, y + Math.sin(a) * rr_);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function sparkle(x, y, r, alpha = 1) {
  ctx.save(); ctx.globalAlpha = clamp(alpha); star(x, y, r, '#FFF6B0', 0, 4, 0.25); ctx.restore();
}
function note(x, y, s, fill) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 0, 9, 7, fill, -0.4);
  line(8, -2, 8, -34, 4, fill);
  ctx.beginPath(); ctx.moveTo(8, -34); ctx.quadraticCurveTo(22, -26, 18, -12);
  ctx.lineWidth = 4; ctx.strokeStyle = fill; ctx.stroke();
  ctx.restore();
}
function floatingNotes(t, n = 4, area = [80, 1200, 120, 520]) {
  const cols = ['#FF5D8F', '#7B61FF', '#2EC4B6', '#FF9F1C'];
  for (let i = 0; i < n; i++) {
    const period = 5 + hash(i) * 3;
    const k = ((t + hash(i + 9) * period) % period) / period;
    const x = lerp(area[0], area[1], hash(i + 3)) + Math.sin(k * TAU * 1.5 + i) * 20;
    const y = lerp(area[3], area[2], k);
    ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI) * 0.85;
    note(x, y, 0.9, cols[i % 4]); ctx.restore();
  }
}
function cloud(x, y, s, fill = '#FFFFFF') {
  ellipse(x, y, 60 * s, 30 * s, fill); circle(x - 30 * s, y - 10 * s, 30 * s, fill);
  circle(x + 15 * s, y - 25 * s, 38 * s, fill); circle(x + 45 * s, y - 5 * s, 26 * s, fill);
}
function sun(x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.3);
  for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); rr(-5, r + 8, 10, r * 0.45, 5, '#FFD166'); }
  ctx.restore();
  circle(x, y, r, '#FFC43D'); circle(x, y, r * 0.8, '#FFD166');
  circle(x - r * 0.3, y - r * 0.1, r * 0.08, '#6B3E26'); circle(x + r * 0.3, y - r * 0.1, r * 0.08, '#6B3E26');
  ctx.beginPath(); ctx.arc(x, y + r * 0.1, r * 0.35, 0.2, Math.PI - 0.2);
  ctx.lineWidth = 4; ctx.strokeStyle = '#6B3E26'; ctx.stroke();
}
function moon(x, y, r, bg) {
  circle(x, y, r * 1.6, 'rgba(255,250,200,0.12)');
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.arc(x + r * 0.45, y - r * 0.25, r * 0.85, 0, TAU);
  ctx.fillStyle = '#FFF3B0'; ctx.fill('evenodd'); ctx.restore();
}
function twinkleStars(t, n, x0, y0, w, h, seed = 1) {
  for (let i = 0; i < n; i++) {
    const a = 0.5 + 0.5 * Math.sin(t * (1.5 + hash(i + seed) * 2) + i);
    ctx.save(); ctx.globalAlpha = 0.4 + 0.6 * a;
    star(x0 + hash(i * 3 + seed) * w, y0 + hash(i * 7 + seed) * h, 3 + hash(i + 2 * seed) * 5, '#FFF6B0', t * 0.2);
    ctx.restore();
  }
}
function bubble(x, y, str, t0, t, o = {}) {
  const k = clamp((t - t0) / 0.35);
  if (k <= 0) return;
  const s = k < 1 ? 0.5 + 0.5 * Math.sin(k * Math.PI / 2) * 1.08 : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.font = `600 32px ${FONT}`;
  const w = ctx.measureText(str).width + 50, h = 66;
  const tx = o.tail === 'right' ? w / 2 - 40 : -w / 2 + 40;
  poly([[tx - 14, h / 2 - 4], [tx + 14, h / 2 - 4], [tx + (o.tail === 'right' ? 20 : -20), h / 2 + 26]], '#FFFFFF');
  rr(-w / 2, -h / 2, w, h, 30, '#FFFFFF', '#5B4B8A', 4);
  poly([[tx - 11, h / 2 - 6], [tx + 11, h / 2 - 6], [tx + (o.tail === 'right' ? 16 : -16), h / 2 + 18]], '#FFFFFF');
  text(str, 0, 2, 32, '#5B4B8A');
  ctx.restore();
}

// ---------- characters ----------
const SKIN = '#F6C9A0', SKIN_D = '#E8A878';
function head(r, o) {
  const hair = o.hair || '#6B3E26', style = o.hairStyle || 'curly';
  // hair behind the face
  if (style === 'long') rr(-r * 1.12, -r * 0.85, r * 2.24, r * 2.25, r * 0.8, hair);
  if (style === 'bun') circle(0, -r * 1.05, r * 0.38, hair);
  if (style === 'pigtails') {
    circle(-r * 1.08, -r * 0.05, r * 0.36, hair); circle(r * 1.08, -r * 0.05, r * 0.36, hair);
    circle(-r * 0.9, -r * 0.42, r * 0.16, '#FF5D8F'); circle(r * 0.9, -r * 0.42, r * 0.16, '#FF5D8F');
  }
  // ears + face
  circle(-r * 0.97, r * 0.05, r * 0.2, SKIN_D); circle(r * 0.97, r * 0.05, r * 0.2, SKIN_D);
  circle(0, 0, r, o.skin || SKIN);
  // hair cap
  ctx.beginPath(); ctx.arc(0, 0, r * 1.03, Math.PI * 1.1, Math.PI * 1.9); ctx.closePath();
  ctx.fillStyle = hair; ctx.fill();
  if (style === 'curly') {
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (1.08 + i * 0.105);
      circle(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.25, hair);
    }
    for (let i = -2; i <= 2; i++) circle(i * r * 0.22, -r * 0.38, r * 0.15, hair);
  } else if (style === 'short') {
    ellipse(-r * 0.3, -r * 0.4, r * 0.55, r * 0.2, hair, -0.2);
  } else {
    ellipse(r * 0.25, -r * 0.42, r * 0.6, r * 0.22, hair, 0.25);
    ellipse(-r * 0.45, -r * 0.4, r * 0.4, r * 0.2, hair, -0.4);
  }
  // eyes
  const ex = r * 0.36, ey = -r * 0.02, big = !o.adult;
  const closed = o.eyes === 'closed' || o.blink;
  const lk = o.look || 0;
  for (const sx of [-1, 1]) {
    if (closed) {
      ctx.beginPath(); ctx.arc(sx * ex, ey, r * 0.13, 0.15, Math.PI - 0.15);
      ctx.lineWidth = r * 0.06; ctx.strokeStyle = '#3D2B1F'; ctx.lineCap = 'round'; ctx.stroke();
    } else if (o.eyes === 'happy') {
      ctx.beginPath(); ctx.arc(sx * ex, ey + r * 0.06, r * 0.13, Math.PI + 0.25, -0.25);
      ctx.lineWidth = r * 0.06; ctx.strokeStyle = '#3D2B1F'; ctx.lineCap = 'round'; ctx.stroke();
    } else if (big) {
      ellipse(sx * ex, ey, r * 0.19, r * 0.23, '#FFFFFF');
      circle(sx * ex + lk * r * 0.05, ey + r * 0.03, r * 0.13, '#5A3A22');
      circle(sx * ex + lk * r * 0.05, ey + r * 0.03, r * 0.07, '#1E120A');
      circle(sx * ex + lk * r * 0.05 + r * 0.05, ey - r * 0.03, r * 0.045, '#FFFFFF');
    } else {
      ellipse(sx * ex, ey, r * 0.09, r * 0.12, '#2B1D14');
      circle(sx * ex + r * 0.03, ey - r * 0.04, r * 0.03, '#FFFFFF');
    }
  }
  if (o.glasses) {
    ctx.lineWidth = r * 0.05; ctx.strokeStyle = '#333';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * ex, ey, r * 0.22, 0, TAU); ctx.stroke(); }
    line(-ex + r * 0.22, ey, ex - r * 0.22, ey, r * 0.04, '#333');
  }
  // cheeks
  ctx.save(); ctx.globalAlpha = 0.45;
  circle(-r * 0.6, r * 0.3, r * 0.14, '#FF8FA3'); circle(r * 0.6, r * 0.3, r * 0.14, '#FF8FA3');
  ctx.restore();
  // mouth
  const my = r * 0.42, m = o.mouth || 'smile';
  ctx.lineCap = 'round';
  if (m === 'smile') {
    ctx.beginPath(); ctx.arc(0, my - r * 0.12, r * 0.22, 0.35, Math.PI - 0.35);
    ctx.lineWidth = r * 0.06; ctx.strokeStyle = '#7A3B2E'; ctx.stroke();
  } else if (m === 'open' || m === 'sing') {
    const h = m === 'sing' ? r * 0.14 : r * 0.2;
    ctx.beginPath(); ctx.ellipse(0, my, r * 0.2, h, 0, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = '#8C2F39'; ctx.fill();
    ellipse(0, my + h * 0.55, r * 0.1, h * 0.35, '#FF7B8A');
  } else if (m === 'o') {
    ellipse(0, my, r * 0.12, r * 0.16, '#8C2F39');
  } else if (m === 'grin') {
    ctx.beginPath(); ctx.ellipse(0, my - r * 0.04, r * 0.26, r * 0.18, 0, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = r * 0.04; ctx.strokeStyle = '#7A3B2E'; ctx.stroke();
  } else if (m === 'foam') {
    ctx.beginPath(); ctx.ellipse(0, my - r * 0.04, r * 0.24, r * 0.16, 0, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    for (let i = 0; i < 5; i++) circle(-r * 0.2 + i * r * 0.1, my + r * 0.12 + (i % 2) * 3, r * 0.06, '#FFFFFF');
  }
}

// person: o.x, o.y = feet (world). Returns world positions of hands and head.
function person(o) {
  const P = o.adult ? { leg: 100, body: 125, bw: 86, hr: 46, arm: 88, lw: 15 }
    : { leg: 55, body: 82, bw: 76, hr: 56, arm: 58, lw: 16 };
  const s = o.s || 1, bob = o.bob || 0;
  const X = o.x, Y = o.y + bob;
  const toL = p => ({ x: (p.x - X) / s, y: (p.y - Y) / s });
  const toW = p => ({ x: X + p.x * s, y: Y + p.y * s });
  const shirt = o.shirt || '#FFD23F', bottom = o.bottom || '#3A86FF';
  const hipY = -P.leg, shY = -P.leg - P.body + 16, headY = -P.leg - P.body - P.hr + 12;
  const shX = P.bw / 2 - 8;
  const armA = (a, side) => ({ x: side * shX + side * Math.sin(a) * P.arm, y: shY + 4 + Math.cos(a) * P.arm });
  let hl = o.handL ? toL(o.handL) : armA(o.armL ?? 0.2, -1);
  let hr = o.handR ? toL(o.handR) : armA(o.armR ?? 0.2, 1);
  // keep hands within reach
  const reach = (h, side) => {
    const dx = h.x - side * shX, dy = h.y - (shY + 4), d = Math.hypot(dx, dy);
    return d > P.arm ? { x: side * shX + dx / d * P.arm, y: shY + 4 + dy / d * P.arm } : h;
  };
  hl = reach(hl, -1); hr = reach(hr, 1);

  ctx.save(); ctx.translate(X, Y); ctx.scale(s, s);
  if (o.backpack) rr(-P.bw / 2 - 12, shY - 6, P.bw + 24, P.body * 0.75, 18, o.backpack);
  // legs
  const legC = o.dress ? SKIN : (o.adult || o.pajama ? bottom : SKIN);
  for (const side of [-1, 1]) {
    const sw = (o.legSwing || 0) * side;
    const lx = side * 15, fx = lx + Math.sin(sw) * P.leg, fy = hipY + Math.cos(sw) * P.leg;
    line(lx, hipY, fx, fy, P.lw + 4, legC);
    ellipse(fx + side * 6, fy, 16, 9, o.shoe || '#E63946');
  }
  // body
  if (o.dress) {
    poly([[-P.bw / 2 + 4, hipY - 30], [P.bw / 2 - 4, hipY - 30], [P.bw / 2 + 22, hipY + (o.adult ? 45 : 22)], [-P.bw / 2 - 22, hipY + (o.adult ? 45 : 22)]], o.dress);
  } else {
    rr(-P.bw / 2 + 2, hipY - 26, P.bw - 4, o.adult ? 40 : 34, 10, bottom);
  }
  rr(-P.bw / 2, shY - 14, P.bw, hipY - shY - 6, 26, o.dress || shirt);
  if (!o.adult && !o.girl && !o.pajama) note(-4, shY + 44, 0.75, '#7B61FF');
  if (o.pajama) { star(-14, shY + 30, 9, '#FFF6B0'); star(16, shY + 54, 7, '#FFF6B0'); }
  if (o.backpack) { line(-shX + 6, shY - 8, -shX + 2, shY + 50, 8, o.backpack); line(shX - 6, shY - 8, shX - 2, shY + 50, 8, o.backpack); }
  // arms
  for (const [side, h] of [[-1, hl], [1, hr]]) {
    const sx = side * shX, sy = shY + 4;
    line(sx, sy, h.x, h.y, P.lw, o.pajama ? bottom : SKIN);
    circle(sx, sy + 2, P.lw * 0.95, o.dress || shirt);
    circle(h.x, h.y, P.lw * 0.8, SKIN);
  }
  // head
  ctx.save(); ctx.translate(0, headY); ctx.rotate(o.tilt || 0);
  head(P.hr, { ...o, adult: !!o.adult });
  ctx.restore();
  ctx.restore();
  return { hl: toW(hl), hr: toW(hr), head: toW({ x: 0, y: headY }), hrad: P.hr * s, mouth: toW({ x: 0, y: headY + P.hr * 0.42 }) };
}
const timmy = o => person({ hairStyle: 'curly', hair: '#6B3E26', shirt: '#FFD23F', bottom: '#3A86FF', ...o });
const mom = o => person({ adult: true, hairStyle: 'long', hair: '#4A2C1D', dress: '#52B788', shoe: '#2D6A4F', ...o });
const dad = o => person({ adult: true, hairStyle: 'short', hair: '#2F1E14', shirt: '#4895EF', bottom: '#3D405B', shoe: '#3D2B1F', glasses: true, ...o });
const teacher = o => person({ adult: true, hairStyle: 'bun', hair: '#8D5524', dress: '#9D4EDD', shoe: '#5A189A', ...o });
const lily = o => person({ girl: true, hairStyle: 'pigtails', hair: '#1F1A17', dress: '#FF8FAB', shoe: '#C9184A', ...o });

function cat(x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const c = '#F4A261', d = '#E07A3F';
  ctx.beginPath(); ctx.moveTo(18, -8);
  ctx.quadraticCurveTo(55, -10, 48 + Math.sin(t * 3) * 10, -55);
  ctx.lineWidth = 10; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke();
  ellipse(0, -28, 27, 30, c);
  ellipse(0, -18, 16, 18, '#FBD8B5');
  const hy = o.eat ? -40 + Math.abs(Math.sin(t * 6)) * 4 : -66;
  poly([[-20, hy - 8], [-14, hy - 34], [-2, hy - 16]], c); poly([[20, hy - 8], [14, hy - 34], [2, hy - 16]], c);
  poly([[-16, hy - 12], [-13, hy - 26], [-6, hy - 16]], '#FFB4A2'); poly([[16, hy - 12], [13, hy - 26], [6, hy - 16]], '#FFB4A2');
  circle(0, hy, 24, c);
  line(-8, hy - 20, -6, hy - 12, 3, d); line(8, hy - 20, 6, hy - 12, 3, d);
  if (o.eat || o.sleep) {
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 9, hy - 2, 5, 0.2, Math.PI - 0.2); ctx.lineWidth = 2.5; ctx.strokeStyle = '#3D2B1F'; ctx.stroke(); }
  } else {
    ellipse(-9, hy - 2, 4.5, 6, '#2B1D14'); ellipse(9, hy - 2, 4.5, 6, '#2B1D14');
    circle(-8, hy - 4, 1.6, '#fff'); circle(10, hy - 4, 1.6, '#fff');
  }
  poly([[-3, hy + 5], [3, hy + 5], [0, hy + 9]], '#FF8FA3');
  for (const sx of [-1, 1]) for (const dy of [-2, 4]) line(sx * 8, hy + 8, sx * 26, hy + 6 + dy, 1.5, '#8A5A3B');
  ctx.restore();
}

// ---------- props & sets ----------
function wall(color, floor, floorY = 560, dots) {
  rect(0, 0, W, floorY, color);
  if (dots) for (let i = 0; i < 60; i++) circle((i % 12) * 110 + 40 + (Math.floor(i / 12) % 2) * 55, Math.floor(i / 12) * 110 + 40, 6, dots);
  rect(0, floorY, W, H - floorY, floor);
  rect(0, floorY - 8, W, 12, 'rgba(0,0,0,0.08)');
}
function windowFrame(x, y, w, h, drawSky, curtain = '#FF8FAB') {
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.clip(); drawSky(); ctx.restore();
  rr(x, y, w, h, 16, null, '#FFFFFF', 12);
  line(x + w / 2, y, x + w / 2, y + h, 8, '#FFFFFF'); line(x, y + h / 2, x + w, y + h / 2, 8, '#FFFFFF');
  poly([[x - 30, y - 20], [x + 40, y - 20], [x + 10, y + h + 30], [x - 30, y + h + 30]], curtain);
  poly([[x + w + 30, y - 20], [x + w - 40, y - 20], [x + w - 10, y + h + 30], [x + w + 30, y + h + 30]], curtain);
  rr(x - 50, y - 32, w + 100, 16, 8, '#B5838D');
}
function daySky(x, y, w, h, k, t) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, mixColor('#2B2D6E', '#7EC8F2', k)); g.addColorStop(1, mixColor('#F4978E', '#CDEEFF', k));
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function bed(x, y, w, blanket, mess = 0, t = 0, pillowS = 1) {
  rr(x - 30, y - 150, 40, 260, 14, '#A0673C');
  rr(x, y - 10, w, 60, 12, '#FFFFFF');
  rr(x, y + 40, w, 60, 10, '#C08552');
  rect(x + 10, y + 100, 16, 30, '#8C5A33'); rect(x + w - 26, y + 100, 16, 30, '#8C5A33');
  ctx.save(); ctx.translate(x + 70, y - 22); ctx.scale(pillowS, pillowS); rr(-60, -28, 120, 56, 26, '#F1F1FF'); ctx.restore();
  return () => { // blanket drawn on top of whoever is in bed
    ctx.beginPath(); ctx.moveTo(x + 120, y + 70);
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const bx = lerp(x + 120, x + w + 10, i / n);
      const by = y - 18 - mess * (i % 2 ? 26 : -4) + Math.sin(i * 2.1 + t) * mess * 6;
      ctx.lineTo(bx, by);
    }
    ctx.lineTo(x + w + 10, y + 70); ctx.closePath(); ctx.fillStyle = blanket; ctx.fill();
    ctx.save(); ctx.clip();
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) circle(x + 150 + i * 60, y + 5 + j * 30, 8, 'rgba(255,255,255,0.35)');
    ctx.restore();
  };
}
function inBed(fn) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 535); ctx.clip(); fn(); ctx.restore(); }
function lyingHead(x, y, o) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.25); head(56, { hairStyle: 'curly', hair: '#6B3E26', eyes: 'closed', mouth: 'smile', ...o }); ctx.restore();
}
function zzz(x, y, t) {
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.6 + i / 3) % 1);
    ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI);
    text('Z', x + k * 50 + i * 6, y - k * 90, 26 + i * 6, '#7B61FF', { stroke: '#fff', sw: 5 });
    ctx.restore();
  }
}
function grass(y, c1 = '#7BC96F', c2 = '#5DAE55') {
  rect(0, y, W, H - y, c1);
  for (let i = 0; i < 64; i++) { const x = i * 20 + 5; poly([[x, y + 4], [x + 6, y - 12 - (i % 3) * 4], [x + 12, y + 4]], c2); }
}
function flower(x, y, h, color, k = 1) {
  if (k <= 0.02) { ellipse(x, y, 12, 5, '#6B4F2A'); return; }
  line(x, y, x, y - h * k, 6, '#3E9B4F');
  ellipse(x - 12 * k, y - h * k * 0.5, 14 * k, 7 * k, '#3E9B4F', -0.5);
  const r = 14 * k, cy = y - h * k;
  for (let i = 0; i < 6; i++) circle(x + Math.cos(i * TAU / 6) * r, cy + Math.sin(i * TAU / 6) * r, r * 0.8, color);
  circle(x, cy, r * 0.7, '#FFD166');
}
function butterfly(x, y, t, color) {
  const f = Math.abs(Math.sin(t * 12));
  ellipse(x - 10 * f, y, 12 * f + 2, 9, color); ellipse(x + 10 * f, y, 12 * f + 2, 9, color);
  ellipse(x, y, 3, 9, '#3D2B1F');
}
function block(x, y, s, color, letter) {
  rr(x - s / 2, y - s, s, s, 8, color); rr(x - s / 2 + 6, y - s + 6, s - 12, s - 12, 6, null, 'rgba(255,255,255,0.6)', 3);
  text(letter, x, y - s / 2 + 2, s * 0.55, '#FFFFFF', { weight: 700 });
}
function chip(label, hour, minute) {
  rr(28, 26, 64 + label.length * 17, 58, 29, 'rgba(255,255,255,0.92)', '#5B4B8A', 3);
  circle(60, 55, 19, '#FFD166'); ctx.lineWidth = 3; ctx.strokeStyle = '#5B4B8A'; ctx.beginPath(); ctx.arc(60, 55, 19, 0, TAU); ctx.stroke();
  const ha = (hour % 12 + minute / 60) / 12 * TAU - Math.PI / 2, ma = minute / 60 * TAU - Math.PI / 2;
  line(60, 55, 60 + Math.cos(ha) * 9, 55 + Math.sin(ha) * 9, 3.5, '#5B4B8A');
  line(60, 55, 60 + Math.cos(ma) * 14, 55 + Math.sin(ma) * 14, 2.5, '#5B4B8A');
  text(label, 92, 56, 28, '#5B4B8A', { align: 'left' });
}
function confetti(t, t0, n = 40) {
  const k = t - t0; if (k < 0) return;
  const cols = ['#FF5D8F', '#FFD166', '#2EC4B6', '#7B61FF', '#FF9F1C'];
  for (let i = 0; i < n; i++) {
    const x = hash(i) * W, y = -20 + (k * (120 + hash(i + 5) * 120)) + Math.sin(k * 3 + i) * 10;
    if (y > H) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(k * 4 + i); rect(-6, -3, 12, 6, cols[i % 5]); ctx.restore();
  }
}

// ---------- scenes (lt = 0..16) ----------
const SCENES = [];

// 1. Wake up
SCENES.push(lt => {
  const k = seg(lt, 0, 9);
  wall('#FDE4CF', '#D4A373', 560, 'rgba(255,255,255,0.5)');
  windowFrame(800, 110, 320, 250, () => {
    daySky(800, 110, 320, 250, k, lt);
    sun(960, lerp(380, 220, k), 42, lt);
    cloud(870 + lt * 4, 170, 0.5);
  });
  // nightstand + alarm clock
  rr(70, 450, 110, 110, 10, '#C08552');
  const shake = on(lt, 2.4, 3.6) ? Math.sin(lt * 60) * 0.15 : 0;
  ctx.save(); ctx.translate(125, 420); ctx.rotate(shake);
  circle(0, 0, 30, '#E63946'); circle(0, 0, 23, '#FFF'); line(0, 0, 0, -15, 3, '#333'); line(0, 0, 10, 4, 3, '#333');
  circle(-20, -28, 9, '#E63946'); circle(20, -28, 9, '#E63946');
  ctx.restore();
  if (on(lt, 2.4, 3.6)) text('RING!', 125, 360, 30, '#E63946', { stroke: '#fff', weight: 700 });
  const blanket = bed(240, 470, 470, '#FFB4A2', 0.6, lt);
  const up = lt >= 3.4;
  if (!up) { lyingHead(320, 430, {}); zzz(370, 360, lt); }
  else {
    const rise = seg(lt, 3.4, 4.2);
    const stretch = seg(lt, 5.2, 6.2) * (1 - seg(lt, 8.5, 9.5));
    const yawn = on(lt, 4.4, 6.4);
    inBed(() => timmy({
      x: 360, y: lerp(720, 618, rise), armL: lerp(0.3, 2.7, stretch), armR: lerp(0.3, 2.7, stretch),
      mouth: yawn ? 'o' : (lt > 9 ? 'sing' : 'smile'), eyes: yawn ? 'closed' : 'open',
      blink: Math.sin(lt * 2.3) > 0.985, tilt: yawn ? -0.08 : 0,
    }));
  }
  blanket();
  // cat jumps onto the bed
  const cj = seg(lt, 9.5, 11);
  const cx = lerp(1000, 620, cj), cy = lerp(560, 462, cj) - Math.sin(cj * Math.PI) * 120;
  cat(cx, cy, 0.9, lt);
  if (lt > 11.5) bubble(520, 250, 'Good morning, Melody!', 11.5, lt);
  floatingNotes(lt, 3);
});

// 2. Make the bed
SCENES.push(lt => {
  wall('#FDE4CF', '#D4A373', 560, 'rgba(255,255,255,0.5)');
  windowFrame(800, 110, 320, 250, () => { daySky(800, 110, 320, 250, 1, lt); sun(960, 220, 42, lt + 9); cloud(860 + lt * 5, 170, 0.5); });
  rr(70, 450, 110, 110, 10, '#C08552');
  const mess = 1 - seg(lt, 1, 9);
  const fluff = on(lt, 9.5, 11) ? 1 + Math.sin((lt - 9.5) * 12) * 0.12 : 1;
  const blanket = bed(240, 470, 470, '#FFB4A2', mess, lt * 2, fluff);
  blanket();
  const working = lt < 9.5;
  const sweep = Math.sin(lt * 5);
  timmy({
    x: 850, y: 640, bob: Math.abs(Math.sin(lt * Math.PI * 2)) * -6,
    handL: working ? { x: 700 + sweep * 60, y: 470 } : undefined,
    armL: 0.3, armR: lt > 11 ? 2.8 : 0.4, mouth: lt > 11 ? 'grin' : 'sing', look: -1,
  });
  if (lt > 10) for (let i = 0; i < 6; i++) sparkle(300 + i * 75, 430 + (i % 2) * 30, 14 + 6 * Math.sin(lt * 6 + i), seg(lt, 10, 10.5));
  if (lt > 11.5) bubble(860, 260, 'Nice and neat!', 11.5, lt, { tail: 'left' });
  floatingNotes(lt, 4);
});

// bathroom set
function bathroom(lt, tile = '#CDEFFF') {
  rect(0, 0, W, 560, tile);
  for (let x = 0; x < W; x += 80) line(x, 0, x, 560, 2, 'rgba(255,255,255,0.8)');
  for (let y = 0; y < 560; y += 80) line(0, y, W, y, 2, 'rgba(255,255,255,0.8)');
  rect(0, 560, W, 160, '#F1F5F9');
  for (let x = 0; x < W; x += 60) line(x, 560, x - 40, 720, 2, '#DCE3EA');
}
function sinkSet(lt) {
  rr(440, 60, 400, 240, 30, '#E0F7FF', '#FFFFFF', 12);
  ctx.save(); ctx.globalAlpha = 0.6; line(500, 100, 560, 80, 10, '#FFFFFF'); line(500, 140, 600, 100, 10, '#FFFFFF'); ctx.restore();
  rr(360, 330, 560, 40, 14, '#FFFFFF');
  rr(400, 370, 480, 200, 12, '#8ECAE6');
  rr(600, 300, 80, 24, 10, '#B0BEC5'); rr(630, 290, 20, 20, 6, '#90A4AE');
  rr(880, 280, 26, 50, 8, '#FF8FAB'); rr(372, 290, 30, 40, 6, '#2EC4B6');
}

// 3. Brush teeth
SCENES.push(lt => {
  bathroom(lt); sinkSet(lt);
  const brushing = on(lt, 1, 11);
  const by = Math.sin(lt * 18) * 10;
  const p = timmy({
    x: 640, y: 700,
    handR: brushing ? { x: 712, y: 545 + by } : { x: 730, y: 620 },
    armL: lt > 11.5 ? 2.7 : 0.3,
    mouth: brushing ? 'foam' : (lt > 11.5 ? 'grin' : 'smile'),
  });
  // toothbrush in right hand
  const hx = p.hr.x, hy = p.hr.y;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(brushing ? Math.PI : -1.2);
  rr(-6, -6, 70, 12, 6, '#3A86FF'); rr(58, -10, 22, 10, 3, '#FFFFFF'); rect(60, -16, 18, 6, '#9BE7FF');
  ctx.restore();
  if (brushing) for (let i = 0; i < 6; i++) {
    const k = ((lt * 0.8 + i / 6) % 1);
    ctx.save(); ctx.globalAlpha = 1 - k;
    ctx.beginPath(); ctx.arc(600 + hash(i) * 80 + Math.sin(k * 6) * 10, 520 - k * 160, 8 + hash(i + 1) * 8, 0, TAU);
    ctx.strokeStyle = '#7EC8F2'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  // two-minute sand timer
  rr(820, 250, 40, 6, 3, '#A0673C'); rr(820, 326, 40, 6, 3, '#A0673C');
  const sk = seg(lt, 1, 11);
  poly([[826, 256], [854, 256], [840, 290]], '#E0F7FF'); poly([[826, 326], [854, 326], [840, 292]], '#E0F7FF');
  poly([[826 + sk * 12, 256 + sk * 30], [854 - sk * 12, 256 + sk * 30], [840, 290]], '#FFD166');
  poly([[826, 326], [854, 326], [840 + (1 - sk) * 0, 326 - sk * 26]], '#FFD166');
  if (lt > 11.5) {
    for (let i = 0; i < 3; i++) sparkle(600 + i * 40, 600 - 140 - (i % 2) * 14, 14 + 5 * Math.sin(lt * 8 + i));
    bubble(860, 420, 'Shiny teeth!', 11.6, lt, { tail: 'left' });
  }
  floatingNotes(lt, 3);
});

// 4. Wash face and hands
SCENES.push(lt => {
  bathroom(lt); sinkSet(lt);
  // running water
  if (lt < 9.5) for (let i = 0; i < 8; i++) circle(640 + Math.sin(i + lt * 20) * 3, 320 + ((lt * 300 + i * 12) % 60), 5, '#7EC8F2');
  const rub = on(lt, 0.5, 5);
  const splash = on(lt, 5, 9.5);
  const towel = on(lt, 10, 13.5);
  const rx = Math.sin(lt * 14) * 14;
  const p = timmy({
    x: 640, y: 700,
    handL: rub ? { x: 615 + rx, y: 590 } : splash ? { x: 600, y: 520 + Math.sin(lt * 10) * 10 } : towel ? { x: 600, y: 540 } : undefined,
    handR: rub ? { x: 665 - rx, y: 590 } : splash ? { x: 680, y: 520 - Math.sin(lt * 10) * 10 } : towel ? { x: 680, y: 540 } : undefined,
    armL: lt > 13.5 ? 2.6 : 0.3, armR: lt > 13.5 ? 2.6 : 0.3,
    eyes: splash || towel ? 'closed' : 'open', mouth: lt > 13.5 ? 'grin' : 'sing',
  });
  if (rub) for (let i = 0; i < 7; i++) circle(600 + hash(i) * 80 + Math.sin(lt * 5 + i) * 6, 580 - hash(i + 4) * 40 - (lt * 20 % 20), 7 + hash(i + 2) * 6, 'rgba(255,255,255,0.9)');
  if (splash) for (let i = 0; i < 10; i++) {
    const k = ((lt * 1.5 + hash(i)) % 1);
    const a = hash(i + 7) * Math.PI - Math.PI;
    ellipse(640 + Math.cos(a) * (60 + k * 90), 470 + Math.sin(a) * (40 + k * 80) + k * k * 60, 5, 8, '#4CC9F0');
  }
  if (towel) rr(585, 470, 110, 80, 16, '#FF8FAB');
  if (lt > 13.5) {
    for (let i = 0; i < 4; i++) sparkle(560 + i * 55, 400 + (i % 2) * 30, 14 + 4 * Math.sin(lt * 7 + i));
    bubble(860, 420, 'Fresh and clean!', 13.6, lt, { tail: 'left' });
  }
  floatingNotes(lt, 3);
});

// kitchen set
function kitchen(lt) {
  rect(0, 0, W, 560, '#FFF1C1');
  for (let x = 0; x < W; x += 40) for (let y = 250; y < 330; y += 40) rect(x, y, 40, 40, ((x + y) / 40) % 2 ? '#FFE08A' : '#FFF6D6');
  windowFrame(120, 70, 240, 160, () => { daySky(120, 70, 240, 160, 1, lt); sun(240, 140, 30, lt); }, '#FFB4A2');
  rr(1060, 120, 160, 440, 20, '#E9F5F9'); line(1080, 300, 1200, 300, 4, '#B0BEC5'); rr(1180, 200, 10, 70, 5, '#90A4AE');
  rect(0, 560, W, 160, '#D4A373');
}
function table(x1, x2, y, cloth = '#E63946') {
  rect(x1 + 30, y + 40, 20, 160, '#8C5A33'); rect(x2 - 50, y + 40, 20, 160, '#8C5A33');
  rr(x1 + 10, y + 40, x2 - x1 - 20, 90, 12, '#FFFFFF');
  for (let x = x1 + 22; x < x2 - 20; x += 40) circle(x, y + 128, 9, cloth);
  rr(x1, y, x2 - x1, 50, 10, '#FFFFFF');
  ctx.save(); ctx.beginPath(); ctx.roundRect(x1, y, x2 - x1, 50, 10); ctx.clip();
  for (let x = x1; x < x2; x += 25) for (let yy = y; yy < y + 50; yy += 25) if (((x - x1) / 25 + (yy - y) / 25) % 2 === 0) rect(x, yy, 25, 25, cloth);
  ctx.restore();
}

// 5. Breakfast
SCENES.push(lt => {
  kitchen(lt);
  rr(440, 300, 160, 240, 24, '#A0673C');
  const phase = (lt % 2) / 2;
  const eating = lt < 8.5;
  const spoonUp = eating ? Math.sin(phase * Math.PI) : 0;
  const thanks = lt >= 8.8;
  const p = timmy({
    x: 520, y: 640,
    handR: eating ? { x: lerp(600, 548, spoonUp), y: lerp(520, 488, spoonUp) } : undefined,
    armL: thanks ? 2.6 : 0.5, armR: thanks ? 2.6 : 0.5,
    mouth: eating ? (spoonUp > 0.7 ? 'o' : 'smile') : 'sing',
  });
  if (eating) { ctx.save(); ctx.translate(p.hr.x, p.hr.y); ctx.rotate(Math.PI + 0.3); rr(-4, -4, 34, 8, 4, '#C0C0C0'); ellipse(34, 0, 10, 7, '#C0C0C0'); ctx.restore(); }
  mom({ x: 860, y: 700, armL: thanks ? 1.2 : 0.4, armR: 0.3, mouth: thanks ? 'sing' : 'smile', look: -1 });
  table(220, 1040, 520);
  // bowl, fruit, milk
  ellipse(560, 515, 60, 14, '#FFF3E0'); ctx.beginPath(); ctx.arc(560, 512, 60, 0, Math.PI); ctx.fillStyle = '#4CC9F0'; ctx.fill();
  circle(700, 505, 22, '#E63946'); line(700, 485, 704, 474, 4, '#6B4F2A'); ellipse(712, 478, 9, 5, '#3E9B4F', -0.5);
  ctx.beginPath(); ctx.arc(770, 500, 30, 0.2, Math.PI - 0.6); ctx.lineWidth = 16; ctx.strokeStyle = '#FFD166'; ctx.stroke();
  const milk = 1 - seg(lt, 4, 8) * 0.6;
  rr(400, 440, 48, 80, 8, 'rgba(255,255,255,0.5)', '#B0BEC5', 3); rr(404, 516 - 72 * milk, 40, 72 * milk, 6, '#FFFFFF');
  if (thanks) bubble(470, 230, 'Thank you, Mommy!', 8.8, lt, { tail: 'right' });
  if (lt > 11) for (let i = 0; i < 4; i++) { const k = ((lt - 11) * 0.4 + i * 0.25) % 1; ctx.save(); ctx.globalAlpha = 1 - k; heart(700 + i * 30, 330 - k * 140, 26); ctx.restore(); }
  floatingNotes(lt, 3);
});

// 6. Kindergarten
SCENES.push(lt => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#7EC8F2'); g.addColorStop(1, '#CDEEFF');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  sun(130, 110, 45, lt); cloud(400 + lt * 6, 110, 0.8); cloud(900 - lt * 4, 80, 0.6);
  grass(560);
  rr(0, 600, W, 60, 0, '#E9C46A');
  // building
  rr(700, 240, 480, 330, 16, '#FFE5EC');
  poly([[670, 250], [940, 110], [1210, 250]], '#EF476F');
  const letters = 'KINDERGARTEN'; const cols = ['#FFD166', '#06D6A0', '#118AB2', '#FFFFFF'];
  for (let i = 0; i < letters.length; i++) text(letters[i], 790 + i * 27, 214, 30, cols[i % 4], { weight: 700, stroke: '#9B2C4E', sw: 5 });
  rr(890, 420, 100, 150, 14, '#8D5524'); circle(970, 500, 6, '#FFD166');
  for (const wx of [760, 1060]) { rr(wx, 300, 90, 90, 45, '#CDEEFF', '#FFFFFF', 8); }
  for (const wx of [760, 1060]) rr(wx, 420, 90, 70, 12, '#CDEEFF', '#FFFFFF', 8);
  // tree
  rect(150, 380, 30, 190, '#8D5524'); circle(165, 350, 80, '#5DAE55'); circle(110, 390, 50, '#5DAE55'); circle(220, 390, 50, '#5DAE55');
  const walk = seg(lt, 0, 7.5);
  const walking = lt < 7.5;
  const hello = lt > 8;
  teacher({ x: 1080, y: 640, armR: hello ? 2.4 + Math.sin(lt * 8) * 0.3 : 0.3, armL: 0.3, mouth: lt > 11.5 ? 'sing' : 'smile', look: -1 });
  timmy({
    x: lerp(60, 760, walk), y: 650, backpack: '#E63946',
    legSwing: walking ? Math.sin(lt * 9) * 0.45 : 0, bob: walking ? -Math.abs(Math.sin(lt * 9)) * 6 : 0,
    armR: hello ? 2.4 + Math.sin(lt * 8) * 0.3 : 0.2 + (walking ? Math.sin(lt * 9) * 0.3 : 0),
    armL: 0.2 - (walking ? Math.sin(lt * 9) * 0.3 : 0), mouth: hello && lt < 11 ? 'sing' : 'smile', look: 1,
  });
  if (hello) bubble(640, 310, 'Hello, teacher!', 8.2, lt, { tail: 'right' });
  if (lt > 11.5) bubble(1010, 340, 'Good morning, Timmy!', 11.5, lt, { tail: 'right' });
  floatingNotes(lt, 3);
});

// 7. Sharing
SCENES.push(lt => {
  wall('#E9DFFF', '#C9B6E4', 560);
  for (let i = 0; i < 10; i++) star(80 + i * 125, 80 + (i % 3) * 60, 18, 'rgba(255,255,255,0.8)', i);
  ellipse(640, 640, 420, 60, '#FFD6E0');
  const colors = ['#EF476F', '#FFD166', '#06D6A0', '#118AB2', '#9D4EDD', '#FF9F1C'];
  const letters = 'ABCDEF';
  // first block: Timmy gives it to Lily
  const give = seg(lt, 1, 3.5);
  const stacked = Math.min(6, Math.floor(clamp((lt - 4) / 1.3, 0, 6)));
  const cheer = lt > 12;
  for (let i = 0; i < stacked; i++) block(640, 620 - i * 58, 58, colors[i], letters[i]);
  // block in flight
  if (stacked < 6 && lt >= 4) {
    const k = ((lt - 4) / 1.3) % 1;
    const from = stacked % 2 ? { x: 830, y: 540 } : { x: 450, y: 540 };
    const x = lerp(from.x, 640, ease(k)), y = lerp(from.y, 620 - stacked * 58, ease(k)) - Math.sin(k * Math.PI) * 80;
    block(x, y, 58, colors[stacked], letters[stacked]);
  }
  timmy({ x: 400, y: 650, armR: cheer ? 2.7 : (lt < 3.5 ? lerp(0.6, 1.5, give) : 1.1), armL: cheer ? 2.7 : 0.3, mouth: cheer ? 'grin' : 'sing', look: 1, bob: cheer ? -Math.abs(Math.sin(lt * 6)) * 20 : 0 });
  lily({ x: 880, y: 650, armL: cheer ? 2.7 : (lt < 3.5 ? lerp(0.3, 1.4, give) : 1.1), armR: cheer ? 2.7 : 0.3, mouth: cheer ? 'grin' : 'smile', look: -1, bob: cheer ? -Math.abs(Math.sin(lt * 6 + 1)) * 20 : 0 });
  if (lt < 4) block(lerp(470, 810, give), 545 - Math.sin(give * Math.PI) * 60, 50, '#2EC4B6', '♥');
  if (on(lt, 1, 4.5)) bubble(420, 300, 'Want to play?', 1, lt, { tail: 'left' });
  if (on(lt, 4.5, 8)) bubble(860, 300, 'Yes, thank you!', 4.5, lt, { tail: 'right' });
  if (cheer) { confetti(lt, 12); text('Friends!', 640, 150, 70, '#FF5D8F', { stroke: '#fff', sw: 10, weight: 700 }); }
  floatingNotes(lt, 3);
});

// 8. Play outside
SCENES.push(lt => {
  const g = ctx.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, '#5BC0EB'); g.addColorStop(1, '#BDE8FF');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 520);
  sun(1120, 110, 50, lt); cloud(300 + lt * 8, 100, 0.9); cloud(700 + lt * 5, 160, 0.6);
  for (let x = 0; x < W; x += 50) { rr(x + 8, 400, 34, 140, 10, '#FFFFFF'); poly([[x + 8, 410], [x + 25, 385], [x + 42, 410]], '#FFFFFF'); }
  rect(0, 440, W, 14, '#FFFFFF'); rect(0, 500, W, 14, '#FFFFFF');
  grass(520);
  rect(1040, 280, 34, 260, '#8D5524'); circle(1057, 250, 100, '#4CAF50'); circle(990, 300, 60, '#4CAF50'); circle(1120, 300, 60, '#4CAF50');
  for (let i = 0; i < 8; i++) flower(60 + i * 150, 690, 40, ['#FF5D8F', '#FFD166', '#9D4EDD', '#FF9F1C'][i % 4]);
  cat(1150, 560, 0.8, lt, { sleep: true });
  const x = 600 + Math.sin(lt * 0.7) * 380;
  const jump = Math.abs(Math.sin(lt * Math.PI));
  timmy({ x, y: 640, bob: -jump * 70, legSwing: Math.sin(lt * 10) * 0.5 * (1 - jump * 0.5), armL: 2.2 + Math.sin(lt * 10) * 0.4, armR: 2.2 - Math.sin(lt * 10) * 0.4, mouth: 'grin', look: Math.cos(lt * 0.7) > 0 ? 1 : -1 });
  // ball bouncing next to him
  const bx = x + (Math.cos(lt * 0.7) > 0 ? 120 : -120), by = 620 - Math.abs(Math.sin(lt * Math.PI * 1.3)) * 140;
  ellipse(bx, 650, 30, 8, 'rgba(0,0,0,0.15)');
  circle(bx, by, 32, '#EF476F'); ctx.save(); ctx.beginPath(); ctx.arc(bx, by, 32, 0, TAU); ctx.clip();
  rect(bx - 40, by - 6, 80, 12, '#FFFFFF'); ctx.restore();
  for (let i = 0; i < 3; i++) butterfly(200 + i * 350 + Math.sin(lt * 0.8 + i) * 120, 220 + Math.sin(lt * 1.3 + i * 2) * 60, lt + i, ['#FF9F1C', '#9D4EDD', '#2EC4B6'][i]);
  floatingNotes(lt, 4);
});

// 9. Help at home
SCENES.push(lt => {
  const g = ctx.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, '#7EC8F2'); g.addColorStop(1, '#FFE8CC');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 520);
  // house wall
  rr(-20, 120, 380, 420, 0, '#FFD6A5'); poly([[-40, 130], [170, 20], [380, 130]], '#E76F51');
  rr(110, 280, 120, 110, 12, '#CDEEFF', '#FFFFFF', 8); rr(240, 400, 90, 140, 10, '#8D5524');
  sun(1150, 90, 40, lt);
  grass(540);
  rr(420, 560, 520, 50, 20, '#8D6E4C');
  const fl = ['#FF5D8F', '#FFD166', '#9D4EDD', '#FF9F1C', '#2EC4B6'];
  for (let i = 0; i < 5; i++) flower(470 + i * 105, 585, 110, fl[i], 0.25 + 0.75 * seg(lt, 1.4 + i * 1.3, 2.6 + i * 1.3));
  const watering = lt < 8.5;
  const kx = watering ? lerp(400, 880, seg(lt, 0.8, 8)) : lerp(880, 940, seg(lt, 8.5, 9.5));
  const p = timmy({ x: kx, y: 660, armR: watering ? 1.3 : 0.4, armL: lt > 9.5 && lt < 12 ? 1.4 : 0.3, mouth: 'sing', look: watering ? -1 : 1, legSwing: on(lt, 0.8, 8) ? Math.sin(lt * 6) * 0.25 : 0 });
  dad({ x: 220, y: 680, armL: lt > 12 ? 2.4 : 0.3, armR: lt > 12 ? 2.4 : 0.3, mouth: lt > 12 ? 'sing' : 'smile', look: 1 });
  if (watering) {
    // watering can held in left hand, spout pointing left
    const hx = p.hl.x, hy = p.hl.y;
    ctx.save(); ctx.translate(hx - 10, hy + 10); ctx.rotate(-0.35);
    rr(-40, -30, 80, 60, 14, '#06D6A0'); line(-40, -10, -90, -40, 10, '#06D6A0'); circle(-92, -42, 10, '#06D6A0');
    ctx.beginPath(); ctx.arc(10, -30, 26, Math.PI, 0); ctx.lineWidth = 8; ctx.strokeStyle = '#06D6A0'; ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 8; i++) { const k = ((lt * 2 + i / 8) % 1); ellipse(hx - 100 - k * 30 + hash(i) * 20, hy - 30 + k * 120, 4, 7, '#4CC9F0'); }
  }
  // cat and food bowl
  if (on(lt, 9.8, 12)) for (let i = 0; i < 6; i++) circle(1145 + hash(i) * 50, lerp(560, 628, ((lt * 2 + hash(i)) % 1)), 4, '#8D5524');
  cat(1170, 650, 0.9, lt, { eat: lt > 11 });
  ctx.beginPath(); ctx.ellipse(1170, 640, 38, 14, 0, 0, Math.PI); ctx.fillStyle = '#E63946'; ctx.fill(); rect(1132, 628, 76, 12, '#E63946');
  if (lt > 11.5) for (let i = 0; i < 3; i++) { const k = ((lt - 11.5) * 0.5 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - k; heart(1150 + i * 20, 540 - k * 100, 20); ctx.restore(); }
  if (lt > 12.3) bubble(330, 300, 'Great helper!', 12.3, lt, { tail: 'left' });
  floatingNotes(lt, 3);
});

// 10. Tidy up (sky turns to evening)
SCENES.push(lt => {
  const dusk = seg(lt, 2, 15);
  wall(mixColor('#D8F3DC', '#B8A9D9', dusk), '#C08552', 560, 'rgba(255,255,255,0.4)');
  windowFrame(120, 100, 280, 220, () => {
    const g = ctx.createLinearGradient(0, 100, 0, 320);
    g.addColorStop(0, mixColor('#7EC8F2', '#3A3A7A', dusk)); g.addColorStop(1, mixColor('#CDEEFF', '#F4978E', dusk));
    ctx.fillStyle = g; ctx.fillRect(120, 100, 280, 220);
    sun(260, lerp(170, 340, dusk), 36, lt);
    if (lt > 12) { ctx.save(); ctx.globalAlpha = seg(lt, 12, 14); moon(340, 150, 22, '#3A3A7A'); ctx.restore(); }
  }, '#90BE6D');
  // toy box
  rr(960, 470, 200, 130, 14, '#118AB2'); rr(960, 450, 200, 30, 10, '#FFD166');
  text('TOYS', 1060, 535, 40, '#FFFFFF', { weight: 700 });
  const toys = [
    { x: 260, y: 640, d: (x, y) => { circle(x, y - 26, 26, '#EF476F'); } },
    { x: 380, y: 660, d: (x, y) => block(x, y, 46, '#FFD166', 'A') },
    { x: 520, y: 650, d: (x, y) => { circle(x, y - 40, 30, '#B07D62'); circle(x - 22, y - 66, 12, '#B07D62'); circle(x + 22, y - 66, 12, '#B07D62'); ellipse(x, y - 10, 34, 26, '#B07D62'); circle(x - 9, y - 44, 4, '#222'); circle(x + 9, y - 44, 4, '#222'); } },
    { x: 800, y: 660, d: (x, y) => { rr(x - 40, y - 40, 80, 30, 10, '#06D6A0'); rr(x - 22, y - 60, 44, 24, 8, '#06D6A0'); circle(x - 22, y - 8, 12, '#333'); circle(x + 22, y - 8, 12, '#333'); } },
    { x: 900, y: 690, d: (x, y) => block(x, y, 46, '#9D4EDD', 'B') },
  ];
  toys.forEach((ty, i) => {
    const k = seg(lt, 1.5 + i * 2, 2.7 + i * 2);
    if (k >= 1) return;
    const x = lerp(ty.x, 1060, k), y = lerp(ty.y, 500, k) - Math.sin(k * Math.PI) * 220;
    ty.d(x, y);
  });
  const dance = Math.sin(lt * Math.PI);
  timmy({ x: 640, y: 660, bob: -Math.abs(dance) * 16, armL: 1.6 + dance * 0.9, armR: 1.6 - dance * 0.9, legSwing: dance * 0.2, mouth: 'sing', tilt: dance * 0.08 });
  if (lt > 12) { for (let i = 0; i < 5; i++) sparkle(250 + i * 180, 600 + (i % 2) * 40, 14 + 5 * Math.sin(lt * 7 + i)); bubble(640, 280, 'All clean!', 12, lt); }
  floatingNotes(lt, 3);
});

// 11. Dinner & bath
SCENES.push(lt => {
  if (lt < 8) {
    rect(0, 0, W, 560, '#FFD8A8'); rect(0, 560, W, 160, '#B07D62');
    windowFrame(900, 80, 260, 190, () => { rect(900, 80, 260, 190, '#2B2D6E'); twinkleStars(lt, 12, 900, 80, 260, 190); moon(1100, 140, 26, '#2B2D6E'); }, '#E5989B');
    // hanging lamp glow
    line(640, 0, 640, 110, 4, '#555');
    const gl = ctx.createRadialGradient(640, 150, 10, 640, 150, 420); gl.addColorStop(0, 'rgba(255,230,150,0.55)'); gl.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    poly([[590, 150], [690, 150], [660, 110], [620, 110]], '#F4A261');
    const laugh = Math.sin(lt * 5) > 0;
    dad({ x: 340, y: 700, armR: 1.1, mouth: laugh ? 'open' : 'smile', look: 1 });
    mom({ x: 940, y: 700, armL: 1.1, mouth: !laugh ? 'open' : 'smile', look: -1 });
    timmy({ x: 640, y: 645, armL: 0.9, armR: 0.9 + Math.sin(lt * 4) * 0.4, mouth: 'sing' });
    table(160, 1120, 560, '#F4A261');
    for (const px of [340, 640, 940]) { ellipse(px, 555, 70, 16, '#FFFFFF'); ellipse(px, 550, 40, 10, '#90BE6D'); circle(px - 15, 546, 10, '#E76F51'); }
    if (lt > 2) bubble(640, 250, 'Family time!', 2, lt);
  } else {
    const b = lt - 8;
    bathroom(lt, '#FFD6E0');
    const steam = ctx.createLinearGradient(0, 0, 0, 720); steam.addColorStop(0, 'rgba(255,255,255,0)'); steam.addColorStop(1, 'rgba(255,255,255,0.15)');
    ctx.fillStyle = steam; ctx.fillRect(0, 0, W, H);
    const scrub = Math.sin(b * 6) * 20;
    const p = timmy({ x: 640, y: 650, handR: { x: 740 + scrub * 0.6, y: 512 }, armL: 2.5 + Math.sin(b * 3) * 0.3, mouth: 'sing', eyes: 'happy' });
    rr(p.hr.x - 22, p.hr.y - 16, 44, 32, 10, '#FFD166');
    // tub
    rr(280, 540, 720, 120, 50, '#FFFFFF', '#E0E0E0', 4);
    circle(330, 680, 16, '#E0E0E0'); circle(950, 680, 16, '#E0E0E0');
    for (let i = 0; i < 16; i++) circle(310 + i * 44, 540 + Math.sin(b * 3 + i) * 5, 28 + (i % 3) * 6, '#F1FAFF');
    const dx = 420 + Math.sin(b * 0.8) * 110;
    ctx.save(); ctx.translate(dx, 505 + Math.sin(b * 4) * 5);
    ellipse(0, 0, 30, 20, '#FFD166'); circle(16, -20, 15, '#FFD166'); poly([[28, -22], [44, -18], [28, -14]], '#FF9F1C'); circle(20, -24, 3, '#222');
    ctx.restore();
    for (let i = 0; i < 8; i++) {
      const k = ((b * 0.3 + i / 8) % 1);
      ctx.save(); ctx.globalAlpha = 0.8 * (1 - k);
      ctx.beginPath(); ctx.arc(300 + hash(i) * 680, 520 - k * 420, 12 + hash(i + 2) * 14, 0, TAU);
      ctx.strokeStyle = '#B5E2FA'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
    if (b > 4) bubble(700, 250, 'Quack, quack!', 12, lt);
  }
});

// 12. Bedtime
SCENES.push(lt => {
  wall('#3B3B6D', '#5A4A6E', 560, 'rgba(255,255,255,0.08)');
  windowFrame(800, 110, 320, 250, () => { rect(800, 110, 320, 250, '#1D1B4A'); twinkleStars(lt, 16, 800, 110, 320, 250, 3); moon(1040, 190, 34, '#1D1B4A'); }, '#6D597A');
  // night light
  const gl = ctx.createRadialGradient(125, 420, 5, 125, 420, 260); gl.addColorStop(0, 'rgba(255,220,140,0.6)'); gl.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
  rr(70, 450, 110, 110, 10, '#8C5A33'); poly([[95, 400], [155, 400], [140, 360], [110, 360]], '#FFD166'); rect(120, 400, 10, 50, '#555');
  const blanket = bed(240, 470, 470, '#4361EE', 0, lt);
  const asleep = lt >= 9.2;
  const hug = seg(lt, 5.5, 7) * (1 - seg(lt, 8.5, 9.5));
  if (!asleep) {
    inBed(() => timmy({ x: 360, y: 618, pajama: true, shirt: '#A8DADC', bottom: '#A8DADC', armL: 0.5 + hug * 1.6, armR: 0.5 + hug * 1.6, mouth: 'sing', eyes: lt > 7.5 ? 'closed' : 'open', look: 1 }));
  } else {
    lyingHead(320, 430, {});
    zzz(370, 360, lt);
  }
  blanket();
  const mx = lerp(720, 520, hug);
  const reading = lt < 5.5;
  const p = mom({ x: mx, y: 690, handL: reading ? { x: mx - 50, y: 470 } : undefined, handR: reading ? { x: mx + 20, y: 470 } : undefined, armL: 0.4 + hug * 1.4, armR: 0.4, mouth: reading ? 'sing' : 'smile', look: -1, tilt: hug * -0.2 });
  if (reading) {
    const bx = mx - 15, by = 455;
    poly([[bx - 50, by - 30], [bx, by - 22], [bx, by + 30], [bx - 50, by + 22]], '#EF476F');
    poly([[bx + 50, by - 30], [bx, by - 22], [bx, by + 30], [bx + 50, by + 22]], '#EF476F');
    poly([[bx - 44, by - 26], [bx - 2, by - 19], [bx - 2, by + 25], [bx - 44, by + 18]], '#FFF');
    poly([[bx + 44, by - 26], [bx + 2, by - 19], [bx + 2, by + 25], [bx + 44, by + 18]], '#FFF');
    bubble(760, 230, 'Once upon a time...', 0.5, lt, { tail: 'left' });
  }
  if (on(lt, 6, 10)) for (let i = 0; i < 3; i++) { const k = ((lt - 6) * 0.4 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - k; heart(440 + i * 30, 330 - k * 100, 26); ctx.restore(); }
  if (lt > 10) bubble(600, 230, 'Goodnight, Timmy', 10, lt);
  cat(760, 560, 0.8, lt, { sleep: true });
  // lights dim
  ctx.fillStyle = `rgba(10,8,30,${0.45 * seg(lt, 11, 16)})`; ctx.fillRect(0, 0, W, H);
});

// ---------- intro & outro ----------
function intro(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6EC6FF'); g.addColorStop(1, '#D7F1FF');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // rainbow
  const rc = ['#EF476F', '#FF9F1C', '#FFD166', '#06D6A0', '#118AB2', '#9D4EDD'];
  const rk = seg(t, 0, 2);
  rc.forEach((c, i) => { ctx.beginPath(); ctx.arc(640, 640, 520 - i * 28, Math.PI, Math.PI + Math.PI * rk); ctx.lineWidth = 28; ctx.strokeStyle = c; ctx.stroke(); });
  sun(1120, 110, 50, t); cloud(160 + t * 10, 120, 0.9); cloud(900 - t * 8, 230, 0.7);
  ellipse(250, 760, 520, 220, '#7BC96F'); ellipse(1050, 780, 560, 240, '#5DAE55');
  const title = 'My Musical Day';
  ctx.font = `700 96px ${FONT}`;
  let x = 640 - ctx.measureText(title).width / 2;
  const cols = ['#EF476F', '#FF9F1C', '#7B61FF', '#06D6A0', '#118AB2'];
  for (let i = 0; i < title.length; i++) {
    const ch = title[i]; const w = ctx.measureText(ch).width;
    const appear = seg(t, 0.8 + i * 0.08, 1.2 + i * 0.08);
    const b = Math.max(0, Math.sin((t - i * 0.06) * Math.PI * 2)) * 14;
    ctx.save(); ctx.globalAlpha = appear;
    text(ch, x + w / 2, 190 - b - (1 - appear) * 60, 96, cols[i % 5], { weight: 700, stroke: '#FFFFFF', sw: 16 });
    ctx.restore(); x += w;
  }
  ctx.save(); ctx.globalAlpha = seg(t, 2.5, 3.2);
  text('A good habits song for kids', 640, 285, 40, '#5B4B8A', { stroke: '#fff', sw: 8 });
  ctx.restore();
  const k = seg(t, 2, 4);
  timmy({ x: lerp(-100, 560, k), y: 650, armR: t > 4 ? 2.4 + Math.sin(t * 8) * 0.35 : 0.3, legSwing: t < 4 ? Math.sin(t * 9) * 0.4 : 0, mouth: t > 4 ? 'grin' : 'smile' });
  cat(lerp(-200, 760, seg(t, 2.4, 4.4)), 650, 0.9, t);
  if (t > 4.6) bubble(700, 370, "Hi! I'm Timmy!", 4.6, t, { tail: 'left' });
  floatingNotes(t, 5);
}
function outro(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#14123A'); g.addColorStop(1, '#3B3B6D');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  twinkleStars(t, 50, 0, 0, W, 450, 5);
  moon(1000, 160, 70, '#17153F');
  ellipse(300, 800, 600, 260, '#2A3A5E'); ellipse(1000, 820, 600, 260, '#243352');
  // little house with a lit window
  rr(520, 470, 220, 150, 6, '#5A4A6E'); poly([[500, 480], [630, 390], [760, 480]], '#3D2C4E');
  rr(600, 510, 60, 50, 6, '#FFD166');
  const gl = ctx.createRadialGradient(630, 535, 5, 630, 535, 120); gl.addColorStop(0, 'rgba(255,210,100,0.5)'); gl.addColorStop(1, 'rgba(255,210,100,0)');
  ctx.fillStyle = gl; ctx.fillRect(400, 400, 460, 300);
  ctx.save(); ctx.globalAlpha = seg(t, 0.3, 1.5);
  text('Goodnight!', 640, 220, 110, '#FFF3B0', { weight: 700, stroke: '#5B4B8A', sw: 14 });
  ctx.restore();
  ctx.save(); ctx.globalAlpha = seg(t, 2.5, 3.5);
  text('Sweet dreams, little friend', 640, 330, 42, '#FFFFFF', { stroke: '#5B4B8A', sw: 8 });
  ctx.restore();
  ctx.fillStyle = `rgba(0,0,0,${seg(t, 6, 8)})`; ctx.fillRect(0, 0, W, H);
}

// ---------- lyrics (karaoke) ----------
const LYRICS = [
  ['Wake up, wake up, the sun says hi,', 'Stretch my arms up to the sky!', 'Good morning, Melody, my cat,', 'A brand new day, how about that!'],
  ['Make my bed, nice and neat,', 'Fluffy pillow, cozy sheet.', "La-la, la-la, it's a brand new day,", 'I sing, I learn, I help, I play!'],
  ['Brush, brush, up and down,', 'Teeth so shiny all around!', 'Two whole minutes, round and round,', 'Sparkly smile, look what I found!'],
  ['Wash my face and wash my hands,', "Splish and splash, that's the plan!", 'Soap and bubbles, rinse them clean,', "Freshest boy you've ever seen!"],
  ['Yummy breakfast, eat it slow,', 'Fruit and milk help me grow!', '"Thank you, Mommy," I will say,', 'Good manners every day.'],
  ['Off I go to learn and play,', '"Hello, teacher!" I will say.', 'Backpack on and shoes tied tight,', 'Learning makes my day so bright!'],
  ['Share my toys and take my turn,', "Every day there's more to learn!", 'Build a tower, high and tall,', 'Friends together, best of all!'],
  ['Run and jump out in the sun,', 'Playing outside is so much fun!', "La-la, la-la, it's a brand new day,", 'I sing, I learn, I help, I play!'],
  ['Help my daddy, water flowers,', 'Feed my kitty, helping powers!', 'Little hands can help a lot,', "Kindness is the best we've got!"],
  ['Tidy toys, put them away,', 'In the box at end of day.', "Dance and clean, it's done so soon,", 'Here comes evening, here comes moon!'],
  ['Dinner time with family,', 'Bubble bath, so warm for me.', 'Rubber duck goes quack, quack, quack,', 'Wash my toes and wash my back!'],
  ['Pajamas on, a story read,', 'Hug and kiss, then off to bed.', 'Close my eyes, the stars are bright,', 'Goodnight, Mommy... goodnight.'],
];
const CHIPS = [['Wake up!', 7, 0], ['Make the bed', 7, 5], ['Brush teeth', 7, 10], ['Wash up', 7, 15], ['Breakfast', 7, 30], ['Kindergarten', 8, 30],
  ['Share with friends', 10, 0], ['Play outside', 3, 0], ['Help at home', 4, 0], ['Tidy up', 6, 0], ['Dinner & bath', 7, 0], ['Bedtime', 8, 30]];

function lyrics(si, lt) {
  const li = Math.floor(lt / 4); if (li > 3) return;
  const str = LYRICS[si][li], p = clamp((lt - li * 4) / 3.6);
  ctx.font = `600 36px ${FONT}`;
  const w = ctx.measureText(str).width;
  const x0 = 640 - w / 2, y = 680;
  ctx.save(); ctx.globalAlpha = clamp((lt - li * 4) / 0.2) * clamp((li * 4 + 4 - lt) / 0.2 + 0.3);
  rr(x0 - 30, y - 31, w + 60, 62, 31, 'rgba(255,255,255,0.88)', '#5B4B8A', 3);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5B4B8A'; ctx.fillText(str, x0, y + 2);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y - 30, w * p, 60); ctx.clip();
  ctx.fillStyle = '#FF3D7F'; ctx.fillText(str, x0, y + 2); ctx.restore();
  // bouncing ball on the beat
  const bounce = Math.abs(Math.sin((lt % BEAT) / BEAT * Math.PI));
  if (p < 1) circle(x0 + w * p, y - 44 - bounce * 22, 10, '#FFD166');
  ctx.restore();
}

// ---------- main ----------
function renderFrame(t) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (t < 8) { intro(t); fadeEdge(t, 0, 8); }
  else if (t < 200) {
    const si = Math.min(11, Math.floor((t - 8) / 16)), lt = (t - 8) - si * 16;
    SCENES[si](lt);
    chip(CHIPS[si][0], CHIPS[si][1], CHIPS[si][2]);
    lyrics(si, lt);
    fadeEdge(lt, 0, 16);
  } else outro(t - 200);
  ctx.restore();
}
function fadeEdge(lt, a, b) {
  const d = 0.35;
  const k = Math.max(1 - (lt - a) / d, 1 - (b - lt) / d, 0);
  if (k > 0) { ctx.fillStyle = `rgba(255,255,255,${0.9 * k})`; ctx.fillRect(0, 0, W, H); }
}
window.renderFrame = renderFrame;
window.TOTAL = TOTAL;

// Live preview: open index.html?play to watch with music.
if (location.search.includes('play')) {
  const audio = new Audio('music.wav');
  document.body.addEventListener('click', () => { audio.paused ? audio.play() : audio.pause(); });
  const loop = () => { renderFrame(audio.currentTime || 0); requestAnimationFrame(loop); };
  document.fonts.ready.then(loop);
} else {
  document.fonts.ready.then(() => renderFrame(10));
}
