/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
(() => {
'use strict';
{ let k = 7; for (const c of location.hostname) k = (k * 31 + c.charCodeAt(0)) >>> 0; if (window.__blocked || k !== 1149542384 && !/^(localhost|127\.0\.0\.1)$|\.translate\.goog$/.test(location.hostname)) throw new Error('This page only works at https://mwbennawzad6-netizen.github.io/pixelstudio/'); }
const $ = s => document.querySelector(s);
const view = $('#view'), vctx = view.getContext('2d');
const comp = document.createElement('canvas'), cctx = comp.getContext('2d');
let dpr = window.devicePixelRatio || 1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BLENDS = [['source-over','Normal'],['multiply','Multiply'],['screen','Screen'],['overlay','Overlay'],['darken','Darken'],['lighten','Lighten'],['color-dodge','Color Dodge'],['color-burn','Color Burn'],['hard-light','Hard Light'],['soft-light','Soft Light'],['difference','Difference'],['exclusion','Exclusion'],['hue','Hue'],['saturation','Saturation'],['color','Color'],['luminosity','Luminosity']];
const FONTS = ['Poppins','Cairo','Noto Naskh Arabic','Bebas Neue','Lobster','Pacifico','Arial','Georgia','Times New Roman','Courier New','Verdana','Impact','Trebuchet MS','Comic Sans MS','Tahoma'];

const App = {
  docW: 1080, docH: 1080, layers: [], activeId: null, sel: null,
  zoom: 1, panX: 0, panY: 0, tool: 'move',
  fg: '#000000', bg: '#ffffff', autoSelect: true, lockRatio: true,
  brush: { size: 30, hardness: 0.8, opacity: 1 },
  eraser: { size: 50, hardness: 0.8, opacity: 1 },
  fill: { tol: 32, contiguous: true },
  wand: { tol: 40, contiguous: true },
  shape: { fill: true, stroke: 0, strokeColor: '#000000', radius: 0, lineWidth: 10 },
  textDefaults: { font: 'Poppins', size: 120, color: '#000000', bold: true, italic: false, align: 'center', stroke: 0, strokeColor: '#ffffff', lineHeight: 1.2, shadow: false },
  docName: 'Untitled', dirty: false, clip: null,
};
let uid = 1;
const hist = []; let hi = -1;
const Crop = { rect: null };
const Modal = { open: false, cancel: () => {} };
let ShapeDrag = null, drag = null, spaceDown = false, cursorDoc = null, pinch = null;
const ptrs = new Map();

/* ---------- helpers ---------- */
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function cloneCanvas(src) { const c = mkCanvas(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c; }
function setT(ctx, m) { ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f); }
function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''); }
function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms); }
function pt(x, y) { return new DOMPoint(x, y); }
function roundRectPath(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

/* ---------- layers ---------- */
function newLayer(opts = {}) {
  const id = uid++;
  return Object.assign({ id, name: 'Layer ' + id, type: 'raster', canvas: null, x: 0, y: 0, sx: 1, sy: 1, rot: 0, opacity: 1, blend: 'source-over', visible: true, isBg: false, t: null, preview: null }, opts, { canvas: opts.canvas || mkCanvas(App.docW, App.docH) });
}
function activeLayer() { return App.layers.find(l => l.id === App.activeId) || null; }
function layerMatrix(L) { const w = L.canvas.width, h = L.canvas.height; return new DOMMatrix().translate(L.x + w * L.sx / 2, L.y + h * L.sy / 2).rotate(L.rot * 180 / Math.PI).scale(L.sx, L.sy).translate(-w / 2, -h / 2); }
function viewMatrix() { return new DOMMatrix().translate(App.panX, App.panY).scale(App.zoom); }
function toLocal(L, d) { const q = layerMatrix(L).inverse().transformPoint(pt(d.x, d.y)); return { x: q.x, y: q.y }; }
function pointInLayer(L, d) { const q = toLocal(L, d); return q.x >= 0 && q.y >= 0 && q.x < L.canvas.width && q.y < L.canvas.height; }
function alphaAt(L, d) { const q = toLocal(L, d); const x = Math.floor(q.x), y = Math.floor(q.y); if (x < 0 || y < 0 || x >= L.canvas.width || y >= L.canvas.height) return 0; return L.canvas.getContext('2d').getImageData(x, y, 1, 1).data[3]; }
function pickLayer(d) { for (let i = App.layers.length - 1; i >= 0; i--) { const L = App.layers[i]; if (!L.visible || L.isBg) continue; if (L.type === 'text' ? pointInLayer(L, d) : alphaAt(L, d) > 8) return L; } return null; }
function insertLayerAbove(L) { const a = activeLayer(); const i = a ? App.layers.indexOf(a) + 1 : App.layers.length; App.layers.splice(i, 0, L); App.activeId = L.id; }
function setActive(id) { App.activeId = id; renderLayers(); renderProps(); requestRender(false); }
function editPixels(L) { L.canvas = cloneCanvas(L.canvas); return L.canvas.getContext('2d'); }
function rasterize(L) { if (L.type === 'text') { L.type = 'raster'; L.t = null; } }
function requireRaster() { const L = activeLayer(); if (!L) { toast('Select a layer first'); return null; } if (L.type === 'text') { rasterize(L); toast('Text layer was rasterized'); } return L; }
function centerOf(L) { return { x: L.x + L.canvas.width * L.sx / 2, y: L.y + L.canvas.height * L.sy / 2 }; }
function keepCenter(L, fn) { const c = centerOf(L); fn(); L.x = c.x - L.canvas.width * L.sx / 2; L.y = c.y - L.canvas.height * L.sy / 2; }

/* ---------- text ---------- */
function fontStr(t) { return `${t.italic ? 'italic ' : ''}${t.bold ? '700' : '400'} ${t.size}px "${t.font}"`; }
function renderText(L) {
  const t = L.t; const m = mkCanvas(1, 1).getContext('2d'); m.font = fontStr(t);
  const lines = (t.text || ' ').split('\n'); const lh = t.size * t.lineHeight;
  let maxW = 1; lines.forEach(s => { maxW = Math.max(maxW, m.measureText(s || ' ').width); });
  const pad = Math.ceil(t.stroke + t.size * 0.25 + (t.shadow ? t.size * 0.12 : 0));
  const W = Math.ceil(maxW + pad * 2), H = Math.ceil(lh * lines.length + pad * 2);
  const c = mkCanvas(W, H), x = c.getContext('2d');
  x.font = fontStr(t); x.textBaseline = 'middle'; x.lineJoin = 'round'; x.miterLimit = 2; x.textAlign = t.align;
  lines.forEach((s, i) => {
    const strong = s.match(/[A-Za-z\u00C0-\u024F\u0370-\u04FF]|[\u0590-\u08FF\uFB1D-\uFEFC]/);
    x.direction = strong && /[\u0590-\u08FF\uFB1D-\uFEFC]/.test(strong[0]) ? 'rtl' : 'ltr';
    const tx = t.align === 'left' ? pad : t.align === 'right' ? W - pad : W / 2;
    const ty = pad + lh * i + lh / 2;
    if (t.shadow) { x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = t.size * 0.08; x.shadowOffsetX = t.size * 0.03; x.shadowOffsetY = t.size * 0.05; x.fillStyle = t.color; if (t.stroke > 0) { x.strokeStyle = t.strokeColor; x.lineWidth = t.stroke * 2; x.strokeText(s, tx, ty); } x.fillText(s, tx, ty); x.restore(); }
    if (t.stroke > 0) { x.strokeStyle = t.strokeColor; x.lineWidth = t.stroke * 2; x.strokeText(s, tx, ty); }
    x.fillStyle = t.color; x.fillText(s, tx, ty);
  });
  L.canvas = c;
}
function retext(L) { keepCenter(L, () => renderText(L)); }
function ensureFont(L) {
  if (!document.fonts || L.type !== 'text') return; const f = fontStr(L.t);
  if (!document.fonts.check(f, L.t.text)) document.fonts.load(f, L.t.text).then(() => { if (L.type === 'text') { retext(L); requestRender(); renderLayers(); updatePropFields(L); } }).catch(() => {});
}
function makeTextLayer(text, cx, cy) {
  const L = newLayer({ type: 'text', name: text.slice(0, 24), canvas: mkCanvas(1, 1), t: Object.assign({}, App.textDefaults, { text, color: App.fg }) });
  renderText(L); L.x = cx - L.canvas.width / 2; L.y = cy - L.canvas.height / 2; ensureFont(L); return L;
}

/* ---------- history ---------- */
function snapshot() { return { docW: App.docW, docH: App.docH, activeId: App.activeId, layers: App.layers.map(L => ({ ...L, t: L.t ? { ...L.t } : null, preview: null })) }; }
function restore(s) {
  App.docW = s.docW; App.docH = s.docH;
  App.layers = s.layers.map(L => { const n = { ...L, t: L.t ? { ...L.t } : null }; if (n.type === 'text') renderText(n); return n; });
  App.activeId = App.layers.some(l => l.id === s.activeId) ? s.activeId : (App.layers[App.layers.length - 1] || {}).id;
  App.sel = null; Crop.rect = null; refreshUI(); requestRender();
}
function saveState(label, opts = {}) {
  hist.splice(hi + 1); hist.push({ label, s: snapshot() }); if (hist.length > 60) hist.shift(); hi = hist.length - 1;
  if (!opts.initial) App.dirty = true; refreshUI(opts); requestRender();
}
function resetHistory(label) { hist.length = 0; hi = -1; saveState(label, { initial: true }); App.dirty = false; }
function undo() { if (hi > 0) { hi--; restore(hist[hi].s); toast('Undo: ' + hist[hi + 1].label, 1200); } }
function redo() { if (hi < hist.length - 1) { hi++; restore(hist[hi].s); toast('Redo: ' + hist[hi].label, 1200); } }
let saveTimer = null;
function scheduleSave(label) { clearTimeout(saveTimer); saveTimer = setTimeout(() => saveState(label), 500); }

/* ---------- rendering ---------- */
let needRender = false, compDirty = true, antsOffset = 0, checker = null;
function requestRender(full = true) { if (full) compDirty = true; if (!needRender) { needRender = true; requestAnimationFrame(render); } }
function resizeView() {
  const r = view.parentElement.getBoundingClientRect(); dpr = window.devicePixelRatio || 1;
  view.width = Math.max(1, Math.round(r.width * dpr)); view.height = Math.max(1, Math.round(r.height * dpr));
  view.style.width = r.width + 'px'; view.style.height = r.height + 'px';
  comp.width = view.width; comp.height = view.height; requestRender();
}
function getChecker() { if (checker) return checker; const c = mkCanvas(16, 16), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#d4d4d8'; x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); checker = vctx.createPattern(c, 'repeat'); return checker; }
const Stroke = {
  active: false,
  begin(L, d, erase, shift) {
    const o = erase ? App.eraser : App.brush; this.layer = L; this.erase = erase; this.opacity = o.opacity;
    const w = L.canvas.width, h = L.canvas.height;
    this.canvas = mkCanvas(w, h); this.sctx = this.canvas.getContext('2d');
    this.tmp = mkCanvas(w, h); this.tctx = this.tmp.getContext('2d');
    this.inv = layerMatrix(L).inverse();
    const sc = Math.sqrt(Math.abs(L.sx * L.sy)) || 1; this.r = Math.max(0.5, o.size / 2 / sc);
    this.tip = makeTip(this.r, o.hardness, erase ? '#000000' : App.fg);
    this.spacing = Math.max(0.5, this.r * (o.hardness >= 0.98 ? 0.12 : 0.22));
    this.last = null; this.carry = 0; this.active = true; this.dirty = true;
    if (shift && this.lastEnd && this.lastLayerId === L.id) this.addLocal(this.toLocal(this.lastEnd));
    this.add(d);
  },
  toLocal(d) { const q = this.inv.transformPoint(pt(d.x, d.y)); return { x: q.x, y: q.y }; },
  add(d) { this.addLocal(this.toLocal(d)); this.lastDoc = d; },
  addLocal(q) {
    if (!this.last) { this.stamp(q.x, q.y); this.last = q; this.carry = 0; }
    else {
      const dx = q.x - this.last.x, dy = q.y - this.last.y, dist = Math.hypot(dx, dy);
      let t = this.spacing - this.carry;
      while (t <= dist) { this.stamp(this.last.x + dx * t / dist, this.last.y + dy * t / dist); t += this.spacing; }
      this.carry = dist - (t - this.spacing); this.last = q;
    }
    this.dirty = true; requestRender();
  },
  stamp(x, y) { const t = this.tip; this.sctx.drawImage(t, x - t.width / 2, y - t.height / 2); },
  composite() {
    if (this.dirty) {
      const c = this.tctx; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, this.tmp.width, this.tmp.height);
      c.drawImage(this.layer.canvas, 0, 0); c.globalAlpha = this.opacity; c.globalCompositeOperation = this.erase ? 'destination-out' : 'source-over';
      c.drawImage(this.canvas, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; this.dirty = false;
    }
    return this.tmp;
  },
  end() { this.dirty = true; this.layer.canvas = this.composite(); this.active = false; this.lastEnd = this.lastDoc; this.lastLayerId = this.layer.id; this.canvas = null; saveState(this.erase ? 'Eraser' : 'Brush'); },
  abort() { this.active = false; this.canvas = null; requestRender(); }
};
function makeTip(r, hard, color) {
  const s = Math.ceil(r * 2) + 2, c = mkCanvas(s, s), x = c.getContext('2d'), [R, G, B] = hexToRgb(color), cx = s / 2;
  if (hard >= 0.98 || r < 2) { x.fillStyle = color; x.beginPath(); x.arc(cx, cx, r, 0, Math.PI * 2); x.fill(); }
  else { const g = x.createRadialGradient(cx, cx, 0, cx, cx, r); g.addColorStop(0, `rgba(${R},${G},${B},1)`); g.addColorStop(Math.max(0.01, hard), `rgba(${R},${G},${B},1)`); g.addColorStop(1, `rgba(${R},${G},${B},0)`); x.fillStyle = g; x.fillRect(0, 0, s, s); }
  return c;
}
function layerSource(L) { if (L.preview) return L.preview; if (Stroke.active && Stroke.layer === L) return Stroke.composite(); return L.canvas; }
function drawLayerTo(ctx, L, base) {
  if (!L.visible) return;
  setT(ctx, base.multiply(layerMatrix(L)));
  ctx.globalAlpha = L.opacity; ctx.globalCompositeOperation = L.blend;
  ctx.drawImage(layerSource(L), 0, 0, L.canvas.width, L.canvas.height);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function render() {
  needRender = false;
  const W = view.width, H = view.height;
  const V = new DOMMatrix().scale(dpr).multiply(viewMatrix());
  const x0 = App.panX * dpr, y0 = App.panY * dpr, dw = App.docW * App.zoom * dpr, dh = App.docH * App.zoom * dpr;
  if (compDirty) {
    cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.clearRect(0, 0, W, H);
    cctx.save(); cctx.beginPath(); cctx.rect(x0, y0, dw, dh); cctx.clip();
    cctx.imageSmoothingEnabled = App.zoom < 2; cctx.imageSmoothingQuality = 'high';
    for (const L of App.layers) drawLayerTo(cctx, L, V);
    cctx.restore(); compDirty = false;
  }
  vctx.setTransform(1, 0, 0, 1, 0, 0); vctx.clearRect(0, 0, W, H);
  vctx.fillStyle = 'rgba(0,0,0,.45)'; vctx.fillRect(x0 + 3 * dpr, y0 + 3 * dpr, dw, dh);
  vctx.fillStyle = getChecker(); vctx.fillRect(x0, y0, dw, dh);
  vctx.drawImage(comp, 0, 0);
  drawOverlays(V);
}
function screenRect(V, r) { const a = V.transformPoint(pt(r.x, r.y)), b = V.transformPoint(pt(r.x + r.w, r.y + r.h)); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; }
function layerCorners(L, M) { const m = M.multiply(layerMatrix(L)), w = L.canvas.width, h = L.canvas.height; return [[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => { const q = m.transformPoint(pt(x, y)); return { x: q.x, y: q.y }; }); }
function rotHandle(c, dist) { const mx = (c[0].x + c[1].x) / 2, my = (c[0].y + c[1].y) / 2, cx = (c[0].x + c[2].x) / 2, cy = (c[0].y + c[2].y) / 2; const dx = mx - cx, dy = my - cy, len = Math.hypot(dx, dy) || 1; return { x: mx + dx / len * dist, y: my + dy / len * dist, mx, my }; }
function drawOverlays(V) {
  const c = vctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.lineWidth = dpr;
  const L = activeLayer();
  if (L && App.tool === 'move' && L.visible && !L.isBg) {
    const k = layerCorners(L, V);
    c.strokeStyle = '#5b8cff'; c.lineWidth = 1.5 * dpr; c.beginPath(); k.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.stroke();
    const rh = rotHandle(k, 26 * dpr); c.beginPath(); c.moveTo(rh.mx, rh.my); c.lineTo(rh.x, rh.y); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(rh.x, rh.y, 5 * dpr, 0, Math.PI * 2); c.fill(); c.stroke();
    const hs = 5 * dpr; k.forEach(p => { c.fillStyle = '#fff'; c.fillRect(p.x - hs, p.y - hs, hs * 2, hs * 2); c.strokeRect(p.x - hs, p.y - hs, hs * 2, hs * 2); });
  }
  if (App.sel) { const r = screenRect(V, App.sel); c.lineWidth = dpr; c.setLineDash([]); c.strokeStyle = '#fff'; c.strokeRect(r.x + .5, r.y + .5, r.w, r.h); c.setLineDash([5 * dpr, 4 * dpr]); c.lineDashOffset = -antsOffset * dpr; c.strokeStyle = '#000'; c.strokeRect(r.x + .5, r.y + .5, r.w, r.h); c.setLineDash([]); }
  if (Crop.rect) {
    const d = screenRect(V, { x: 0, y: 0, w: App.docW, h: App.docH }), r = screenRect(V, Crop.rect);
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.rect(d.x, d.y, d.w, d.h); c.rect(r.x, r.y, r.w, r.h); c.fill('evenodd');
    c.strokeStyle = '#fff'; c.lineWidth = 1.5 * dpr; c.strokeRect(r.x, r.y, r.w, r.h);
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = dpr; c.beginPath();
    for (let i = 1; i < 3; i++) { c.moveTo(r.x + r.w * i / 3, r.y); c.lineTo(r.x + r.w * i / 3, r.y + r.h); c.moveTo(r.x, r.y + r.h * i / 3); c.lineTo(r.x + r.w, r.y + r.h * i / 3); }
    c.stroke();
  }
  if (ShapeDrag) { setT(c, V); c.globalAlpha = 0.85; drawShape(c, ShapeDrag, 0, 0); c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0); }
  if (cursorDoc && (App.tool === 'brush' || App.tool === 'eraser') && !drag?.pan) {
    const o = App.tool === 'brush' ? App.brush : App.eraser; const p = V.transformPoint(pt(cursorDoc.x, cursorDoc.y)); const r = Math.max(1.5 * dpr, o.size / 2 * App.zoom * dpr);
    c.lineWidth = dpr; c.strokeStyle = 'rgba(0,0,0,.7)'; c.beginPath(); c.arc(p.x, p.y, r + dpr, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.stroke();
  }
  c.restore();
}
setInterval(() => { if (App.sel) { antsOffset = (antsOffset + 1) % 18; requestRender(false); } }, 110);

/* ---------- view ---------- */
function fitView() { const r = view.parentElement.getBoundingClientRect(); const pad = 48; App.zoom = Math.max(0.01, Math.min((r.width - pad) / App.docW, (r.height - pad) / App.docH)); App.panX = (r.width - App.docW * App.zoom) / 2; App.panY = (r.height - App.docH * App.zoom) / 2; requestRender(); updateStatus(); }
function zoomAt(f, cx, cy) { const z = clamp(App.zoom * f, 0.02, 32), k = z / App.zoom; App.panX = cx - (cx - App.panX) * k; App.panY = cy - (cy - App.panY) * k; App.zoom = z; requestRender(); updateStatus(); }
function zoomCenter(f) { const r = view.parentElement.getBoundingClientRect(); zoomAt(f, r.width / 2, r.height / 2); }
function actualPixels() { const r = view.parentElement.getBoundingClientRect(); zoomAt(1 / App.zoom, r.width / 2, r.height / 2); }
function updateStatus(pos) {
  $('#stZoom').textContent = Math.round(App.zoom * 100) + '%';
  $('#stSize').textContent = `${App.docW} × ${App.docH} px`;
  if (pos) $('#stPos').textContent = `X ${Math.round(pos.x)}  Y ${Math.round(pos.y)}`;
}

/* ---------- pointer input ---------- */
function evtPos(e) { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function toDoc(p) { const q = viewMatrix().inverse().transformPoint(pt(p.x, p.y)); return { x: q.x, y: q.y }; }
function cancelDrag() { if (Stroke.active) Stroke.abort(); ShapeDrag = null; drag = null; requestRender(); }
view.addEventListener('pointerdown', e => {
  if (Modal.open) return; closeMenu();
  const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) ae.blur();
  try { view.setPointerCapture(e.pointerId); } catch (_) {}
  ptrs.set(e.pointerId, evtPos(e));
  if (ptrs.size === 2) { cancelDrag(); const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, zoom: App.zoom, panX: App.panX, panY: App.panY }; return; }
  if (ptrs.size > 2) return;
  const p = evtPos(e), d = toDoc(p);
  if (e.button === 1 || spaceDown || App.tool === 'hand') { drag = { pan: true, sx: p.x, sy: p.y, px: App.panX, py: App.panY }; view.style.cursor = 'grabbing'; e.preventDefault(); return; }
  if (e.button !== 0) return;
  Tools[App.tool].down(d, p, e);
});
view.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, evtPos(e));
  if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; const dd = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; const z = clamp(pinch.zoom * dd / pinch.d, 0.02, 32), k = z / pinch.zoom; App.zoom = z; App.panX = cx - (pinch.cx - pinch.panX) * k; App.panY = cy - (pinch.cy - pinch.panY) * k; requestRender(); updateStatus(); return; }
  const p = evtPos(e), d = toDoc(p); cursorDoc = d; updateStatus(d);
  if (drag && drag.pan) { App.panX = drag.px + p.x - drag.sx; App.panY = drag.py + p.y - drag.sy; requestRender(); return; }
  if (drag) { const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if ((App.tool === 'brush' || App.tool === 'eraser') && evs.length > 1) { evs.forEach(ev => Tools[App.tool].move(toDoc(evtPos(ev)), evtPos(ev), ev)); } else Tools[App.tool].move?.(d, p, e); return; }
  hoverCursor(p);
  if (App.tool === 'brush' || App.tool === 'eraser') requestRender(false);
});
function endPointer(e) {
  ptrs.delete(e.pointerId);
  if (pinch) { if (ptrs.size < 2) pinch = null; return; }
  if (drag && drag.pan) { drag = null; updateCursor(); return; }
  if (drag) { const p = evtPos(e); Tools[App.tool].up?.(toDoc(p), p, e); drag = null; }
}
view.addEventListener('pointerup', endPointer);
view.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (drag && !drag.pan) cancelDrag(); drag = null; });
view.addEventListener('pointerleave', () => { cursorDoc = null; requestRender(false); });
view.addEventListener('wheel', e => { e.preventDefault(); const p = evtPos(e); if (e.ctrlKey || e.metaKey || !e.shiftKey) zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), p.x, p.y); else { App.panX -= e.deltaY; requestRender(); } }, { passive: false });
view.addEventListener('contextmenu', e => e.preventDefault());

function hitHandle(L, p) {
  if (!L || !L.visible || L.isBg) return null;
  const k = layerCorners(L, viewMatrix()), rh = rotHandle(k, 26);
  if (Math.hypot(p.x - rh.x, p.y - rh.y) < 11) return { kind: 'rot' };
  for (let i = 0; i < 4; i++) if (Math.hypot(p.x - k[i].x, p.y - k[i].y) < 11) return { kind: 'scale', corner: i };
  return null;
}
function hoverCursor(p) {
  if (spaceDown) return;
  if (App.tool === 'move') { const h = hitHandle(activeLayer(), p); view.style.cursor = h ? (h.kind === 'rot' ? 'grab' : (h.corner % 2 ? 'nesw-resize' : 'nwse-resize')) : 'move'; }
}
function updateCursor() { const m = { move: 'move', select: 'crosshair', crop: 'crosshair', brush: 'crosshair', eraser: 'crosshair', fill: 'cell', wand: 'cell', picker: 'crosshair', text: 'text', rect: 'crosshair', ellipse: 'crosshair', line: 'crosshair', hand: 'grab' }; view.style.cursor = spaceDown ? 'grab' : (m[App.tool] || 'default'); }

/* ---------- tools ---------- */
function normRect(a, b, clampDoc) {
  let x = Math.round(Math.min(a.x, b.x)), y = Math.round(Math.min(a.y, b.y)), x2 = Math.round(Math.max(a.x, b.x)), y2 = Math.round(Math.max(a.y, b.y));
  if (clampDoc) { x = clamp(x, 0, App.docW); y = clamp(y, 0, App.docH); x2 = clamp(x2, 0, App.docW); y2 = clamp(y2, 0, App.docH); }
  return { x, y, w: x2 - x, h: y2 - y };
}
function shapeTool(kind) {
  return {
    down(d) { ShapeDrag = { kind, a: d, b: d }; drag = { tool: true }; },
    move(d, p, e) {
      if (!ShapeDrag) return; let b = { ...d };
      if (e.shiftKey) { const dx = d.x - ShapeDrag.a.x, dy = d.y - ShapeDrag.a.y;
        if (kind === 'line') { const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(dx, dy); b = { x: ShapeDrag.a.x + Math.cos(ang) * len, y: ShapeDrag.a.y + Math.sin(ang) * len }; }
        else { const m = Math.max(Math.abs(dx), Math.abs(dy)); b = { x: ShapeDrag.a.x + Math.sign(dx || 1) * m, y: ShapeDrag.a.y + Math.sign(dy || 1) * m }; } }
      ShapeDrag.b = b; requestRender(false);
    },
    up() { if (!ShapeDrag) return; const s = ShapeDrag; ShapeDrag = null; commitShape(s); requestRender(false); }
  };
}
function drawShape(ctx, s, ox, oy) {
  const o = App.shape, a = { x: s.a.x - ox, y: s.a.y - oy }, b = { x: s.b.x - ox, y: s.b.y - oy };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (s.kind === 'line') { ctx.strokeStyle = App.fg; ctx.lineWidth = Math.max(1, o.lineWidth); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); return; }
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
  ctx.beginPath(); if (s.kind === 'rect') roundRectPath(ctx, x, y, w, h, o.radius); else ctx.ellipse(x + w / 2, y + h / 2, Math.max(0.1, w / 2), Math.max(0.1, h / 2), 0, 0, Math.PI * 2);
  if (o.fill) { ctx.fillStyle = App.fg; ctx.fill(); }
  if (o.stroke > 0) { ctx.strokeStyle = o.strokeColor; ctx.lineWidth = o.stroke; ctx.stroke(); }
}
function commitShape(s) {
  const dx = Math.abs(s.b.x - s.a.x), dy = Math.abs(s.b.y - s.a.y);
  if (s.kind === 'line' ? Math.hypot(dx, dy) < 2 : (dx < 2 || dy < 2)) return;
  if (s.kind !== 'line' && !App.shape.fill && !(App.shape.stroke > 0)) { toast('Turn on Fill or set a Stroke width'); return; }
  const sw = s.kind === 'line' ? App.shape.lineWidth : App.shape.stroke, pad = Math.ceil(sw / 2 + 2);
  const x0 = Math.floor(Math.min(s.a.x, s.b.x) - pad), y0 = Math.floor(Math.min(s.a.y, s.b.y) - pad);
  const c = mkCanvas(dx + pad * 2 + 1, dy + pad * 2 + 1); drawShape(c.getContext('2d'), s, x0, y0);
  const L = newLayer({ name: { rect: 'Rectangle', ellipse: 'Ellipse', line: 'Line' }[s.kind], canvas: c, x: x0, y: y0 });
  insertLayerAbove(L); saveState('Add ' + L.name.toLowerCase());
}
function floodFill(img, x, y, tol, contiguous, rgb) {
  const w = img.width, h = img.height, d = img.data, i0 = (y * w + x) * 4;
  const sr = d[i0], sg = d[i0 + 1], sb = d[i0 + 2], sa = d[i0 + 3];
  const match = i => (sa === 0 && d[i + 3] === 0) || (Math.abs(d[i] - sr) <= tol && Math.abs(d[i + 1] - sg) <= tol && Math.abs(d[i + 2] - sb) <= tol && Math.abs(d[i + 3] - sa) <= tol);
  const apply = rgb ? (i => { d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255; }) : (i => { d[i + 3] = 0; });
  if (!contiguous) { const marks = []; for (let i = 0; i < d.length; i += 4) if (match(i)) marks.push(i); marks.forEach(apply); return; }
  const vis = new Uint8Array(w * h), stack = [x, y];
  while (stack.length) {
    const py = stack.pop(), px = stack.pop(); if (vis[py * w + px] || !match((py * w + px) * 4)) continue;
    let xl = px; while (xl > 0 && !vis[py * w + xl - 1] && match((py * w + xl - 1) * 4)) xl--;
    let xr = px; while (xr < w - 1 && !vis[py * w + xr + 1] && match((py * w + xr + 1) * 4)) xr++;
    for (let i = xl; i <= xr; i++) { vis[py * w + i] = 1; }
    for (const ny of [py - 1, py + 1]) {
      if (ny < 0 || ny >= h) continue; let inRun = false;
      for (let i = xl; i <= xr; i++) { const ok = !vis[ny * w + i] && match((ny * w + i) * 4); if (ok && !inRun) { stack.push(i, ny); inRun = true; } else if (!ok) inRun = false; }
    }
    for (let i = xl; i <= xr; i++) apply((py * w + i) * 4);
  }
}
function sampleColor(d) {
  const c = mkCanvas(1, 1), x = c.getContext('2d'), base = new DOMMatrix().translate(-Math.floor(d.x), -Math.floor(d.y));
  for (const L of App.layers) drawLayerTo(x, L, base);
  const p = x.getImageData(0, 0, 1, 1).data; return p[3] === 0 ? null : rgbToHex(p[0], p[1], p[2]);
}
function pickColor(d) { const c = sampleColor(d); if (c) setFg(c); }
function pixelTool(erase) {
  return {
    down(d) {
      const L = requireRaster(); if (!L) return; const q = toLocal(L, d), x = Math.floor(q.x), y = Math.floor(q.y);
      if (x < 0 || y < 0 || x >= L.canvas.width || y >= L.canvas.height) { toast('Click inside the selected layer'); return; }
      const o = erase ? App.wand : App.fill, ctx = editPixels(L), img = ctx.getImageData(0, 0, L.canvas.width, L.canvas.height);
      floodFill(img, x, y, o.tol, o.contiguous, erase ? null : hexToRgb(App.fg)); ctx.putImageData(img, 0, 0);
      saveState(erase ? 'Magic eraser' : 'Paint bucket');
    }
  };
}
const Tools = {
  move: {
    down(d, p, e) {
      let L = activeLayer(); const h = hitHandle(L, p);
      if (h && h.kind === 'scale') {
        const w = L.canvas.width, hh = L.canvas.height, cs = [[0, 0], [w, 0], [w, hh], [0, hh]];
        const a = cs[(h.corner + 2) % 4], cc = cs[h.corner];
        const ad = layerMatrix(L).transformPoint(pt(a[0], a[1]));
        drag = { type: 'scale', L, s0: { sx: L.sx, sy: L.sy }, al: { x: a[0], y: a[1] }, ad: { x: ad.x, y: ad.y }, sgn: { x: Math.sign(cc[0] - a[0]), y: Math.sign(cc[1] - a[1]) } };
        return;
      }
      if (h && h.kind === 'rot') { const c = centerOf(L); drag = { type: 'rot', L, c, a0: Math.atan2(d.y - c.y, d.x - c.x), r0: L.rot }; return; }
      let target = App.autoSelect ? pickLayer(d) : null;
      if (!target && L && !L.isBg) target = L;
      if (!target) return;
      if (target.id !== App.activeId) setActive(target.id);
      drag = { type: 'move', L: target, sx: d.x, sy: d.y, x0: target.x, y0: target.y, moved: false };
    },
    move(d, p, e) {
      if (!drag || !drag.L) return; const L = drag.L;
      if (drag.type === 'move') { L.x = drag.x0 + d.x - drag.sx; L.y = drag.y0 + d.y - drag.sy; drag.moved = true; }
      else if (drag.type === 'scale') {
        const w = L.canvas.width, h = L.canvas.height, vx = d.x - drag.ad.x, vy = d.y - drag.ad.y;
        const cs = Math.cos(L.rot), sn = Math.sin(L.rot), lx = vx * cs + vy * sn, ly = -vx * sn + vy * cs;
        let nsx = Math.max(1e-3, lx * drag.sgn.x / w), nsy = Math.max(1e-3, ly * drag.sgn.y / h);
        if (!e.shiftKey) { const k = Math.max(nsx / drag.s0.sx, nsy / drag.s0.sy); nsx = drag.s0.sx * k; nsy = drag.s0.sy * k; }
        L.sx = nsx; L.sy = nsy; L.x = 0; L.y = 0; const a = layerMatrix(L).transformPoint(pt(drag.al.x, drag.al.y)); L.x = drag.ad.x - a.x; L.y = drag.ad.y - a.y; drag.moved = true;
      } else if (drag.type === 'rot') {
        let r = drag.r0 + Math.atan2(d.y - drag.c.y, d.x - drag.c.x) - drag.a0;
        if (e.shiftKey) r = Math.round(r / (Math.PI / 12)) * (Math.PI / 12);
        L.rot = r; drag.moved = true;
      }
      updatePropFields(L); requestRender();
    },
    up() { if (drag && drag.moved) saveState({ move: 'Move', scale: 'Scale', rot: 'Rotate' }[drag.type]); }
  },
  select: {
    down(d) { drag = { tool: true, a: d }; App.sel = null; requestRender(false); },
    move(d) { App.sel = normRect(drag.a, d, true); requestRender(false); },
    up() { if (App.sel && (App.sel.w < 2 || App.sel.h < 2)) App.sel = null; requestRender(false); }
  },
  crop: {
    down(d) { drag = { tool: true, a: d }; Crop.rect = null; requestRender(false); },
    move(d) { Crop.rect = normRect(drag.a, d, true); requestRender(false); },
    up() { if (Crop.rect && (Crop.rect.w < 2 || Crop.rect.h < 2)) Crop.rect = null; requestRender(false); }
  },
  brush: {
    down(d, p, e) {
      if (e.altKey) { pickColor(d); return; }
      const L = activeLayer(); if (!L) { toast('Add a layer first'); return; } if (!L.visible) { toast('This layer is hidden'); return; }
      if (L.type === 'text') { rasterize(L); toast('Text layer was rasterized'); }
      Stroke.begin(L, d, false, e.shiftKey); drag = { tool: true };
    },
    move(d) { if (Stroke.active) Stroke.add(d); },
    up() { if (Stroke.active) Stroke.end(); }
  },
  eraser: {
    down(d, p, e) {
      const L = activeLayer(); if (!L) return; if (!L.visible) { toast('This layer is hidden'); return; }
      if (L.type === 'text') { rasterize(L); toast('Text layer was rasterized'); }
      Stroke.begin(L, d, true, e.shiftKey); drag = { tool: true };
    },
    move(d) { if (Stroke.active) Stroke.add(d); },
    up() { if (Stroke.active) Stroke.end(); }
  },
  fill: pixelTool(false),
  wand: pixelTool(true),
  picker: { down(d) { pickColor(d); drag = { tool: true }; }, move(d) { pickColor(d); }, up() {} },
  text: {
    down(d) {
      const hit = [...App.layers].reverse().find(L => L.type === 'text' && L.visible && pointInLayer(L, d));
      if (hit) { setActive(hit.id); focusText(false); return; }
      const L = makeTextLayer('Your text', d.x, d.y); insertLayerAbove(L); saveState('Add text'); focusText(true);
    }
  },
  rect: shapeTool('rect'), ellipse: shapeTool('ellipse'), line: shapeTool('line'),
  hand: { down() {} }
};
function focusText(all) { setTimeout(() => { const ta = $('#props textarea'); if (ta) { ta.focus(); if (all) ta.select(); } }, 40); }

/* ---------- commands ---------- */
function newDocument(w, h, bg, name, opts = {}) {
  App.docW = w; App.docH = h; App.layers = []; App.sel = null; Crop.rect = null; App.docName = name || 'Untitled';
  if (!opts.empty) {
    if (bg && bg !== 'transparent') { const L = newLayer({ name: 'Background', isBg: true }); const x = L.canvas.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); App.layers.push(L); }
    else App.layers.push(newLayer({ name: 'Layer 1' }));
  }
  App.activeId = App.layers.length ? App.layers[App.layers.length - 1].id : null;
  fitView(); if (!opts.noSave) resetHistory('New document');
}
function placeImage(img, name, fit = true) {
  const iw = img.naturalWidth || img.width || 1000, ih = img.naturalHeight || img.height || 1000;
  const c = mkCanvas(iw, ih); c.getContext('2d').drawImage(img, 0, 0, iw, ih);
  const L = newLayer({ name: name || 'Image', canvas: c });
  const s = fit ? Math.min(1, App.docW / iw, App.docH / ih) : 1; L.sx = L.sy = s; L.x = (App.docW - iw * s) / 2; L.y = (App.docH - ih * s) / 2;
  insertLayerAbove(L); return L;
}
function loadImageFile(file) {
  return new Promise((res, rej) => { const url = URL.createObjectURL(file), img = new Image(); img.onload = () => { res({ img, name: file.name.replace(/\.[^.]+$/, '') }); setTimeout(() => URL.revokeObjectURL(url), 1000); }; img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not open ' + file.name)); }; img.src = url; });
}
function loadDataURL(src) { return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = src; }); }
let fileMode = 'place';
function openFiles(mode) { fileMode = mode; const f = $('#fileInput'); f.value = ''; f.click(); }
$('#fileInput').addEventListener('change', e => handleFiles(e.target.files, fileMode));
async function handleFiles(files, mode) {
  files = [...files]; const proj = files.find(f => /\.json$/i.test(f.name)); if (proj) return loadProject(proj);
  const imgs = [];
  for (const f of files) { if (!(f.type || '').startsWith('image/') && !/\.(png|jpe?g|webp|gif|bmp|svg|avif)$/i.test(f.name)) continue; try { imgs.push(await loadImageFile(f)); } catch (err) { toast(err.message); } }
  if (!imgs.length) { toast('No images found in that selection'); return; }
  if (mode === 'open') {
    const f0 = imgs[0].img; newDocument(f0.naturalWidth || 1000, f0.naturalHeight || 1000, null, imgs[0].name, { empty: true, noSave: true });
    imgs.forEach(({ img, name }) => placeImage(img, name)); fitView(); resetHistory('Open image');
  } else if (mode === 'sheet') {
    newDocument(2480, 3508, '#ffffff', 'A4 sheet', { noSave: true });
    imgs.forEach(({ img, name }) => placeImage(img, name));
    const n = imgs.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols);
    arrangeGrid(cols, rows, 59, 59, true); resetHistory('New A4 sheet');
    toast(`Placed ${n} image${n > 1 ? 's' : ''} on an A4 page`);
  } else { imgs.forEach(({ img, name }) => placeImage(img, name)); saveState(imgs.length > 1 ? 'Place images' : 'Place image'); }
}
function arrangeGrid(cols, rows, margin, gap, silent) {
  const items = App.layers.filter(L => L.visible && !L.isBg);
  if (!items.length) { toast('There are no layers to arrange'); return; }
  const cw = (App.docW - 2 * margin - (cols - 1) * gap) / cols, ch = (App.docH - 2 * margin - (rows - 1) * gap) / rows;
  if (cw <= 0 || ch <= 0) { toast('Margins are too big for this canvas'); return; }
  items.slice(0, cols * rows).forEach((L, i) => {
    const r = Math.floor(i / cols), c = i % cols, w = L.canvas.width, h = L.canvas.height, s = Math.min(cw / w, ch / h);
    L.rot = 0; L.sx = L.sy = s; L.x = margin + c * (cw + gap) + (cw - w * s) / 2; L.y = margin + r * (ch + gap) + (ch - h * s) / 2;
  });
  if (items.length > cols * rows) toast(`${items.length - cols * rows} layer(s) didn't fit — add more rows or columns`);
  if (!silent) saveState('Arrange in grid');
}
function composite(scale = 1, bgFill = null) {
  const c = mkCanvas(App.docW * scale, App.docH * scale), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (bgFill) { x.fillStyle = bgFill; x.fillRect(0, 0, c.width, c.height); }
  const base = new DOMMatrix().scale(scale); for (const L of App.layers) drawLayerTo(x, L, base); x.setTransform(1, 0, 0, 1, 0, 0); return c;
}
function download(blob, name) { if (/^image\//.test(blob.type) && navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches) { import('./site/keep.js?v=1').then(k => k.give([{ blob, name }])); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }
function safeName() { return (App.docName || 'image').replace(/[^\w\- ]+/g, '').trim() || 'image'; }
function exportImage(kind, quality = 0.92) {
  const c = composite(1, kind === 'jpg' ? '#ffffff' : null);
  c.toBlob(b => { if (!b) { toast('Export failed — the image may be too large'); return; } download(b, `${safeName()}.${kind === 'jpg' ? 'jpg' : 'png'}`); toast('Exported ' + kind.toUpperCase()); }, kind === 'jpg' ? 'image/jpeg' : 'image/png', quality);
}
function exportJpgDialog() {
  modal('Export JPG', `<div class="prow"><label>Quality</label><input type=range name=q min=50 max=100 value=92 style="flex:1"><output>92</output></div><div class="hint">Transparent areas become white.</div>`,
    [{ label: 'Cancel', cancel: true }, { label: 'Export', primary: true, onClick: box => exportImage('jpg', box.querySelector('[name=q]').value / 100) }],
    box => box.addEventListener('input', e => { if (e.target.name === 'q') e.target.nextElementSibling.textContent = e.target.value; }));
}
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load')); document.head.appendChild(s); }); }
async function exportPDF() {
  toast('Preparing PDF…');
  try { if (!window.jspdf) await loadScript('site/jspdf.umd.min.js?v=4.2.1'); }
  catch (_) { toast('Could not load the PDF tool — check your internet connection'); return; }
  const { jsPDF } = window.jspdf, land = App.docW > App.docH;
  const pdf = new jsPDF({ orientation: land ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pw = land ? 297 : 210, ph = land ? 210 : 297, s = Math.min(pw / App.docW, ph / App.docH), w = App.docW * s, h = App.docH * s;
  pdf.addImage(composite(1, '#ffffff').toDataURL('image/jpeg', 0.95), 'JPEG', (pw - w) / 2, (ph - h) / 2, w, h);
  pdf.save(safeName() + '.pdf'); toast('Exported PDF (A4)');
}
function saveProject() {
  const data = { app: 'PixelStudio', version: 1, name: App.docName, docW: App.docW, docH: App.docH,
    layers: App.layers.map(L => ({ name: L.name, type: L.type, x: L.x, y: L.y, sx: L.sx, sy: L.sy, rot: L.rot, opacity: L.opacity, blend: L.blend, visible: L.visible, isBg: L.isBg, t: L.t, data: L.type === 'text' ? null : L.canvas.toDataURL('image/png') })) };
  download(new Blob([JSON.stringify(data)], { type: 'application/json' }), safeName() + '.pixelstudio.json'); App.dirty = false; toast('Project saved — open it later with File → Open project');
}
/* A project file can come from anyone, so nothing in it is trusted: every value is checked, and anything unknown is dropped. */
const safeNum = (v, d, lo, hi) => { v = typeof v === 'number' ? v : NaN; return Number.isFinite(v) ? clamp(v, lo, hi) : d; };
const safeStr = (v, d, max) => typeof v === 'string' ? v.slice(0, max) : d;
const safeColor = (v, d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d;
function safeText(t) {
  const d = App.textDefaults; if (!t || typeof t !== 'object') t = {};
  return { ...d, text: safeStr(t.text, 'Text', 20000), font: FONTS.includes(t.font) ? t.font : d.font, size: safeNum(t.size, d.size, 1, 5000), color: safeColor(t.color, '#000000'), bold: !!t.bold, italic: !!t.italic, align: ['left', 'center', 'right'].includes(t.align) ? t.align : 'center', stroke: safeNum(t.stroke, 0, 0, 500), strokeColor: safeColor(t.strokeColor, '#ffffff'), lineHeight: safeNum(t.lineHeight, 1.2, 0.1, 10), shadow: !!t.shadow };
}
function safeLayer(s) {
  if (!s || typeof s !== 'object') throw new Error('bad'); const text = s.type === 'text';
  if (!text && !(typeof s.data === 'string' && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(s.data))) throw new Error('bad');
  return { name: safeStr(s.name, 'Layer', 200), type: text ? 'text' : 'raster', x: safeNum(s.x, 0, -1e6, 1e6), y: safeNum(s.y, 0, -1e6, 1e6), sx: safeNum(s.sx, 1, -1e4, 1e4) || 1, sy: safeNum(s.sy, 1, -1e4, 1e4) || 1, rot: safeNum(s.rot, 0, -1e4, 1e4), opacity: safeNum(s.opacity, 1, 0, 1), blend: BLENDS.some(b => b[0] === s.blend) ? s.blend : 'source-over', visible: s.visible !== false, isBg: !!s.isBg };
}
/* Wait for the font first (4 seconds at most): a text drawn in a stand-in font has another width and would move. */
const fontReady = t => Promise.race([document.fonts ? document.fonts.load(fontStr(t), t.text) : null, new Promise(r => setTimeout(r, 4000))]).catch(() => {});
async function loadProject(file) {
  try {
    const data = JSON.parse(await file.text()); if (!data || !Array.isArray(data.layers) || data.layers.length > 1000) throw new Error('bad');
    const docW = Math.round(safeNum(data.docW, 0, 0, 30000)), docH = Math.round(safeNum(data.docH, 0, 0, 30000)); if (!docW || !docH || docW * docH > 3e8) throw new Error('bad');
    const layers = [];
    for (const s of data.layers) {
      const p = safeLayer(s), L = newLayer({ ...p, canvas: mkCanvas(1, 1) });
      if (p.type === 'text') { L.t = safeText(s.t); await fontReady(L.t); renderText(L); L.x = p.x; L.y = p.y; ensureFont(L); }
      else { const img = await loadDataURL(s.data); const c = mkCanvas(img.naturalWidth, img.naturalHeight); c.getContext('2d').drawImage(img, 0, 0); L.canvas = c; }
      layers.push(L);
    }
    App.docW = docW; App.docH = docH; App.docName = safeStr(data.name, 'Project', 200) || 'Project';
    App.layers = layers; App.activeId = layers.length ? layers[layers.length - 1].id : null; App.sel = null; fitView(); resetHistory('Open project');
  } catch (_) { toast('That file is not a project from this photo editor'); }
}
function selectAll() { App.sel = { x: 0, y: 0, w: App.docW, h: App.docH }; requestRender(false); }
function deselect() { App.sel = null; requestRender(false); }
function deleteSel() { if (!App.sel) { toast('Make a selection first (Select tool)'); return; } const L = requireRaster(); if (!L) return; const x = editPixels(L); setT(x, layerMatrix(L).inverse()); x.clearRect(App.sel.x, App.sel.y, App.sel.w, App.sel.h); x.setTransform(1, 0, 0, 1, 0, 0); saveState('Delete'); }
function fillSel() { const L = requireRaster(); if (!L) return; const r = App.sel || { x: 0, y: 0, w: App.docW, h: App.docH }; const x = editPixels(L); setT(x, layerMatrix(L).inverse()); x.fillStyle = App.fg; x.fillRect(r.x, r.y, r.w, r.h); x.setTransform(1, 0, 0, 1, 0, 0); saveState('Fill'); }
function copyRegion(L, r) { const c = mkCanvas(r.w, r.h); drawLayerTo(c.getContext('2d'), { ...L, opacity: 1, blend: 'source-over', visible: true, preview: null }, new DOMMatrix().translate(-r.x, -r.y)); return c; }
function copySel(cut) {
  const L = activeLayer(); if (!L) return;
  if (!App.sel) { if (!cut) duplicateLayer(); return; }
  const r = App.sel, c = copyRegion(L, r);
  const N = newLayer({ name: L.name + (cut ? ' (cut)' : ' (copy)'), canvas: c, x: r.x, y: r.y, opacity: L.opacity, blend: L.blend });
  if (cut) { rasterize(L); const x = editPixels(L); setT(x, layerMatrix(L).inverse()); x.clearRect(r.x, r.y, r.w, r.h); x.setTransform(1, 0, 0, 1, 0, 0); }
  insertLayerAbove(N); App.sel = null; saveState(cut ? 'Cut to new layer' : 'Copy to new layer');
}
function copyCmd() {
  const L = activeLayer(); if (!L) return; const r = App.sel || null;
  const c = r ? copyRegion(L, r) : cloneCanvas(L.canvas); App.clip = { canvas: c, x: r ? r.x : null, y: r ? r.y : null };
  try { if (navigator.clipboard && window.ClipboardItem) c.toBlob(b => { navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).catch(() => {}); }); } catch (_) {}
  toast('Copied');
}
function pasteInternal() {
  if (!App.clip) return false; const c = cloneCanvas(App.clip.canvas);
  const L = newLayer({ name: 'Pasted', canvas: c }); if (App.clip.x != null) { L.x = App.clip.x; L.y = App.clip.y; } else { const s = Math.min(1, App.docW / c.width, App.docH / c.height); L.sx = L.sy = s; L.x = (App.docW - c.width * s) / 2; L.y = (App.docH - c.height * s) / 2; }
  insertLayerAbove(L); saveState('Paste'); return true;
}
function applyCrop(r) {
  if (!r || r.w < 1 || r.h < 1) { toast('Drag on the image to choose the area to keep'); return; }
  App.layers.forEach(L => { L.x -= r.x; L.y -= r.y; }); App.docW = r.w; App.docH = r.h; Crop.rect = null; App.sel = null; fitView(); saveState('Crop');
}
function duplicateLayer() { const L = activeLayer(); if (!L) return; const D = { ...L, id: uid++, name: L.name + ' copy', t: L.t ? { ...L.t } : null, isBg: false, preview: null }; insertLayerAbove(D); saveState('Duplicate layer'); }
function deleteLayer() { const L = activeLayer(); if (!L) return; if (App.layers.length <= 1) { toast("You can't delete the only layer"); return; } const i = App.layers.indexOf(L); App.layers.splice(i, 1); App.activeId = App.layers[Math.max(0, i - 1)].id; saveState('Delete layer'); }
function moveLayer(dir) { const L = activeLayer(); if (!L) return; const i = App.layers.indexOf(L), j = i + dir; if (j < 0 || j >= App.layers.length) return; App.layers.splice(i, 1); App.layers.splice(j, 0, L); saveState('Reorder layers'); }
function mergeDown() {
  const L = activeLayer(); if (!L) return; const i = App.layers.indexOf(L); if (i <= 0) { toast('There is no layer below to merge into'); return; }
  const B = App.layers[i - 1], c = mkCanvas(App.docW, App.docH), x = c.getContext('2d'), I = new DOMMatrix();
  drawLayerTo(x, { ...B, opacity: 1, blend: 'source-over', visible: true, preview: null }, I); drawLayerTo(x, { ...L, visible: true, preview: null }, I);
  const N = { ...B, type: 'raster', t: null, canvas: c, x: 0, y: 0, sx: 1, sy: 1, rot: 0, preview: null };
  App.layers.splice(i - 1, 2, N); App.activeId = N.id; saveState('Merge down');
}
function flatten() { const c = composite(1); const L = newLayer({ name: 'Background', canvas: c, isBg: true }); App.layers = [L]; App.activeId = L.id; saveState('Flatten image'); }
function flipLayer(horiz) { const L = requireRaster(); if (!L) return; const w = L.canvas.width, h = L.canvas.height, c = mkCanvas(w, h), x = c.getContext('2d'); if (horiz) { x.translate(w, 0); x.scale(-1, 1); } else { x.translate(0, h); x.scale(1, -1); } x.drawImage(L.canvas, 0, 0); L.canvas = c; saveState(horiz ? 'Flip horizontal' : 'Flip vertical'); }
function rotateLayer(deg) { const L = activeLayer(); if (!L) return; L.rot += deg * Math.PI / 180; saveState('Rotate'); }
function fitLayer() { const L = activeLayer(); if (!L) return; const w = L.canvas.width, h = L.canvas.height, s = Math.min(App.docW / w, App.docH / h); L.rot = 0; L.sx = L.sy = s; L.x = (App.docW - w * s) / 2; L.y = (App.docH - h * s) / 2; saveState('Fit to canvas'); }
function centerLayer() { const L = activeLayer(); if (!L) return; L.x = (App.docW - L.canvas.width * L.sx) / 2; L.y = (App.docH - L.canvas.height * L.sy) / 2; saveState('Center'); }
function resetTransform() { const L = activeLayer(); if (!L) return; keepCenter(L, () => { L.sx = L.sy = 1; L.rot = 0; }); saveState('Reset transform'); }
function hasTransparency(L) { const c = mkCanvas(64, 64), x = c.getContext('2d'); x.drawImage(L.canvas, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 245) return true; return false; }
function stickerOutline(L, W, color, shadow) {
  const sc = Math.sqrt(Math.abs(L.sx * L.sy)) || 1, wl = Math.max(1, W / sc), src = L.canvas, w = src.width, h = src.height;
  const pad = Math.ceil(wl + 2 + (shadow ? wl * 1.6 : 0));
  const sil = mkCanvas(w, h), s = sil.getContext('2d'); s.drawImage(src, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = color; s.fillRect(0, 0, w, h);
  const ring = mkCanvas(w + pad * 2, h + pad * 2), rc = ring.getContext('2d'), steps = Math.min(96, Math.max(16, Math.ceil(2 * Math.PI * wl / 3)));
  for (const f of [1, 0.7, 0.4]) { const r = wl * f; for (let k = 0; k < steps; k++) { const a = k / steps * Math.PI * 2; rc.drawImage(sil, pad + Math.cos(a) * r, pad + Math.sin(a) * r); } }
  rc.drawImage(sil, pad, pad);
  const out = mkCanvas(w + pad * 2, h + pad * 2), o = out.getContext('2d');
  if (shadow) { o.save(); o.shadowColor = 'rgba(0,0,0,0.35)'; o.shadowBlur = wl * 1.2; o.shadowOffsetY = wl * 0.4; o.drawImage(ring, 0, 0); o.restore(); } else o.drawImage(ring, 0, 0);
  o.drawImage(src, pad, pad); L.canvas = out; L.x -= pad * L.sx; L.y -= pad * L.sy;
}
function dropShadow(L, blur, ox, oy, op, color) {
  const sc = Math.sqrt(Math.abs(L.sx * L.sy)) || 1, b = blur / sc, x = ox / sc, y = oy / sc, src = L.canvas;
  const pad = Math.ceil(b * 2 + Math.max(Math.abs(x), Math.abs(y)) + 2), out = mkCanvas(src.width + pad * 2, src.height + pad * 2), o = out.getContext('2d');
  o.shadowColor = rgba(color, op); o.shadowBlur = b; o.shadowOffsetX = x; o.shadowOffsetY = y; o.drawImage(src, pad, pad);
  L.canvas = out; L.x -= pad * L.sx; L.y -= pad * L.sy;
}

/* ---------- pixel filters ---------- */
function mul3(a, b) { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; }
function colorMatrix(sat, hue) {
  const s = 1 + sat / 100, h = hue * Math.PI / 180, c = Math.cos(h), n = Math.sin(h);
  const H = [0.213 + c * 0.787 - n * 0.213, 0.715 - c * 0.715 - n * 0.715, 0.072 - c * 0.072 + n * 0.928, 0.213 - c * 0.213 + n * 0.143, 0.715 + c * 0.285 + n * 0.140, 0.072 - c * 0.072 - n * 0.283, 0.213 - c * 0.213 - n * 0.787, 0.715 - c * 0.715 + n * 0.715, 0.072 + c * 0.928 + n * 0.072];
  const S = [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
  return mul3(S, H);
}
function applyMatrix(S, D, m) { for (let i = 0; i < S.length; i += 4) { const r = S[i], g = S[i + 1], b = S[i + 2]; D[i] = m[0] * r + m[1] * g + m[2] * b; D[i + 1] = m[3] * r + m[4] * g + m[5] * b; D[i + 2] = m[6] * r + m[7] * g + m[8] * b; D[i + 3] = S[i + 3]; } }
function fAdjust(s, d, v) {
  const lut = new Uint8ClampedArray(256), c = v.contrast * 2.55, f = (259 * (c + 255)) / (255 * (259 - c));
  for (let i = 0; i < 256; i++) lut[i] = f * (i + v.brightness * 2.55 - 128) + 128;
  const m = colorMatrix(v.saturation, v.hue), ident = !v.saturation && !v.hue, warm = (v.warmth || 0) * 0.35, S = s.data, D = d.data;
  for (let i = 0; i < S.length; i += 4) {
    let r = lut[S[i]], g = lut[S[i + 1]], b = lut[S[i + 2]];
    if (!ident) { const r2 = m[0] * r + m[1] * g + m[2] * b, g2 = m[3] * r + m[4] * g + m[5] * b, b2 = m[6] * r + m[7] * g + m[8] * b; r = r2; g = g2; b = b2; }
    D[i] = r + warm; D[i + 1] = g; D[i + 2] = b - warm; D[i + 3] = S[i + 3];
  }
}
function hBlur(src, dst, w, h, r) { const div = 1 / (2 * r + 1); for (let y = 0; y < h; y++) { const row = y * w * 4; for (let c = 0; c < 4; c++) { let sum = 0; for (let k = -r; k <= r; k++) sum += src[row + clamp(k, 0, w - 1) * 4 + c]; for (let x = 0; x < w; x++) { dst[row + x * 4 + c] = sum * div; sum += src[row + Math.min(w - 1, x + r + 1) * 4 + c] - src[row + Math.max(0, x - r) * 4 + c]; } } } }
function vBlur(src, dst, w, h, r) { const div = 1 / (2 * r + 1), st = w * 4; for (let x = 0; x < w; x++) { for (let c = 0; c < 4; c++) { const col = x * 4 + c; let sum = 0; for (let k = -r; k <= r; k++) sum += src[clamp(k, 0, h - 1) * st + col]; for (let y = 0; y < h; y++) { dst[y * st + col] = sum * div; sum += src[Math.min(h - 1, y + r + 1) * st + col] - src[Math.max(0, y - r) * st + col]; } } } }
function boxBlur(img, radius) {
  const r = Math.round(radius / 1.8); if (r < 1) return; const w = img.width, h = img.height, d = img.data;
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; d[i] *= a; d[i + 1] *= a; d[i + 2] *= a; }
  const tmp = new Uint8ClampedArray(d.length);
  for (let p = 0; p < 3; p++) { hBlur(d, tmp, w, h, r); vBlur(tmp, d, w, h, r); }
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a > 0) { const k = 255 / a; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } }
}
function fBlur(s, d, v, k) { d.data.set(s.data); boxBlur(d, v.radius * k); }
function fSharpen(s, d, v, k) {
  const b = new ImageData(new Uint8ClampedArray(s.data), s.width, s.height); boxBlur(b, Math.max(1, v.radius * k));
  const S = s.data, B = b.data, D = d.data, a = v.amount / 100;
  for (let i = 0; i < S.length; i += 4) { D[i] = S[i] + a * (S[i] - B[i]); D[i + 1] = S[i + 1] + a * (S[i + 1] - B[i + 1]); D[i + 2] = S[i + 2] + a * (S[i + 2] - B[i + 2]); D[i + 3] = S[i + 3]; }
}
function fRemoveWhite(s, d, v) {
  const S = s.data, D = d.data, w = s.width, h = s.height, tol = v.tol, soft = Math.max(0.001, v.soft), lim = tol + v.soft; D.set(S);
  const dist = i => 255 - Math.min(S[i], S[i + 1], S[i + 2]);
  const setA = (i, m) => { if (m <= tol) D[i + 3] = 0; else if (m < lim) D[i + 3] = Math.round(S[i + 3] * (m - tol) / soft); };
  if (!v.edges) { for (let i = 0; i < S.length; i += 4) setA(i, dist(i)); return; }
  const vis = new Uint8Array(w * h), stack = new Int32Array(w * h); let sp = 0;
  const push = (x, y) => { const p = y * w + x; if (vis[p]) return; const i = p * 4, m = S[i + 3] < 10 ? 0 : dist(i); if (m < lim) { vis[p] = 1; setA(i, m); if (m <= tol) stack[sp++] = p; } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); } for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (sp) { const p = stack[--sp], x = p % w, y = (p - x) / w; if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1); }
}
function fAuto(s, d) {
  const S = s.data, D = d.data, hs = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]; let n = 0;
  for (let i = 0; i < S.length; i += 4) { if (S[i + 3] < 10) continue; hs[0][S[i]]++; hs[1][S[i + 1]]++; hs[2][S[i + 2]]++; n++; }
  const lut = hs.map(hh => { let lo = 0, hi2 = 255, acc = 0; const cut = n * 0.005; for (; lo < 255; lo++) { acc += hh[lo]; if (acc > cut) break; } acc = 0; for (; hi2 > 0; hi2--) { acc += hh[hi2]; if (acc > cut) break; } const L = new Uint8ClampedArray(256), span = Math.max(1, hi2 - lo); for (let i = 0; i < 256; i++) L[i] = (i - lo) * 255 / span; return L; });
  for (let i = 0; i < S.length; i += 4) { D[i] = lut[0][S[i]]; D[i + 1] = lut[1][S[i + 1]]; D[i + 2] = lut[2][S[i + 2]]; D[i + 3] = S[i + 3]; }
}
function previewBase(L) { const k = Math.min(1, 1400 / Math.max(L.canvas.width, L.canvas.height)), pw = Math.max(1, Math.round(L.canvas.width * k)), ph = Math.max(1, Math.round(L.canvas.height * k)), c = mkCanvas(pw, ph), x = c.getContext('2d'); x.drawImage(L.canvas, 0, 0, pw, ph); return { k, img: x.getImageData(0, 0, pw, ph) }; }
function filterDialog(title, fields, fn, note = '') {
  const L = requireRaster(); if (!L) return;
  const base = previewBase(L), pc = mkCanvas(base.img.width, base.img.height), px = pc.getContext('2d'), vals = {};
  fields.forEach(f => vals[f.key] = f.value);
  const body = fields.map(f => f.type === 'check' ? `<label class="opt" style="color:var(--text)"><input type=checkbox name="${f.key}" ${f.value ? 'checked' : ''}> ${f.label}</label>`
    : `<div class="prow"><label>${f.label}</label><input type=range name="${f.key}" min=${f.min} max=${f.max} step=${f.step || 1} value=${f.value} style="flex:1"><output>${f.value}</output></div>`).join('') + (note ? `<div class="hint">${note}</div>` : '') + `<label class="opt"><input type=checkbox name=__pv checked> Preview</label>`;
  let raf = 0, box0 = null;
  const update = () => { raf = 0; if (!box0.querySelector('[name=__pv]').checked) { L.preview = null; requestRender(); return; } const out = new ImageData(base.img.width, base.img.height); fn(base.img, out, vals, base.k); px.putImageData(out, 0, 0); L.preview = pc; requestRender(); };
  modal(title, body, [
    { label: 'Reset', onClick: box => { fields.forEach(f => { vals[f.key] = f.value; const i = box.querySelector(`[name="${f.key}"]`); if (f.type === 'check') i.checked = f.value; else { i.value = f.value; i.nextElementSibling.textContent = f.value; } }); update(); return false; } },
    { label: 'Cancel', cancel: true, onClick: () => { L.preview = null; requestRender(); } },
    { label: 'Apply', primary: true, onClick: async () => {
      L.preview = null; toast('Applying…'); await nextFrame();
      const w = L.canvas.width, h = L.canvas.height, src = L.canvas.getContext('2d').getImageData(0, 0, w, h), out = new ImageData(w, h);
      fn(src, out, vals, 1); const c = mkCanvas(w, h); c.getContext('2d').putImageData(out, 0, 0); L.canvas = c; saveState(title.replace('…', '')); toast('Done', 900);
    } }
  ], box => { box0 = box; box.addEventListener('input', e => { const i = e.target; if (i.name in vals) { vals[i.name] = i.type === 'checkbox' ? i.checked : parseFloat(i.value); if (i.type !== 'checkbox') i.nextElementSibling.textContent = i.value; } if (!raf) raf = requestAnimationFrame(update); }); update(); });
}
async function applyDirect(label, fn) { const L = requireRaster(); if (!L) return; await nextFrame(); const w = L.canvas.width, h = L.canvas.height, src = L.canvas.getContext('2d').getImageData(0, 0, w, h), out = new ImageData(w, h); fn(src, out); const c = mkCanvas(w, h); c.getContext('2d').putImageData(out, 0, 0); L.canvas = c; saveState(label); }
const SEPIA = [0.393, 0.769, 0.189, 0.349, 0.686, 0.168, 0.272, 0.534, 0.131];

/* ---------- dialogs ---------- */
function modal(title, body, buttons, onMount) {
  const m = $('#modal'), box = m.querySelector('.modal-box');
  box.innerHTML = `<div class="modal-head">${title}</div><div class="modal-body">${body}</div><div class="modal-foot"></div>`;
  const foot = box.querySelector('.modal-foot');
  const close = () => { m.classList.add('hidden'); box.innerHTML = ''; Modal.open = false; };
  buttons.forEach(b => { const el = document.createElement('button'); el.textContent = b.label; if (b.primary) el.className = 'primary'; el.onclick = () => { const r = b.onClick ? b.onClick(box) : null; if (r === false) return; close(); }; foot.appendChild(el); });
  m.classList.remove('hidden'); Modal.open = true;
  Modal.cancel = () => { const c = buttons.find(b => b.cancel); if (c && c.onClick) c.onClick(box); close(); };
  if (onMount) onMount(box); return close;
}
$('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') Modal.cancel(); });
const PRESETS = [['A4 portrait · 300 dpi', 2480, 3508], ['A4 landscape · 300 dpi', 3508, 2480], ['A4 portrait · 150 dpi', 1240, 1754], ['Instagram post', 1080, 1080], ['Instagram portrait', 1080, 1350], ['Story · Reel · TikTok', 1080, 1920], ['YouTube thumbnail', 1280, 720], ['Full HD', 1920, 1080]];
function cmdNew(welcome) {
  const body = (welcome ? `<div class="hint">Free photo editor — everything runs in your browser, nothing is uploaded. Start a blank canvas or open a photo. <a href="privacy/" style="color:inherit">Privacy</a>, <a href="terms/" style="color:inherit">Terms</a></div>` : '') +
    `<div class="presets">${PRESETS.map((p, i) => `<button class="preset${i === 0 ? ' sel' : ''}" data-i="${i}">${p[0]}<small>${p[1]} × ${p[2]} px</small></button>`).join('')}</div>
    <div class="prow"><label>Width</label><input type=number name=w value=2480 min=1 max=10000><label style="width:auto;color:var(--muted)">Height</label><input type=number name=h value=3508 min=1 max=10000></div>
    <div class="prow"><label>Background</label><select name=bg><option value="#ffffff">White</option><option value="transparent">Transparent</option><option value="#000000">Black</option><option value="fg">Foreground color</option></select></div>
    <div class="prow"><label>Name</label><input type=text name=name value="Untitled" style="flex:1"></div>`;
  const btns = [];
  if (welcome) { btns.push({ label: 'Open image…', onClick: () => openFiles('open') }); btns.push({ label: 'A4 sheet from images…', onClick: () => openFiles('sheet') }); }
  btns.push({ label: 'Cancel', cancel: true }, { label: 'Create', primary: true, onClick: box => {
    const w = clamp(parseInt(box.querySelector('[name=w]').value) || 1080, 1, 10000), h = clamp(parseInt(box.querySelector('[name=h]').value) || 1080, 1, 10000);
    if (w * h > 50e6) { toast('That size is too big for a browser — try under 50 megapixels'); return false; }
    let bg = box.querySelector('[name=bg]').value; if (bg === 'fg') bg = App.fg;
    newDocument(w, h, bg, box.querySelector('[name=name]').value.trim() || 'Untitled');
  } });
  modal(welcome ? 'Welcome to PixelStudio' : 'New document', body, btns, box => {
    box.querySelectorAll('.preset').forEach(b => b.addEventListener('click', () => { const p = PRESETS[b.dataset.i]; box.querySelector('[name=w]').value = p[1]; box.querySelector('[name=h]').value = p[2]; box.querySelectorAll('.preset').forEach(x => x.classList.toggle('sel', x === b)); }));
  });
}
function canvasSizeDialog() {
  const anchors = [['0,0', 'Top left'], ['0.5,0', 'Top'], ['1,0', 'Top right'], ['0,0.5', 'Left'], ['0.5,0.5', 'Center'], ['1,0.5', 'Right'], ['0,1', 'Bottom left'], ['0.5,1', 'Bottom'], ['1,1', 'Bottom right']];
  modal('Canvas size', `<div class="prow"><label>Width</label><input type=number name=w value=${App.docW} min=1 max=10000><label style="width:auto;color:var(--muted)">Height</label><input type=number name=h value=${App.docH} min=1 max=10000></div>
    <div class="prow"><label>Anchor</label><select name=a>${anchors.map(([v, n]) => `<option value="${v}" ${v === '0.5,0.5' ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="hint">Changes the canvas without stretching the layers.</div>`,
    [{ label: 'Cancel', cancel: true }, { label: 'Apply', primary: true, onClick: box => {
      const w = clamp(parseInt(box.querySelector('[name=w]').value) || App.docW, 1, 10000), h = clamp(parseInt(box.querySelector('[name=h]').value) || App.docH, 1, 10000);
      const [ax, ay] = box.querySelector('[name=a]').value.split(',').map(Number), dx = (w - App.docW) * ax, dy = (h - App.docH) * ay;
      App.layers.forEach(L => { L.x += dx; L.y += dy; }); App.docW = w; App.docH = h; fitView(); saveState('Canvas size');
    } }]);
}
function resizeDialog() {
  modal('Resize image', `<div class="prow"><label>Width</label><input type=number name=w value=${App.docW} min=1 max=10000><label style="width:auto;color:var(--muted)">Height</label><input type=number name=h value=${App.docH} min=1 max=10000></div><label class="opt" style="color:var(--text)"><input type=checkbox name=k checked> Keep proportions</label>`,
    [{ label: 'Cancel', cancel: true }, { label: 'Resize', primary: true, onClick: box => {
      const w = clamp(parseInt(box.querySelector('[name=w]').value) || App.docW, 1, 10000), h = clamp(parseInt(box.querySelector('[name=h]').value) || App.docH, 1, 10000), kx = w / App.docW, ky = h / App.docH;
      App.layers.forEach(L => { L.x *= kx; L.y *= ky; L.sx *= kx; L.sy *= ky; }); App.docW = w; App.docH = h; fitView(); saveState('Resize image');
    } }], box => { const W = box.querySelector('[name=w]'), H = box.querySelector('[name=h]'), K = box.querySelector('[name=k]'), r = App.docH / App.docW; W.addEventListener('input', () => { if (K.checked) H.value = Math.round(W.value * r); }); H.addEventListener('input', () => { if (K.checked) W.value = Math.round(H.value / r); }); });
}
function gridDialog() {
  const n = App.layers.filter(L => L.visible && !L.isBg).length, m0 = Math.round(Math.min(App.docW, App.docH) * 0.024);
  modal('Arrange layers in a grid', `<div class="hint">Places every visible layer (except the background) into equal boxes, in layer order from the bottom. ${n} layer${n === 1 ? '' : 's'} found. On an A4 300 dpi canvas, 59 px ≈ 5 mm.</div>
    <div class="gridbtns">${[[1, 2], [2, 2], [2, 3], [3, 3], [3, 4], [4, 4]].map(([c, r]) => `<button data-c=${c} data-r=${r}>${c} × ${r}</button>`).join('')}</div>
    <div class="prow"><label>Columns</label><input type=number name=c value=2 min=1 max=20><label style="width:auto;color:var(--muted)">Rows</label><input type=number name=r value=2 min=1 max=20></div>
    <div class="prow"><label>Margin</label><input type=number name=m value=${m0} min=0><label style="width:auto;color:var(--muted)">Gap</label><input type=number name=g value=${m0} min=0> <span class="hint">px</span></div>`,
    [{ label: 'Cancel', cancel: true }, { label: 'Arrange', primary: true, onClick: box => { const v = k => Math.max(0, parseInt(box.querySelector(`[name=${k}]`).value) || 0); arrangeGrid(Math.max(1, v('c')), Math.max(1, v('r')), v('m'), v('g')); } }],
    box => box.querySelectorAll('.gridbtns button').forEach(b => b.addEventListener('click', () => { box.querySelector('[name=c]').value = b.dataset.c; box.querySelector('[name=r]').value = b.dataset.r; })));
}
function outlineDialog() {
  const L = requireRaster(); if (!L) return;
  const warn = hasTransparency(L) ? '' : `<div class="hint" style="color:#ffb86b">This layer has no transparent areas, so the outline will just be a box. Remove the background first (Layer → Remove white background, or the Magic eraser).</div>`;
  modal('Sticker outline', `${warn}<div class="prow"><label>Width</label><input type=range name=w min=2 max=200 value=${Math.round(Math.min(App.docW, App.docH) * 0.012) || 12} style="flex:1"><output></output></div>
    <div class="prow"><label>Color</label><input type=color name=c value="#ffffff"></div><label class="opt" style="color:var(--text)"><input type=checkbox name=s> Add soft shadow</label>`,
    [{ label: 'Cancel', cancel: true }, { label: 'Apply', primary: true, onClick: async box => { const w = +box.querySelector('[name=w]').value, c = box.querySelector('[name=c]').value, s = box.querySelector('[name=s]').checked; toast('Adding outline…'); await nextFrame(); stickerOutline(L, w, c, s); saveState('Sticker outline'); } }],
    box => { const r = box.querySelector('[name=w]'), o = r.nextElementSibling; o.textContent = r.value + ' px'; r.addEventListener('input', () => o.textContent = r.value + ' px'); });
}
function shadowDialog() {
  const L = requireRaster(); if (!L) return; const d0 = Math.round(Math.min(App.docW, App.docH) * 0.01) || 10;
  modal('Drop shadow', `<div class="prow"><label>Blur</label><input type=number name=b value=${d0 * 2} min=0></div><div class="prow"><label>Offset X</label><input type=number name=x value=${d0}><label style="width:auto;color:var(--muted)">Y</label><input type=number name=y value=${d0}></div>
    <div class="prow"><label>Opacity</label><input type=range name=o min=5 max=100 value=45 style="flex:1"></div><div class="prow"><label>Color</label><input type=color name=c value="#000000"></div>`,
    [{ label: 'Cancel', cancel: true }, { label: 'Apply', primary: true, onClick: box => { const g = k => box.querySelector(`[name=${k}]`).value; dropShadow(L, +g('b'), +g('x'), +g('y'), g('o') / 100, g('c')); saveState('Drop shadow'); } }]);
}
function shortcutsDialog() {
  const k = [['V', 'Move / scale / rotate'], ['M', 'Select'], ['C', 'Crop (Enter to apply)'], ['B', 'Brush (Alt-click picks color)'], ['E', 'Eraser'], ['G', 'Paint bucket'], ['W', 'Magic eraser'], ['I', 'Eyedropper'], ['T', 'Text'], ['U / O / L', 'Rectangle / Ellipse / Line'], ['H or Space', 'Pan'], ['[ and ]', 'Brush size'], ['X / D', 'Swap / reset colors'], ['Shift while scaling', 'Free (non-proportional) scale'], ['Ctrl+Z / Ctrl+Shift+Z', 'Undo / Redo'], ['Ctrl+A / Ctrl+D', 'Select all / Deselect'], ['Ctrl+J', 'Copy selection to new layer'], ['Ctrl+E', 'Merge down'], ['Ctrl+S', 'Save project'], ['Ctrl+Shift+S', 'Export PNG'], ['Ctrl+0 / Ctrl+1', 'Fit / 100%'], ['Mouse wheel / pinch', 'Zoom'], ['Arrows', 'Nudge layer (Shift = 10 px)']];
  modal('Keyboard shortcuts', `<div class="keys">${k.map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div>`, [{ label: 'Close', primary: true, cancel: true }]);
}
function aboutDialog() { modal('About PixelStudio', `<div>A free photo editor that runs entirely in your browser. Your images never leave your device.</div><div class="hint">Tip: File → Save project keeps your layers so you can keep editing later. Export PNG / JPG / PDF makes the final picture.</div><div class="hint">© 2026, all rights reserved. <a href="privacy/" style="color:inherit">Privacy Policy</a> and <a href="terms/" style="color:inherit">Terms of Use</a></div>`, [{ label: 'Close', primary: true, cancel: true }]); }

/* ---------- UI: toolbar, options, layers, props ---------- */
const P = { move: ['M5 9l-3 3 3 3', 'M9 5l3-3 3 3', 'M15 19l-3 3-3-3', 'M19 9l3 3-3 3', 'M2 12h20', 'M12 2v20'], select: ['<rect x="3" y="5" width="18" height="14" rx="1" stroke-dasharray="3 3"/>'], crop: ['M6 2v14a2 2 0 0 0 2 2h14', 'M18 22V8a2 2 0 0 0-2-2H2'],
  brush: ['M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08', 'M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z'],
  eraser: ['m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21', 'M22 21H7', 'm5 11 9 9'],
  fill: ['m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z', 'm5 2 5 5', 'M2 13h15', 'M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z'],
  wand: ['m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72', 'm14 7 3 3', 'M5 6v4', 'M19 14v4', 'M10 2v2', 'M7 8H3', 'M21 16h-4', 'M11 3H9'],
  picker: ['m2 22 1-1h3l9-9', 'M3 21v-3l9-9', 'm15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z'],
  text: ['M4 7V4h16v3', 'M9 20h6', 'M12 4v16'], rect: ['<rect x="3" y="4" width="18" height="16" rx="2"/>'], ellipse: ['<ellipse cx="12" cy="12" rx="9" ry="8"/>'], line: ['M5 19 19 5'],
  hand: ['M18 11V6a2 2 0 0 0-4 0', 'M14 10V4a2 2 0 0 0-4 0v2', 'M10 10.5V6a2 2 0 0 0-4 0v8', 'M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15'],
  eye: ['M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z', '<circle cx="12" cy="12" r="3"/>'], eyeOff: ['M9.88 9.88a3 3 0 1 0 4.24 4.24', 'M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68', 'M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61', 'M2 2l20 20'] };
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[k].map(p => p.startsWith('<') ? p : `<path d="${p}"/>`).join('')}</svg>`;
const TOOLS = [['move', 'v', 'Move'], ['select', 'm', 'Select'], ['crop', 'c', 'Crop'], '-', ['brush', 'b', 'Brush'], ['eraser', 'e', 'Eraser'], ['fill', 'g', 'Paint bucket'], ['wand', 'w', 'Magic eraser'], ['picker', 'i', 'Eyedropper'], '-', ['text', 't', 'Text'], ['rect', 'u', 'Rectangle'], ['ellipse', 'o', 'Ellipse'], ['line', 'l', 'Line'], '-', ['hand', 'h', 'Hand (pan)']];
function buildToolbar() {
  const tb = $('#toolbar');
  tb.innerHTML = TOOLS.map(t => t === '-' ? '<div class="tsep"></div>' : `<button class="tool" data-tool="${t[0]}" title="${t[2]} (${t[1].toUpperCase()})">${icon(t[0])}</button>`).join('') +
    `<div class="swatches"><div class="sw" id="bgSw" title="Background color"><input type=color id=bgIn value="#ffffff"></div><div class="sw" id="fgSw" title="Foreground color"><input type=color id=fgIn value="#000000"></div></div><button class="swapbtn" id="swapBtn" title="Swap colors (X)">⇄</button>`;
  tb.addEventListener('click', e => { const b = e.target.closest('.tool'); if (b) setTool(b.dataset.tool); });
  $('#fgIn').addEventListener('input', e => setFg(e.target.value)); $('#bgIn').addEventListener('input', e => setBg(e.target.value));
  $('#swapBtn').addEventListener('click', swapColors);
}
function setFg(c) { App.fg = c; $('#fgIn').value = c; $('#fgSw').style.background = c; }
function setBg(c) { App.bg = c; $('#bgIn').value = c; $('#bgSw').style.background = c; }
function swapColors() { const f = App.fg; setFg(App.bg); setBg(f); }
function setTool(id) {
  if (App.tool === 'crop' && id !== 'crop') Crop.rect = null;
  App.tool = id; document.querySelectorAll('.tool').forEach(b => b.classList.toggle('active', b.dataset.tool === id));
  renderOptions(); updateCursor(); requestRender(false);
  const t = TOOLS.find(x => x[0] === id); $('#stHint').textContent = t ? t[2] : '';
}
function getPath(p) { return p.split('.').reduce((o, k) => o[k], App); }
function setPath(p, v) { const ks = p.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], App)[last] = v; }
function renderOptions() {
  const t = App.tool, ob = $('#optionsbar');
  const range = (path, label, min, max, scale = 1, suf = '') => { const v = Math.round(getPath(path) * scale); return `<label class="opt">${label}<input type=range min=${min} max=${max} value="${v}" data-path="${path}" data-scale="${scale}" data-suf="${suf}"><output>${v}${suf}</output></label>`; };
  const check = (path, label, tk = '') => `<label class="opt"><input type=checkbox data-path="${path}" ${tk ? `data-text="${tk}"` : ''} ${getPath(path) ? 'checked' : ''}>${label}</label>`;
  const num = (path, label, min, max, tk = '') => `<label class="opt">${label}<input type=number min=${min} max=${max} value="${getPath(path)}" data-path="${path}" ${tk ? `data-text="${tk}"` : ''}></label>`;
  const color = (path, label) => `<label class="opt">${label}<input type=color value="${getPath(path)}" data-path="${path}"></label>`;
  const btn = (cmd, label) => `<button data-cmd="${cmd}">${label}</button>`;
  let h = `<span class="tname">${(TOOLS.find(x => x[0] === t) || [])[2] || ''}</span>`;
  switch (t) {
    case 'move': h += check('autoSelect', 'Auto-select layer') + btn('fitLayer', 'Fit to canvas') + btn('centerLayer', 'Center') + btn('flipH', 'Flip ↔') + btn('flipV', 'Flip ↕') + btn('rotR', 'Rotate 90°') + `<span class="hint">Drag corners to resize (Shift = free), top dot to rotate</span>`; break;
    case 'select': h += btn('selectAll', 'Select all') + btn('deselect', 'Deselect') + btn('copySel', 'Copy to new layer') + btn('deleteSel', 'Delete') + btn('fillSel', 'Fill') + btn('cropSel', 'Crop to selection') + `<span class="hint">Drag to select an area</span>`; break;
    case 'crop': h += btn('applyCrop', '✓ Apply crop') + btn('cancelCrop', 'Cancel') + `<span class="hint">Drag the area you want to keep, then press Enter</span>`; break;
    case 'brush': h += range('brush.size', 'Size', 1, 500, 1, 'px') + range('brush.hardness', 'Hardness', 0, 100, 100, '%') + range('brush.opacity', 'Opacity', 1, 100, 100, '%') + `<span class="hint">Shift-click: straight line · Alt-click: pick color</span>`; break;
    case 'eraser': h += range('eraser.size', 'Size', 1, 500, 1, 'px') + range('eraser.hardness', 'Hardness', 0, 100, 100, '%') + range('eraser.opacity', 'Opacity', 1, 100, 100, '%'); break;
    case 'fill': h += range('fill.tol', 'Tolerance', 0, 255) + check('fill.contiguous', 'Contiguous') + btn('fillSel', 'Fill whole selection / layer') + `<span class="hint">Click to fill with the foreground color</span>`; break;
    case 'wand': h += range('wand.tol', 'Tolerance', 0, 255) + check('wand.contiguous', 'Contiguous') + btn('removeWhite', 'Remove white background…') + `<span class="hint">Click a color to erase it</span>`; break;
    case 'picker': h += `<span class="hint">Click the picture to pick a color</span>`; break;
    case 'text': h += `<label class="opt">Font<select data-path="textDefaults.font" data-text="font">${FONTS.map(f => `<option ${f === App.textDefaults.font ? 'selected' : ''}>${f}</option>`).join('')}</select></label>` + num('textDefaults.size', 'Size', 4, 2000, 'size') + check('textDefaults.bold', 'Bold', 'bold') + check('textDefaults.italic', 'Italic', 'italic') + `<span class="hint">Click the canvas to add text · click a text to edit it</span>`; break;
    case 'rect': case 'ellipse': h += check('shape.fill', 'Fill (foreground color)') + num('shape.stroke', 'Stroke', 0, 500) + color('shape.strokeColor', '') + (t === 'rect' ? num('shape.radius', 'Corner radius', 0, 2000) : '') + `<span class="hint">Shift = square / circle</span>`; break;
    case 'line': h += num('shape.lineWidth', 'Width', 1, 500) + `<span class="hint">Uses the foreground color · Shift = 45° steps</span>`; break;
    case 'hand': h += `<span class="hint">Drag to move around · wheel or pinch to zoom</span>`; break;
  }
  ob.innerHTML = h;
}
$('#optionsbar').addEventListener('input', e => {
  const el = e.target; if (!el.dataset.path) return;
  let v = el.type === 'checkbox' ? el.checked : (el.type === 'range' || el.type === 'number') ? parseFloat(el.value) : el.value;
  if (typeof v === 'number' && !isFinite(v)) return;
  if (el.type === 'range') { const sc = parseFloat(el.dataset.scale || '1'); el.nextElementSibling.textContent = Math.round(v) + (el.dataset.suf || ''); v = v / sc; }
  setPath(el.dataset.path, v);
  const L = activeLayer(); if (el.dataset.text && L && L.type === 'text') { L.t[el.dataset.text] = v; retext(L); ensureFont(L); requestRender(); scheduleSave('Edit text'); }
  requestRender(false);
});
document.addEventListener('click', e => { const b = e.target.closest('[data-cmd]'); if (b && CMDS[b.dataset.cmd]) CMDS[b.dataset.cmd](); });

let dragLayerId = null;
function renderLayers() {
  const list = $('#layerList'); list.innerHTML = '';
  for (let i = App.layers.length - 1; i >= 0; i--) {
    const L = App.layers[i], row = document.createElement('div');
    row.className = 'layer' + (L.id === App.activeId ? ' active' : '') + (L.visible ? '' : ' hiddenL'); row.draggable = true; row.dataset.id = L.id;
    row.innerHTML = `<button class="eye" title="Show / hide">${icon(L.visible ? 'eye' : 'eyeOff')}</button><canvas class="thumb" width="80" height="80"></canvas><span class="lname" title="Double-click to rename">${esc(L.name)}</span>${L.type === 'text' ? '<span class="badge">T</span>' : ''}${L.isBg ? '<span class="badge">BG</span>' : ''}`;
    const tc = row.querySelector('canvas'), tx = tc.getContext('2d'); tx.fillStyle = '#fff'; tx.fillRect(0, 0, 80, 80); tx.fillStyle = '#ddd'; for (let y = 0; y < 80; y += 10) for (let x = (y / 10) % 2 * 10; x < 80; x += 20) tx.fillRect(x, y, 10, 10);
    const s = Math.min(76 / L.canvas.width, 76 / L.canvas.height); tx.drawImage(L.canvas, (80 - L.canvas.width * s) / 2, (80 - L.canvas.height * s) / 2, L.canvas.width * s, L.canvas.height * s);
    row.querySelector('.eye').addEventListener('click', ev => { ev.stopPropagation(); L.visible = !L.visible; saveState(L.visible ? 'Show layer' : 'Hide layer'); });
    row.addEventListener('click', () => { if (App.activeId !== L.id) setActive(L.id); });
    row.querySelector('.lname').addEventListener('dblclick', ev => { ev.stopPropagation(); const sp = ev.target, inp = document.createElement('input'); inp.type = 'text'; inp.value = L.name; inp.style.width = '100%'; sp.replaceWith(inp); inp.focus(); inp.select(); const done = () => { const v = inp.value.trim(); if (v && v !== L.name) { L.name = v; saveState('Rename layer'); } else renderLayers(); }; inp.addEventListener('blur', done); inp.addEventListener('keydown', k => { if (k.key === 'Enter') inp.blur(); if (k.key === 'Escape') { inp.value = L.name; inp.blur(); } }); });
    row.addEventListener('dragstart', ev => { dragLayerId = L.id; ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', String(L.id)); } catch (_) {} });
    row.addEventListener('dragover', ev => { if (dragLayerId == null) return; ev.preventDefault(); const r = row.getBoundingClientRect(), above = ev.clientY < r.top + r.height / 2; row.classList.toggle('drop-above', above); row.classList.toggle('drop-below', !above); });
    row.addEventListener('dragleave', () => row.classList.remove('drop-above', 'drop-below'));
    row.addEventListener('drop', ev => { ev.preventDefault(); ev.stopPropagation(); const above = row.classList.contains('drop-above'); row.classList.remove('drop-above', 'drop-below'); if (dragLayerId == null || dragLayerId === L.id) return; const src = App.layers.find(l => l.id === dragLayerId); App.layers.splice(App.layers.indexOf(src), 1); const t = App.layers.indexOf(L); App.layers.splice(above ? t + 1 : t, 0, src); dragLayerId = null; saveState('Reorder layers'); });
    row.addEventListener('dragend', () => { dragLayerId = null; });
    list.appendChild(row);
  }
}
function renderProps() {
  const el = $('#props'), L = activeLayer();
  el.dataset.layer = L ? L.id : '';
  if (!L) { el.innerHTML = '<div class="muted">No layer selected</div>'; return; }
  const W = Math.round(L.canvas.width * L.sx), H = Math.round(L.canvas.height * L.sy);
  let h = `<div class="prow"><label>Opacity</label><input type=range min=0 max=100 data-lp="opacity" value="${Math.round(L.opacity * 100)}" style="flex:1"><output>${Math.round(L.opacity * 100)}%</output></div>
    <div class="prow"><label>Blend</label><select data-lp="blend" style="flex:1">${BLENDS.map(([v, n]) => `<option value="${v}" ${v === L.blend ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="pgrid"><span>X</span><input type=number data-lp="x" value="${Math.round(L.x)}"><span>Y</span><input type=number data-lp="y" value="${Math.round(L.y)}"><span>W</span><input type=number data-lp="w" value="${W}" min=1><span>H</span><input type=number data-lp="h" value="${H}" min=1><span>∠°</span><input type=number data-lp="rot" value="${Math.round(L.rot * 1800 / Math.PI) / 10}"><span></span><label class="chk"><input type=checkbox data-lp="lock" ${App.lockRatio ? 'checked' : ''}>Keep ratio</label></div>`;
  if (L.type === 'text') {
    const t = L.t;
    h += `<div class="sub">Text</div><textarea data-tp="text" rows=3 dir="auto">${esc(t.text)}</textarea>
    <div class="prow"><label>Font</label><select data-tp="font" style="flex:1;min-width:0">${FONTS.map(f => `<option ${f === t.font ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
    <div class="prow"><label>Size</label><input type=number data-tp="size" value="${esc(t.size)}" min=4 max=2000><input type=color data-tp="color" value="${esc(t.color)}" title="Text color"><label class="chk"><input type=checkbox data-tp="bold" ${t.bold ? 'checked' : ''}><b>B</b></label><label class="chk"><input type=checkbox data-tp="italic" ${t.italic ? 'checked' : ''}><i>I</i></label></div>
    <div class="prow"><label>Align</label><select data-tp="align">${['left', 'center', 'right'].map(a => `<option ${a === t.align ? 'selected' : ''}>${a}</option>`).join('')}</select><span class="muted">Line</span><input type=number data-tp="lineHeight" value="${esc(t.lineHeight)}" step=0.1 min=0.5 max=4 style="width:58px"></div>
    <div class="prow"><label>Outline</label><input type=number data-tp="stroke" value="${esc(t.stroke)}" min=0 max=300 style="width:58px"><input type=color data-tp="strokeColor" value="${esc(t.strokeColor)}" title="Outline color"><label class="chk"><input type=checkbox data-tp="shadow" ${t.shadow ? 'checked' : ''}>Shadow</label></div>
    <button data-cmd="rasterize">Rasterize text</button>`;
  } else h += `<div class="hint">Layer menu → Sticker outline adds a white border around cut-out stickers.</div>`;
  el.innerHTML = h;
}
function updatePropFields(L) {
  if (!L || L.id !== App.activeId) return; const f = { x: Math.round(L.x), y: Math.round(L.y), w: Math.round(L.canvas.width * L.sx), h: Math.round(L.canvas.height * L.sy), rot: Math.round(L.rot * 1800 / Math.PI) / 10 };
  for (const k in f) { const i = $(`#props [data-lp="${k}"]`); if (i && i !== document.activeElement) i.value = f[k]; }
}
$('#props').addEventListener('input', e => {
  const el = e.target, L = activeLayer(); if (!L) return; const lp = el.dataset.lp, tp = el.dataset.tp;
  if (String(L.id) !== $('#props').dataset.layer || (tp && L.type !== 'text')) { renderProps(); return; }
  if (lp) {
    const v = parseFloat(el.value);
    switch (lp) {
      case 'opacity': L.opacity = clamp(v / 100, 0, 1); el.nextElementSibling.textContent = el.value + '%'; break;
      case 'blend': L.blend = el.value; break;
      case 'x': if (isFinite(v)) L.x = v; break; case 'y': if (isFinite(v)) L.y = v; break;
      case 'rot': if (isFinite(v)) L.rot = v * Math.PI / 180; break;
      case 'lock': App.lockRatio = el.checked; return;
      case 'w': case 'h': if (v > 0) keepCenter(L, () => { if (lp === 'w') { const ns = v / L.canvas.width; if (App.lockRatio) L.sy *= ns / L.sx; L.sx = ns; } else { const ns = v / L.canvas.height; if (App.lockRatio) L.sx *= ns / L.sy; L.sy = ns; } }); break;
    }
    updatePropFields(L); requestRender();
  }
  if (tp) {
    let v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? parseFloat(el.value) : el.value;
    if (el.type === 'number' && !(v >= 0)) return;
    L.t[tp] = v; if (tp === 'text') L.name = (String(v).split('\n')[0] || 'Text').slice(0, 24);
    retext(L); ensureFont(L); updatePropFields(L); requestRender(); scheduleSave('Edit text');
  }
});
$('#props').addEventListener('change', e => { const lp = e.target.dataset.lp; if (lp && lp !== 'lock') saveState('Layer properties'); });
function updateUndo() { $('#undoBtn').disabled = hi <= 0; $('#redoBtn').disabled = hi >= hist.length - 1; }
function refreshUI() { renderLayers(); const pr = $('#props'), L = activeLayer(); if (!pr.contains(document.activeElement) || pr.dataset.layer !== String(L ? L.id : '')) renderProps(); updateUndo(); updateStatus(); }

/* ---------- menus ---------- */
const CMDS = {
  newDoc: () => cmdNew(false), open: () => openFiles('open'), place: () => openFiles('place'), sheet: () => openFiles('sheet'), openProject: () => openFiles('open'),
  saveProject, exportPNG: () => exportImage('png'), exportJPG: exportJpgDialog, exportPDF,
  undo, redo, selectAll, deselect, copySel: () => copySel(false), cutSel: () => copySel(true), deleteSel, fillSel, cropSel: () => applyCrop(App.sel), copy: copyCmd, paste: () => { if (!pasteInternal()) toast('Nothing copied yet — use Ctrl+V to paste a picture from your clipboard'); },
  applyCrop: () => applyCrop(Crop.rect), cancelCrop: () => { Crop.rect = null; requestRender(false); },
  canvasSize: canvasSizeDialog, resize: resizeDialog, grid: gridDialog, flatten,
  newLayer: () => { insertLayerAbove(newLayer({})); saveState('New layer'); }, duplicate: duplicateLayer, deleteLayer, mergeDown, layerUp: () => moveLayer(1), layerDown: () => moveLayer(-1),
  flipH: () => flipLayer(true), flipV: () => flipLayer(false), rotR: () => rotateLayer(90), rotL: () => rotateLayer(-90), resetTransform, fitLayer, centerLayer,
  rasterize: () => { const L = activeLayer(); if (L && L.type === 'text') { rasterize(L); saveState('Rasterize text'); } },
  outline: outlineDialog, shadow: shadowDialog,
  removeWhite: () => filterDialog('Remove white background…', [{ key: 'tol', label: 'Tolerance', min: 0, max: 150, value: 40 }, { key: 'soft', label: 'Soft edge', min: 0, max: 80, value: 25 }, { key: 'edges', label: 'Only from the edges (keeps white inside the picture)', type: 'check', value: true }], fRemoveWhite, 'Great for turning a sticker on a white background into a cut-out.'),
  adjust: () => filterDialog('Adjustments…', [{ key: 'brightness', label: 'Brightness', min: -100, max: 100, value: 0 }, { key: 'contrast', label: 'Contrast', min: -100, max: 100, value: 0 }, { key: 'saturation', label: 'Saturation', min: -100, max: 100, value: 0 }, { key: 'hue', label: 'Hue', min: -180, max: 180, value: 0 }, { key: 'warmth', label: 'Warmth', min: -100, max: 100, value: 0 }], fAdjust),
  blur: () => filterDialog('Blur…', [{ key: 'radius', label: 'Radius', min: 0, max: 60, value: 6 }], fBlur),
  sharpen: () => filterDialog('Sharpen…', [{ key: 'amount', label: 'Amount %', min: 0, max: 300, value: 80 }, { key: 'radius', label: 'Radius', min: 1, max: 10, value: 2 }], fSharpen),
  gray: () => applyDirect('Black & white', (s, d) => applyMatrix(s.data, d.data, colorMatrix(-100, 0))),
  sepia: () => applyDirect('Sepia', (s, d) => applyMatrix(s.data, d.data, SEPIA)),
  invert: () => applyDirect('Invert', (s, d) => { const S = s.data, D = d.data; for (let i = 0; i < S.length; i += 4) { D[i] = 255 - S[i]; D[i + 1] = 255 - S[i + 1]; D[i + 2] = 255 - S[i + 2]; D[i + 3] = S[i + 3]; } }),
  auto: () => applyDirect('Auto contrast', fAuto),
  zoomIn: () => zoomCenter(1.25), zoomOut: () => zoomCenter(0.8), fit: fitView, actual: actualPixels, shortcuts: shortcutsDialog, about: aboutDialog,
};
const hasLayer = () => !!activeLayer(), hasSel = () => !!App.sel;
const MENUS = {
  File: [['New…', 'Ctrl+N', 'newDoc'], ['Open image…', 'Ctrl+O', 'open'], ['Place image as layer…', '', 'place'], ['New A4 sheet from images…', '', 'sheet'], '-', ['Open project…', '', 'openProject'], ['Save project', 'Ctrl+S', 'saveProject'], '-', ['Export PNG', 'Ctrl+Shift+S', 'exportPNG'], ['Export JPG…', '', 'exportJPG'], ['Export PDF (A4)', '', 'exportPDF']],
  Edit: [['Undo', 'Ctrl+Z', 'undo', () => hi > 0], ['Redo', 'Ctrl+Shift+Z', 'redo', () => hi < hist.length - 1], '-', ['Copy', 'Ctrl+C', 'copy', hasLayer], ['Paste', 'Ctrl+V', 'paste'], '-', ['Select all', 'Ctrl+A', 'selectAll'], ['Deselect', 'Ctrl+D', 'deselect', hasSel], ['Copy selection to new layer', 'Ctrl+J', 'copySel', hasLayer], ['Cut selection to new layer', 'Ctrl+Shift+J', 'cutSel', hasSel], ['Delete selection', 'Del', 'deleteSel', hasSel], ['Fill with foreground color', '', 'fillSel', hasLayer], '-', ['Crop to selection', '', 'cropSel', hasSel]],
  Image: [['Canvas size…', '', 'canvasSize'], ['Resize image…', '', 'resize'], '-', ['Arrange layers in a grid…', '', 'grid'], '-', ['Flatten image', '', 'flatten']],
  Layer: [['New layer', 'Ctrl+Shift+N', 'newLayer'], ['Duplicate layer', '', 'duplicate', hasLayer], ['Delete layer', '', 'deleteLayer', hasLayer], ['Merge down', 'Ctrl+E', 'mergeDown', hasLayer], '-', ['Flip horizontal', '', 'flipH', hasLayer], ['Flip vertical', '', 'flipV', hasLayer], ['Rotate 90° right', '', 'rotR', hasLayer], ['Rotate 90° left', '', 'rotL', hasLayer], ['Fit to canvas', '', 'fitLayer', hasLayer], ['Center on canvas', '', 'centerLayer', hasLayer], ['Reset size & rotation', '', 'resetTransform', hasLayer], '-', ['Remove white background…', '', 'removeWhite', hasLayer], ['Sticker outline…', '', 'outline', hasLayer], ['Drop shadow…', '', 'shadow', hasLayer], '-', ['Rasterize text', '', 'rasterize', () => activeLayer()?.type === 'text']],
  Adjust: [['Brightness, contrast, color…', '', 'adjust', hasLayer], ['Auto contrast', '', 'auto', hasLayer], '-', ['Blur…', '', 'blur', hasLayer], ['Sharpen…', '', 'sharpen', hasLayer], '-', ['Black & white', '', 'gray', hasLayer], ['Sepia', '', 'sepia', hasLayer], ['Invert', '', 'invert', hasLayer]],
  View: [['Zoom in', 'Ctrl +', 'zoomIn'], ['Zoom out', 'Ctrl −', 'zoomOut'], ['Fit on screen', 'Ctrl+0', 'fit'], ['Actual pixels (100%)', 'Ctrl+1', 'actual']],
  Help: [['Keyboard shortcuts', '', 'shortcuts'], ['About', '', 'about']],
};
let openMenu = null;
function showMenu(m) {
  const dd = $('#menuDropdown'); dd.innerHTML = '';
  MENUS[m.dataset.menu].forEach(it => {
    if (it === '-') { const s = document.createElement('div'); s.className = 'sep'; dd.appendChild(s); return; }
    const [label, kbd, cmd, en] = it, el = document.createElement('div');
    el.className = 'item' + (en && !en() ? ' disabled' : ''); el.innerHTML = `<span>${label}</span><span class="kbd">${kbd}</span>`;
    el.addEventListener('click', () => { closeMenu(); CMDS[cmd](); }); dd.appendChild(el);
  });
  const r = m.getBoundingClientRect(); dd.classList.remove('hidden'); dd.style.left = Math.max(4, Math.min(r.left, innerWidth - dd.offsetWidth - 4)) + 'px'; dd.style.top = (r.bottom + 2) + 'px';
  document.querySelectorAll('.menu').forEach(x => x.classList.toggle('open', x === m)); openMenu = m.dataset.menu;
}
function closeMenu() { if (!openMenu) return; $('#menuDropdown').classList.add('hidden'); document.querySelectorAll('.menu').forEach(x => x.classList.remove('open')); openMenu = null; }
document.querySelectorAll('.menu').forEach(m => {
  m.addEventListener('pointerdown', e => { e.stopPropagation(); if (openMenu === m.dataset.menu) closeMenu(); else showMenu(m); });
  m.addEventListener('pointerenter', e => { if (openMenu && openMenu !== m.dataset.menu && e.pointerType === 'mouse') showMenu(m); });
});
document.addEventListener('pointerdown', e => { if (openMenu && !$('#menuDropdown').contains(e.target)) closeMenu(); });
$('#undoBtn').addEventListener('click', undo); $('#redoBtn').addEventListener('click', redo); $('#exportBtn').addEventListener('click', () => exportImage('png'));

/* ---------- keyboard, paste, drop ---------- */
window.addEventListener('keydown', e => {
  if (Modal.open) {
    if (e.key === 'Escape') { e.preventDefault(); Modal.cancel(); }
    else if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { const p = $('#modal .modal-foot .primary'); if (p) { e.preventDefault(); p.click(); } }
    return;
  }
  const tag = e.target.tagName, typing = tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !['range', 'checkbox', 'color', 'button'].includes(e.target.type));
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod) {
    let done = true;
    switch (k) {
      case 'z': e.shiftKey ? redo() : undo(); break; case 'y': redo(); break;
      case 'a': if (typing) done = false; else selectAll(); break; case 'd': deselect(); break;
      case 'c': if (typing) done = false; else copyCmd(); break; case 'v': done = false; break;
      case 'j': copySel(e.shiftKey); break; case 'e': mergeDown(); break;
      case 's': e.shiftKey ? exportImage('png') : saveProject(); break; case 'o': openFiles('open'); break;
      case 'n': e.shiftKey ? CMDS.newLayer() : cmdNew(false); break;
      case '0': fitView(); break; case '1': actualPixels(); break; case '=': case '+': zoomCenter(1.25); break; case '-': zoomCenter(0.8); break;
      default: done = false;
    }
    if (done) e.preventDefault(); return;
  }
  if (typing) { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.key === ' ') { if (!spaceDown) { spaceDown = true; view.style.cursor = 'grab'; } e.preventDefault(); return; }
  if (e.key === 'Enter' && App.tool === 'crop') { applyCrop(Crop.rect); return; }
  if (e.key === 'Escape') { if (Crop.rect) Crop.rect = null; else App.sel = null; closeMenu(); requestRender(false); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') { if (App.sel) deleteSel(); e.preventDefault(); return; }
  if (e.key.startsWith('Arrow') && App.tool === 'move') { const L = activeLayer(); if (!L || L.isBg) return; const s = e.shiftKey ? 10 : 1; if (e.key === 'ArrowLeft') L.x -= s; if (e.key === 'ArrowRight') L.x += s; if (e.key === 'ArrowUp') L.y -= s; if (e.key === 'ArrowDown') L.y += s; updatePropFields(L); requestRender(); scheduleSave('Nudge'); e.preventDefault(); return; }
  if (e.key === '[' || e.key === ']') { const o = App.tool === 'eraser' ? App.eraser : App.brush; o.size = clamp(Math.round(o.size * (e.key === ']' ? 1.15 : 0.87)) + (e.key === ']' ? 1 : 0), 1, 500); renderOptions(); requestRender(false); return; }
  if (e.altKey) return;
  const t = TOOLS.find(x => x !== '-' && x[1] === k); if (t) { setTool(t[0]); return; }
  if (k === 'x') swapColors(); if (k === 'd') { setFg('#000000'); setBg('#ffffff'); }
});
window.addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; updateCursor(); } });
window.addEventListener('blur', () => { spaceDown = false; });
window.addEventListener('paste', e => {
  const tag = document.activeElement && document.activeElement.tagName; if (tag === 'TEXTAREA' || tag === 'INPUT') return;
  const files = [...(e.clipboardData ? e.clipboardData.files : [])].filter(f => (f.type || '').startsWith('image/'));
  if (files.length) { e.preventDefault(); handleFiles(files, 'place'); } else if (pasteInternal()) e.preventDefault();
});
const vp = $('#viewport'); let dragDepth = 0;
vp.addEventListener('dragenter', e => { if ([...e.dataTransfer.types].includes('Files')) { dragDepth++; $('#dropHint').classList.remove('hidden'); } });
vp.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('#dropHint').classList.add('hidden'); });
vp.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
vp.addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; $('#dropHint').classList.add('hidden'); if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files, 'place'); });
window.addEventListener('beforeunload', e => { if (App.dirty) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('resize', () => { resizeView(); });
new ResizeObserver(() => resizeView()).observe(vp);

/* ---------- start ---------- */
buildToolbar(); setFg('#000000'); setBg('#ffffff');
resizeView(); newDocument(1080, 1080, '#ffffff', 'Untitled'); setTool('move');
if (document.fonts) ['700 40px Poppins', '400 40px Poppins', '700 40px Cairo'].forEach(f => document.fonts.load(f).catch(() => {}));
cmdNew(true);
window.PixelStudio = { App, CMDS, arrangeGrid, placeImage, saveState };
})();
