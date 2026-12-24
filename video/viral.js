/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
/* Viral clips: finds the strongest moments of a video by its sound and movement, on this computer, and saves each one as a vertical MP4.
   1. measure()      reads the whole sound track (loudness every 0.05 s) and the size of every video frame (big = lots of movement). Nothing is played.
   2. pickMoments()  turns that into one "energy" line and picks the best parts that don't overlap, starting and ending in a pause.
   3. saveClip()     cuts, turns vertical and saves with mediabunny, faster than playing the video. app.js can record by playing if that fails. */
const lib = () => import('../bubblereel/lib/mediabunny.min.js?v=1');
const FINE = .05, STEP = .25, PER = Math.round(STEP / FINE);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), stopped = () => Object.assign(new Error('stopped'), { code: 'stop' });
const at = (arr, p) => { const s = Float32Array.from(arr).sort(); return s.length ? s[clamp(Math.floor(p * s.length), 0, s.length - 1)] : 0; };

/* ---------- 1. listen and watch ---------- */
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

/* ---------- 2. pick the moments ---------- */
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

/* ---------- 3. save ---------- */
export async function saveClip(M, file, m, { fit = 'cover', fps = 30, signal, onProgress = () => {} } = {}) {
  let last; const size = async () => { const i = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS }); try { const v = await i.getPrimaryVideoTrack(); return Math.min(await v.getDisplayWidth(), await v.getDisplayHeight()); } finally { try { i.dispose(); } catch (_) {} } };
  const hd = await size() >= 1000, aac = await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 160000 });
  for (const [W, H, rate, how] of [...(hd ? [[1080, 1920, 9e6, 'no-preference']] : []), [720, 1280, 5e6, 'no-preference'], [720, 1280, 5e6, 'prefer-software']]) {
    if (signal && signal.aborted) throw stopped(); if (!await M.canEncodeVideo('avc', { width: W, height: H, bitrate: rate, hardwareAcceleration: how })) { last = last || new Error('no H.264 here'); continue; }
    const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS }), output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() }); let conv, off;
    try {
      const video = { codec: 'avc', bitrate: rate, keyFrameInterval: 2, hardwareAcceleration: how, forceTranscode: true, alpha: 'discard', ...(fps > 32 ? { frameRate: 30 } : {}) };
      if (fit === 'cover') Object.assign(video, { width: W, height: H, fit: 'cover' });
      else { // the whole picture, with a soft blurred copy of it behind
        const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { alpha: false }), s1 = new OffscreenCanvas(27, 48), a = s1.getContext('2d', { alpha: false }), s2 = new OffscreenCanvas(108, 192), b = s2.getContext('2d', { alpha: false });
        Object.assign(video, { processedWidth: W, processedHeight: H, process: s => {
          const w = s.displayWidth, h = s.displayHeight, big = Math.max(27 / w, 48 / h), k = Math.min(W / w, H / h); a.imageSmoothingQuality = b.imageSmoothingQuality = 'high'; s.draw(a, (27 - w * big) / 2, (48 - h * big) / 2, w * big, h * big);
          b.drawImage(s1, 0, 0, 108, 192); x.drawImage(s2, 0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, W, H); s.draw(x, Math.round((W - w * k) / 2), Math.round((H - h * k) / 2), Math.round(w * k), Math.round(h * k)); return cv; } });
      }
      conv = await M.Conversion.init({ input, output, tracks: 'primary', trim: { start: m.start, end: m.end }, video, audio: aac ? { codec: 'aac', bitrate: 160000, sampleRate: 48000, numberOfChannels: 2, forceTranscode: true } : {}, tags: () => ({}), showWarnings: false });
      const lost = conv.discardedTracks.filter(d => d.reason !== 'discarded_by_user'); if (!conv.isValid || lost.length) throw new Error('cannot convert: ' + lost.map(d => d.track.type + ' ' + d.reason).join(', '));
      off = () => { conv.cancel().catch(() => {}); }; if (signal) signal.addEventListener('abort', off, { once: true }); conv.onProgress = p => onProgress(p); await conv.execute(); onProgress(1);
      return new Blob([output.target.buffer], { type: 'video/mp4' });
    } catch (e) { if (signal && signal.aborted) throw stopped(); last = e; console.warn('Viral clips: this way of saving failed, trying the next one.', e.message || e); }
    finally { if (signal && off) signal.removeEventListener('abort', off); try { input.dispose(); } catch (_) {} }
  }
  throw last || new Error('cannot save');
}

/* ---------- the screen ---------- */
let M = null, api = null, A = null, facts = null, list = [], L = 60, fit = 'cover', run = null, root = null, busy = false, playing = null; const kept = new Map();
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, $ = s => root.querySelector(s);
const clock = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
export function close() { if (run) run.abort(); run = null; busy = false; quiet(); if (root) root.classList.add('hidden'); if (api) { api.Modal.open = false; api.Modal.cancel = () => {}; } }
export async function open(theApi, asset) {
  api = theApi; if (!root) { root = el('section', { id: 'viral', className: 'hidden' }); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Viral clips'); document.body.append(root); }
  if (run) run.abort(); if (A !== asset) { A = asset; facts = null; list = []; }
  api.Modal.open = true; api.Modal.cancel = () => { if (!busy) close(); }; root.classList.remove('hidden'); frame(); if (facts) return results();
  const c = run = new AbortController(), bar = el('div'), pct = el('b', { textContent: '0%' });
  $('.vmain').replaceChildren(el('div', { className: 'vwait' }, el('h2', { textContent: 'Looking for the strongest moments' }), el('div', { className: 'progress' }, bar), el('p', {}, pct, ' of ', el('span', { textContent: clock(A.duration) }), ' checked. The video stays on your computer.'))); $('.vfoot').replaceChildren(el('button', { textContent: 'Cancel', onclick: close }));
  try {
    M = M || await lib(); const f = await measure(M, A.file, { signal: c.signal, onProgress: p => { bar.style.width = `${p * 100}%`; pct.textContent = `${Math.round(p * 100)}%`; } }); if (run !== c) return; run = null; facts = f; results();
  } catch (e) { if (run !== c || e.code === 'stop') return; run = null; console.warn(e);
    $('.vmain').replaceChildren(el('div', { className: 'vwait' }, el('h2', { textContent: 'This video could not be read' }), el('p', { textContent: 'Its format is unusual. Try an MP4 file, or use Auto Shorts, which cuts any video that plays here into equal parts.' })));
    $('.vfoot').replaceChildren(el('button', { textContent: 'Close', onclick: close }), el('button', { className: 'primary', textContent: 'Open Auto Shorts', onclick: () => { close(); api.autoShorts(); } })); }
}
function frame() { root.replaceChildren(el('header', { className: 'vhead' }, el('h1', { textContent: 'Viral clips' }), el('span', { className: 'vname', textContent: A.name }), el('button', { className: 'ib', textContent: '✕', title: 'Close', onclick: () => { if (!busy) close(); } })), el('div', { className: 'vmain' }), el('footer', { className: 'vfoot' })); }
const seg = (label, opts, now, set) => { const box = el('div', { className: 'seg' }); for (const [v, name] of opts) box.append(el('button', { textContent: name, className: v === now ? 'on' : '', onclick: () => { if (!busy && v !== now) set(v); } })); return el('div', { className: 'vpick' }, el('span', { textContent: label }), box); };
function results() {
  quiet(); list = pickMoments(facts, L); const graph = el('canvas', { className: 'vgraph', title: 'The energy of your video. The bright parts are your clips.' }), grid = el('div', { className: 'vgrid' }), E = facts.E;
  $('.vmain').replaceChildren(graph, el('div', { className: 'vtools' }, seg('Length', [[15, '15 s'], [30, '30 s'], [60, '60 s']], L, v => { L = v; results(); }), seg('Picture', [['cover', 'Fill the screen'], ['contain', 'Whole picture']], fit, v => { fit = v; results(); }), el('p', { className: 'hint', textContent: E.heard || E.moves ? `Picked by ${E.heard ? 'sound' : ''}${E.heard && E.moves ? ' and ' : ''}${E.moves ? 'movement' : ''}. It can't understand the words, so watch each clip before you post it.` : 'This video has no sound and no movement to compare, so these are just parts of it.' })), grid);
  for (const m of list) grid.append(card(m)); draw(graph); posters(); foot();
}
function foot() { const n = list.length; $('.vfoot').replaceChildren(el('span', { className: 'hint', id: 'vnote', textContent: n > 1 ? 'If the browser asks to download several files, press Allow.' : '' }), el('button', { className: 'primary vsave', textContent: n > 1 ? `Save all ${n} clips` : 'Save this clip', onclick: () => save(list) })); }
function card(m) {
  const pic = el('div', { className: 'vpic' + (fit === 'contain' ? ' whole' : '') }, el('canvas', { className: 'vback' }), el('canvas'), el('button', { className: 'vplay', title: 'Play this clip', innerHTML: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>', onclick: () => play(m) }), el('i', { className: 'vbar' }));
  m.card = el('article', { className: 'vcard' }, pic, el('div', { className: 'vinfo' }, el('b', { textContent: m.n === 1 && list.length > 1 ? '1. Strongest moment' : `${m.n}. ${m.why[0]}` }), el('span', { textContent: `${clock(m.start)} to ${clock(m.end)}, ${Math.round(m.end - m.start)} seconds` }), el('span', { className: 'hint', textContent: m.n === 1 && list.length > 1 ? m.why.join(', ') : m.why[1] || '' })),
    el('div', { className: 'btnrow' }, el('button', { className: 'vone', textContent: m.saved ? 'Saved' : 'Save', onclick: () => save([m]) }), el('button', { textContent: 'Edit', title: 'Open only this clip in the editor', onclick: () => { if (busy) return; const x = m; close(); api.edit(A, [x], fit); } }))); return m.card;
}
async function posters() { // a real picture of the strongest second of each clip
  const mine = list, show = (m, c) => { for (const cv of m.card.querySelectorAll('canvas')) { cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0); } }, need = []; for (const m of mine) { const c = kept.get(A.id + ' ' + m.peak); if (c) show(m, c); else need.push(m); } if (!need.length) return; need.sort((a, b) => a.peak - b.peak);
  const input = new M.Input({ source: new M.BlobSource(A.file), formats: M.ALL_FORMATS });
  try { const sink = new M.CanvasSink(await input.getPrimaryVideoTrack(), { width: Math.min(640, A.w) }); let i = 0; for await (const r of sink.canvasesAtTimestamps(need.map(m => m.peak))) { const m = need[i++]; if (list !== mine) break; if (!r) continue; const c = el('canvas', { width: r.canvas.width, height: r.canvas.height }); c.getContext('2d').drawImage(r.canvas, 0, 0); kept.set(A.id + ' ' + m.peak, c); show(m, c); } } catch (e) { console.warn('no preview picture', e.message || e); } finally { try { input.dispose(); } catch (_) {} }
}
function draw(cv) {
  const E = facts.E, dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth * dpr, H = cv.clientHeight * dpr, x = cv.getContext('2d'); cv.width = W; cv.height = H; const n = Math.floor(W / (4 * dpr)), hi = Math.max(.2, at(E.e, .995));
  for (let i = 0; i < n; i++) { const a = Math.floor(i / n * E.e.length), b = Math.max(a + 1, Math.floor((i + 1) / n * E.e.length)); let v = 0; for (let k = a; k < b; k++) v = Math.max(v, E.e[k]); const t = (i + .5) / n * facts.dur, hot = list.some(m => t >= m.start && t <= m.end), h = Math.max(2 * dpr, v / hi * (H - 18 * dpr)); x.fillStyle = hot ? '#ff4d6d' : '#4a4b55'; x.fillRect(i * W / n, H - Math.min(h, H - 18 * dpr), 2.6 * dpr, Math.min(h, H - 18 * dpr)); }
  x.fillStyle = '#ececf1'; x.font = `600 ${12 * dpr}px system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'top'; for (const m of list) x.fillText(m.n, clamp((m.start + m.end) / 2 / facts.dur * W, 6 * dpr, W - 6 * dpr), 0);
  cv.onclick = e => { const t = (e.offsetX / cv.clientWidth) * facts.dur, m = list.find(m => t >= m.start && t <= m.end); if (m) { m.card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); play(m); } };
}
function quiet() { if (!playing) return; const { v, m } = playing; playing = null; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); m.card.classList.remove('on'); m.card.querySelector('.vbar').style.width = '0'; }
function play(m) {
  const again = playing && playing.m === m; quiet(); if (again || busy) return; const v = el('video', { src: A.url, playsInline: true, controls: false }), p = playing = { v, m }; m.card.querySelector('.vpic').append(v); m.card.classList.add('on'); v.onclick = quiet;
  v.currentTime = m.start; v.play().catch(() => {}); const tick = () => { if (playing !== p) return; m.card.querySelector('.vbar').style.width = `${clamp((v.currentTime - m.start) / (m.end - m.start), 0, 1) * 100}%`; if (v.currentTime >= m.end || v.ended) return quiet(); requestAnimationFrame(tick); }; tick();
}
async function save(items) {
  if (busy) return; quiet(); busy = true; const c = run = new AbortController(), base = api.cleanName(A.name.replace(/\.[^.]+$/, '')).slice(0, 60), bar = el('div'), note = el('span', { className: 'hint' }); root.classList.add('saving'); items.forEach(m => m.saved = false); let done = 0, bad = null;
  $('.vfoot').replaceChildren(el('div', { className: 'vprog' }, el('div', { className: 'progress' }, bar), note), el('button', { textContent: 'Stop', onclick: () => c.abort() }));
  for (const m of [...items].sort((a, b) => a.n - b.n)) {
    const b = m.card.querySelector('.vone'), say = p => { bar.style.width = `${(done + p) / items.length * 100}%`; note.textContent = `${items.length > 1 ? `Saving clip ${done + 1} of ${items.length}` : 'Saving your clip'}, ${Math.round(p * 100)}%`; b.textContent = `${Math.round(p * 100)}%`; }; say(0);
    try { const blob = await saveClip(M, A.file, m, { fit, fps: facts.fps, signal: c.signal, onProgress: say }), url = URL.createObjectURL(blob), a = el('a', { href: url, download: `${base}-viral-${m.n}.mp4` }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 20000); m.saved = true; b.textContent = 'Saved'; done++; await new Promise(r => setTimeout(r, 350)); }
    catch (e) { b.textContent = 'Save'; if (e.code === 'stop') break; bad = e; console.warn(e); break; }
  }
  busy = false; run = null; root.classList.remove('saving'); if (root.classList.contains('hidden')) return; foot();
  if (bad) { const rest = items.filter(m => !m.saved); close(); api.record(A, rest, fit); return; } // this browser can't do it the fast way: record while playing
  api.toast(c.signal.aborted ? `Stopped. ${done} of ${items.length} saved.` : items.length > 1 ? `Saved all ${done} clips. Look in your Downloads folder.` : 'Saved. Look in your Downloads folder.', 5000);
}
addEventListener('resize', () => { if (root && !root.classList.contains('hidden') && facts && root.querySelector('.vgraph')) draw(root.querySelector('.vgraph')); });
