/* Bubblereel film: turns scenes + voice into one MP4, entirely inside the browser. */
import { buildPainting, paint, drawAir, rng } from './scenes.js?v=12';

let MB = null; const bunny = async () => MB || (MB = await import('./lib/mediabunny.min.js'));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const breathe = (() => { const ch = new MessageChannel(), q = []; ch.port1.onmessage = () => { const f = q.shift(); f && f(); }; return () => new Promise(r => { q.push(r); ch.port2.postMessage(0); }); })(); // keeps working in a hidden tab

export const SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080] };

/* ---------- picture -> moving 3D shot (WebGL) ---------- */
const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D img, dep; uniform vec2 cov, pan; uniform vec3 cam; uniform float zoom, deep, glow;
float D(vec2 u){ return texture(dep, clamp(u, .002, .998)).r; }
void main(){
  vec2 u = (v-.5)*cov/zoom + .5 + pan;
  if (deep > .5) {
    vec2 dir = (cam.xy + (v-.5)*cam.z) * cov; float h = 1., s = 1./20.;
    for (int i=0;i<20;i++){ if (D(u - dir*(h-.45)) >= h) break; h -= s; }
    float lo = h, hi = h + s; for (int i=0;i<5;i++){ float m=(lo+hi)*.5; if (D(u - dir*(m-.45)) >= m) lo=m; else hi=m; }
    u -= dir*(lo-.45);
  }
  vec3 c = texture(img, clamp(u, .001, .999)).rgb;
  o = vec4(c * (1. + glow), 1.);
}`;
class Lens {
  constructor(W, H) {
    this.cv = mk(W, H); const gl = this.gl = this.cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2');
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || 'shader'); return x; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const n of ['img', 'dep', 'cov', 'pan', 'cam', 'zoom', 'deep', 'glow']) this.u[n] = gl.getUniformLocation(p, n); gl.uniform1i(this.u.img, 0); gl.uniform1i(this.u.dep, 1); gl.viewport(0, 0, W, H); this.W = W; this.H = H;
  }
  tex(src, w, h) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  draw(S, s) {
    const gl = this.gl, U = this.u; if (gl.isContextLost()) throw new Error('graphics reset'); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S.depTex || S.tex);
    const ia = S.w / S.h, sa = this.W / this.H, c = sa > ia ? [1, ia / sa] : [sa / ia, 1];
    gl.uniform2f(U.cov, c[0], c[1]); gl.uniform2f(U.pan, s.pan[0], s.pan[1]); gl.uniform3f(U.cam, s.cam[0], s.cam[1], s.cam[2]); gl.uniform1f(U.zoom, s.zoom); gl.uniform1f(U.deep, S.depTex ? 1 : 0); gl.uniform1f(U.glow, s.glow); gl.drawArrays(gl.TRIANGLES, 0, 3); return this.cv;
  }
  free(t) { t && this.gl.deleteTexture(t); }
}
// Soften the depth map a little so edges bend instead of tearing.
function softDepth(d) {
  const { w, h } = d, a = Float32Array.from(d.data), b = new Float32Array(w * h), R = Math.max(1, Math.round(Math.min(w, h) / 130));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = -R; k <= R; k++) { const v = a[y * w + clamp(x + k, 0, w - 1)]; if (v > m) m = v; } b[y * w + x] = m; }
  const box = (s, o, n, m, sx, sy) => { for (let j = 0; j < m; j++) { let acc = 0; const at = i => s[(sy ? clamp(i, 0, n - 1) * w + j : j * w + clamp(i, 0, n - 1))]; for (let i = -R; i <= R; i++) acc += at(i); for (let i = 0; i < n; i++) { o[sy ? i * w + j : j * w + i] = acc / (2 * R + 1); acc += at(i + R + 1) - at(i - R); } } };
  box(b, a, w, h, 1, 0); box(a, b, h, w, 0, 1); box(b, a, w, h, 1, 0); box(a, b, h, w, 0, 1); return { w, h, data: Uint8Array.from(b, v => clamp(Math.round(v), 0, 255)) };
}

const MOVES = {
  push: u => ({ zoom: 1.07 + .13 * u, cam: [.004, .006 - .012 * u, .075 * u], pan: [0, 0] }),
  pull: u => ({ zoom: 1.2 - .13 * u, cam: [-.004, -.006 + .012 * u, .075 * (1 - u)], pan: [0, 0] }),
  left: u => ({ zoom: 1.13, cam: [.032 - .064 * u, .004, .01], pan: [.014 - .028 * u, 0] }),
  right: u => ({ zoom: 1.13, cam: [-.032 + .064 * u, .004, .01], pan: [-.014 + .028 * u, 0] }),
  rise: u => ({ zoom: 1.12 + .03 * u, cam: [.006, .03 - .06 * u, .02 * u], pan: [0, .016 - .032 * u] }),
};
export function pickMove(text, i) {
  const t = String(text || '');
  if (/pull|zoom out|reveal|backs? away|wide/i.test(t)) return 'pull'; if (/zoom in|push|closer|toward|approach/i.test(t)) return 'push'; if (/ris(e|ing)|climb|up\b|soar|fly|crane|tilt/i.test(t)) return 'rise'; if (/left/i.test(t)) return 'left'; if (/right/i.test(t)) return 'right';
  return ['push', 'right', 'rise', 'pull', 'left'][i % 5];
}

/* ---------- AI clip reader ---------- */
async function openClip(blob) {
  try {
    const M = await bunny(), input = new M.Input({ source: new M.BlobSource(blob), formats: M.ALL_FORMATS }), tr = await input.getPrimaryVideoTrack();
    if (!tr || !(await tr.canDecode())) throw new Error('cannot decode'); const dur = await tr.computeDuration(), sink = new M.CanvasSink(tr, { poolSize: 4 });
    let it = null, last = null;
    return { dur, start(times) { it = sink.canvasesAtTimestamps(times); }, async next() { const r = await it.next(); if (!r.done && r.value) last = r.value.canvas; return last; }, close() { try { it && it.return && it.return(); } catch (_) {} try { input.dispose && input.dispose(); } catch (_) {} } };
  } catch (_) { // slower road: let a <video> element do the decoding
    const v = document.createElement('video'), url = URL.createObjectURL(blob); v.muted = true; v.playsInline = true; v.preload = 'auto'; await new Promise((a, b) => { v.onloadeddata = a; v.onerror = () => b(new Error('clip')); setTimeout(() => b(new Error('clip')), 15000); v.src = url; });
    const c = mk(v.videoWidth, v.videoHeight), x = c.getContext('2d'); let ts = [], i = 0;
    return { dur: v.duration, start(t) { ts = [...t]; i = 0; }, async next() { const t = ts[Math.min(i++, ts.length - 1)] || 0; if (Math.abs(v.currentTime - t) > .008) await new Promise(r => { const k = setTimeout(r, 1200); v.onseeked = () => { clearTimeout(k); r(); }; v.currentTime = t; }); x.drawImage(v, 0, 0); return c; }, close() { v.removeAttribute('src'); URL.revokeObjectURL(url); } };
  }
}

/* ---------- captions ---------- */
export const isRTL = s => /[\u0590-\u08FF\uFB1D-\uFEFC]/.test(s || '');
export function timeWords(text, t0, t1) { // spreads words over the spoken time by their length
  const ws = String(text || '').trim().split(/\s+/).filter(Boolean), cost = ws.map(w => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2.3 + (/[.!?…؟]$/.test(w) ? 4.5 : /[,;:،؛—-]$/.test(w) ? 2.4 : 0)), sum = cost.reduce((a, b) => a + b, 0) || 1; let t = t0;
  return ws.map((w, i) => { const d = (t1 - t0) * cost[i] / sum, r = { w, a: t, b: t + d }; t += d; return r; });
}
export function chunkWords(words) {
  const out = []; let cur = []; const rtl = words.some(w => isRTL(w.w)), maxW = rtl ? 4 : 3, maxC = rtl ? 24 : 17, len = a => a.reduce((n, w) => n + w.w.length + 1, 0);
  for (const w of words) { if (cur.length && (cur.length >= maxW || len(cur) + w.w.length > maxC)) { out.push(cur); cur = []; } cur.push(w); if (/[.!?…,;:؟،]$/.test(w.w) && cur.length > 1) { out.push(cur); cur = []; } }
  if (cur.length) { if (cur.length === 1 && out.length && len(out[out.length - 1]) + cur[0].w.length <= maxC + 5 && !/[.!?]$/.test(out[out.length - 1].slice(-1)[0].w)) out[out.length - 1].push(cur[0]); else out.push(cur); }
  return out.map((c, i, all) => ({ words: c, rtl, a: c[0].a, b: i + 1 < all.length ? all[i + 1][0].a : c[c.length - 1].b + .25 }));
}
function drawCaption(ctx, W, H, chunk, t) {
  const land = W > H, base = land ? W * .046 : W * (W === H ? .072 : .088), y = H * (land ? .85 : W === H ? .84 : .715), fam = chunk.rtl ? '"Vazirmatn","Noto Naskh Arabic","Segoe UI",sans-serif' : '"Rubik","Segoe UI",Arial,sans-serif';
  const txt = chunk.words.map(w => w.w); ctx.save(); ctx.font = `800 ${base}px ${fam}`; const full = ctx.measureText(txt.join(' ')).width, fs = Math.min(base, base * W * .88 / Math.max(1, full)); ctx.font = `800 ${fs}px ${fam}`;
  const k = clamp((t - chunk.a) / .13, 0, 1), pop = .86 + .14 * (1 - Math.pow(1 - k, 3)); ctx.translate(W / 2, y); ctx.scale(pop, pop); ctx.globalAlpha = Math.min(1, .35 + k); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.miterLimit = 2; ctx.strokeStyle = 'rgba(8,16,20,.95)'; ctx.lineWidth = fs * .2; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = fs * .22; ctx.shadowOffsetY = fs * .05;
  if (chunk.rtl) { ctx.direction = 'rtl'; ctx.textAlign = 'center'; const s = txt.join(' '); ctx.strokeText(s, 0, 0); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff'; ctx.fillText(s, 0, 0); }
  else { ctx.direction = 'ltr'; ctx.textAlign = 'left'; const sp = ctx.measureText(' ').width, ws = txt.map(w => ctx.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); let x = -tot / 2; const xs = ws.map(w => { const r = x; x += w + sp; return r; }); txt.forEach((w, i) => ctx.strokeText(w, xs[i], 0)); ctx.shadowColor = 'transparent'; txt.forEach((w, i) => { const q = chunk.words[i]; ctx.fillStyle = t >= q.a && (t < q.b || i === txt.length - 1) ? '#ffc93c' : '#fff'; ctx.fillText(w, xs[i], 0); }); }
  ctx.restore();
}
export async function loadFonts(sample = '') { try { await Promise.race([Promise.all([document.fonts.load('800 60px Rubik', 'Aa' + sample), isRTL(sample) ? document.fonts.load('800 60px Vazirmatn', sample) : 0]), new Promise(r => setTimeout(r, 5000))]); } catch (_) {} }

/* ---------- the stage: draws any moment of the film ---------- */
const FADE = .42;
export class Stage {
  constructor(ratio, scale = 1) { const [w, h] = SIZES[ratio]; this.W = Math.round(w * scale / 2) * 2; this.H = Math.round(h * scale / 2) * 2; this.cv = mk(this.W, this.H); this.ctx = this.cv.getContext('2d', { alpha: false }); this.tmp = mk(this.W, this.H); this.tx = this.tmp.getContext('2d', { alpha: false }); this.lens = null; this.items = []; this.vig = null; try { this.lens = new Lens(this.W, this.H); } catch (_) { this.lens = null; } }
  async load(scenes, fps) {
    let t = 0; this.items = [];
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i], it = { ...s, i, start: t, end: t + s.dur, type: 'paint', move: MOVES[s.move] || MOVES.push, crop: s.crop || null };
      const span = s.dur + (i + 1 < scenes.length ? FADE : 0);
      if (s.kind === 'clip' && s.clip) { try { const c = it.reader = await openClip(s.clip), rate = clamp(c.dur / span, .62, 1.15), n = Math.ceil(span * fps) + 2; c.start(Array.from({ length: n }, (_, k) => Math.min(c.dur - .045, k / fps * rate))); it.type = 'clip'; } catch (_) { it.reader = null; } }
      if (it.type !== 'clip' && s.picture) { try { const bm = it.bm = await createImageBitmap(s.picture); it.w = bm.width; it.h = bm.height; it.type = 'pic'; if (this.lens) { it.tex = this.lens.tex(bm); if (s.depth) { const d = softDepth(s.depth); it.depTex = this.lens.tex(d.data, d.w, d.h); } } } catch (_) { it.type = 'paint'; } }
      if (it.type === 'paint') it.P = buildPainting(s.theme, this.W, this.H);
      this.items.push(it); t += s.dur;
    }
    this.dur = t; const v = this.vig = mk(this.W, this.H), x = v.getContext('2d'), g = x.createRadialGradient(this.W / 2, this.H * .47, Math.min(this.W, this.H) * .42, this.W / 2, this.H / 2, Math.hypot(this.W, this.H) * .56); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = g; x.fillRect(0, 0, this.W, this.H); const b = x.createLinearGradient(0, this.H * .55, 0, this.H); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,0,0,.34)'); x.fillStyle = b; x.fillRect(0, 0, this.W, this.H);
  }
  async one(ctx, it, t) {
    const { W, H } = this, u = clamp(t / (it.dur + FADE), 0, 1);
    if (it.type === 'clip') { const f = await it.reader.next(); if (f) { const z = 1.02 + .035 * u, k = Math.max(W / f.width, H / f.height) * z; ctx.drawImage(f, (W - f.width * k) / 2, (H - f.height * k) / 2, f.width * k, f.height * k); } return; }
    if (it.type === 'pic') {
      const m = it.move(u), c = it.crop; if (c) { m.zoom *= c.z; m.pan = [m.pan[0] + c.x, m.pan[1] + c.y]; } m.glow = .025 * Math.sin(t * .9 + it.i);
      if (this.lens) { if (!it.depTex) m.pan = [m.pan[0] + m.cam[0] * .6, m.pan[1] + m.cam[1] * .6]; ctx.drawImage(this.lens.draw(it, m), 0, 0); }
      else { const k = Math.max(W / it.w, H / it.h) * m.zoom, px = (m.pan[0] + m.cam[0] * .6) * it.w * k, py = (m.pan[1] + m.cam[1] * .6) * it.h * k; ctx.drawImage(it.bm, (W - it.w * k) / 2 - px, (H - it.h * k) / 2 - py, it.w * k, it.h * k); }
      if (it.air && it.air !== 'none') drawAir(ctx, W, H, t, it.air); return;
    }
    paint(ctx, it.P, t, it.dur + FADE);
  }
  async draw(T, captions = true) {
    const { ctx, W, H, items } = this; let i = items.findIndex(x => T < x.end); if (i < 0) i = items.length - 1; const it = items[i], t = T - it.start, prev = items[i - 1];
    if (prev && t < FADE) { await this.one(ctx, prev, prev.dur + t); await this.one(this.tx, it, t); const a = t / FADE; ctx.globalAlpha = a * a * (3 - 2 * a); ctx.drawImage(this.tmp, 0, 0); ctx.globalAlpha = 1; }
    else await this.one(ctx, it, t);
    ctx.drawImage(this.vig, 0, 0);
    if (captions && it.caps) { const c = it.caps.find(c => t >= c.a && t < c.b); if (c) drawCaption(ctx, W, H, c, t); }
    const out = this.dur - T; if (out < .4) { ctx.fillStyle = `rgba(0,0,0,${clamp(1 - out / .4, 0, 1) * .96})`; ctx.fillRect(0, 0, W, H); }
  }
  close() { for (const it of this.items) { it.reader && it.reader.close(); it.bm && it.bm.close && it.bm.close(); if (this.lens) { this.lens.free(it.tex); this.lens.free(it.depTex); } } try { const e = this.lens && this.lens.gl.getExtension('WEBGL_lose_context'); e && e.loseContext(); } catch (_) {} this.items = []; }
}

/* ---------- sound: voice + nature sounds made from noise. Never music. ---------- */
export async function mixSound({ dur, voices, nature, cuts }) {
  const sr = 48000, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new OAC(2, Math.ceil((dur + .05) * sr), sr), R = rng(4242), out = c.createGain(); out.connect(c.destination);
  const V = c.createGain(), hp = c.createBiquadFilter(), pr = c.createBiquadFilter(), cp = c.createDynamicsCompressor(); hp.type = 'highpass'; hp.frequency.value = 75; pr.type = 'peaking'; pr.frequency.value = 3200; pr.Q.value = .8; pr.gain.value = 2.2; cp.threshold.value = -20; cp.ratio.value = 2.6; cp.attack.value = .004; cp.release.value = .16; V.gain.value = 1.15; hp.connect(pr).connect(cp).connect(V).connect(out);
  for (const v of voices) { const b = c.createBuffer(1, v.audio.length, v.rate); b.copyToChannel(v.audio, 0); const s = c.createBufferSource(); s.buffer = b; s.connect(hp); s.start(v.at); }
  const noise = (sec, soft) => { const b = c.createBuffer(2, Math.ceil(sec * sr), sr); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; if (soft) { l = (l + .02 * w) / 1.02; d[i] = l * 3.4; } else d[i] = w; } const f = Math.min(d.length >> 2, sr); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[d.length - f + i] * (1 - k); } } return b; };
  const loop = (b, node, end = 1) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = b.duration - end; s.connect(node); s.start(0); return s; };
  const flt = (type, f, q = .7) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const bed = c.createGain(); bed.gain.setValueAtTime(0, 0); bed.gain.linearRampToValueAtTime(1, .8); bed.gain.setValueAtTime(1, Math.max(.8, dur - 1)); bed.gain.linearRampToValueAtTime(0, dur); bed.connect(out);
  const swell = (g, lo, hi, step) => { g.gain.setValueAtTime(lo, 0); let t = 0, up = true; while (t < dur) { const n = t + step * (.7 + R() * .7); g.gain.linearRampToValueAtTime(up ? hi * (.7 + R() * .3) : lo, n); t = n; up = !up; } };
  if (nature === 'wind' || nature === 'birds') { const g = c.createGain(), f = flt('bandpass', 420, .55); swell(g, nature === 'wind' ? .06 : .05, nature === 'wind' ? .24 : .1, 2.6); loop(noise(6, true), f); f.connect(g).connect(bed); }
  if (nature === 'rain') { const g = c.createGain(), f = flt('highpass', 1100), l = flt('lowpass', 7800); g.gain.value = .042; loop(noise(5, false), f); f.connect(l).connect(g).connect(bed); const g2 = c.createGain(); g2.gain.value = .07; const f2 = flt('lowpass', 420); loop(noise(5, true), f2); f2.connect(g2).connect(bed); }
  if (nature === 'sea') { const g = c.createGain(), f = flt('lowpass', 900); swell(g, .035, .17, 3.4); loop(noise(7, true), f); f.connect(g).connect(bed); const h = c.createGain(), k = flt('highpass', 2200); swell(h, .002, .017, 3.4); loop(noise(5, false), k); k.connect(h).connect(bed); }
  if (nature === 'fire') { const g = c.createGain(), f = flt('lowpass', 320); g.gain.value = .13; loop(noise(5, true), f); f.connect(g).connect(bed); const n = noise(.05, false); for (let t = .2; t < dur; t += .05 + R() * .32) { const s = c.createBufferSource(), a = c.createGain(), q = flt('bandpass', 1400 + R() * 3200, 2.2); s.buffer = n; a.gain.setValueAtTime(.02 + R() * .09, t); a.gain.exponentialRampToValueAtTime(.0004, t + .018 + R() * .03); s.connect(q).connect(a).connect(bed); s.start(t); s.stop(t + .05); } }
  if (nature === 'birds') for (let t = .7; t < dur - .6; t += .9 + R() * 2.3) { const f0 = 2500 + R() * 1900, n = 2 + Math.floor(R() * 4), pan = c.createStereoPanner ? c.createStereoPanner() : null; if (pan) { pan.pan.value = R() * 1.6 - .8; pan.connect(bed); } for (let j = 0; j < n; j++) { const o = c.createOscillator(), a = c.createGain(), at = t + j * (.09 + R() * .05); o.frequency.setValueAtTime(f0 * (.92 + R() * .2), at); o.frequency.exponentialRampToValueAtTime(f0 * (1.1 + R() * .3), at + .035); o.frequency.exponentialRampToValueAtTime(f0 * .9, at + .075); a.gain.setValueAtTime(.0001, at); a.gain.linearRampToValueAtTime(.05, at + .012); a.gain.exponentialRampToValueAtTime(.0001, at + .08); o.connect(a).connect(pan || bed); o.start(at); o.stop(at + .09); } }
  if (nature !== 'off') for (const t of cuts || []) { const s = c.createBufferSource(), f = flt('bandpass', 400, .9), a = c.createGain(), at = Math.max(0, t - .1); s.buffer = noise(.6, false); f.frequency.setValueAtTime(350, at); f.frequency.exponentialRampToValueAtTime(2600, at + .24); f.frequency.exponentialRampToValueAtTime(700, at + .5); a.gain.setValueAtTime(.0001, at); a.gain.linearRampToValueAtTime(.045, at + .2); a.gain.exponentialRampToValueAtTime(.0001, at + .5); s.connect(f).connect(a).connect(out); s.start(at); s.stop(at + .55); }
  const buf = await c.startRendering(); let pk = 0; for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i += 3) { const v = Math.abs(d[i]); if (v > pk) pk = v; } }
  if (pk > .97) { const k = .95 / pk; for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= k; } } return buf;
}

/* ---------- save ---------- */
const FPS = 30;
async function encode(film, scale, { onProgress, signal, soft }) {
  const M = await bunny(), st = new Stage(film.ratio, scale); let output = null;
  try {
    await st.load(film.scenes, FPS); const big = scale >= .99, rate = big ? 4e6 : 2.5e6, how = soft ? { hardwareAcceleration: 'prefer-software' } : {};
    const vcodec = (await M.canEncodeVideo('avc', { width: st.W, height: st.H, bitrate: rate, ...how })) ? 'avc' : null; if (!vcodec) throw new Error('no H.264 here');
    const acodec = !film.sound ? null : (await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 160000 })) ? 'aac' : (await M.canEncodeAudio('opus', { numberOfChannels: 2, sampleRate: 48000, bitrate: 128000 })) ? 'opus' : null; if (film.sound && !acodec) throw new Error('no sound encoder here');
    output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
    const vs = new M.CanvasSource(st.cv, { codec: vcodec, bitrate: rate, keyFrameInterval: 5, latencyMode: 'quality', ...how }); output.addVideoTrack(vs, { frameRate: FPS }); let as = null; if (acodec) { as = new M.AudioBufferSource({ codec: acodec, bitrate: acodec === 'aac' ? 160000 : 128000 }); output.addAudioTrack(as); }
    try { output.setMetadataTags({ title: film.title || 'My video', comment: 'Made with AI' }); } catch (_) {}
    await output.start(); const N = Math.max(1, Math.round(st.dur * FPS)); let sent = 0;
    const sendSound = async upto => { if (!as) return; const b = film.sound, sr = b.sampleRate, end = Math.min(b.length, Math.round(upto * sr)); while (sent < end) { const n = Math.min(sr, end - sent), p = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr }); for (let ch = 0; ch < 2; ch++) p.copyToChannel(b.getChannelData(ch).subarray(sent, sent + n), ch); await as.add(p); sent += n; } };
    for (let f = 0; f < N; f++) { if (signal && signal.aborted) throw Object.assign(new Error('stop'), { code: 'stop' }); if (f % FPS === 0) await sendSound(f / FPS + 1); await st.draw(f / FPS); await vs.add(f / FPS, 1 / FPS); if (f % 4 === 0) { onProgress && onProgress(f / N, st.cv); await breathe(); } }
    await sendSound(st.dur); await output.finalize(); const blob = new Blob([output.target.buffer], { type: 'video/mp4' }); output = null; if (blob.size < 5000) throw new Error('empty file'); return { blob, w: st.W, h: st.H, dur: st.dur, ext: 'mp4' };
  } finally { if (output) { try { await output.cancel(); } catch (_) {} } st.close(); }
}
// Old browsers: play the film once and record it.
async function record(film, scale, { onProgress, signal }) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw new Error('This browser cannot save video. Open Bubblereel in Chrome, Edge or Brave.');
  const st = new Stage(film.ratio, scale), ac = new (window.AudioContext || window.webkitAudioContext)(); try {
    await st.load(film.scenes, FPS); await ac.resume(); const dst = ac.createMediaStreamDestination(), vs = st.cv.captureStream(FPS), src = film.sound ? ac.createBufferSource() : null; if (src) { src.buffer = film.sound; src.connect(dst); }
    const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || ''; const mr = new MediaRecorder(new MediaStream([...vs.getVideoTracks(), ...dst.stream.getAudioTracks()]), { mimeType: type || undefined, videoBitsPerSecond: 4e6 }), parts = []; mr.ondataavailable = e => e.data && e.data.size && parts.push(e.data);
    await st.draw(0); const over = new Promise(r => mr.onstop = r); mr.start(500); src && src.start(); const t0 = performance.now(); for (;;) { const T = (performance.now() - t0) / 1000; if (T >= st.dur || (signal && signal.aborted)) break; await st.draw(T); onProgress && onProgress(T / st.dur, st.cv); await new Promise(r => setTimeout(r, 12)); } mr.stop(); await over; if (signal && signal.aborted) throw Object.assign(new Error('stop'), { code: 'stop' }); const t = (mr.mimeType || type || 'video/webm').split(';')[0]; return { blob: new Blob(parts, { type: t }), w: st.W, h: st.H, dur: st.dur, ext: t.includes('mp4') ? 'mp4' : 'webm' };
  } finally { st.close(); ac.close().catch(() => {}); }
}
const seal = () => { let h = 5381; for (const c of location.hostname) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return h === 3962527758 || /^(localhost|127\.0\.0\.1)$|\.translate\.goog$/.test(location.hostname); };
export async function saveFilm(film, opts) {
  if (!seal()) throw new Error('cannot save video here');
  const plans = film.hd === false ? [[encode, 2 / 3, false], [encode, 2 / 3, true], [record, 2 / 3]] : [[encode, 1, false], [encode, 2 / 3, false], [encode, 2 / 3, true], [record, 2 / 3]]; let last;
  for (const [fn, scale, soft] of plans) { try { return await fn(film, scale, { ...opts, soft }); } catch (e) { if (e.code === 'stop') throw e; last = e; console.warn('Bubblereel: save plan failed, trying the next one.', e.message || e); } }
  throw last;
}
