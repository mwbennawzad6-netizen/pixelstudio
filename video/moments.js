/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
/* Finds the strongest moments of a video by its sound and movement, on this computer.
   measure()      reads the whole sound track (loudness every 0.05 s) and the size of every video frame (big = lots of movement). Nothing is played.
   pickMoments()  turns that into one "energy" line and picks the best parts that don't overlap, starting and ending in a pause. */
export const FINE = .05, STEP = .25, PER = Math.round(STEP / FINE);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), stopped = () => Object.assign(new Error('stopped'), { code: 'stop' });
export const at = (arr, p) => { const s = Float32Array.from(arr).sort(); return s.length ? s[clamp(Math.floor(p * s.length), 0, s.length - 1)] : 0; };

/* ---------- listen and watch ---------- */
export async function measure(M, file, { signal, onProgress = () => {} } = {}) {
  const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
  try {
    const v = await input.getPrimaryVideoTrack(), a = await input.getPrimaryAudioTrack(), dur = await input.computeDuration();
    if (!(dur > 0)) throw new Error('no length');
    const nf = Math.ceil(dur / FINE) + 1, ns = Math.ceil(dur / STEP) + 1, pow = new Float64Array(nf), cnt = new Uint32Array(nf), bytes = new Float64Array(ns), seen = new Uint16Array(ns), keys = []; let heard = false, frames = 0;
    if (v) for await (const p of new M.EncodedPacketSink(v).packets(undefined, undefined, { metadataOnly: true })) {
      if (signal && signal.aborted) throw stopped(); frames++; const k = clamp(Math.floor(p.timestamp / STEP), 0, ns - 1);
      if (p.type === 'key') keys.push(p.timestamp); else { bytes[k] += p.byteLength; seen[k]++; }
      if (frames % 3000 === 0) { onProgress(.1 * clamp(p.timestamp / dur, 0, 1)); await new Promise(r => setTimeout(r)); }
    }
    onProgress(.1);
    if (a && await a.canDecode()) { let tick = 0;
      for await (const { buffer, timestamp } of new M.AudioBufferSink(a).buffers()) {
        if (signal && signal.aborted) throw stopped();
        const sr = buffer.sampleRate, L = buffer.getChannelData(0), R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L;
        for (let i = 0; i < L.length; i += 4) { const k = Math.floor((timestamp + i / sr) / FINE); if (k < 0 || k >= nf) continue; const s = (L[i] + R[i]) / 2; pow[k] += s * s; cnt[k]++; }
        heard = true; if (++tick % 60 === 0) { onProgress(.1 + .9 * clamp(timestamp / dur, 0, 1)); if (tick % 600 === 0) await new Promise(r => setTimeout(r)); }
      }
    }
    onProgress(1); const db = new Float32Array(nf); for (let k = 0; k < nf; k++) db[k] = cnt[k] ? 10 * Math.log10(pow[k] / cnt[k] + 1e-9) : -90;
    return { dur, db, heard, bytes, seen, keys, fps: frames / dur };
  } finally { try { input.dispose(); } catch (_) {} }
}

/* ---------- pick the moments ---------- */
function smooth(x, sigma) { const r = Math.ceil(sigma * 3), w = [], out = new Float32Array(x.length); for (let i = -r; i <= r; i++) w.push(Math.exp(-i * i / (2 * sigma * sigma))); for (let i = 0; i < x.length; i++) { let s = 0, n = 0; for (let j = -r; j <= r; j++) { const k = i + j; if (k < 0 || k >= x.length) continue; s += x[k] * w[j + r]; n += w[j + r]; } out[i] = s / n; } return out; }
export function energy(f) {
  const ns = f.bytes.length, loud = new Float32Array(ns).fill(-90); f.db.forEach((d, k) => { const s = Math.min(ns - 1, Math.floor(k / PER)); if (d > loud[s]) loud[s] = d; });
  // sound: how loud it is, and how much louder than the 20 seconds around it
  const lo = at(loud, .2), hi = at(loud, .98), span = Math.max(14, hi - lo), heard = f.heard && hi > -60, level = loud.map(d => clamp((d - lo) / span, 0, 1)), burst = new Float32Array(ns);
  if (heard) for (let i = 0; i < ns; i++) burst[i] = clamp((loud[i] - at(loud.subarray(Math.max(0, i - 40), i + 41), .5) - 3) / 12, 0, 1);
  // movement: a video file spends more bytes on frames where a lot changes
  const mb = new Float32Array(ns); let prev = 0; for (let i = 0; i < ns; i++) mb[i] = prev = f.seen[i] ? f.bytes[i] / f.seen[i] : prev; const med = at(mb.filter(x => x > 0), .5), moves = med > 0, sm = moves ? smooth(mb, 2) : mb, move = sm.map(x => moves ? clamp(.5 + Math.log2(Math.max(x, med / 64) / med) / 3, 0, 1) : .5);
  // pauses: quiet for a while
  const qlo = at(f.db, .05), thr = heard && hi - qlo > 10 ? qlo + .28 * (hi - qlo) : -999, dead = new Float32Array(ns); let from = -1;
  for (let k = 0; k <= f.db.length; k++) { if (k < f.db.length && f.db[k] < thr) { if (from < 0) from = k; } else if (from >= 0) { if ((k - from) * FINE >= 1.2) for (let s = Math.floor(from / PER); s < Math.min(ns, k / PER); s++) dead[s] = 1; from = -1; } }
  const e = smooth(level.map((l, i) => heard ? (moves ? .42 * l + .33 * burst[i] + .25 * move[i] : .56 * l + .44 * burst[i]) : move[i]), 3);
  return { e, wide: smooth(e, 4), level, burst, move, dead, thr, heard, moves };
}
export function pickMoments(f, L) {
  const E = f.E || (f.E = energy(f)), { e, wide, dead } = E, ns = Math.min(e.length, Math.floor(f.dur / STEP)), dur = f.dur;
  const goal = dur < L * 1.25 ? ([45, 30, 20, 15, 10].find(x => x < L && x <= dur * .7) || dur) : L;
  const pe = new Float64Array(ns + 1), pd = new Float64Array(ns + 1); for (let i = 0; i < ns; i++) { pe[i + 1] = pe[i] + e[i]; pd[i + 1] = pd[i] + dead[i]; }
  const top = (a, b, x = wide) => { let m = 0; for (let i = Math.max(0, a | 0); i < Math.min(ns, b); i++) if (x[i] > m) m = x[i]; return m; };
  const all = []; let sum = 0, num = 0;
  for (const part of goal >= dur ? [1] : [1, .87, .75]) { const n = Math.max(4, Math.min(ns, Math.round(goal * part / STEP)));
    for (let s = 0; s + n <= ns; s += 2) {
      const score = .46 * (pe[s + n] - pe[s]) / n + .26 * top(s, s + n) + .16 * top(s + 2, s + 14, e) + .12 * top(s + n / 2, s + n) - .45 * Math.max(0, (pd[s + n] - pd[s]) / n - .12) + .02 * part;
      all.push({ s, n, score }); sum += score; num++; } }
  all.sort((a, b) => b.score - a.score); const mean = sum / Math.max(1, num), max = clamp(Math.floor(dur / (goal * 1.25)), 1, 10), got = [];
  for (const c of all) { if (got.length >= max) break; if (got.length > 2 && c.score < mean + .3 * (all[0].score - mean)) break; if (got.every(g => c.s >= g.s + g.n - 2 || c.s + c.n <= g.s + 2)) got.push(c); }
  // start and end in a pause or at a cut, so that no word is chopped
  const gaps = f.keys.slice(1).map((k, i) => k - f.keys[i]), usual = at(gaps, .98), cuts = f.keys.filter((k, i) => i > 0 && gaps[i - 1] < usual - .12), floor = at(f.db, .05), range = Math.max(10, at(f.db, .9) - floor);
  const quietAt = t => { const k = clamp(Math.round(t / FINE), 1, f.db.length - 2); return E.heard ? clamp(((f.db[k - 1] + f.db[k] + f.db[k + 1]) / 3 - floor) / range, 0, 1.4) : .5; };
  const find = (a, b, want) => { let best = clamp(want, a, b), low = 9; for (let t = a; t <= b + 1e-6; t += FINE) { const c = quietAt(t) + Math.abs(t - want) * .07 - (cuts.some(k => Math.abs(k - t) < .04) ? .3 : 0); if (c < low) { low = c; best = t; } } return best; };
  const list = got.map(g => ({ start: g.s * STEP, end: Math.min(dur, (g.s + g.n) * STEP), score: g.score })).sort((a, b) => a.start - b.start);
  list.forEach((m, i) => {
    const min = i ? list[i - 1].end : 0, next = i + 1 < list.length ? list[i + 1].start : dur;
    if (m.start > .5) { const b = m.start + 1.5; let t = find(Math.max(min, m.start - 3), m.start + 1, m.start - .5); if (quietAt(t) < .28) { while (t < b && quietAt(t + FINE) < .28) t += FINE; t = Math.max(min, t - .1); } m.start = Math.max(0, t); } else m.start = min;
    const last = Math.min(next, dur, m.start + goal); if (last >= dur - .4) { m.end = Math.min(dur, last); return; }
    let t = find(Math.max(m.start + goal * .6, last - Math.min(6, goal * .2)), last, last - .5); if (quietAt(t) < .28) { const a = t - 1.5; while (t > a && quietAt(t - FINE) < .28) t -= FINE; t += .25; } m.end = Math.min(last, t);
  });
  // say why, in plain words
  const avg = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i]; return s / Math.max(1, b - a); }, A = { l: avg(E.level, 0, ns), b: avg(E.burst, 0, ns), m: avg(E.move, 0, ns) }, best = Math.max(...list.map(m => m.score));
  for (const m of list) {
    const a = Math.floor(m.start / STEP), b = Math.min(ns, Math.ceil(m.end / STEP)), why = [], perMin = cuts.filter(c => c > m.start && c < m.end).length / Math.max(.2, (m.end - m.start) / 60), normal = cuts.length / (dur / 60);
    if (E.heard && avg(E.burst, a, b) > A.b * 1.25 + .01) why.push(['Sudden loud moments', avg(E.burst, a, b) / (A.b + .02)]); if (E.heard && avg(E.level, a, b) > A.l + .05) why.push(['Loud part', 1 + (avg(E.level, a, b) - A.l) * 6]);
    if (E.moves && avg(E.move, a, b) > A.m + .04) why.push(['Lots of movement', 1 + (avg(E.move, a, b) - A.m) * 8]); if (perMin > 8 && perMin > normal * 1.3) why.push(['Fast cuts', perMin / (normal + 1)]); if (top(a + 2, a + 12, e) > at(e, .9)) why.push(['Strong start', 1.3]);
    m.why = why.sort((x, y) => y[1] - x[1]).slice(0, 2).map(w => w[0]); if (!m.why.length) m.why = [E.heard ? 'Few pauses' : 'Steady part'];
    let p = a; for (let i = a; i < b; i++) if (wide[i] > wide[p]) p = i; m.peak = clamp(p * STEP, m.start + .2, m.end - .2); m.power = m.score / best;
  }
  list.sort((a, b) => b.score - a.score).forEach((m, i) => m.n = i + 1); return list;
}

/* Loud hits inside a clip, for the small zooms: [seconds from the start of the clip] */
export function hits(f, m) {
  const E = f.E, out = [], a = Math.ceil((m.start + .6) / STEP), b = Math.floor((m.end - .8) / STEP), top = []; if (!E.heard) return out;
  for (let i = a; i < b; i++) if (E.burst[i] > .4 && E.burst[i] >= E.burst[i - 1] && E.burst[i] >= E.burst[i + 1]) top.push(i); top.sort((x, y) => E.burst[y] - E.burst[x]);
  for (const i of top) { let best = i * PER, rise = -9; for (let k = i * PER - 6; k <= i * PER + PER; k++) { const d = f.db[k] - Math.max(f.db[k - 1], f.db[k - 2]); if (d > rise) { rise = d; best = k; } } const t = best * FINE - m.start; if (rise > 4 && out.every(o => Math.abs(o - t) > 2.4)) out.push(t); if (out.length >= 14) break; }
  return out.sort((x, y) => x - y);
}
/* How much louder (or quieter) the clip has to be to sound as loud as other Shorts */
export function gainOf(f, m) { if (!f.E.heard) return 1; const d = Array.from(f.db.slice(Math.floor(m.start / FINE), Math.ceil(m.end / FINE))).sort((a, b) => b - a), n = Math.max(1, Math.floor(d.length * .6)); let p = 0; for (let i = 0; i < n; i++) p += Math.pow(10, d[i] / 10); return Math.pow(10, clamp(-16 - 10 * Math.log10(p / n + 1e-9), -8, 13) / 20); }
