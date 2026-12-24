/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
/* How a viral clip looks: a sharp picture, a soft blurred background, small zooms on loud moments, a title and word-by-word captions.
   The preview and the saved file are both drawn here, so they always look the same. All sizes are for a 1080 x 1920 picture. */
import { Backdrop } from './backdrop.js?v=1';
export const W = 1080, H = 1920;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
export const isRTL = s => /[\u0590-\u08FF\uFB1D-\uFEFC]/.test(s || '');
const family = (rtl, loud) => rtl ? '"Vazirmatn","Noto Naskh Arabic","Segoe UI",sans-serif' : loud ? '"Rubik","Segoe UI",Arial,sans-serif' : '"TikTok Sans","Segoe UI",Arial,sans-serif';
export async function loadFonts() { try { await Promise.race([Promise.all([document.fonts.load('700 60px "TikTok Sans"', 'AaЖж'), document.fonts.load('800 60px Rubik', 'AaЖж'), document.fonts.load('800 60px Vazirmatn', 'ابێ')]), new Promise(r => setTimeout(r, 5000))]); } catch (_) {} }

/* Where the picture goes, and which part of the video is used. "sharp" cuts a wide video to a square: 1080 lines of a Full HD video fill 1080 lines of the clip, so nothing is stretched. */
export function layout(pic, w, h) {
  const a = w / h, t = pic === 'fill' ? W / H : pic === 'sharp' ? clamp(a, W / H, 1) : a, cw = Math.min(w, h * t), ch = Math.min(h, w / t); let bw = W, bh = W / t; if (bh > H) { bh = H; bw = H * t; }
  const full = bh > H * .84, y = full ? (H - bh) / 2 : clamp(H / 2 - bh / 2 - 90, 250, H); return { crop: [(w - cw) / 2, (h - ch) / 2, cw, ch], box: [(W - bw) / 2, y, bw, bh], full, up: bw / cw, title: full ? 330 : y - 118, caps: full ? 1320 : Math.min(y + bh + 112, 1500) };
}

/* ---------- words ---------- */
export function chunks(words, style = 'plain') { // a few words at a time, a new group after every pause
  const calm = style === 'plain' || style === 'clean';
  const out = [], rtl = words.some(w => isRTL(w.w)), most = style === 'one' ? 1 : calm ? 5 : rtl ? 4 : 3, wide = calm ? 27 : rtl ? 24 : 16, len = a => a.reduce((n, w) => n + w.w.length + 1, 0); let cur = []; const push = () => { if (cur.length) out.push(cur); cur = []; };
  for (const w of words) { if (cur.length && (w.a - cur[cur.length - 1].b > .4 || cur.length >= most || len(cur) + w.w.length > wide)) push(); cur.push(w); if (/[.!?…؟]$/.test(w.w) || (calm && cur.length > 1 && /[,;:،]$/.test(w.w))) push(); } push();
  if (calm) for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i]; if (b.length === 1 && a.length > 3 && b[0].a - a[a.length - 1].b < .4 && !/[.!?…؟]$/.test(a[a.length - 1].w)) b.unshift(a.pop()); } // no single word left alone
  return out.map((c, i) => ({ words: style === 'plain' ? c.map(w => ({ ...w, w: w.w.replace(/[.,;:،…]+$/, '') })) : c, rtl, i, a: c[0].a, b: Math.min(c[c.length - 1].b + .35, i + 1 < out.length ? out[i + 1][0].a : 1e9) }));
}
const TINT = { pop: '#ffdd1f', green: '#4dff6a', one: '#ffdd1f' };
function drawCaption(x, c, t, y, style = 'plain') {
  if (style === 'plain') { const txt = c.words.map(w => w.w).join(' '); let fs = c.rtl ? 66 : 64; x.save(); x.direction = c.rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `700 ${fs}px ${family(c.rtl)}`; fs = Math.min(fs, fs * 960 / Math.max(1, x.measureText(txt).width)); x.font = `700 ${fs}px ${family(c.rtl)}`; x.strokeStyle = 'rgba(0,0,0,.88)'; x.lineWidth = fs * .16; x.strokeText(txt, W / 2, y); x.fillStyle = '#fff'; x.fillText(txt, W / 2, y); x.restore(); return; } // like captions somebody typed: white, small letters, no tricks
  const clean = style === 'clean', box = style === 'box', base = (c.rtl ? 88 : 96) * (clean ? .66 : style === 'one' ? 1.5 : 1), txt = c.words.map(w => c.rtl || clean ? w.w : w.w.toUpperCase()); x.save(); x.font = `800 ${base}px ${family(c.rtl, !clean)}`; const fs = Math.min(base, base * 980 / Math.max(1, x.measureText(txt.join(' ')).width)); x.font = `800 ${fs}px ${family(c.rtl, !clean)}`;
  const k = clamp((t - c.a) / .1, 0, 1), pop = .88 + .12 * (1 - Math.pow(1 - k, 3)); x.translate(W / 2, y); x.scale(pop, pop); x.textBaseline = 'middle'; x.lineJoin = 'round'; x.miterLimit = 2; x.strokeStyle = '#000'; x.lineWidth = fs * .22; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = fs * .2; x.shadowOffsetY = fs * .06;
  const sp = x.measureText(' ').width * (box ? 1.9 : 1), ws = txt.map(w => x.measureText(w).width), all = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); x.direction = c.rtl ? 'rtl' : 'ltr'; x.textAlign = 'left'; let at = c.rtl ? all / 2 : -all / 2; const xs = ws.map(w => { if (c.rtl) { at -= w; const r = at; at -= sp; return r; } const r = at; at += w + sp; return r; });
  let now = -1; c.words.forEach((w, i) => { if (t >= w.a - .02) now = i; });
  if (clean) { x.shadowColor = 'transparent'; x.fillStyle = 'rgba(10,11,14,.74)'; x.beginPath(); x.roundRect(-all / 2 - fs * .5, -fs * .78, all + fs, fs * 1.5, fs * .34); x.fill(); txt.forEach((w, i) => { x.fillStyle = i <= now ? '#fff' : 'rgba(255,255,255,.62)'; x.fillText(w, xs[i], 0); }); x.restore(); return; } // calm subtitles
  if (box && now >= 0) { const s = x.shadowColor; x.shadowColor = 'transparent'; x.fillStyle = '#7a3cff'; x.beginPath(); x.roundRect(xs[now] - fs * .2, -fs * .64, ws[now] + fs * .4, fs * 1.24, fs * .24); x.fill(); x.shadowColor = s; }
  txt.forEach((w, i) => { if (!(box && i === now)) x.strokeText(w, xs[i], 0); }); x.shadowColor = 'transparent'; txt.forEach((w, i) => { x.fillStyle = i === now && !box && !(style === 'one' && c.i % 2) ? TINT[style] || TINT.pop : '#fff'; x.fillText(w, xs[i], 0); }); x.restore();
}
function drawTitle(x, text, y, alpha, over) { // plain white words, the way people type them in the app. over: the title lies on the picture itself
  const rtl = isRTL(text), words = text.trim().split(/\s+/); let fs = 74, lines; x.save(); x.globalAlpha = alpha; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (; fs >= 40; fs -= 4) { x.font = `700 ${fs}px ${family(rtl)}`; lines = ['']; for (const w of words) { const l = lines[lines.length - 1], n = l ? l + ' ' + w : w; if (l && x.measureText(n).width > 900) lines.push(w); else lines[lines.length - 1] = n; } if (lines.length <= 2 || (fs <= 50 && lines.length <= 3)) break; }
  if (lines.length > 1) { let best = null; const n = lines.length, cut = (i, left) => { if (left === 1) return [[words.slice(i).join(' ')]]; const out = []; for (let j = i + 1; j <= words.length - left + 1; j++) for (const r of cut(j, left - 1)) out.push([words.slice(i, j).join(' '), ...r]); return out; }; if (words.length < 16) for (const c of cut(0, n)) { const w = Math.max(...c.map(l => x.measureText(l).width)); if (!best || w < best.w) best = { w, c }; } if (best) lines = best.c; } // lines of about the same length
  lines = lines.slice(0, 3); const lh = fs * (rtl ? 1.5 : 1.24), top = y - lh * (lines.length - 1) / 2; x.lineJoin = 'round'; x.strokeStyle = over ? '#000' : 'rgba(0,0,0,.42)'; x.lineWidth = fs * (over ? .2 : .1); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 16; x.shadowOffsetY = 3; lines.forEach((l, i) => x.strokeText(l, W / 2, top + i * lh)); x.shadowColor = 'transparent'; x.fillStyle = '#fff'; lines.forEach((l, i) => x.fillText(l, W / 2, top + i * lh)); x.restore();
}
function drawName(x, text, L) { // the channel name, small, in a corner of the picture
  const [bx, by, , bh] = L.box; x.save(); x.font = `600 34px ${family(isRTL(text))}`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = 10; x.fillStyle = 'rgba(255,255,255,.88)'; x.fillText(text, bx + 34, L.full ? 1220 : by + bh - 34); x.restore();
}
/* The camera follows a face: it holds still, moves softly when the face moves, and jumps when the video cuts. path: [{ t, x, cut }], x from 0 (left) to 1 (right) */
export function aimAt(path, t) { let i = 0; while (i + 1 < path.length && path[i + 1].t <= t) i++; const p = path[i], q = path[i - 1]; if (!q || p.cut) return p.x; const u = clamp((t - p.t) / .7, 0, 1); return q.x + (p.x - q.x) * ease(u); }

/* ---------- sharpening on the graphics card (the CAS idea by AMD: strong on soft parts, careful on hard edges) ---------- */
class Crisp {
  constructor() {
    const gl = this.gl = (this.cv = new OffscreenCanvas(16, 16)).getContext('webgl', { alpha: false, antialias: false, depth: false, premultipliedAlpha: false }); if (!gl) throw new Error('no webgl');
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D s;uniform vec2 px;uniform float k;vec3 T(float x,float y){return texture2D(s,v+vec2(x,y)*px).rgb;}
      void main(){vec3 a=T(-1.,-1.),b=T(0.,-1.),c=T(1.,-1.),d=T(-1.,0.),e=T(0.,0.),f=T(1.,0.),g=T(-1.,1.),h=T(0.,1.),i=T(1.,1.);
      vec3 mn=min(min(min(d,e),min(f,b)),h);mn+=min(mn,min(min(a,c),min(g,i)));vec3 mx=max(max(max(d,e),max(f,b)),h);mx+=max(mx,max(max(a,c),max(g,i)));
      vec3 w=sqrt(clamp(min(mn,2.-mx)/max(mx,vec3(1e-4)),0.,1.))*(-1./mix(9.,4.8,k));gl_FragColor=vec4(clamp(((b+d+f+h)*w+e)/(1.+4.*w),0.,1.),1.);}`));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); this.px = gl.getUniformLocation(p, 'px'); this.k = gl.getUniformLocation(p, 'k');
  }
  run(src, up) { const { gl, cv } = this, w = src.width, h = src.height; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); const r = clamp(up * .72, 1, 1.6); gl.uniform2f(this.px, r / w, r / h); gl.uniform1f(this.k, clamp(.3 + (up - 1) * .7, .3, 1)); gl.drawArrays(gl.TRIANGLES, 0, 3); if (gl.isContextLost()) throw new Error('graphics card reset'); return cv; }
}

let quick = null; // is the graphics card fast enough to sharpen every picture? Measured once.
function crisp() {
  if (quick === false) return null; try { const c = new Crisp(); if (quick == null) { const t = new OffscreenCanvas(1080, 1080), x = t.getContext('2d'), px = new Uint8Array(4); let t0 = 0; for (let i = 0; i < 4; i++) { if (i === 1) t0 = performance.now(); x.fillStyle = `hsl(${i * 80} 60% 50%)`; x.fillRect(i * 200, 0, 500, 1080); c.run(t, 1.5); c.gl.readPixels(0, 0, 1, 1, c.gl.RGBA, c.gl.UNSIGNED_BYTE, px); } quick = (performance.now() - t0) / 3 < 60; } return quick ? c : null; }
  catch (e) { quick = false; console.warn('no sharpening', e.message); return null; }
}

/* ---------- one picture of the clip ---------- */
export class Look {
  constructor({ sharpen = false } = {}) { const mk = (w, h) => { const c = new OffscreenCanvas(w, h); return [c, c.getContext('2d', { alpha: false })]; };[this.q, this.qx] = mk(16, 16); this.back = new Backdrop(W / H); this.crisp = sharpen ? crisp() : null; }
  // x: 2d context of a picture k times 1080 wide. src: { w, h, draw(ctx, sx, sy, sw, sh, dx, dy, dw, dh) }. clip: { pic, title, caps, beats, dur }
  paint(x, k, src, t, clip) {
    const L = layout(clip.pic, src.w, src.h), [bx, by, bw, bh] = L.box; x.save(); x.scale(k, k); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    if (bw < W - 1 || bh < H - 1) x.drawImage(this.back.get(src, t, clip.key, clip.still), 0, 0, W, H);
    let z = 0; for (const b of clip.beats || []) { const d = t - b; if (d > -.07 && d < .85) z = Math.max(z, d < .05 ? (d + .07) / .12 : 1 - ease((d - .05) / .8)); } const s = 1 + .075 * z, [mid, cy, cw, ch] = L.crop, cx = clip.path && src.w > src.h ? clamp(aimAt(clip.path, t) * src.w - cw / 2, 0, src.w - cw) : mid, w = cw / s, h = ch / s, X = cx + (cw - w) / 2, Y = cy + (ch - h) / 2;
    if (this.crisp) { const qw = Math.round(bw * k), qh = Math.round(bh * k); if (this.q.width !== qw || this.q.height !== qh) { this.q.width = qw; this.q.height = qh; } this.qx.imageSmoothingEnabled = true; this.qx.imageSmoothingQuality = 'high'; src.draw(this.qx, X, Y, w, h, 0, 0, qw, qh); let pic = this.q; try { pic = this.crisp.run(this.q, L.up * s); } catch (e) { this.crisp = null; console.warn('sharpening stopped', e.message); } x.drawImage(pic, bx, by, bw, bh); }
    else src.draw(x, X, Y, w, h, bx, by, bw, bh);
    if (clip.title) { const alpha = L.full ? clamp((4.6 - t) / .35, 0, 1) : 1; if (alpha > 0) drawTitle(x, clip.title, L.title, alpha, L.full); }
    const c = (clip.caps || []).find(c => t >= c.a - .02 && t < c.b); if (c) drawCaption(x, c, t, L.caps, clip.style); if (clip.name) drawName(x, clip.name, L); x.restore();
  }
}
