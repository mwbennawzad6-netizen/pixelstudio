/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
(() => {
'use strict';
{ let k = 7; for (const c of location.hostname) k = (k * 31 + c.charCodeAt(0)) >>> 0; if (window.__blocked || k !== 1149542384 && !/^(localhost|127\.0\.0\.1)$|\.translate\.goog$/.test(location.hostname)) throw new Error('This page only works at https://mwbennawzad6-netizen.github.io/pixelstudio/'); }
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const easeIO = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const easeOut = u => 1 - Math.pow(1 - u, 3);
const backOut = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const fmt = t => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; };
const isRTL = s => { const m = s.match(/[A-Za-z\u00C0-\u024F\u0370-\u04FF]|[\u0590-\u08FF\uFB1D-\uFEFC]/); return !!m && /[\u0590-\u08FF\uFB1D-\uFEFC]/.test(m[0]); };
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
function toast(m, ms = 2400) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); }
function once(el, ev, ms = 4000) { return new Promise(r => { let done = false; const f = () => { if (done) return; done = true; el.removeEventListener(ev, f); r(); }; el.addEventListener(ev, f); setTimeout(f, ms); }); }
function rrect(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

const RATIOS = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350], '3:4': [1080, 1440] };
const FONTS = ['Poppins', 'TikTok Sans', 'Rubik', 'Cairo', 'Noto Naskh Arabic', 'Bebas Neue', 'Lobster', 'Pacifico', 'Arial', 'Impact', 'Georgia', 'Comic Sans MS'];
const FILTERS = { none: ['Original', ''], bw: ['B&W', 'grayscale(1)'], vintage: ['Vintage', 'sepia(.45) contrast(1.05) saturate(.85)'], warm: ['Warm', 'sepia(.18) saturate(1.3) hue-rotate(-8deg)'], cool: ['Cool', 'saturate(1.1) hue-rotate(14deg) brightness(1.03)'], vivid: ['Vivid', 'saturate(1.6) contrast(1.1)'], fade: ['Fade', 'contrast(.85) brightness(1.08) saturate(.8)'], drama: ['Dramatic', 'contrast(1.35) saturate(1.15) brightness(.95)'], sepia: ['Sepia', 'sepia(1)'] };
const TRANS = [['none', 'None'], ['dissolve', 'Dissolve'], ['fadeblack', 'Fade to black'], ['fadewhite', 'Fade to white'], ['slideleft', 'Slide left'], ['slideup', 'Slide up'], ['zoom', 'Zoom in']];
const ANIMS = [['none', 'None'], ['fade', 'Fade'], ['pop', 'Pop'], ['slide', 'Slide'], ['type', 'Typewriter']];
const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const TEXT_PRESETS = {
  classic: ['Classic', { color: '#ffffff', stroke: 6, strokeColor: '#000000', box: false, shadow: true, glow: false }],
  yellow: ['Yellow', { color: '#ffe14d', stroke: 8, strokeColor: '#000000', box: false, shadow: true, glow: false }],
  box: ['Black box', { color: '#ffffff', stroke: 0, box: true, boxColor: '#000000', boxOpacity: 0.65, shadow: false, glow: false }],
  pink: ['Pink box', { color: '#ffffff', stroke: 0, box: true, boxColor: '#ff3d7f', boxOpacity: 1, shadow: false, glow: false }],
  neon: ['Neon', { color: '#3df5ff', stroke: 0, box: false, shadow: true, glow: true }],
  subtitle: ['Subtitle', { color: '#ffffff', stroke: 0, box: true, boxColor: '#000000', boxOpacity: 0.5, shadow: false, glow: false, size: 60, y: 0.82 }],
};
const EMOJIS = '😀 😂 🤣 😍 🥰 😎 🤩 🥳 😭 😡 😱 🤯 😴 🤔 🙄 😇 🙏 🤲 👍 👎 👏 🙌 💪 👀 👉 👈 👆 👇 ✌️ 🔥 ✨ ⭐ 🌟 💯 ❤️ 💔 💖 💙 💚 💛 🧡 💜 🖤 🤍 🎉 🎊 🎁 🎂 🏆 🥇 ⚽ 🏀 🎮 📸 🎬 📢 💡 ⏰ ✅ ❌ ⚠️ ❓ ❗ ➡️ ⬅️ ⬆️ ⬇️ 💬 💭 🌙 ☀️ 🌈 🌸 🌹 🍕 🍔 ☕ 🚀 ✈️ 🚗 📍 🕌 📿 💰 🛒 📦 🎯 💎 👑'.split(' ');
const filterOK = (() => { try { const c = document.createElement('canvas').getContext('2d'); if (typeof c.filter !== 'string') return false; c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (_) { return false; } })();

/* ---------- state ---------- */
const S = { ratio: '9:16', bg: 'blur', bgColor: '#000000', clips: [], overlays: [], audio: [] };
const Assets = new Map();
let aid = 1, iid = 1, T = 0, playing = false, sel = null, Z = 60, dirty = false, voiceN = 0;
const hist = []; let hi = -1;

function clipDur(c) { const A = Assets.get(c.asset); if (!A) return 0; return A.kind === 'image' ? c.dur : Math.max(0.05, (c.out - c.in) / c.speed); }
function seq() { let t = 0; return S.clips.map((c, i) => { const d = clipDur(c), r = { clip: c, start: t, dur: d, i }; t += d; return r; }); }
function mainEnd() { return S.clips.reduce((a, c) => a + clipDur(c), 0); }
function auLen(a) { return a.out - a.in; }
function totalDur() { let m = mainEnd(); S.overlays.forEach(o => m = Math.max(m, o.end)); S.audio.forEach(a => m = Math.max(m, a.start + auLen(a))); return m; }
function findItem(s) { if (!s) return null; const list = s.type === 'clip' ? S.clips : s.type === 'overlay' ? S.overlays : S.audio; return list.find(x => x.id === s.id) || null; }

/* ---------- history ---------- */
function snap() { return JSON.stringify(S, (k, v) => k.startsWith('_') ? undefined : v); }
function commit() { const s = snap(); if (hi >= 0 && hist[hi] === s) return; hist.splice(hi + 1); hist.push(s); if (hist.length > 100) hist.shift(); hi = hist.length - 1; if (hist.length > 1) dirty = true; updateUndo(); }
function restore(s) { const d = JSON.parse(s); const ratioChanged = d.ratio !== S.ratio; Object.assign(S, d); if (!findItem(sel)) sel = null; if (ratioChanged) setupPreview(); afterChange(); }
function undo() { if (hi > 0) { hi--; restore(hist[hi]); } }
function redo() { if (hi < hist.length - 1) { hi++; restore(hist[hi]); } }
function updateUndo() { $('#undoBtn').disabled = hi <= 0; $('#redoBtn').disabled = hi >= hist.length - 1; }
function afterChange() { T = clamp(T, 0, Math.max(0, totalDur())); renderTimeline(); renderInspector(); if (!S.clips.length) $('#viralBar').classList.add('hidden'); $('#empty').classList.toggle('hidden', S.clips.length > 0 || S.overlays.length > 0 || S.audio.length > 0); if (!playing) syncMedia(T, false); requestDraw(); }

/* ---------- audio graph & media elements ---------- */
let actx = null, master = null;
const ELS = new Map();
function attachAudio(e) { if (!actx || e.gain) return; try { const src = actx.createMediaElementSource(e.el); const g = actx.createGain(); src.connect(g); g.connect(master); e.gain = g; } catch (_) {} }
function ensureAudio() {
  if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); master = actx.createGain(); master.connect(actx.destination); for (const e of ELS.values()) attachAudio(e); }
  if (actx.state === 'suspended') actx.resume().catch(() => {});
}
document.addEventListener('pointerdown', ensureAudio, true); document.addEventListener('keydown', ensureAudio, true);
function mediaEl(key, A) {
  let e = ELS.get(key); if (e && e.aid === A.id) return e;
  if (e) { e.el.pause(); }
  const el = document.createElement(A.kind === 'video' ? 'video' : 'audio');
  el.preload = 'auto'; el.playsInline = true; el.setAttribute('playsinline', ''); el.src = A.url;
  el.addEventListener('seeked', () => { if (!playing) requestDraw(); }); el.addEventListener('loadeddata', () => { if (!playing) requestDraw(); });
  $('#mediaBox').appendChild(el); e = { el, aid: A.id, gain: null }; ELS.set(key, e); attachAudio(e); return e;
}
function setGain(e, v) { if (e.gain) e.gain.gain.value = v; else e.el.volume = clamp(v, 0, 1); }
function syncMedia(t, isPlaying) {
  const sq = seq(), k = sq.findIndex(s => t >= s.start && t < s.start + s.dur), cur = k >= 0 ? sq[k] : null;
  sq.forEach((s, i) => {
    const c = s.clip, A = Assets.get(c.asset); if (!A || A.kind !== 'video') return;
    const e = mediaEl('c' + c.id, A), el = e.el;
    if (i === k) {
      const st = clamp(c.in + (t - s.start) * c.speed, 0, A.duration || 1e9);
      if (el.playbackRate !== c.speed) el.playbackRate = c.speed; setGain(e, c.muted ? 0 : c.vol);
      if (isPlaying) { if (el.paused) { if (Math.abs(el.currentTime - st) > 0.05) el.currentTime = st; el.play().catch(() => {}); } else if (Math.abs(el.currentTime - st) > 0.3) el.currentTime = st; }
      else { if (!el.paused) el.pause(); if (Math.abs(el.currentTime - st) > 0.015) el.currentTime = st; }
    } else {
      if (!el.paused) el.pause(); setGain(e, 0);
      if (cur && i === k + 1 && s.start - t < 1.2 && !el.seeking && Math.abs(el.currentTime - c.in) > 0.05) el.currentTime = c.in;
      if (cur && i === k - 1 && cur.clip.trans !== 'none' && t - cur.start < (cur.clip.transDur || 0.5) + 0.05) { const end = Math.max(c.in, c.out - 0.05); if (!el.seeking && Math.abs(el.currentTime - end) > 0.08) el.currentTime = end; }
    }
  });
  S.audio.forEach(a => {
    const A = Assets.get(a.asset); if (!A) return; const e = mediaEl('a' + a.id, A), el = e.el, len = auLen(a), l = t - a.start;
    if (l >= 0 && l < len) {
      const st = a.in + l; let g = a.vol; if (a.fadeIn > 0) g *= clamp(l / a.fadeIn, 0, 1); if (a.fadeOut > 0) g *= clamp((len - l) / a.fadeOut, 0, 1); setGain(e, g);
      if (isPlaying) { if (el.paused) { el.currentTime = st; el.play().catch(() => {}); } else if (Math.abs(el.currentTime - st) > 0.3) el.currentTime = st; }
      else if (!el.paused) el.pause();
    } else if (!el.paused) el.pause();
  });
  const keep = new Set([...S.clips.map(c => 'c' + c.id), ...S.audio.map(a => 'a' + a.id)]);
  for (const [key, e] of ELS) if (!keep.has(key) && !e.el.paused) e.el.pause();
}
function pauseAllMedia() { for (const e of ELS.values()) if (!e.el.paused) e.el.pause(); }

/* ---------- drawing ---------- */
const pv = $('#preview'), pctx = pv.getContext('2d');
function dims(scale = 1) { const [W, H] = RATIOS[S.ratio]; return [Math.round(W * scale / 2) * 2, Math.round(H * scale / 2) * 2]; }
function setupPreview() { const [W, H] = RATIOS[S.ratio], k = 960 / Math.max(W, H); pv.width = Math.round(W * k); pv.height = Math.round(H * k); $('#ratioSel').value = S.ratio; fitPreviewCss(); requestDraw(); }
function fitPreviewCss() { const b = $('#stage').getBoundingClientRect(), pad = 14; const s = Math.max(0.05, Math.min((b.width - pad * 2) / pv.width, (b.height - pad * 2) / pv.height)); pv.style.width = Math.floor(pv.width * s) + 'px'; pv.style.height = Math.floor(pv.height * s) + 'px'; }
function clipSource(c) {
  const A = Assets.get(c.asset); if (!A) return null;
  if (A.kind === 'image') return { src: A.img, w: A.w, h: A.h };
  const el = mediaEl('c' + c.id, A).el; if (el.readyState < 2) return null;
  return { src: el, w: el.videoWidth || A.w, h: el.videoHeight || A.h };
}
function clipFilter(c) { let f = (FILTERS[c.filter] || FILTERS.none)[1]; if (c.bri) f += ` brightness(${1 + c.bri / 100})`; if (c.con) f += ` contrast(${1 + c.con / 100})`; if (c.sat) f += ` saturate(${1 + c.sat / 100})`; return f.trim(); }
function drawClip(ctx, W, H, c, local, ex = {}) {
  const m = clipSource(c); if (!m || !m.w) return false;
  const rot = ((c.rot % 360) + 360) % 360, side = rot === 90 || rot === 270, sw = side ? m.h : m.w, sh = side ? m.w : m.h;
  let s = (c.fit === 'fill' ? Math.max(W / sw, H / sh) : Math.min(W / sw, H / sh)) * c.zoom * (ex.scale || 1);
  if (c.kb && Assets.get(c.asset).kind === 'image') s *= 1 + 0.12 * clamp(local / Math.max(0.1, c.dur), 0, 1);
  ctx.save(); ctx.globalAlpha = ex.alpha == null ? 1 : ex.alpha;
  ctx.translate(W / 2 + c.ox * W + (ex.dx || 0), H / 2 + c.oy * H + (ex.dy || 0)); ctx.rotate(rot * Math.PI / 180); if (c.flip) ctx.scale(-1, 1);
  if (filterOK) { const f = clipFilter(c); if (f) ctx.filter = f; }
  ctx.drawImage(m.src, -m.w * s / 2, -m.h * s / 2, m.w * s, m.h * s); ctx.restore(); return true;
}
let soft = null; const softs = new Map(); import('./backdrop.js?v=1').then(m => { soft = m; requestDraw(); }).catch(() => {});
function drawBg(ctx, W, H, c) {
  if (S.bg === 'blur' && c) {
    const m = clipSource(c);
    if (m && m.w) {
      if (soft) { // only the colours of the video, soft like light on a wall (backdrop.js)
        const shape = Math.round(W / H * 100) / 100, id = c.id + '/' + shape; let b = softs.get(id); if (!b) { if (softs.size > 6) softs.clear(); softs.set(id, b = new soft.Backdrop(W / H)); }
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(b.get({ w: m.w, h: m.h, draw: (g, ...a) => g.drawImage(m.src, ...a) }, T, id, !playing), 0, 0, W, H); ctx.restore(); return;
      }
      ctx.fillStyle = '#17181c'; ctx.fillRect(0, 0, W, H); return;
    }
  }
  ctx.fillStyle = S.bg === 'white' ? '#ffffff' : S.bg === 'color' ? S.bgColor : '#000000'; ctx.fillRect(0, 0, W, H);
}
function colorOver(ctx, W, H, col, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function renderFrame(ctx, W, H, t, isPreview) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  const sq = seq(), k = sq.findIndex(s => t >= s.start && t < s.start + s.dur), cur = k >= 0 ? sq[k] : null;
  drawBg(ctx, W, H, cur ? cur.clip : null);
  if (cur) {
    const c = cur.clip, local = t - cur.start, prev = k > 0 ? sq[k - 1] : null, next = sq[k + 1];
    const td = prev ? Math.min(c.transDur || 0.5, cur.dur * 0.9, prev.dur * 0.9) : 0;
    if (prev && c.trans !== 'none' && local < td) {
      const u = easeIO(clamp(local / td, 0, 1));
      switch (c.trans) {
        case 'dissolve': drawClip(ctx, W, H, prev.clip, prev.dur); drawClip(ctx, W, H, c, local, { alpha: u }); break;
        case 'fadeblack': case 'fadewhite': drawClip(ctx, W, H, c, local); colorOver(ctx, W, H, c.trans === 'fadeblack' ? '#000' : '#fff', 1 - clamp(local / (td / 2), 0, 1)); break;
        case 'slideleft': drawClip(ctx, W, H, prev.clip, prev.dur, { dx: -u * W }); drawClip(ctx, W, H, c, local, { dx: (1 - u) * W }); break;
        case 'slideup': drawClip(ctx, W, H, prev.clip, prev.dur, { dy: -u * H }); drawClip(ctx, W, H, c, local, { dy: (1 - u) * H }); break;
        case 'zoom': drawClip(ctx, W, H, prev.clip, prev.dur); drawClip(ctx, W, H, c, local, { alpha: u, scale: 1.3 - 0.3 * u }); break;
        default: drawClip(ctx, W, H, c, local);
      }
    } else {
      drawClip(ctx, W, H, c, local);
      if (next && (next.clip.trans === 'fadeblack' || next.clip.trans === 'fadewhite')) {
        const nd = Math.min(next.clip.transDur || 0.5, next.dur * 0.9, cur.dur * 0.9) / 2, rem = cur.dur - local;
        if (rem < nd) colorOver(ctx, W, H, next.clip.trans === 'fadeblack' ? '#000' : '#fff', 1 - rem / nd);
      }
    }
  }
  for (const o of S.overlays) if (t >= o.start && t < o.end) drawOverlay(ctx, W, H, o, t, isPreview);
}
function baseU(W, H) { return Math.min(W, H) / 1080; }
function textFont(o, fs) { return `${o.italic ? 'italic ' : ''}${o.bold ? '700' : '400'} ${fs}px "${o.font}", "Segoe UI", sans-serif`; }
function drawText(ctx, o, b, frac) {
  const fs = o.size * b; ctx.font = textFont(o, fs);
  const full = (o.text || ' ').split('\n'); let shown = o.text || '';
  if (frac < 1) { const arr = Array.from(shown); shown = arr.slice(0, Math.ceil(arr.length * frac)).join(''); }
  const lines = shown.split('\n'), lh = fs * 1.22, maxW = Math.max(1, ...full.map(l => ctx.measureText(l || ' ').width));
  const padX = fs * 0.38, padY = fs * 0.2, bw = maxW + padX * 2, bh = lh * full.length + padY * 2;
  if (o.box) { ctx.fillStyle = rgba(o.boxColor, o.boxOpacity); rrect(ctx, -bw / 2, -bh / 2, bw, bh, fs * 0.28); ctx.fill(); }
  ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.miterLimit = 2; ctx.textAlign = o.align;
  const x0 = o.align === 'left' ? -maxW / 2 : o.align === 'right' ? maxW / 2 : 0;
  lines.forEach((l, i) => {
    ctx.direction = isRTL(full[i] || l) ? 'rtl' : 'ltr'; const y = -bh / 2 + padY + lh * i + lh / 2;
    if (o.shadow || o.glow) { ctx.save(); ctx.shadowColor = o.glow ? o.color : 'rgba(0,0,0,.6)'; ctx.shadowBlur = fs * (o.glow ? 0.45 : 0.12); ctx.shadowOffsetY = o.glow ? 0 : fs * 0.05; ctx.fillStyle = o.color; if (o.stroke > 0) { ctx.strokeStyle = o.strokeColor; ctx.lineWidth = o.stroke * b * 2; ctx.strokeText(l, x0, y); } ctx.fillText(l, x0, y); ctx.restore(); }
    if (o.stroke > 0) { ctx.strokeStyle = o.strokeColor; ctx.lineWidth = o.stroke * b * 2; ctx.strokeText(l, x0, y); }
    ctx.fillStyle = o.color; ctx.fillText(l, x0, y);
  });
  return [bw, bh];
}
function drawOverlay(ctx, W, H, o, t, isPreview) {
  const b = baseU(W, H), life = t - o.start, rem = o.end - t, len = o.end - o.start, ad = Math.min(0.45, len / 3);
  let a = 1, s = 1, dy = 0, frac = 1;
  const anim = (kind, u, isIn) => { u = clamp(u, 0, 1); switch (kind) { case 'fade': a *= u; break; case 'pop': a *= Math.min(1, u * 2); s *= isIn ? 0.4 + 0.6 * backOut(u) : 0.7 + 0.3 * u; break; case 'slide': a *= u; dy += (1 - easeOut(u)) * 0.07 * H * (isIn ? 1 : -1); break; case 'type': if (isIn) frac = u; else a *= u; break; } };
  if (o.animIn !== 'none' && life < ad) anim(o.animIn, life / ad, true);
  if (o.animOut !== 'none' && rem < ad) anim(o.animOut, rem / ad, false);
  ctx.save(); ctx.translate(o.x * W, o.y * H + dy); ctx.rotate(o.rot || 0); ctx.scale(o.scale * s, o.scale * s); ctx.globalAlpha = a;
  let bw = 10, bh = 10;
  if (o.kind === 'text') [bw, bh] = drawText(ctx, o, b, frac);
  else if (o.kind === 'emoji') { const fs = 220 * b; ctx.font = `${fs}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.emoji, 0, fs * 0.05); bw = bh = fs * 1.15; }
  else if (o.kind === 'image') { const A = Assets.get(o.asset); if (A && A.img) { const w = 420 * b, h = w * A.h / A.w; ctx.drawImage(A.img, -w / 2, -h / 2, w, h); bw = w; bh = h; } }
  ctx.restore();
  if (isPreview) o._bb = { cx: o.x * W, cy: o.y * H, w: bw * o.scale, h: bh * o.scale, rot: o.rot || 0 };
}
let drawPending = false, guides = { x: false, y: false };
function requestDraw() { if (playing) return; if (!drawPending) { drawPending = true; requestAnimationFrame(() => { drawPending = false; draw(); }); } }
function draw() { renderFrame(pctx, pv.width, pv.height, T, true); drawSelection(); updateTime(); updatePlayhead(); }
function drawSelection() {
  const k = pv.width / (pv.getBoundingClientRect().width || pv.width);
  if (guides.x || guides.y) { pctx.save(); pctx.strokeStyle = 'rgba(255,77,109,.9)'; pctx.lineWidth = 1.5 * k; pctx.beginPath(); if (guides.x) { pctx.moveTo(pv.width / 2, 0); pctx.lineTo(pv.width / 2, pv.height); } if (guides.y) { pctx.moveTo(0, pv.height / 2); pctx.lineTo(pv.width, pv.height / 2); } pctx.stroke(); pctx.restore(); }
  if (!sel || sel.type !== 'overlay' || exp) return; const o = findItem(sel); if (!o || T < o.start || T >= o.end || !o._bb) return;
  const bb = o._bb; pctx.save(); pctx.translate(bb.cx, bb.cy); pctx.rotate(bb.rot); pctx.strokeStyle = '#fff'; pctx.lineWidth = 2 * k; pctx.setLineDash([6 * k, 4 * k]); pctx.strokeRect(-bb.w / 2, -bb.h / 2, bb.w, bb.h); pctx.setLineDash([]);
  pctx.fillStyle = '#ff4d6d'; pctx.beginPath(); pctx.arc(bb.w / 2, bb.h / 2, 11 * k, 0, Math.PI * 2); pctx.fill(); pctx.lineWidth = 2 * k; pctx.stroke();
  pctx.strokeStyle = '#fff'; pctx.lineWidth = 1.6 * k; pctx.beginPath(); pctx.arc(bb.w / 2, bb.h / 2, 5 * k, -0.3, 4.2); pctx.stroke(); pctx.restore();
}
function updateTime() { $('#time').innerHTML = `<b>${fmt(T)}</b> / ${fmt(totalDur())}`; }

/* ---------- playback ---------- */
let playT0 = 0, playStart = 0, rafId = 0;
function setPlayIcon() { $('#playBtn').innerHTML = playing ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'; }
function play() {
  if (playing) return; ensureAudio(); const total = totalDur();
  if (!recV && total < 0.05) { toast('Add a video or photo first'); return; }
  if (!recV && T >= total - 0.02) T = 0;
  playing = true; playT0 = T; playStart = performance.now(); setPlayIcon(); syncMedia(T, true); cancelAnimationFrame(rafId); rafId = requestAnimationFrame(loop);
}
function pause() { if (!playing) return; playing = false; cancelAnimationFrame(rafId); pauseAllMedia(); setPlayIcon(); syncMedia(T, false); requestDraw(); }
function loop() {
  if (!playing) return;
  T = playT0 + (performance.now() - playStart) / 1000; const total = totalDur();
  if (exp) { if (T >= exp.t1) { if (master) master.gain.value = 0; if (T >= exp.t1 + 0.15) { finishPlaybackExport(); return; } } }
  else if (!recV && T >= total) { T = total; pause(); return; }
  syncMedia(T, true);
  if (exp) { renderFrame(exp.ctx, exp.W, exp.H, Math.min(T, exp.t1 - 0.001), false); pctx.drawImage(exp.cv, 0, 0, pv.width, pv.height); updateExportProgress(); }
  else { renderFrame(pctx, pv.width, pv.height, T, true); drawSelection(); }
  updateTime(); updatePlayhead(true); if (recV) updateRecBlock();
  rafId = requestAnimationFrame(loop);
}
function seek(t) { T = clamp(t, 0, Math.max(totalDur(), recV ? 1e9 : 0)); if (playing) { playT0 = T; playStart = performance.now(); syncMedia(T, true); } else { syncMedia(T, false); requestDraw(); } updatePlayhead(); updateTime(); }

/* ---------- import ---------- */
function loadVideoMeta(url) {
  return new Promise((res, rej) => {
    const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', '');
    let done = false; const fail = code => { if (done) return; done = true; const e = new Error('video'); e.code = code; rej(e); };
    const timer = setTimeout(() => fail('timeout'), 20000);
    v.onloadedmetadata = async () => {
      if (done) return; clearTimeout(timer);
      let d = v.duration; if (!isFinite(d)) { v.currentTime = 1e7; await once(v, 'durationchange', 3000); d = isFinite(v.duration) ? v.duration : 10; v.currentTime = 0; }
      if (!v.videoWidth) { await once(v, 'loadeddata', 3000); }
      if (!v.videoWidth) { fail('novideo'); return; }
      done = true; res({ v, duration: d, w: v.videoWidth, h: v.videoHeight });
    };
    v.onerror = () => { clearTimeout(timer); fail(v.error ? v.error.code : 0); };
    v.src = url;
  });
}
const IN_FRAME = (() => { try { return window.self !== window.top; } catch (_) { return true; } })();
function explainError(f, err) {
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (IN_FRAME) return `<b>${esc(f.name)}</b> couldn't open because this page is running inside a preview window, and previews block videos.<br><br><b>Fix:</b> open this page in its own tab in <b>Chrome</b> or <b>Edge</b>.`;
  if (err && (err.code === 'novideo' || err.code === 3 || err.code === 4)) return `<b>${esc(f.name)}</b> uses a video format this browser can't play. This usually happens with <b>HEVC / H.265</b> videos from iPhones and some Samsung phones${ext === 'mov' ? ' (.mov files are often HEVC)' : ''}.<br><br><b>Fixes:</b><br>• Open the editor in <b>Microsoft Edge</b> or <b>Safari</b>, which can play HEVC on most devices.<br>• On iPhone: Settings → Camera → Formats → <b>Most Compatible</b>, then record again.<br>• On Samsung: Camera settings → turn off <b>High efficiency video</b>.<br>• Or send the video through WhatsApp or Telegram first — they convert it to a normal MP4.`;
  if (err && err.code === 'timeout') return `<b>${esc(f.name)}</b> took too long to load. If it's very big, try a shorter or smaller video.`;
  return `<b>${esc(f.name)}</b> couldn't be opened. Try another browser (Chrome or Edge), or a different copy of the video.`;
}
function showErrors(list) { if (!list.length) return; modal(list.length > 1 ? `${list.length} files couldn't be opened` : "This file couldn't be opened", list.map(x => `<div>${x}</div>`).join('<div class="sep"></div>'), [{ label: 'OK', primary: true, cancel: true }]); }
async function videoThumb(v, t) { try { if (v.readyState < 2) await once(v, 'loadeddata', 3000); v.currentTime = t; await once(v, 'seeked', 3000); const h = 58, w = Math.max(20, Math.round(h * (v.videoWidth || 16) / (v.videoHeight || 9))), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.7); } catch (_) { return null; } }
async function addVideoAsset(f) {
  const url = URL.createObjectURL(f); let m; try { m = await loadVideoMeta(url); } catch (err) { URL.revokeObjectURL(url); throw err; }
  const A = { id: aid++, kind: 'video', name: f.name, file: f, url, duration: m.duration, w: m.w, h: m.h, thumb: null }; Assets.set(A.id, A);
  A.thumb = await videoThumb(m.v, Math.min(0.5, m.duration / 2)); m.v.removeAttribute('src'); m.v.load(); return A;
}
function addImageAsset(f) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => { const A = { id: aid++, kind: 'image', name: f.name || 'Image', url, img, w: img.naturalWidth || 1000, h: img.naturalHeight || 1000 }; const h = 58, w = Math.max(20, Math.round(h * A.w / A.h)), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); try { A.thumb = c.toDataURL('image/jpeg', 0.7); } catch (_) {} Assets.set(A.id, A); res(A); };
    img.onerror = () => rej(new Error('image')); img.src = url;
  });
}
function waveFromBuffer(buf) {
  const W = Math.min(4000, Math.max(200, Math.round(buf.duration * 40))), H = 36, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), d = buf.getChannelData(0), step = Math.max(1, Math.floor(d.length / W)); x.fillStyle = 'rgba(255,255,255,.6)';
  for (let i = 0; i < W; i++) { let m = 0; const e = Math.min(d.length, (i + 1) * step); for (let j = i * step; j < e; j += 8) { const v = Math.abs(d[j]); if (v > m) m = v; } const h = Math.max(1, Math.min(1, m * 1.4) * H * 0.92); x.fillRect(i, (H - h) / 2, 1, h); }
  return c.toDataURL();
}
async function decodeBlob(blob) { const ab = await blob.arrayBuffer(); const ctx = actx || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); return await new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }); }
async function addAudioAsset(blob, name, kind) {
  const url = URL.createObjectURL(blob); const A = { id: aid++, kind: 'audio', sub: kind || 'music', name, url, duration: 0, wave: null }; Assets.set(A.id, A);
  let buf = null; try { buf = await decodeBlob(blob); } catch (_) {}
  if (buf) { A.duration = buf.duration; try { A.wave = waveFromBuffer(buf); } catch (_) {} }
  else { const el = document.createElement('audio'); el.preload = 'metadata'; el.src = url; await once(el, 'loadedmetadata', 5000); A.duration = isFinite(el.duration) ? el.duration : 10; }
  if (!(A.duration > 0)) throw new Error('audio'); return A;
}
function newClip(A) { return { id: iid++, asset: A.id, in: 0, out: A.kind === 'video' ? A.duration : 0, dur: A.kind === 'image' ? 3 : 0, speed: 1, vol: 1, muted: false, fit: 'fit', zoom: 1, ox: 0, oy: 0, rot: 0, flip: false, filter: 'none', bri: 0, con: 0, sat: 0, trans: 'none', transDur: 0.5, kb: false }; }
function newAudioItem(A, start, kind) { return { id: iid++, asset: A.id, start, in: 0, out: A.duration, vol: 1, fadeIn: 0, fadeOut: 0, kind: kind || A.sub || 'music' }; }
let fileMode = 'media';
function openFiles(mode) { fileMode = mode; const f = $('#fileIn'); f.accept = mode === 'audio' ? 'audio/*,video/*' : mode === 'sticker' ? 'image/*' : mode === 'viral' ? 'video/*' : 'video/*,image/*'; f.value = ''; f.click(); }
$('#fileIn').addEventListener('change', e => importFiles(e.target.files, fileMode));
async function importFiles(files, mode) {
  files = [...files]; if (!files.length) return; toast(`Loading ${files.length} file${files.length > 1 ? 's' : ''}…`, 60000);
  let n = 0, firstSel = null; const errors = [];
  for (const f of files) {
    const type = f.type || '', ext = (f.name.split('.').pop() || '').toLowerCase();
    let isV = type.startsWith('video/') || ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'avi', '3gp', 'hevc', 'ts', 'mts'].includes(ext);
    const isI = type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif'].includes(ext);
    const isA = !isV && (type.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac'].includes(ext));
    if (!isV && !isI && !isA) isV = true; // unknown type: try it as a video
    try {
      if (mode === 'sticker' && isI) { const A = await addImageAsset(f); const o = newSticker({ kind: 'image', asset: A.id }); S.overlays.push(o); firstSel = { type: 'overlay', id: o.id }; }
      else if ((mode === 'audio' && (isA || isV)) || (mode !== 'audio' && isA)) { const A = await addAudioAsset(f, f.name, 'music'); const it = newAudioItem(A, mode === 'audio' ? T : 0); S.audio.push(it); firstSel = firstSel || { type: 'audio', id: it.id }; }
      else if (isI) { const A = await addImageAsset(f); const c = newClip(A); S.clips.push(c); firstSel = firstSel || { type: 'clip', id: c.id }; }
      else { const A = await addVideoAsset(f); const c = newClip(A); S.clips.push(c); firstSel = firstSel || { type: 'clip', id: c.id }; }
      n++;
    } catch (err) { errors.push(explainError(f, err)); }
  }
  if (n) { toast(`Added ${n} item${n > 1 ? 's' : ''}`, 1500); sel = firstSel; commit(); afterChange(); offerViral(mode); } else toast('', 1);
  showErrors(errors);
}

/* ---------- items ---------- */
function newText(text) { return { id: iid++, kind: 'text', text: text || 'Your text', start: T, end: T + 3, x: 0.5, y: 0.5, scale: 1, rot: 0, animIn: 'pop', animOut: 'fade', font: 'Poppins', size: 96, bold: true, italic: false, color: '#ffffff', stroke: 6, strokeColor: '#000000', box: false, boxColor: '#000000', boxOpacity: 0.65, shadow: true, glow: false, align: 'center' }; }
function newSticker(p) { return Object.assign({ id: iid++, kind: 'emoji', emoji: '🔥', start: T, end: T + 3, x: 0.5, y: 0.4, scale: 1, rot: 0, animIn: 'pop', animOut: 'fade' }, p); }
function addText() { const o = newText(); S.overlays.push(o); sel = { type: 'overlay', id: o.id }; commit(); afterChange(); setTimeout(() => { const ta = $('#insp textarea'); if (ta) { ta.focus(); ta.select(); } }, 50); }
function selectItem(s) { sel = s; renderTimeline(); renderInspector(); requestDraw(); }
function deleteSel() {
  if (!sel) { toast('Select something on the timeline first'); return; }
  const list = sel.type === 'clip' ? S.clips : sel.type === 'overlay' ? S.overlays : S.audio, i = list.findIndex(x => x.id === sel.id);
  if (i >= 0) list.splice(i, 1); sel = null; commit(); afterChange();
}
function duplicateSel() {
  const it = findItem(sel); if (!it) return; const n = JSON.parse(JSON.stringify(it, (k, v) => k.startsWith('_') ? undefined : v)); n.id = iid++;
  if (sel.type === 'clip') S.clips.splice(S.clips.indexOf(it) + 1, 0, n);
  else if (sel.type === 'overlay') { const len = it.end - it.start; n.start = it.end; n.end = it.end + len; S.overlays.push(n); }
  else { n.start = it.start + auLen(it); S.audio.push(n); }
  sel = { type: sel.type, id: n.id }; commit(); afterChange();
}
function splitAt(t) {
  let it = findItem(sel);
  if (!it || sel.type === 'clip') {
    const sq = seq(), s = it ? sq.find(x => x.clip === it) : sq.find(x => t > x.start && t < x.start + x.dur);
    if (!s || t <= s.start + 0.05 || t >= s.start + s.dur - 0.05) { toast('Put the playhead inside the clip you want to split'); return; }
    const c = s.clip, A = Assets.get(c.asset), n = { ...c, id: iid++, trans: 'none' };
    if (A.kind === 'image') { const l = t - s.start; n.dur = c.dur - l; c.dur = l; } else { const cut = c.in + (t - s.start) * c.speed; n.in = cut; c.out = cut; }
    S.clips.splice(s.i + 1, 0, n); sel = { type: 'clip', id: n.id };
  } else if (sel.type === 'overlay') {
    if (t <= it.start + 0.05 || t >= it.end - 0.05) { toast('Put the playhead inside the item to split it'); return; }
    const n = { ...it, id: iid++, start: t }; delete n._bb; it.end = t; S.overlays.push(n); sel = { type: 'overlay', id: n.id };
  } else {
    const l = t - it.start; if (l <= 0.05 || l >= auLen(it) - 0.05) { toast('Put the playhead inside the audio to split it'); return; }
    const n = { ...it, id: iid++, start: t, in: it.in + l }; it.out = it.in + l; S.audio.push(n); sel = { type: 'audio', id: n.id };
  }
  commit(); afterChange();
}

/* ---------- sound effects (made in the browser) ---------- */
function encodeWAV(buf) {
  const ch = Math.min(2, buf.numberOfChannels), sr = buf.sampleRate, n = buf.length, dv = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * ch * 2, true);
  const chans = []; for (let c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
  let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = clamp(chans[c][i], -1, 1); dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
  return new Blob([dv], { type: 'audio/wav' });
}
const SFX = {
  pop: ['Pop', 0.25, (c, o) => { const s = c.createOscillator(), g = c.createGain(); s.type = 'sine'; s.frequency.setValueAtTime(700, 0); s.frequency.exponentialRampToValueAtTime(140, 0.12); g.gain.setValueAtTime(0.9, 0); g.gain.exponentialRampToValueAtTime(0.001, 0.18); s.connect(g).connect(o); s.start(0); s.stop(0.25); }],
  click: ['Click', 0.12, (c, o) => { const b = noise(c, 0.05), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'highpass'; f.frequency.value = 2500; g.gain.setValueAtTime(0.8, 0); g.gain.exponentialRampToValueAtTime(0.001, 0.04); b.connect(f).connect(g).connect(o); b.start(0); }],
  ding: ['Ding', 1.6, (c, o) => { [1320, 2640, 3960].forEach((fr, i) => { const s = c.createOscillator(), g = c.createGain(); s.frequency.value = fr; g.gain.setValueAtTime(0.5 / (i + 1), 0); g.gain.exponentialRampToValueAtTime(0.001, 1.5); s.connect(g).connect(o); s.start(0); s.stop(1.6); }); }],
  whoosh: ['Whoosh', 0.8, (c, o) => { const b = noise(c, 0.8), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, 0); f.frequency.exponentialRampToValueAtTime(3500, 0.45); f.frequency.exponentialRampToValueAtTime(800, 0.8); g.gain.setValueAtTime(0.001, 0); g.gain.exponentialRampToValueAtTime(1, 0.3); g.gain.exponentialRampToValueAtTime(0.001, 0.78); b.connect(f).connect(g).connect(o); b.start(0); }],
  boom: ['Boom', 1.4, (c, o) => { const s = c.createOscillator(), g = c.createGain(); s.frequency.setValueAtTime(110, 0); s.frequency.exponentialRampToValueAtTime(35, 1); g.gain.setValueAtTime(1, 0); g.gain.exponentialRampToValueAtTime(0.001, 1.3); s.connect(g).connect(o); s.start(0); s.stop(1.4); const b = noise(c, 0.4), f = c.createBiquadFilter(), g2 = c.createGain(); f.type = 'lowpass'; f.frequency.value = 400; g2.gain.setValueAtTime(0.7, 0); g2.gain.exponentialRampToValueAtTime(0.001, 0.4); b.connect(f).connect(g2).connect(o); b.start(0); }],
  rise: ['Rise', 1.0, (c, o) => { const s = c.createOscillator(), g = c.createGain(); s.type = 'triangle'; s.frequency.setValueAtTime(200, 0); s.frequency.exponentialRampToValueAtTime(1400, 0.9); g.gain.setValueAtTime(0.001, 0); g.gain.exponentialRampToValueAtTime(0.5, 0.7); g.gain.exponentialRampToValueAtTime(0.001, 1); s.connect(g).connect(o); s.start(0); s.stop(1); }],
  notify: ['Notify', 0.6, (c, o) => { [[880, 0], [1175, 0.12]].forEach(([fr, t0]) => { const s = c.createOscillator(), g = c.createGain(); s.frequency.value = fr; g.gain.setValueAtTime(0.001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35); s.connect(g).connect(o); s.start(t0); s.stop(t0 + 0.4); }); }],
  swipe: ['Swipe', 0.35, (c, o) => { const b = noise(c, 0.35), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'highpass'; f.frequency.setValueAtTime(800, 0); f.frequency.exponentialRampToValueAtTime(6000, 0.3); g.gain.setValueAtTime(0.001, 0); g.gain.exponentialRampToValueAtTime(0.6, 0.08); g.gain.exponentialRampToValueAtTime(0.001, 0.33); b.connect(f).connect(g).connect(o); b.start(0); }],
};
function noise(c, dur) { const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; }
async function renderSfx(key) { const [, dur, fn] = SFX[key], OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new OAC(1, Math.ceil(44100 * dur), 44100); fn(c, c.destination); const buf = await c.startRendering(); return encodeWAV(buf); }
async function previewSfx(key) { ensureAudio(); if (!actx) return; const buf = await decodeBlob(await renderSfx(key)), src = actx.createBufferSource(); src.buffer = buf; src.connect(actx.destination); src.start(); }
async function addSfx(key) { try { const blob = await renderSfx(key), A = await addAudioAsset(blob, SFX[key][0], 'sfx'), it = newAudioItem(A, T, 'sfx'); S.audio.push(it); sel = { type: 'audio', id: it.id }; commit(); afterChange(); toast(SFX[key][0] + ' added at the playhead', 1400); } catch (_) { toast('Could not make that sound'); } }

/* ---------- voice recording ---------- */
let recV = null;
async function toggleVoice() {
  if (recV) { stopVoice(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast('Voice recording is not supported in this browser'); return; }
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (_) { toast('Microphone access was blocked — allow it in the browser to record'); return; }
  ensureAudio(); const mr = new MediaRecorder(stream), chunks = [], start = T;
  mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  mr.onstop = async () => {
    stream.getTracks().forEach(t => t.stop()); if (master) master.gain.value = 1; const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
    try { const buf = await decodeBlob(blob), A = await addAudioAsset(encodeWAV(buf), 'Voice ' + (++voiceN), 'voice'), it = newAudioItem(A, start, 'voice'); S.audio.push(it); sel = { type: 'audio', id: it.id }; commit(); afterChange(); toast('Voice added', 1400); }
    catch (_) { toast('Could not save the recording'); afterChange(); }
  };
  recV = { mr, start }; if (master) master.gain.value = 0; mr.start(); updateVoiceBtn(); play(); toast('Recording… press Voice again to stop', 2000);
}
function stopVoice() { if (!recV) return; const r = recV; recV = null; pause(); r.mr.stop(); updateVoiceBtn(); $('.recblk') && $('.recblk').remove(); }
function updateVoiceBtn() { const b = $('#voiceBtn'); b.classList.toggle('rec', !!recV); b.querySelector('span').textContent = recV ? 'Stop' : 'Voice'; }
function updateRecBlock() { let el = $('.recblk'); const row = $('#tlInner .row[data-track="audio"]'); if (!row) return; if (!el) { el = document.createElement('div'); el.className = 'recblk'; row.appendChild(el); } el.style.left = (LABW + recV.start * Z) + 'px'; el.style.width = Math.max(2, (T - recV.start) * Z) + 'px'; }

/* ---------- timeline ---------- */
const LABW = 64, RH = { ruler: 26, video: 60, ov: 30, au: 36 };
const ICO = { video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="14" height="14" rx="2"/><path d="m22 8-6 4 6 4V8z"/></svg>', text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>', audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3"/></svg>' };
function lanes(items, sf, ef) { const ends = [], map = new Map(); [...items].sort((a, b) => sf(a) - sf(b)).forEach(it => { let l = ends.findIndex(e => e <= sf(it) + 1e-6); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = ef(it); map.set(it.id, l); }); return { map, n: Math.max(1, ends.length) }; }
let tdrag = null;
function rulerHTML(width) {
  const steps = [0.5, 1, 2, 5, 10, 15, 30, 60, 120], step = steps.find(s => s * Z >= 64) || 300, end = (width - LABW) / Z; let h = '';
  for (let t = 0; t <= end; t += step) { h += `<div class="tick" style="left:${LABW + t * Z}px">${fmt(t).replace(/\.0$/, '')}</div>`; if (step * Z >= 120) h += `<div class="tick minor" style="left:${LABW + (t + step / 2) * Z}px"></div>`; }
  return h;
}
function renderTimeline() {
  const inner = $('#tlInner'), total = totalDur(), width = Math.round(LABW + Math.max(total + 8, 25) * Z);
  const ovL = lanes(S.overlays, o => o.start, o => o.end), auL = lanes(S.audio, a => a.start, a => a.start + auLen(a));
  const isSel = (t, id) => sel && sel.type === t && sel.id === id;
  let h = `<div class="row ruler" data-track="ruler" style="height:${RH.ruler}px;width:${width}px"><div class="rlabel"></div>${rulerHTML(width)}</div>`;
  h += `<div class="row" data-track="video" style="height:${RH.video}px;width:${width}px"><div class="rlabel">${ICO.video}Video</div>`;
  seq().forEach(s => {
    const c = s.clip, A = Assets.get(c.asset); if (!A) return; let left = LABW + s.start * Z; const w = Math.max(6, s.dur * Z);
    let extra = ''; if (tdrag && tdrag.type === 'clip' && tdrag.mode === 'move' && tdrag.id === c.id) { left += tdrag.dxPx || 0; extra = ' dragging'; }
    const bg = A.thumb ? `background-image:url(${A.thumb});` : '';
    h += `<div class="blk clip${isSel('clip', c.id) ? ' sel' : ''}${extra}" data-type="clip" data-id="${c.id}" style="left:${left}px;width:${w}px;${bg}"><div class="h h-l"></div><span class="bl">${A.kind === 'image' ? '🖼 ' : ''}${c.speed !== 1 ? c.speed + '× · ' : ''}${c.muted ? '🔇 ' : ''}${fmt(s.dur)}</span>${c.trans !== 'none' && s.i > 0 ? '<span class="tr">⧓</span>' : ''}<div class="h h-r"></div></div>`;
  });
  h += `</div><div class="row" data-track="ov" style="height:${RH.ov * ovL.n + 2}px;width:${width}px"><div class="rlabel">${ICO.text}Text</div>`;
  S.overlays.forEach(o => {
    const l = ovL.map.get(o.id), label = o.kind === 'text' ? esc((o.text || '').split('\n')[0] || 'Text') : o.kind === 'emoji' ? o.emoji : '🖼 Sticker';
    h += `<div class="blk ov${o.kind !== 'text' ? ' sticker' : ''}${isSel('overlay', o.id) ? ' sel' : ''}" data-type="overlay" data-id="${o.id}" style="left:${LABW + o.start * Z}px;width:${Math.max(6, (o.end - o.start) * Z)}px;top:${3 + l * RH.ov}px;bottom:auto;height:${RH.ov - 5}px"><div class="h h-l"></div><span class="bl">${o.kind === 'text' ? 'T · ' : ''}${label}</span><div class="h h-r"></div></div>`;
  });
  h += `</div><div class="row" data-track="audio" style="height:${RH.au * auL.n + 2}px;width:${width}px"><div class="rlabel">${ICO.audio}Audio</div>`;
  S.audio.forEach(a => {
    const A = Assets.get(a.asset); if (!A) return; const l = auL.map.get(a.id);
    const bg = A.wave ? `background-image:url(${A.wave});background-size:${A.duration * Z}px 100%;background-position:${-a.in * Z}px 0;` : '';
    h += `<div class="blk au ${a.kind || ''}${isSel('audio', a.id) ? ' sel' : ''}" data-type="audio" data-id="${a.id}" style="left:${LABW + a.start * Z}px;width:${Math.max(6, auLen(a) * Z)}px;top:${3 + l * RH.au}px;bottom:auto;height:${RH.au - 5}px;${bg}"><div class="h h-l"></div><span class="bl">${a.kind === 'voice' ? '🎙 ' : a.kind === 'sfx' ? '⚡ ' : '♪ '}${esc(A.name)}</span><div class="h h-r"></div></div>`;
  });
  h += `</div><div id="playhead"></div>`;
  inner.innerHTML = h; inner.style.width = width + 'px';
  const ph = $('#playhead'); ph.style.height = Math.max(inner.scrollHeight, $('#tlScroll').clientHeight) + 'px'; updatePlayhead();
}
function updatePlayhead(follow) {
  const ph = $('#playhead'); if (!ph) return; const x = LABW + T * Z; ph.style.transform = `translateX(${x}px)`;
  if (follow) { const sc = $('#tlScroll'); if (x > sc.scrollLeft + sc.clientWidth - 40) sc.scrollLeft = x - LABW - 40; else if (x < sc.scrollLeft + LABW) sc.scrollLeft = Math.max(0, x - LABW - 20); }
}
function snapTime(t, exId) {
  const c = [0, T]; seq().forEach(s => c.push(s.start, s.start + s.dur)); S.overlays.forEach(o => { if (o.id !== exId) c.push(o.start, o.end); }); S.audio.forEach(a => { if (a.id !== exId) c.push(a.start, a.start + auLen(a)); });
  let best = t, bd = 8 / Z; c.forEach(v => { const d = Math.abs(v - t); if (d < bd) { bd = d; best = v; } }); return best;
}
function tlX(e) { return e.clientX - $('#tlInner').getBoundingClientRect().left; }
$('#tlInner').addEventListener('pointerdown', e => {
  if (exp) return; const inner = $('#tlInner'), x = tlX(e), blk = e.target.closest('.blk');
  if (blk) {
    const type = blk.dataset.type, id = +blk.dataset.id; sel = { type, id }; const it = findItem(sel); if (!it) return;
    const mode = e.target.classList.contains('h-l') ? 'trimL' : e.target.classList.contains('h-r') ? 'trimR' : 'move';
    tdrag = { type, id, mode, x0: x, orig: { ...it }, moved: false, dxPx: 0 };
    try { inner.setPointerCapture(e.pointerId); } catch (_) {}
    renderTimeline(); renderInspector(); requestDraw(); e.preventDefault(); return;
  }
  if (x < LABW) return;
  const onRuler = !!e.target.closest('.ruler');
  if (!onRuler && sel) { sel = null; renderTimeline(); renderInspector(); }
  seek((x - LABW) / Z); tdrag = { mode: 'scrub' }; if (onRuler || e.pointerType === 'mouse') { try { inner.setPointerCapture(e.pointerId); } catch (_) {} }
});
$('#tlInner').addEventListener('pointermove', e => {
  if (!tdrag) return; const x = tlX(e);
  if (tdrag.mode === 'scrub') { seek((x - LABW) / Z); return; }
  const it = findItem(tdrag); if (!it) return; const o = tdrag.orig, dx = (x - tdrag.x0) / Z; if (Math.abs(x - tdrag.x0) > 2) tdrag.moved = true; if (!tdrag.moved) return;
  if (tdrag.type === 'clip') {
    const A = Assets.get(it.asset), s = seq().find(q => q.clip === it);
    if (tdrag.mode === 'move') tdrag.dxPx = x - tdrag.x0;
    else if (A.kind === 'image') { it.dur = Math.max(0.3, o.dur + (tdrag.mode === 'trimR' ? dx : -dx)); }
    else if (tdrag.mode === 'trimL') it.in = clamp(o.in + dx * o.speed, 0, o.out - 0.1 * o.speed);
    else it.out = clamp(o.out + dx * o.speed, o.in + 0.1 * o.speed, A.duration);
    if (tdrag.mode !== 'move' && s) T = tdrag.mode === 'trimL' ? s.start : s.start + clipDur(it) - 0.03;
  } else if (tdrag.type === 'overlay') {
    const len = o.end - o.start;
    if (tdrag.mode === 'move') { let ns = Math.max(0, snapTime(o.start + dx, it.id)); const ne = snapTime(ns + len, it.id); if (ns === o.start + dx && ne !== ns + len) ns = ne - len; it.start = Math.max(0, ns); it.end = it.start + len; }
    else if (tdrag.mode === 'trimL') it.start = clamp(snapTime(o.start + dx, it.id), 0, o.end - 0.2);
    else it.end = Math.max(o.start + 0.2, snapTime(o.end + dx, it.id));
  } else {
    const A = Assets.get(it.asset), len = auLen(o);
    if (tdrag.mode === 'move') { let ns = Math.max(0, snapTime(o.start + dx, it.id)); const ne = snapTime(ns + len, it.id); if (ns === o.start + dx && ne !== ns + len) ns = ne - len; it.start = Math.max(0, ns); }
    else if (tdrag.mode === 'trimL') { let d = clamp(dx, -o.in, len - 0.2); d = Math.max(d, -o.start); const st = snapTime(o.start + d, it.id); d = clamp(st - o.start, -Math.min(o.in, o.start), len - 0.2); it.start = o.start + d; it.in = o.in + d; }
    else it.out = clamp(o.out + dx, o.in + 0.2, A.duration);
  }
  renderTimeline(); if (!playing) { syncMedia(T, false); requestDraw(); } renderInspectorTiming();
});
function endTl() {
  if (!tdrag) return; const d = tdrag; tdrag = null;
  if (d.type === 'clip' && d.mode === 'move' && d.moved) {
    const it = findItem(d), me = seq().find(q => q.clip === it), center = me.start + me.dur / 2 + d.dxPx / Z;
    const others = S.clips.filter(c => c !== it); let t = 0, idx = 0;
    for (const c of others) { const dur = clipDur(c); if (center > t + dur / 2) idx++; t += dur; }
    others.splice(idx, 0, it); S.clips = others;
  }
  if (d.moved) commit(); afterChange();
}
$('#tlInner').addEventListener('pointerup', endTl); $('#tlInner').addEventListener('pointercancel', () => { if (tdrag && tdrag.mode === 'scrub') tdrag = null; else endTl(); });
$('#tlScroll').addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(Z * Math.exp(-e.deltaY * 0.01)); } else if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && !e.shiftKey) { /* vertical scroll stays */ } }, { passive: false });
function setZoom(z) { Z = clamp(z, 8, 400); $('#zoomR').value = Math.round(Math.log(Z / 8) / Math.log(50) * 100); renderTimeline(); }
$('#zoomR').addEventListener('input', e => { Z = 8 * Math.pow(50, e.target.value / 100); renderTimeline(); updatePlayhead(); });

/* ---------- preview interaction ---------- */
let pdrag = null;
function pvPoint(e) { const r = pv.getBoundingClientRect(); return { x: (e.clientX - r.left) * pv.width / r.width, y: (e.clientY - r.top) * pv.height / r.height, k: pv.width / r.width }; }
function inBB(bb, p) { const dx = p.x - bb.cx, dy = p.y - bb.cy, c = Math.cos(-bb.rot), s = Math.sin(-bb.rot), lx = dx * c - dy * s, ly = dx * s + dy * c; return Math.abs(lx) <= bb.w / 2 + 6 && Math.abs(ly) <= bb.h / 2 + 6; }
function handlePt(bb) { const c = Math.cos(bb.rot), s = Math.sin(bb.rot), x = bb.w / 2, y = bb.h / 2; return { x: bb.cx + x * c - y * s, y: bb.cy + x * s + y * c }; }
pv.addEventListener('pointerdown', e => {
  if (exp) return; const p = pvPoint(e), vis = o => T >= o.start && T < o.end && o._bb;
  const so = sel && sel.type === 'overlay' ? findItem(sel) : null;
  if (so && vis(so)) { const hp = handlePt(so._bb); if (Math.hypot(p.x - hp.x, p.y - hp.y) < 20 * p.k) { const c = { x: so._bb.cx, y: so._bb.cy }; pdrag = { mode: 'sr', o: so, c, d0: Math.hypot(p.x - c.x, p.y - c.y) || 1, a0: Math.atan2(p.y - c.y, p.x - c.x), s0: so.scale, r0: so.rot || 0, moved: false }; pv.setPointerCapture(e.pointerId); return; } }
  const hit = [...S.overlays].reverse().find(o => vis(o) && inBB(o._bb, p));
  if (hit) { if (!sel || sel.id !== hit.id) selectItem({ type: 'overlay', id: hit.id }); pdrag = { mode: 'move', o: hit, p0: p, x0: hit.x, y0: hit.y, moved: false }; pv.setPointerCapture(e.pointerId); return; }
  const cur = seq().find(s => T >= s.start && T < s.start + s.dur);
  if (cur) { if (!sel || sel.id !== cur.clip.id) selectItem({ type: 'clip', id: cur.clip.id }); pdrag = { mode: 'pan', c: cur.clip, p0: p, ox0: cur.clip.ox, oy0: cur.clip.oy, moved: false }; pv.setPointerCapture(e.pointerId); return; }
  if (sel) selectItem(null);
});
pv.addEventListener('pointermove', e => {
  if (!pdrag) return; const p = pvPoint(e); pdrag.moved = true;
  if (pdrag.mode === 'move') { let nx = pdrag.x0 + (p.x - pdrag.p0.x) / pv.width, ny = pdrag.y0 + (p.y - pdrag.p0.y) / pv.height; guides.x = Math.abs(nx - 0.5) < 0.012; guides.y = Math.abs(ny - 0.5) < 0.012; if (guides.x) nx = 0.5; if (guides.y) ny = 0.5; pdrag.o.x = nx; pdrag.o.y = ny; }
  else if (pdrag.mode === 'sr') { const d = Math.hypot(p.x - pdrag.c.x, p.y - pdrag.c.y), a = Math.atan2(p.y - pdrag.c.y, p.x - pdrag.c.x); pdrag.o.scale = clamp(pdrag.s0 * d / pdrag.d0, 0.1, 10); let r = pdrag.r0 + a - pdrag.a0; const deg = ((r * 180 / Math.PI) % 360 + 540) % 360 - 180; if (Math.abs(deg) < 4) r = 0; pdrag.o.rot = r; }
  else if (pdrag.mode === 'pan') { pdrag.c.ox = pdrag.ox0 + (p.x - pdrag.p0.x) / pv.width; pdrag.c.oy = pdrag.oy0 + (p.y - pdrag.p0.y) / pv.height; }
  requestDraw();
});
function endPv() { if (!pdrag) return; const m = pdrag.moved; pdrag = null; guides = { x: false, y: false }; if (m) { commit(); renderInspector(); } requestDraw(); }
pv.addEventListener('pointerup', endPv); pv.addEventListener('pointercancel', endPv);
pv.addEventListener('dblclick', () => { if (sel && sel.type === 'overlay') { const ta = $('#insp textarea'); if (ta) { ta.focus(); ta.select(); } } });

/* ---------- inspector ---------- */
const F = {
  range: (k, label, min, max, step, val, f = '') => `<div class="frow"><label>${label}</label><input type=range data-k="${k}" data-fmt="${f}" min=${min} max=${max} step=${step} value="${val}"><output>${fmtV(f, val)}</output></div>`,
  select: (k, label, opts, val) => `<div class="frow"><label>${label}</label><select data-k="${k}" style="flex:1;min-width:0">${opts.map(([v, n]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`,
  num: (k, label, val, step, min) => `<div class="frow"><label>${label}</label><input type=number data-k="${k}" data-num=1 step=${step} min=${min} value="${Math.round(val * 100) / 100}" style="width:90px"></div>`,
};
function fmtV(f, v) { v = +v; switch (f) { case 'pct': return Math.round(v * 100) + '%'; case 's': return v.toFixed(1) + 's'; case 'deg': return Math.round(v) + '°'; case 'x': return v.toFixed(2) + '×'; default: return Math.round(v); } }
function renderInspector() {
  const el = $('#insp'), it = findItem(sel); let h = '';
  if (!it) {
    h = `<h3>Project</h3>${F.select('p.ratio', 'Shape', Object.keys(RATIOS).map(r => [r, r]), S.ratio)}
      <div class="frow"><label>Background</label><div class="seg">${[['blur', 'Blur'], ['black', 'Black'], ['white', 'White'], ['color', 'Color']].map(([v, n]) => `<button data-bg="${v}" class="${S.bg === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      ${S.bg === 'color' ? `<div class="frow"><label>Color</label><input type=color data-k="p.bgColor" value="${S.bgColor}"></div>` : ''}
      <div class="hint">Background fills the empty space around videos that don't match the shape.</div><div class="sep"></div>
      <button class="primary" data-act="viral" style="justify-content:center">Find viral clips</button>
      <button data-act="autoShorts" style="justify-content:center">✂ Auto Shorts — cut into 60-second parts</button>
      <div class="hint">Length: <b style="color:#fff">${fmt(totalDur())}</b> · ${S.clips.length} clip${S.clips.length === 1 ? '' : 's'} · ${S.overlays.length} text/sticker · ${S.audio.length} audio</div>
      <div class="hint">Tips: click a clip, text or sound on the timeline to edit it. Drag text and stickers in the preview to move them, and the pink dot to resize and turn them. Drag a clip in the preview to move the picture.</div>
      <div class="hint"><a href="../privacy/" style="color:inherit">Privacy</a> &nbsp; <a href="../terms/" style="color:inherit">Terms</a> &nbsp; © 2026</div>
      ${filterOK ? '' : '<div class="hint" style="color:#ffb86b">Filters need Chrome, Edge or Firefox — this browser will show clips without filters.</div>'}`;
  } else if (sel.type === 'clip') {
    const A = Assets.get(it.asset), isImg = A.kind === 'image', idx = S.clips.indexOf(it);
    h = `<h3>${isImg ? 'Photo' : 'Video'} clip</h3><div class="hint" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(A.name)}</div>
      ${isImg ? '' : '<button class="primary" data-act="viral" style="justify-content:center">Find viral clips</button>'}
      <div class="btnrow"><button data-act="split">Split</button><button data-act="dup">Duplicate</button><button data-act="del" class="danger">Delete</button></div><div class="sep"></div>
      ${isImg ? F.num('dur', 'Duration (s)', it.dur, 0.1, 0.3) + `<label class="chk"><input type=checkbox data-k="kb" ${it.kb ? 'checked' : ''}> Slow zoom (Ken Burns)</label>`
        : F.range('vol', 'Volume', 0, 2, 0.05, it.vol, 'pct') + `<label class="chk"><input type=checkbox data-k="muted" ${it.muted ? 'checked' : ''}> Mute this clip</label>` + F.select('speed', 'Speed', SPEEDS.map(s => [s, s + '×']), it.speed)}
      <div class="sep"></div>
      <div class="frow"><label>Frame</label><div class="seg"><button data-fit="fit" class="${it.fit === 'fit' ? 'on' : ''}">Fit</button><button data-fit="fill" class="${it.fit === 'fill' ? 'on' : ''}">Fill</button></div></div>
      ${F.range('zoom', 'Zoom', 0.5, 3, 0.01, it.zoom, 'x')}
      <div class="btnrow"><button data-act="rot90">Rotate 90°</button><button data-act="flip">Flip</button><button data-act="resetPos">Center</button></div>
      <div class="sep"></div><h3>Filter</h3>
      <div class="chips">${Object.entries(FILTERS).map(([k, [n]]) => `<button class="chip${it.filter === k ? ' on' : ''}" data-filter="${k}">${n}</button>`).join('')}</div>
      ${F.range('bri', 'Brightness', -100, 100, 1, it.bri)}${F.range('con', 'Contrast', -100, 100, 1, it.con)}${F.range('sat', 'Saturation', -100, 100, 1, it.sat)}
      ${idx > 0 ? `<div class="sep"></div><h3>Transition in</h3>${F.select('trans', 'Type', TRANS, it.trans)}${it.trans !== 'none' ? F.range('transDur', 'Length', 0.2, 2, 0.1, it.transDur, 's') : ''}` : '<div class="hint">Transitions can be added from the second clip on.</div>'}`;
  } else if (sel.type === 'overlay' && it.kind === 'text') {
    h = `<h3>Text</h3><div class="btnrow"><button data-act="split">Split</button><button data-act="dup">Duplicate</button><button data-act="del" class="danger">Delete</button></div>
      <textarea data-k="text" dir="auto">${esc(it.text)}</textarea>
      <div class="chips">${Object.entries(TEXT_PRESETS).map(([k, [n]]) => `<button class="chip" data-preset="${k}">${n}</button>`).join('')}</div>
      ${F.select('font', 'Font', FONTS.map(f => [f, f]), it.font)}${F.range('size', 'Size', 20, 300, 1, it.size)}
      <div class="frow"><label>Color</label><input type=color data-k="color" value="${it.color}"><label class="chk"><input type=checkbox data-k="bold" ${it.bold ? 'checked' : ''}><b>B</b></label><label class="chk"><input type=checkbox data-k="italic" ${it.italic ? 'checked' : ''}><i>I</i></label>${F.select('align', '', [['left', 'Left'], ['center', 'Center'], ['right', 'Right']], it.align).replace('<div class="frow"><label></label>', '').replace(/<\/div>$/, '')}</div>
      <div class="frow"><label>Outline</label><input type=range data-k="stroke" data-fmt="" min=0 max=20 step=1 value="${it.stroke}"><output>${it.stroke}</output><input type=color data-k="strokeColor" value="${it.strokeColor}"></div>
      <div class="frow"><label>Box</label><label class="chk"><input type=checkbox data-k="box" ${it.box ? 'checked' : ''}> On</label><input type=color data-k="boxColor" value="${it.boxColor}"><input type=range data-k="boxOpacity" data-fmt="pct" min=0 max=1 step=0.05 value="${it.boxOpacity}"><output>${fmtV('pct', it.boxOpacity)}</output></div>
      <div class="frow"><label>Effects</label><label class="chk"><input type=checkbox data-k="shadow" ${it.shadow ? 'checked' : ''}> Shadow</label><label class="chk"><input type=checkbox data-k="glow" ${it.glow ? 'checked' : ''}> Glow</label></div>
      ${overlayCommon(it)}`;
  } else if (sel.type === 'overlay') {
    h = `<h3>Sticker</h3><div class="btnrow"><button data-act="split">Split</button><button data-act="dup">Duplicate</button><button data-act="del" class="danger">Delete</button></div>
      ${it.kind === 'emoji' ? `<div class="frow"><label>Emoji</label><button data-act="changeEmoji" style="font-size:22px">${it.emoji}</button></div>` : ''}${overlayCommon(it)}`;
  } else {
    const A = Assets.get(it.asset);
    h = `<h3>${it.kind === 'voice' ? 'Voice' : it.kind === 'sfx' ? 'Sound effect' : 'Audio'}</h3><div class="hint" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(A.name)}</div>
      <div class="btnrow"><button data-act="split">Split</button><button data-act="dup">Duplicate</button><button data-act="del" class="danger">Delete</button></div><div class="sep"></div>
      ${F.range('vol', 'Volume', 0, 2, 0.05, it.vol, 'pct')}${F.range('fadeIn', 'Fade in', 0, 5, 0.1, it.fadeIn, 's')}${F.range('fadeOut', 'Fade out', 0, 5, 0.1, it.fadeOut, 's')}
      <div data-timing>${F.num('start', 'Starts at (s)', it.start, 0.1, 0)}<div class="hint">Length ${fmt(auLen(it))} — drag the ends on the timeline to trim.</div></div>`;
  }
  el.innerHTML = h;
}
function overlayCommon(it) {
  return `<div class="sep"></div>${F.range('scale', 'Size', 0.1, 6, 0.01, it.scale, 'x')}${F.range('rotDeg', 'Rotation', -180, 180, 1, (it.rot || 0) * 180 / Math.PI, 'deg')}
    <div class="btnrow"><button data-pos="top">Top</button><button data-pos="mid">Middle</button><button data-pos="bot">Bottom</button></div>
    <div class="sep"></div><h3>Animation</h3>${F.select('animIn', 'In', ANIMS, it.animIn)}${F.select('animOut', 'Out', ANIMS.filter(a => a[0] !== 'type').concat(it.kind === 'text' ? [] : []), it.animOut)}
    <div class="sep"></div><div data-timing>${F.num('start', 'Starts at (s)', it.start, 0.1, 0)}${F.num('len', 'Length (s)', it.end - it.start, 0.1, 0.2)}</div>`;
}
function renderInspectorTiming() { const it = findItem(sel); if (!it) return; const s = $('#insp [data-k="start"]'), l = $('#insp [data-k="len"]'); if (s && s !== document.activeElement) s.value = Math.round(it.start * 100) / 100; if (l && l !== document.activeElement && it.end != null) l.value = Math.round((it.end - it.start) * 100) / 100; }
$('#insp').addEventListener('input', e => {
  const el = e.target, k = el.dataset.k; if (!k) return;
  let v = el.type === 'checkbox' ? el.checked : (el.type === 'range' || el.dataset.num) ? parseFloat(el.value) : el.value;
  if (typeof v === 'number' && !isFinite(v)) return;
  const out = el.parentElement.querySelector('output'); if (out && el.type === 'range') out.textContent = fmtV(el.dataset.fmt, v);
  if (k.startsWith('p.')) { const pk = k.slice(2); S[pk] = v; if (pk === 'ratio') setupPreview(); requestDraw(); return; }
  const it = findItem(sel); if (!it) return;
  switch (k) {
    case 'speed': it.speed = v; break;
    case 'dur': if (v >= 0.1) it.dur = v; break;
    case 'start': if (v >= 0) { if (it.end != null) { const len = it.end - it.start; it.start = v; it.end = v + len; } else it.start = v; } break;
    case 'len': if (v >= 0.2) it.end = it.start + v; break;
    case 'rotDeg': it.rot = v * Math.PI / 180; break;
    case 'text': it.text = v; break;
    default: it[k] = v;
  }
  if (['speed', 'dur', 'start', 'len', 'text', 'muted'].includes(k)) renderTimeline();
  if (!playing) syncMedia(T, false); requestDraw();
});
$('#insp').addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; commit(); if (['trans', 'p.ratio', 'speed'].includes(k)) renderInspector(); updateTime(); });
$('#insp').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const it = findItem(sel);
  if (b.dataset.bg) { S.bg = b.dataset.bg; commit(); renderInspector(); requestDraw(); return; }
  if (!it) return;
  if (b.dataset.fit) { it.fit = b.dataset.fit; it.zoom = 1; it.ox = 0; it.oy = 0; }
  else if (b.dataset.filter) it.filter = b.dataset.filter;
  else if (b.dataset.preset) { const p = TEXT_PRESETS[b.dataset.preset][1]; Object.assign(it, p); }
  else if (b.dataset.pos) { it.y = { top: 0.15, mid: 0.5, bot: 0.82 }[b.dataset.pos]; it.x = 0.5; }
  else if (b.dataset.act === 'rot90') it.rot = ((it.rot || 0) + 90) % 360;
  else if (b.dataset.act === 'flip') it.flip = !it.flip;
  else if (b.dataset.act === 'resetPos') { it.ox = 0; it.oy = 0; it.zoom = 1; }
  else if (b.dataset.act === 'changeEmoji') { emojiDialog(it); return; }
  else return;
  commit(); renderInspector(); renderTimeline(); requestDraw();
});

/* ---------- dialogs ---------- */
const Modal = { open: false, cancel: () => {} };
function modal(title, body, buttons, onMount) {
  const m = $('#modal'), box = m.querySelector('.mbox');
  box.innerHTML = `<div class="mhead">${title}</div><div class="mbody">${body}</div><div class="mfoot"></div>`;
  const close = () => { m.classList.add('hidden'); box.innerHTML = ''; Modal.open = false; };
  buttons.forEach(b => { const el = document.createElement('button'); el.textContent = b.label; if (b.primary) el.className = 'primary'; el.onclick = () => { if (b.onClick && b.onClick(box) === false) return; close(); }; box.querySelector('.mfoot').appendChild(el); });
  m.classList.remove('hidden'); Modal.open = true; Modal.cancel = () => { const c = buttons.find(b => b.cancel); if (c && c.onClick) c.onClick(box); close(); }; Modal.close = close;
  if (onMount) onMount(box);
}
$('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal' && !exp) Modal.cancel(); });
function emojiDialog(target) {
  modal(target ? 'Change emoji' : 'Add a sticker', `<div class="emojis">${EMOJIS.map(e => `<button data-e="${e}">${e}</button>`).join('')}</div>${target ? '' : '<div class="hint">Or use your own picture (a PNG with a transparent background works best).</div>'}`,
    target ? [{ label: 'Cancel', cancel: true }] : [{ label: 'Use my own image…', onClick: () => openFiles('sticker') }, { label: 'Cancel', cancel: true }],
    box => box.querySelector('.emojis').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (target) target.emoji = b.dataset.e; else { const o = newSticker({ emoji: b.dataset.e }); S.overlays.push(o); sel = { type: 'overlay', id: o.id }; } Modal.close(); commit(); afterChange(); }));
}
function sfxDialog() {
  modal('Sound effects', `<div class="hint">Made right here in your browser — no music, free to use. Press ▶ to listen, then Add to put it at the playhead.</div><div class="sfxlist">${Object.entries(SFX).map(([k, [n]]) => `<div class="frow" style="gap:6px"><button data-p="${k}" title="Listen">▶</button><button data-a="${k}" style="flex:1;justify-content:center">${n}</button></div>`).join('')}</div>`,
    [{ label: 'Close', cancel: true }], box => box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) previewSfx(b.dataset.p); if (b.dataset.a) { Modal.close(); addSfx(b.dataset.a); } }));
}
function helpDialog() {
  const k = [['Space', 'Play / pause'], ['S', 'Split at the playhead'], ['Delete', 'Delete the selected item'], ['T', 'Add text'], ['Ctrl+Z / Ctrl+Shift+Z', 'Undo / Redo'], ['Ctrl+D', 'Duplicate'], ['← / →', 'Step 1 frame (Shift = 1 second)'], ['Home / End', 'Start / end'], ['Ctrl + mouse wheel', 'Zoom the timeline'], ['Esc', 'Deselect']];
  modal('Keyboard shortcuts', `<div class="keys">${k.map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div><div class="hint">Your video stays on your device — nothing is uploaded. Refreshing the page clears the project, so export before you close it.</div>`, [{ label: 'Close', primary: true, cancel: true }]);
}

/* ---------- export ---------- */
let exp = null;
function pickMime() { const c = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4;codecs=avc1.42E01E,opus', 'video/mp4;codecs=avc1,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/mp4', 'video/webm']; return c.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || ''; }
let batch = null;
function canExport() { if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { toast("This browser can't export video — please use Chrome or Edge"); return false; } return true; }
function cleanName(v) { return (v || 'my-video').replace(/[^\w\- ]+/g, '').trim() || 'my-video'; }
const QUALITY_SEL = `<div class="frow"><label>Quality</label><select name=q style="flex:1"><option value="1">1080p, about 38 MB a minute</option><option value="0.6667">720p, about 23 MB a minute</option></select></div>`;
function formatHint(mime) { const mp4 = mime.startsWith('video/mp4'); return `<div class="hint">Saves as <b style="color:#fff">${mp4 ? 'MP4' : 'WebM'}</b>.${mp4 ? '' : ' This browser can only save WebM — for MP4, use the newest Chrome or Edge.'}</div>`; }
function exportDialog() {
  pause(); if (totalDur() < 0.1) { toast('Add something to the timeline first'); return; } if (!canExport()) return;
  const mime = pickMime();
  modal('Export video', QUALITY_SEL + `<div class="frow"><label>Name</label><input type=text name=n value="my-video" style="flex:1"></div>` + formatHint(mime) +
    `<div class="hint">The video plays once to record it (${fmt(totalDur())}). Keep this tab open and on screen until it finishes.</div><div class="hint">Want Shorts? Use <b style="color:#fff">Auto Shorts</b> to cut it into 60-second parts.</div>`,
    [{ label: 'Cancel', cancel: true }, { label: 'Export', primary: true, onClick: box => { const q = +box.querySelector('[name=q]').value, n = cleanName(box.querySelector('[name=n]').value); setTimeout(() => runExports([{ t0: 0, t1: totalDur(), name: n }], q, mime), 0); } }]);
}
async function runExports(jobs, scale, mime) {
  ensureAudio(); if (!actx) { toast('Audio is not available in this browser'); return; }
  pause(); sel = null; renderInspector(); renderTimeline();
  batch = { cancelled: false, i: 0, n: jobs.length, done: 0, bytes: 0, files: [] }; const keep = await import('../site/keep.js?v=1').catch(() => null), sleep = keep ? keep.awake() : () => {}; batch.phone = !!keep && keep.phone();
  modal(jobs.length > 1 ? `Saving ${jobs.length} parts…` : 'Exporting…', `<div class="progress"><div id="expBar"></div></div><div class="hint" id="expTxt">Starting…</div><div class="hint">Keep this tab open and on screen.${jobs.length > 1 ? ' If the browser asks to allow downloading several files, press <b style="color:#fff">Allow</b>.' : ''}</div>`,
    [{ label: 'Cancel', cancel: true, onClick: () => { if (batch) batch.cancelled = true; if (exp) { exp.cancelled = true; finishPlaybackExport(); } } }]);
  for (let i = 0; i < jobs.length && !batch.cancelled; i++) { batch.i = i; await exportRange(scale, mime, jobs[i]); if (!batch.cancelled) batch.done++; await new Promise(r => setTimeout(r, 400)); }
  const b = batch; batch = null; sleep(); if (Modal.open) Modal.close(); if (b.files.length) { toast('', 1); keep.give(b.files); }
  if (!b.files.length) toast(b.cancelled ? `Export stopped — ${b.done} of ${b.n} saved` : (b.n > 1 ? `Saved all ${b.n} parts` : 'Video saved') + `, ${Math.max(1, Math.round(b.bytes / 1e6))} MB`, 4500);
  if (!b.cancelled) dirty = false; T = 0; syncMedia(0, false); requestDraw(); updatePlayhead();
}
function exportRange(scale, mime, job) {
  return new Promise(async resolve => {
    if (batch && batch.cancelled) { resolve(); return; }
    const [W, H] = dims(scale), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    const vs = cv.captureStream(30), dest = actx.createMediaStreamDestination(); master.connect(dest); try { master.disconnect(actx.destination); } catch (_) {}
    const ms = new MediaStream([...vs.getVideoTracks(), ...dest.stream.getAudioTracks()]);
    let rec; try { rec = new MediaRecorder(ms, { mimeType: mime || undefined, videoBitsPerSecond: scale >= 1 ? 5e6 : 3e6, audioBitsPerSecond: 128000 }); } catch (_) { rec = new MediaRecorder(ms); }
    const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    exp = { cv, ctx, W, H, rec, chunks, dest, vs, t0: job.t0, t1: job.t1, mime: rec.mimeType || mime, name: job.name, cancelled: false };
    rec.onstop = () => { finishExport(); resolve(); };
    T = job.t0; syncMedia(T, false);
    const s0 = seq().find(x => T >= x.start && T < x.start + x.dur), A0 = s0 && Assets.get(s0.clip.asset);
    if (A0 && A0.kind === 'video') { const el = mediaEl('c' + s0.clip.id, A0).el; if (el.readyState < 2 || el.seeking) await once(el, 'seeked', 2500); }
    if (exp.cancelled || (batch && batch.cancelled)) { exp.cancelled = true; finishExport(); resolve(); return; }
    renderFrame(ctx, W, H, T, false); rec.start(500);
    playing = true; playT0 = T; playStart = performance.now(); setPlayIcon(); syncMedia(T, true); cancelAnimationFrame(rafId); rafId = requestAnimationFrame(loop);
  });
}
function updateExportProgress() { const p = clamp((T - exp.t0) / Math.max(0.01, exp.t1 - exp.t0), 0, 1), b = $('#expBar'), t = $('#expTxt'), pre = batch && batch.n > 1 ? `Part ${batch.i + 1} of ${batch.n} · ` : ''; if (b) b.style.width = (p * 100) + '%'; if (t) t.textContent = `${pre}${Math.round(p * 100)}% · ${fmt(Math.max(0, T - exp.t0))} of ${fmt(exp.t1 - exp.t0)}`; }
function finishPlaybackExport() { playing = false; cancelAnimationFrame(rafId); pauseAllMedia(); setPlayIcon(); if (exp && exp.rec.state !== 'inactive') exp.rec.stop(); }
function finishExport() {
  const e = exp; exp = null; if (!e) return;
  try { e.vs.getTracks().forEach(t => t.stop()); } catch (_) {}
  try { master.disconnect(e.dest); } catch (_) {} try { master.connect(actx.destination); } catch (_) {} master.gain.value = 1;
  if (!e.cancelled && e.chunks.length) { const type = (e.mime || 'video/webm').split(';')[0], ext = type.includes('mp4') ? 'mp4' : 'webm', blob = new Blob(e.chunks, { type }); if (batch) batch.bytes += blob.size; if (batch && batch.phone) { batch.files.push({ blob, name: `${e.name}.${ext}` }); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${e.name}.${ext}`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 8000); }
}

/* ---------- auto shorts ---------- */
function splitClipAt(t) {
  const sq = seq(), s = sq.find(x => t > x.start + 0.05 && t < x.start + x.dur - 0.05); if (!s) return false;
  const c = s.clip, A = Assets.get(c.asset), n = { ...c, id: iid++, trans: 'none' };
  if (A.kind === 'image') { const l = t - s.start; n.dur = c.dur - l; c.dur = l; } else { const cut = c.in + (t - s.start) * c.speed; n.in = cut; c.out = cut; }
  S.clips.splice(s.i + 1, 0, n); return true;
}
function autoShortsDialog() {
  pause(); const end = mainEnd(); if (end < 1) { toast('Add a video first'); return; }
  const mime = pickMime(), lens = [15, 30, 45, 60, 90, 180];
  modal('Auto Shorts — cut into parts', `<div class="hint">Cuts your video into equal parts by itself. Each part can be saved as its own Short.</div>
    <div class="frow"><label>Part length</label><input type=number name=len value=60 min=5 max=600 style="width:80px"><span class="hint">seconds</span></div>
    <div class="chips">${lens.map(l => `<button class="chip${l === 60 ? ' on' : ''}" data-len="${l}">${l < 60 ? l + ' s' : (l / 60) + ' min'}</button>`).join('')}</div>
    <div class="hint" id="asCount"></div><div class="sep"></div>
    <label class="chk"><input type=checkbox name=vert ${S.ratio === '9:16' ? 'checked' : 'checked'}> Make it vertical (9:16) for Shorts, Reels and TikTok</label>
    <div class="frow"><label>Picture</label><div class="seg"><button data-fr="fill" class="on">Fill screen</button><button data-fr="fit">Whole picture</button><button data-fr="keep">Keep</button></div></div>
    <div class="hint">Fill screen crops the sides so the video fills the phone. Whole picture shows everything, with blurred edges.</div>
    <label class="chk"><input type=checkbox name=label checked> Add "Part 1", "Part 2"… text at the top</label><div class="sep"></div>
    ${QUALITY_SEL}<div class="frow"><label>Name</label><input type=text name=n value="my-short" style="flex:1"></div>${formatHint(mime)}
    <div class="hint">Saving all parts plays the whole video once (about ${fmt(end)}). Keep the tab open and on screen.</div>`,
    [{ label: 'Cancel', cancel: true }, { label: 'Only cut the timeline', onClick: box => applyAutoCut(box, false) }, { label: 'Cut & save all parts', primary: true, onClick: box => applyAutoCut(box, true) }],
    box => {
      const upd = () => { const L = clamp(+box.querySelector('[name=len]').value || 60, 5, 600), n = Math.max(1, Math.ceil((end - 0.05) / L)), last = end - (n - 1) * L; box.querySelector('#asCount').innerHTML = `Your video is <b style="color:#fff">${fmt(end)}</b> → <b style="color:#fff">${n} part${n > 1 ? 's' : ''}</b>${n > 1 ? ` (the last part is ${fmt(last)})` : ''}`; box.querySelectorAll('[data-len]').forEach(c => c.classList.toggle('on', +c.dataset.len === L)); };
      box.addEventListener('click', e => { const c = e.target.closest('[data-len]'); if (c) { box.querySelector('[name=len]').value = c.dataset.len; upd(); } const f = e.target.closest('[data-fr]'); if (f) box.querySelectorAll('[data-fr]').forEach(x => x.classList.toggle('on', x === f)); });
      box.querySelector('[name=len]').addEventListener('input', upd); upd();
    });
}
function applyAutoCut(box, doExport) {
  const L = clamp(+box.querySelector('[name=len]').value || 60, 5, 600), vert = box.querySelector('[name=vert]').checked, fr = box.querySelector('[data-fr].on').dataset.fr;
  const label = box.querySelector('[name=label]').checked, q = +box.querySelector('[name=q]').value, name = cleanName(box.querySelector('[name=n]').value || 'my-short'), mime = pickMime();
  if (doExport && !canExport()) return false;
  if (vert && S.ratio !== '9:16') { S.ratio = '9:16'; setupPreview(); }
  if (fr !== 'keep') S.clips.forEach(c => { c.fit = fr; c.zoom = 1; c.ox = 0; c.oy = 0; });
  const end = mainEnd(), n = Math.max(1, Math.ceil((end - 0.05) / L));
  for (let k = 1; k < n; k++) splitClipAt(k * L);
  S.overlays = S.overlays.filter(o => !o.autoPart);
  if (label && n > 1) for (let k = 0; k < n; k++) { const o = newText(`Part ${k + 1}`); Object.assign(o, TEXT_PRESETS.classic[1], { start: k * L, end: Math.min((k + 1) * L, end), x: 0.5, y: 0.1, size: 80, autoPart: true, animIn: 'pop', animOut: 'none' }); S.overlays.push(o); }
  sel = null; commit(); afterChange();
  if (doExport) { const jobs = []; for (let k = 0; k < n; k++) jobs.push({ t0: k * L, t1: Math.min((k + 1) * L, end), name: n > 1 ? `${name}-part-${k + 1}` : name }); setTimeout(() => runExports(jobs, q, mime), 0); }
  else toast(`Cut into ${n} part${n > 1 ? 's' : ''} — you can check and change them on the timeline`, 3500);
}

/* ---------- viral clips (viral.js finds the moments and saves them) ---------- */
let viralPart = null;
function viralAsset() { const it = sel && sel.type === 'clip' ? findItem(sel) : null, vid = c => { const A = c && Assets.get(c.asset); return A && A.kind === 'video' && A.file ? A : null; }; return vid(it) || S.clips.map(vid).filter(Boolean).sort((a, b) => b.duration - a.duration)[0] || null; }
function offerViral(mode) { const A = viralAsset(); if (mode === 'viral' && A) openViral(); else $('#viralBar').classList.toggle('hidden', !A || A.duration < 25); }
function viralTimeline(A, list) { // the chosen moments on the timeline, with their title and captions as normal texts
  S.ratio = '9:16'; S.bg = 'blur'; setupPreview(); S.clips = []; S.overlays = []; S.audio = []; let t = 0;
  for (const v of list) {
    const len = v.end - v.start, k = v.clip; S.clips.push(Object.assign(newClip(A), { in: v.start, out: v.end, fit: k.pic === 'fill' ? 'fill' : 'fit', zoom: k.pic === 'sharp' ? Math.max(1, A.w / A.h) : 1, ox: v.midX || 0, oy: v.midY - .5 }));
    if (k.title) { const lines = ['']; for (const w of k.title.split(' ')) { if (lines[lines.length - 1] && (lines[lines.length - 1] + ' ' + w).length > 22) lines.push(w); else lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + w; } S.overlays.push(Object.assign(newText(lines.join('\n')), { start: t, end: t + (v.full ? Math.min(4.6, len) : len), y: v.titleY, size: 62, font: isRTL(k.title) ? 'Cairo' : 'TikTok Sans', bold: true, stroke: v.full ? 10 : 5, shadow: true, animIn: 'none', animOut: 'none' })); }
    for (const q of k.caps) { const x = q.words.map(w => w.w).join(' '), calm = k.style === 'plain' || k.style === 'clean'; S.overlays.push(Object.assign(newText(q.rtl || calm ? x : x.toUpperCase()), { start: t + q.a, end: t + Math.min(q.b, len), y: v.capsY, size: calm ? 62 : k.style === 'one' ? 132 : 88, stroke: k.style === 'clean' ? 0 : calm ? 8 : 9, box: k.style === 'clean', boxOpacity: .7, font: q.rtl ? 'Cairo' : calm ? 'TikTok Sans' : 'Rubik', bold: true, shadow: !calm, animIn: calm ? 'none' : 'pop', animOut: 'none' })); }
    t += len;
  }
  sel = null; T = 0; commit(); afterChange();
}
async function openViral() {
  const A = viralAsset(); if (!A) { openFiles('viral'); return; } if (exp) return; pause(); $('#viralBar').classList.add('hidden');
  try { viralPart = viralPart || await import('./viral.js?v=12'); } catch (_) { toast('This part could not load. Check your internet and press the button again.', 4500); return; }
  viralPart.open({ toast, cleanName, Modal, autoShorts: autoShortsDialog,
    edit: (A, list) => { viralTimeline(A, list); toast('Your clip is open with its captions. Undo brings the full video back.', 4500); },
    record: (A, list) => { if (!canExport()) return; viralTimeline(A, list); const base = cleanName(A.name.replace(/\.[^.]+$/, '')).slice(0, 60); runExports(seq().map((s, i) => ({ t0: s.start, t1: s.start + s.dur, name: `${base}-viral-${list[i].n}` })), 1, pickMime()); } }, A);
}
/* ---------- a link instead of a file (link.js) ---------- */
let linkPart = null;
async function useLink(text) {
  if (exp || batch) return; if (!String(text || '').trim()) { const i = $('#linkIn'); if (i) i.focus(); toast('Paste the link of a video first', 2500); return; }
  try { linkPart = linkPart || await import('./link.js?v=8'); } catch (_) { toast('This part could not load. Check your internet and try again.', 4500); return; }
  pause(); linkPart.use({ modal, toast, importFiles, close: () => { if (Modal.open && Modal.close) Modal.close(); }, pick: () => openFiles('viral') }, text);
}
$('#linkIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); useLink(e.target.value); } });
$('#linkIn').addEventListener('paste', e => { const i = e.target; setTimeout(() => { if (/^\s*https?:\/\/\S+\s*$/i.test(i.value)) useLink(i.value); }); });
window.addEventListener('paste', e => { if (Modal.open || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return; const t = ((e.clipboardData && e.clipboardData.getData('text')) || '').trim(); if (/^https?:\/\/\S+$/i.test(t)) { e.preventDefault(); useLink(t); } });
/* ---------- actions, keys, drop ---------- */
const ACTS = {
  play: () => playing ? pause() : play(), toStart: () => seek(0), toEnd: () => seek(totalDur()),
  addMedia: () => openFiles('media'), addText, addSticker: () => emojiDialog(null), addAudio: () => openFiles('audio'), voice: toggleVoice, addSfx: sfxDialog,
  split: () => splitAt(T), del: deleteSel, dup: duplicateSel, autoShorts: autoShortsDialog, viral: openViral, viralLater: () => $('#viralBar').classList.add('hidden'), link: () => useLink($('#linkIn').value),
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.closest('#insp') && !ACTS[b.dataset.act]) return; const f = ACTS[b.dataset.act]; if (f && !(b.closest('#insp') && ['rot90', 'flip', 'resetPos', 'changeEmoji'].includes(b.dataset.act))) f(); });
$('#exportBtn').addEventListener('click', exportDialog); $('#undoBtn').addEventListener('click', undo); $('#redoBtn').addEventListener('click', redo); $('#helpBtn').addEventListener('click', helpDialog);
$('#ratioSel').addEventListener('change', e => { S.ratio = e.target.value; setupPreview(); commit(); renderInspector(); });
window.addEventListener('keydown', e => {
  if (Modal.open) { if (e.key === 'Escape' && !exp) { e.preventDefault(); Modal.cancel(); } return; }
  const tag = e.target.tagName, typing = tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !['range', 'checkbox', 'color', 'button'].includes(e.target.type));
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod) { if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (k === 'y') { e.preventDefault(); redo(); } else if (k === 'd' && !typing) { e.preventDefault(); duplicateSel(); } return; }
  if (typing) { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.key === ' ') { e.preventDefault(); ACTS.play(); }
  else if (k === 's') splitAt(T);
  else if (k === 't') addText();
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSel(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); seek(T - (e.shiftKey ? 1 : 1 / 30)); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); seek(T + (e.shiftKey ? 1 : 1 / 30)); }
  else if (e.key === 'Home') seek(0); else if (e.key === 'End') seek(totalDur());
  else if (e.key === 'Escape') selectItem(null);
  else if (k === '=' || k === '+') setZoom(Z * 1.3); else if (k === '-') setZoom(Z / 1.3);
});
let dragDepth = 0;
window.addEventListener('dragenter', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) { dragDepth++; $('#dropHint').classList.remove('hidden'); } });
window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('#dropHint').classList.add('hidden'); });
window.addEventListener('dragover', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) e.preventDefault(); });
window.addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; $('#dropHint').classList.add('hidden'); if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files, 'media'); });
window.addEventListener('beforeunload', e => { if (dirty || exp) { e.preventDefault(); e.returnValue = ''; } });
new ResizeObserver(() => { fitPreviewCss(); requestDraw(); }).observe($('#stage'));
new ResizeObserver(() => { const ph = $('#playhead'), inner = $('#tlInner'); if (ph) ph.style.height = Math.max(inner.scrollHeight, $('#tlScroll').clientHeight) + 'px'; }).observe($('#timeline'));
if (document.fonts) { ['700 40px Poppins', '700 40px Cairo', '400 40px "Bebas Neue"'].forEach(f => document.fonts.load(f).then(() => requestDraw()).catch(() => {})); }

/* ---------- scenes sent over from the AI video maker (../bubblereel/) ---------- */
function readAiScenes() { return new Promise((res, rej) => { const r = indexedDB.open('bubblereel', 1); r.onupgradeneeded = () => { try { r.transaction.abort(); } catch (_) {} rej(new Error('nothing saved')); }; r.onerror = () => rej(r.error); r.onsuccess = () => { try { const q = r.result.transaction('box').objectStore('box').get('toEditor'); q.onsuccess = () => { res(q.result); r.result.close(); }; q.onerror = () => rej(q.error); } catch (e) { rej(e); } }; }); }
async function openAiScenes() {
  let d = null; try { d = await readAiScenes(); } catch (_) {} if (!d || !d.scenes || !d.scenes.length) { toast('There are no AI scenes to open yet', 3500); return; }
  toast('Opening your scenes…', 90000); if (RATIOS[d.ratio]) S.ratio = d.ratio; setupPreview(); let t = 0, lost = 0;
  for (let i = 0; i < d.scenes.length; i++) {
    const s = d.scenes[i], vid = s.kind === 'video'; let c;
    try {
      const f = new File([s.blob], `Scene ${i + 1}.${vid ? 'mp4' : 'jpg'}`, { type: s.blob.type || (vid ? 'video/mp4' : 'image/jpeg') }), A = vid ? await addVideoAsset(f) : await addImageAsset(f); c = newClip(A); c.fit = 'fill';
      if (vid) { c.muted = true; c.speed = Math.round(clamp(A.duration / s.dur, 0.5, 1.5) * 100) / 100; c.out = Math.min(A.duration, s.dur * c.speed); } else { c.dur = s.dur; c.kb = true; }
      if (S.clips.length) { c.trans = 'dissolve'; c.transDur = 0.4; } S.clips.push(c);
    } catch (_) { lost++; continue; }
    if (s.voice) { try { const V = await addAudioAsset(s.voice, `Voice ${i + 1}`, 'voice'); S.audio.push(newAudioItem(V, t + (s.lead || 0), 'voice')); } catch (_) {} }
    for (const k of s.caps || []) { const o = newText(k.text); Object.assign(o, { start: t + k.a, end: t + k.b, x: 0.5, y: d.ratio === '9:16' ? 0.715 : 0.85, size: d.ratio === '16:9' ? 84 : 92, stroke: 8, font: isRTL(k.text) ? 'Cairo' : 'Poppins', animOut: 'none' }); S.overlays.push(o); }
    t += clipDur(c);
  }
  sel = null; T = 0; commit(); afterChange(); toast(lost ? `Opened, but ${lost} scene${lost > 1 ? 's' : ''} could not be read` : 'Your scenes are ready to edit', 3500);
}

setupPreview(); setZoom(60); commit(); afterChange();
if (location.hash === '#ai-scenes') { history.replaceState(null, '', location.pathname); openAiScenes(); }
if (IN_FRAME) { const b = document.createElement('div'); b.style.cssText = 'position:fixed;left:50%;top:56px;transform:translateX(-50%);z-index:120;background:#3a2a10;border:1px solid #b7791f;color:#ffe2b0;padding:8px 14px;border-radius:10px;max-width:92vw;text-align:center;font-size:13px'; b.innerHTML = 'You are viewing this inside a preview, which can block videos. For everything to work, open this page in its own tab. <button style="margin-left:8px;padding:2px 8px">OK</button>'; b.querySelector('button').onclick = () => b.remove(); document.body.appendChild(b); }
if (navigator.maxTouchPoints > 0) import('../site/keep.js?v=1').then(k => { const n = k.notice(); if (n) $('#empty .card').prepend(n); }).catch(() => {});
window.ClipStudio = { S, Assets, seq, totalDur, importFiles, splitAt, runExports, autoShortsDialog, openViral, get T() { return T; }, seek, ACTS, renderFrame };
})();
