/* Bubblereel painter: moving scenes drawn by the browser itself.
   Used for the live demo on the page, and as the very last backup when no picture could be made (even offline). */

export function rng(seed) { let a = (seed >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };

const MOODS = {
  sunset: { sky: ['#20204f', '#7c2f6c', '#ef6a4b', '#ffcb74'], far: '#c9605a', near: '#1d1230', sun: '#ffe3a1', stars: .25 },
  dawn: { sky: ['#31527f', '#86a9cf', '#f3c9b0', '#ffe9c4'], far: '#9aa9bd', near: '#1f2f42', sun: '#fff4d6', stars: 0 },
  day: { sky: ['#1f78c8', '#6fb8ea', '#c4e6f7', '#eef9fd'], far: '#8fbfd2', near: '#1f4a43', sun: '#fffbe6', stars: 0 },
  night: { sky: ['#050a22', '#0f1f52', '#28457f', '#4f6fa6'], far: '#2c4377', near: '#04081a', sun: '#eef3ff', stars: 1 },
};
const KINDS = [
  ['space', /space|planet|galax|astronaut|rocket|orbit|moon base|mars|cosmos|nebula|universe/i],
  ['mosque', /mosque|minaret|ramadan|prayer|adhan|islam|muslim|masjid/i],
  ['sea', /\bsea\b|ocean|wave|ship|boat|beach|harbou?r|island|fish|shark|lighthouse|coast|whale/i],
  ['desert', /desert|dune|camel|caravan|sand|oasis|pyramid/i],
  ['snow', /snow|ice|winter|arctic|polar|penguin|frost/i],
  ['city', /city|street|car\b|traffic|tower|skyscraper|shop|office|robot|school|market|building|room|house/i],
  ['forest', /forest|tree|jungle|wood|bear|wolf|deer|tiger|monkey|fox/i],
  ['mountain', /mountain|hill|valley|cliff|river|lake|eagle|falcon|castle/i],
  ['garden', /garden|flower|field|farm|village|grass|butterfl|bee\b|spring/i],
];
export function themeFor(text, seed = 1) {
  const hit = KINDS.find(k => k[1].test(text)), kinds = ['mountain', 'desert', 'sea', 'forest', 'garden'];
  const mood = /night|star|moon|dark|midnight/i.test(text) ? 'night' : /sunset|dusk|evening|golden|fire/i.test(text) ? 'sunset' : /dawn|sunrise|morning|fog|mist/i.test(text) ? 'dawn' : ['sunset', 'dawn', 'day', 'night'][seed % 4];
  return { kind: hit ? hit[0] : kinds[seed % kinds.length], mood, seed };
}

function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

function ridge(R, n, rough) { // midpoint line, 0..1
  let a = [R() * .5 + .25, R() * .5 + .25], amp = .5; while (a.length < n) { const b = []; for (let i = 0; i < a.length - 1; i++) b.push(a[i], (a[i] + a[i + 1]) / 2 + (R() - .5) * amp); b.push(a[a.length - 1]); a = b; amp *= rough; } return a;
}

// One wide strip of land, drawn once and then slid sideways for parallax.
function strip(kind, W, H, k, color, R, m) {
  const cw = W * 1.5, c = canvas(cw, H), x = c.getContext('2d'), base = H * (.56 + k * .3), u = Math.min(W, H); x.fillStyle = color; x.beginPath(); x.moveTo(0, H);
  const top = [];
  if (kind === 'mountain' || kind === 'snow') { const a = ridge(R, 260, .52), hgt = H * (.34 - k * .2); for (let i = 0; i < a.length; i++) top.push([i / (a.length - 1) * cw, base - a[i] * hgt]); }
  else { const f1 = 1 + R() * 1.5, f2 = 2.4 + R() * 2, p1 = R() * 6, p2 = R() * 6, hgt = H * (kind === 'desert' ? .1 : .06) * (1.2 - k * .5); for (let i = 0; i <= 160; i++) { const q = i / 160, s = kind === 'desert' ? 1 - Math.abs(Math.sin(q * Math.PI * f1 + p1)) : .5 + .5 * Math.sin(q * 6.28 * f1 + p1); top.push([q * cw, base - s * hgt - Math.sin(q * 6.28 * f2 + p2) * hgt * .22]); } }
  for (const [a, b] of top) x.lineTo(a, b); x.lineTo(cw, H); x.closePath(); x.fill();
  const yAt = px => { const i = Math.min(top.length - 1, Math.max(0, Math.round(px / cw * (top.length - 1)))); return top[i][1]; };
  if (kind === 'desert') { const g = x.createLinearGradient(0, base - H * .1, 0, H); g.addColorStop(0, 'rgba(255,220,160,.28)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, cw, H); x.globalCompositeOperation = 'source-over'; }
  if (kind === 'snow') { x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, base - H * .34, 0, base + H * .06); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(210,228,245,.35)'); x.fillStyle = g; x.fillRect(0, 0, cw, H); x.globalCompositeOperation = 'source-over'; }
  x.fillStyle = color;
  if (kind === 'forest' || (kind === 'snow' && k > .5)) { const n = Math.round(16 + 26 * (1 - k)); for (let i = 0; i < n; i++) { const px = R() * cw, h = u * (.1 + .3 * k) * (.7 + R() * .7), w = h * .36, y = yAt(px) + h * .06; for (let j = 0; j < 4; j++) { const yy = y - h * j * .21, ww = w * (1 - j * .2); x.beginPath(); x.moveTo(px - ww / 2, yy); x.lineTo(px, yy - h * .42); x.lineTo(px + ww / 2, yy); x.fill(); } x.fillRect(px - w * .04, y - 2, w * .08, h * .12); } }
  if (kind === 'city') { let px = 0; while (px < cw) { const w = u * (.07 + R() * .1), h = u * (.18 + R() * .55) * (.6 + k * .6), y = base - h; x.fillStyle = color; x.fillRect(px, y, w, H - y); if (R() < .3) x.fillRect(px + w * .46, y - u * .06, w * .06, u * .06); x.fillStyle = m === 'day' ? 'rgba(255,255,255,.18)' : 'rgba(255,214,120,.75)'; const s = u * .012; for (let yy = y + s * 1.6; yy < H; yy += s * 2.6) for (let xx = px + s; xx < px + w - s * 1.4; xx += s * 2.2) if (R() < .33) x.fillRect(xx, yy, s, s * 1.3); px += w + u * .006; } }
  if (kind === 'mosque' && k > .3) { const s = u * (.34 + k * .2), px = cw * (.24 + R() * .3), y = yAt(px) + s * .12; const dome = (cx, cy, r) => { x.beginPath(); x.moveTo(cx - r, cy); x.bezierCurveTo(cx - r * 1.25, cy - r * .9, cx - r * .35, cy - r * 1.15, cx, cy - r * 1.62); x.bezierCurveTo(cx + r * .35, cy - r * 1.15, cx + r * 1.25, cy - r * .9, cx + r, cy); x.fill(); x.fillRect(cx - r * .025, cy - r * 1.95, r * .05, r * .4); }; const tower = (cx, h, w) => { x.fillRect(cx - w / 2, y - h, w, h + H * .1); x.fillRect(cx - w * .85, y - h * .72, w * 1.7, w * .3); dome(cx, y - h, w * .52); }; x.fillRect(px - s * .62, y - s * .42, s * 1.24, H); dome(px, y - s * .42, s * .34); dome(px - s * .46, y - s * .42, s * .13); dome(px + s * .46, y - s * .42, s * .13); tower(px - s * .8, s * 1.2, s * .085); tower(px + s * .8, s * 1.2, s * .085); x.fillStyle = 'rgba(255,205,110,.85)'; for (let i = -2; i <= 2; i++) { x.beginPath(); x.arc(px + i * s * .2, y - s * .2, s * .045, Math.PI, 0); x.rect(px + i * s * .2 - s * .045, y - s * .2, s * .09, s * .12); x.fill(); } }
  if (kind === 'garden') { for (let i = 0; i < 70 + 130 * k; i++) { const px = R() * cw, y = yAt(px) + R() * (H - base) * .9, r = u * (.004 + .013 * k) * (.6 + R()); x.fillStyle = ['#ff7d9c', '#ffd166', '#ffffff', '#c792ea', '#ff9f5a'][Math.floor(R() * 5)]; for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(px + Math.cos(j * 1.257) * r, y + Math.sin(j * 1.257) * r, r * .72, 0, 7); x.fill(); } x.fillStyle = '#7a4a12'; x.beginPath(); x.arc(px, y, r * .55, 0, 7); x.fill(); } }
  return c;
}

export function buildPainting(theme, W, H) {
  const R = rng(theme.seed * 7919 + 13), m = MOODS[theme.mood] || MOODS.sunset, kind = theme.kind, u = Math.min(W, H), layers = [];
  const sky = canvas(W, H), s = sky.getContext('2d'), g = s.createLinearGradient(0, 0, 0, H * .82); (kind === 'space' ? ['#03040f', '#0b1033', '#251a4f', '#3b2360'] : m.sky).forEach((c, i) => g.addColorStop(i / 3, c)); s.fillStyle = g; s.fillRect(0, 0, W, H);
  const stars = []; if (m.stars || kind === 'space') for (let i = 0; i < (kind === 'space' ? 260 : 170 * m.stars); i++) stars.push([R() * W, R() * H * (kind === 'space' ? 1 : .55), (.6 + R() * 1.7) * u / 1080, R() * 6.28]);
  const clouds = []; if (kind !== 'space') for (let i = 0; i < 5; i++) { const w = u * (.4 + R() * .6), c = canvas(w, w * .4), x = c.getContext('2d'); for (let j = 0; j < 16; j++) { const r = w * (.05 + R() * .1), cx = w * (.18 + R() * .64), cy = w * (.2 + R() * .08), q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, theme.mood === 'night' ? 'rgba(150,170,220,.13)' : 'rgba(255,255,255,.26)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(cx - r, cy - r, r * 2, r * 2); } clouds.push([c, R() * W, H * (.05 + R() * .32), .006 + R() * .012]); }
  if (kind === 'space') { const r = u * .42, c = canvas(r * 3.4, r * 2.4), x = c.getContext('2d'), cx = r * 1.7, cy = r * 1.2, hue = Math.floor(R() * 360); x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); for (let i = 0; i < 26; i++) { x.fillStyle = `hsl(${hue + Math.sin(i) * 16} 48% ${38 + R() * 22}%)`; x.fillRect(0, cy - r + i * r / 13, c.width, r / 12); } const q = x.createRadialGradient(cx - r * .45, cy - r * .45, r * .1, cx, cy, r * 1.15); q.addColorStop(0, 'rgba(255,255,255,.35)'); q.addColorStop(.5, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,10,.92)'); x.fillStyle = q; x.fillRect(0, 0, c.width, c.height); x.restore(); x.strokeStyle = 'rgba(235,220,190,.55)'; x.lineWidth = r * .07; x.beginPath(); x.ellipse(cx, cy, r * 1.55, r * .3, -.32, .12, Math.PI - .12); x.stroke(); layers.push({ planet: c, x: W * .5, y: H * .44 }); }
  else if (kind !== 'sea') for (const k of [0, .33, .66, 1]) layers.push({ c: strip(kind, W, H, k, mix(m.far, m.near, k), R, theme.mood), k });
  return { W, H, theme, m, sky, stars, clouds, layers, sunX: W * (.3 + R() * .4), sunY: H * (kind === 'sea' ? .4 : .3 + R() * .12), glow: null, drops: Array.from({ length: 90 }, () => [R(), R(), .3 + R() * .7, R() * 6.28]) };
}

function crescent(r, color) { const c = canvas(r * 2.4, r * 2.4), x = c.getContext('2d'), m = r * 1.2; x.fillStyle = color; x.beginPath(); x.arc(m, m, r, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(m + r * .46, m - r * .2, r * .88, 0, 7); x.fill(); return c; }

export function paint(ctx, P, t, dur) {
  const { W, H, m, theme } = P, u = Math.min(W, H), kind = theme.kind, q = t / Math.max(1, dur); ctx.drawImage(P.sky, 0, 0);
  for (const [x, y, r, ph] of P.stars) { ctx.globalAlpha = .45 + .55 * Math.abs(Math.sin(t * 1.1 + ph)); ctx.fillStyle = '#fff'; ctx.fillRect(x + (kind === 'space' ? -t * r * 5 : 0), y, r * 1.5, r * 1.5); } ctx.globalAlpha = 1;
  if (kind !== 'space') { const y = P.sunY - q * H * .02, r = u * (theme.mood === 'night' ? .055 : .08), gl = ctx.createRadialGradient(P.sunX, y, 0, P.sunX, y, u * .75); gl.addColorStop(0, theme.mood === 'night' ? 'rgba(200,215,255,.38)' : 'rgba(255,225,150,.62)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H); if (theme.mood === 'night') { const M = P.moon || (P.moon = crescent(r, m.sun)); ctx.drawImage(M, P.sunX - M.width / 2, y - M.height / 2); } else { ctx.fillStyle = m.sun; ctx.beginPath(); ctx.arc(P.sunX, y, r, 0, 7); ctx.fill(); } }
  for (const [c, x, y, v] of P.clouds) { const w = c.width, xx = ((x + t * v * W * 2.2) % (W + w)) - w; ctx.drawImage(c, xx, y); }
  if (kind === 'sea') {
    const hy = H * .52, g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, mix(m.sky[3], m.sky[1], .25)); g.addColorStop(.35, mix(m.sky[1], '#0b3a5a', .55)); g.addColorStop(1, mix(m.near, '#04243c', .6)); ctx.fillStyle = g; ctx.fillRect(0, hy, W, H - hy);
    for (let i = 0; i < 64; i++) { const k = i / 64, y = hy + Math.pow(k, 1.7) * (H - hy), w = W * (.04 + .3 * k), spread = W * (.03 + .42 * k), x = P.sunX + Math.sin(i * 12.9 + t * (.7 + k)) * spread; ctx.globalAlpha = .5 * (1 - k * .75); ctx.fillStyle = m.sun; ctx.fillRect(x - w / 2, y, w, Math.max(1, u * .0035 * (1 + k * 2))); } ctx.globalAlpha = 1;
    for (let j = 0; j < 4; j++) { const k = .35 + j * .2, y0 = hy + k * (H - hy); ctx.fillStyle = `rgba(2,22,44,${.16 + j * .07})`; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += W / 40) ctx.lineTo(x, y0 + Math.sin(x / W * (9 - j) + t * (1 + j * .3) + j * 2) * u * .014 * (1 + j * .6)); ctx.lineTo(W, H); ctx.fill(); }
    const bx = W * (.28 + q * .24), by = hy + u * .05 + Math.sin(t * 1.4) * u * .006, b = u * .085; ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.sin(t * 1.1) * .04); ctx.fillStyle = m.near; ctx.beginPath(); ctx.moveTo(-b, 0); ctx.quadraticCurveTo(0, b * .62, b, 0); ctx.fill(); ctx.fillRect(-b * .03, -b * 1.5, b * .06, b * 1.5); ctx.fillStyle = 'rgba(255,245,225,.94)'; ctx.beginPath(); ctx.moveTo(b * .06, -b * 1.45); ctx.quadraticCurveTo(b * .95, -b * .7, b * .8, -b * .12); ctx.lineTo(b * .06, -b * .12); ctx.fill(); ctx.beginPath(); ctx.moveTo(-b * .06, -b * 1.2); ctx.quadraticCurveTo(-b * .6, -b * .6, -b * .62, -b * .12); ctx.lineTo(-b * .06, -b * .12); ctx.fill(); ctx.restore();
  }
  for (const L of P.layers) {
    if (L.planet) { ctx.save(); ctx.translate(L.x - q * W * .05, L.y + q * H * .015); const z = 1 + q * .12; ctx.scale(z, z); ctx.drawImage(L.planet, -L.planet.width / 2, -L.planet.height / 2); ctx.restore(); continue; }
    const move = (.02 + L.k * .24) * W * q; ctx.drawImage(L.c, -W * .06 - move, L.k * H * .012 * q);
    if (L.k < .9) { const g = ctx.createLinearGradient(0, H * .45, 0, H * .95); g.addColorStop(0, 'rgba(255,240,225,0)'); g.addColorStop(1, theme.mood === 'night' ? 'rgba(90,120,190,.12)' : 'rgba(255,225,200,.13)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  }
  drawAir(ctx, W, H, t, kind === 'snow' ? 'snow' : kind === 'space' ? 'none' : theme.mood === 'night' && (kind === 'forest' || kind === 'garden') ? 'firefly' : 'dust', P.drops);
}

const DROPS = (() => { const R = rng(77); return Array.from({ length: 90 }, () => [R(), R(), .3 + R() * .7, R() * 6.28]); })();
export function drawAir(ctx, W, H, t, kind, drops = DROPS) {
  if (kind === 'none') return; const u = Math.min(W, H); ctx.save();
  if (kind === 'rain') { ctx.strokeStyle = 'rgba(210,228,255,.34)'; ctx.lineWidth = u * .0018; ctx.beginPath(); for (const [x, y, s] of drops) { const yy = ((y + t * (1.5 + s)) % 1.15 - .08) * H, xx = ((x - t * .06) % 1 + 1) % 1 * W; ctx.moveTo(xx, yy); ctx.lineTo(xx - u * .008, yy + u * .055 * s); } ctx.stroke(); }
  else for (const [x, y, s, ph] of drops) {
    const snow = kind === 'snow', fly = kind === 'firefly'; if (!snow && s < .55) continue;
    const yy = ((y + (snow ? t * .055 * (1 + s) : -t * .012 * s)) % 1 + 1) % 1 * H, xx = (((x + Math.sin(t * .5 + ph) * .018 + (snow ? 0 : t * .008)) % 1) + 1) % 1 * W;
    ctx.globalAlpha = snow ? .75 * s : fly ? Math.max(0, Math.sin(t * 1.6 + ph)) * .9 : .2 + .2 * Math.sin(t + ph); ctx.fillStyle = fly ? '#ffe27a' : '#fff'; ctx.beginPath(); ctx.arc(xx, yy, u * (snow ? .0042 : fly ? .0036 : .0021) * s, 0, 7); ctx.fill();
  }
  ctx.restore();
}
