/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
/* The soft background behind a video that doesn't fill the picture: only its colours, like light on a wall. The colours are blurred with real numbers and they change slowly.
   There is no shape and no edge in it, so nothing looks like big pixels, and a small video file has nothing there to turn into blocks. */
const canvas = (w, h, cpu) => { const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { alpha: false, willReadFrequently: !!cpu }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return [c, x]; };
const SOFT = 1.5, KEEP = 1.2, EVERY = .19; // blur in cells, seconds until the colours have followed, seconds between two looks at the video
export class Backdrop {
  constructor(shape = 9 / 16) {
    const g = Math.sqrt(shape), gw = this.gw = Math.max(8, Math.round(24 * g)), gh = this.gh = Math.max(8, Math.round(24 / g)), w = this.w = Math.round(180 * g), h = this.h = Math.round(180 / g);
    [this.c1, this.x1] = canvas(gw * 4, gh * 4); [this.c2, this.x2] = canvas(gw, gh, true); [this.out, this.ox] = canvas(w, h, true); this.img = this.ox.createImageData(w, h); this.img.data.fill(255); this.now = null; this.t = -99; this.key = null;
    const r = Math.ceil(SOFT * 2.6); this.kern = []; for (let i = -r; i <= r; i++) this.kern.push([i, Math.exp(-i * i / (2 * SOFT * SOFT))]); const sum = this.kern.reduce((a, k) => a + k[1], 0); this.kern.forEach(k => k[1] /= sum);
    const line = (n, m) => Array.from({ length: n }, (_, i) => { const u = (i + .5) / n * m - .5, b = Math.floor(u), f = u - b, q = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6]; return q.map((v, k) => [Math.max(0, Math.min(m - 1, b - 1 + k)), v]); }); this.lx = line(w, gw); this.ly = line(h, gh); // smooth curves between the cells
    this.grain = Float32Array.from({ length: w * h }, (_, i) => ((Math.imul(i + 7, 1103515245) + 12345 >>> 16) & 1023) / 1023 - .5);
  }
  // src: { w, h, draw(ctx, sx, sy, sw, sh, dx, dy, dw, dh) }, t: seconds, key: which video it is, fresh: look now and don't wait
  get(src, t, key, fresh) {
    const dt = t - this.t, start = fresh || !this.now || key !== this.key || dt < 0 || dt > 1.5; if (!start && dt < EVERY) return this.out; this.key = key; this.t = t;
    const { gw, gh, w, h } = this, n = gw * gh, big = Math.max(gw * 4 / src.w, gh * 4 / src.h), cw = gw * 4 / big, ch = gh * 4 / big; src.draw(this.x1, (src.w - cw) / 2, (src.h - ch) / 2, cw, ch, 0, 0, gw * 4, gh * 4); this.x2.drawImage(this.c1, 0, 0, gw, gh); const p = this.x2.getImageData(0, 0, gw, gh).data;
    let a = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) a[i * 3 + c] = p[i * 4 + c];
    for (const [sx, sy] of [[1, 0], [0, 1]]) { b.fill(0); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) for (const [o, v] of this.kern) { const X = Math.max(0, Math.min(gw - 1, x + o * sx)), Y = Math.max(0, Math.min(gh - 1, y + o * sy)), s = (Y * gw + X) * 3, d = (y * gw + x) * 3; b[d] += a[s] * v; b[d + 1] += a[s + 1] * v; b[d + 2] += a[s + 2] * v; } [a, b] = [b, a]; }
    if (start) this.now = a; else { let diff = 0; for (let i = 0; i < a.length; i++) diff += Math.abs(a[i] - this.now[i]); const k = diff / a.length > 24 ? 1 : 1 - Math.exp(-dt / KEEP); for (let i = 0; i < a.length; i++) this.now[i] += (a[i] - this.now[i]) * k; } // a new scene changes it at once
    const tone = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const R = this.now[i * 3], G = this.now[i * 3 + 1], B = this.now[i * 3 + 2], l = .299 * R + .587 * G + .114 * B, k = (125 * (1 - Math.exp(-l * .62 / 125)) + 5) / (l + 5); for (let c = 0; c < 3; c++) tone[i * 3 + c] = Math.max(0, (l + (this.now[i * 3 + c] - l) * 1.18) * k); } // dark enough for white words, never black
    const row = new Float32Array(gh * w * 3), d = this.img.data; for (let y = 0; y < gh; y++) for (let x = 0; x < w; x++) for (const [gx, v] of this.lx[x]) { const s = (y * gw + gx) * 3, o = (y * w + x) * 3; row[o] += tone[s] * v; row[o + 1] += tone[s + 1] * v; row[o + 2] += tone[s + 2] * v; }
    for (let y = 0; y < h; y++) { const q = this.ly[y]; for (let x = 0; x < w; x++) { const i = y * w + x, g = this.grain[i]; for (let c = 0; c < 3; c++) { let v = 0; for (const [gy, k] of q) v += row[(gy * w + x) * 3 + c] * k; d[i * 4 + c] = v + g + .5; } } }
    this.ox.putImageData(this.img, 0, 0); return this.out;
  }
}
