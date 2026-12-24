/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
/* Viral clips, the whole job: find the strongest moments (moments.js), write down what is said (lib/hear.js, on this computer),
   let the free AI writer make titles and descriptions, show everything, and save finished vertical videos (look.js draws them). */
import { STEP, clamp, stopped, at, measure, pickMoments, hits, gainOf } from './moments.js?v=3';
import { W, H, Look, layout, chunks, aimAt, loadFonts } from './look.js?v=5';
import { phone, give, awake } from '../site/keep.js?v=1';
const lib = () => import('../bubblereel/lib/mediabunny.min.js?v=1'), RATE = 16000;

/* ---------- save one clip ---------- */
const soft = v => { const a = Math.abs(v); return a <= .7 ? v : Math.sign(v) * (.7 + .19 * Math.tanh((a - .7) / .19)); };
// File size. Measured on a hard, game-like Full HD scene: with 4 megabits a second a clip looks the same on a phone as with 14, and the file is 3.5 times smaller (about 30 MB a minute).
// A video that is already very compressed gets a bit less, because it has no more detail to keep.
const MOST = 4e6, LEAST = 3e6, SOUND = 128e3;
export const bitsOf = (f, m) => { let n = 0; const a = Math.floor(m.start / STEP), b = Math.ceil(m.end / STEP); for (let i = a; i < b; i++) n += f.bytes[i] || 0; return n ? clamp(n * 16 / Math.max(STEP, m.end - m.start), LEAST, MOST) : MOST; };
const MB = bytes => `${Math.max(1, Math.round(bytes / 1e6))} MB`, sizeOf = m => (bitsOf(facts, m) + SOUND) * (m.end - m.start) / 8;
export async function saveClip(M, file, m, { clip, fps = 30, gain = 1, bits: rate = MOST, signal, onProgress = () => {} }) {
  const aac = await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: SOUND }), dur = m.end - m.start; let last;
  for (const [k, bits, how, sharpen] of [[1, rate, 'no-preference', true], [1, rate, 'no-preference', false], [1, rate, 'prefer-software', false], [2 / 3, rate * .6, 'prefer-software', false]]) {
    if (signal && signal.aborted) throw stopped(); const w = W * k, h = H * k; if (!await M.canEncodeVideo('avc', { width: w, height: h, bitrate: bits, hardwareAcceleration: how })) { last = last || new Error('no H.264 here'); continue; }
    const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS }), output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() }); let conv, off;
    try {
      const cv = new OffscreenCanvas(w, h), x = cv.getContext('2d', { alpha: false }), look = new Look({ sharpen });
      const video = { codec: 'avc', bitrate: bits, keyFrameInterval: 5, hardwareAcceleration: how, forceTranscode: true, alpha: 'discard', processedWidth: w, processedHeight: h, ...(fps > 33 ? { frameRate: 30 } : {}),
        process: s => { look.paint(x, k, { w: s.displayWidth, h: s.displayHeight, draw: (c, ...a) => s.draw(c, ...a) }, s.timestamp, clip); return cv; } };
      const sound = { codec: 'aac', bitrate: SOUND, sampleRate: 48000, numberOfChannels: 2, forceTranscode: true, process: s => { // the same loudness for every clip, and no click at the start and the end
        const n = s.numberOfFrames, ch = s.numberOfChannels, data = new Float32Array(n * ch), one = new Float32Array(n); for (let c = 0; c < ch; c++) { s.copyTo(one, { planeIndex: c, format: 'f32-planar' }); for (let i = 0; i < n; i++) { const t = s.timestamp + i / s.sampleRate; data[i * ch + c] = soft(one[i] * gain) * clamp(t / .02, 0, 1) * clamp((dur - t) / .15, 0, 1); } }
        return new M.AudioSample({ data, format: 'f32', numberOfChannels: ch, sampleRate: s.sampleRate, timestamp: s.timestamp }); } };
      conv = await M.Conversion.init({ input, output, tracks: 'primary', trim: { start: m.start, end: m.end }, video, audio: aac ? sound : {}, tags: () => ({}), showWarnings: false });
      const lost = conv.discardedTracks.filter(d => d.reason !== 'discarded_by_user'); if (!conv.isValid || lost.length) throw new Error('cannot convert: ' + lost.map(d => d.track.type + ' ' + d.reason).join(', '));
      off = () => { conv.cancel().catch(() => {}); }; if (signal) signal.addEventListener('abort', off, { once: true }); conv.onProgress = p => onProgress(p); await conv.execute(); onProgress(1);
      return new Blob([output.target.buffer], { type: 'video/mp4' });
    } catch (e) { if (signal && signal.aborted) throw stopped(); last = e; console.warn('Viral clips: this way of saving failed, trying the next one.', e.message || e); }
    finally { if (signal && off) signal.removeEventListener('abort', off); try { input.dispose(); } catch (_) {} }
  }
  throw last || new Error('cannot save');
}

/* ---------- listen: what is said, and when ---------- */
let ear = null, asked = 0; const waiting = new Map();
function ask(job, args) { // lib/hear.js works in the background
  if (!ear) { const w = ear = new Worker(new URL('./lib/hear.js?v=5', import.meta.url), { type: 'module' }), fail = msg => { w.terminate(); if (ear === w) ear = null; for (const [, no] of waiting.values()) no(new Error(msg)); waiting.clear(); };
    w.onmessage = e => { const d = e.data; if (d.progress) { loading = d; return top(); } const p = waiting.get(d.id); if (!p) return; waiting.delete(d.id); loading = null; d.bad ? p[1](new Error(d.bad)) : p[0](d.ok); }; w.onerror = () => fail('the listener stopped'); w.stop = () => fail('stopped'); }
  return new Promise((yes, no) => { const id = ++asked; waiting.set(id, [yes, no]); ear.postMessage({ id, job, args }); });
}
async function soundOf(a, b) { // 16 kHz mono sound of a part of the video
  const input = new M.Input({ source: new M.BlobSource(A.file), formats: M.ALL_FORMATS });
  try { const tr = await input.getPrimaryAudioTrack(); if (!tr || !await tr.canDecode()) return null; let buf = null, rate = 0;
    for await (const { buffer, timestamp } of new M.AudioBufferSink(tr).buffers(a, b)) { if (!buf) { rate = buffer.sampleRate; buf = new Float32Array(Math.ceil((b - a) * rate)); } const L = buffer.getChannelData(0), R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L; let k = Math.round((timestamp - a) * rate); for (let i = 0; i < L.length; i++, k++) if (k >= 0 && k < buf.length) buf[k] = (L[i] + R[i]) / 2; }
    if (!buf) return null; const x = new OfflineAudioContext(1, Math.ceil((b - a) * RATE), RATE), ab = x.createBuffer(1, buf.length, rate), src = x.createBufferSource(); ab.copyToChannel(buf, 0); src.buffer = ab; src.connect(x.destination); src.start(); return (await x.startRendering()).getChannelData(0).slice();
  } finally { try { input.dispose(); } catch (_) {} }
}
// Whisper sometimes "hears" these in noise. They are never what somebody said in the video.
const GHOST = /^\W*(thank(s| you)( so much| very much)?( for (watching|listening))?|please subscribe.*|subscribe|bye( bye)?|you|субтитры.*|продолжение следует|редактор субтитров.*|спасибо за (просмотр|внимание)|подписывайтесь.*|ترجمة.*|اشترك.*|شكرا( للمشاهدة| على المشاهدة)?|altyazı.*|izlediğiniz için teşekkür.*)\W*$/iu;
async function hear(m, lang) { // fills m.lines: phrases with the time of every word, counted from the start of the clip
  const len = m.end - m.start, pcm = await soundOf(m.start, m.end + clamp(Math.min(A.duration - m.end, 60 - len), 0, 6)); m.lines = []; if (!pcm) return; const { parts } = await ask('speech', { pcm }), talk = parts.reduce((a, [s, e]) => a + e - s, 0); if (talk < .9) return;
  const cut = (a, b) => pcm.slice(Math.floor(a * RATE), Math.ceil(b * RATE)), groups = []; for (const [s, e] of parts) { const g = groups[groups.length - 1]; if (g && e - g[0] < 27 && s - g[1] < 4) g[1] = e; else for (let a = s; a < e; a += 27) groups.push([a, Math.min(e, a + 27)]); }
  if (lang === 'auto') { if (!spoken) { const g = [...groups].sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0], r = await ask('lang', { pcm: cut(...g) }); if (r.sure < .4) console.warn('language is not sure', JSON.stringify(r)); spoken = r.lang; list.forEach(texts); } lang = spoken; } else spoken = lang;
  const words = []; for (const [a, b] of groups) { const r = await ask('words', { pcm: cut(a, b), lang, size: lang === 'en' ? 'base' : 'small' }), txt = r.words.map(w => w.t).join('').trim(), got = []; for (const w of r.words) { const t = w.t.trim().replace(/^[-–—]+\s*/, ''); if (!t || w.a == null) continue; if (!/[\p{L}\p{N}]/u.test(t)) { if (got.length) got[got.length - 1].w += t; continue; } got.push({ w: t, a: a + w.a, b: a + Math.max(w.b == null ? w.a + .3 : w.b, w.a + .08) }); }
    if (!got.length || GHOST.test(txt) || /^\W*(\[|♪|\(music)/i.test(txt) || new Set(got.map(w => w.w.toLowerCase())).size < got.length / 5 || got.length / (b - a) > 7) continue;
    if (got.length > 3 && (new Set(got.map(w => w.a.toFixed(1))).size < got.length * .45 || got[got.length - 1].a > b + 1)) { console.warn('the times of the words were broken, sharing the time'); spread(got, parts, a, b); } words.push(...got); }
  for (const w of words) { const p = parts.find(([s, e]) => w.b > s && w.b <= e + .35); w.a = Math.max(w.a, Math.min(p ? p[0] : w.a, w.b - .1), w.b - 1.3); } // Whisper lets the first word after a pause begin inside the pause
  for (let i = 1; i < words.length; i++) if (words[i].a < words[i - 1].b) words[i - 1].b = Math.max(words[i - 1].a + .05, words[i].a);
  let cur = []; const push = () => { if (cur.length) m.lines.push({ words: cur }); cur = []; }; for (const w of fit(m, words, len)) { if (cur.length && (cur.length >= 9 || w.a - cur[cur.length - 1].b > .7)) push(); cur.push(w); if (/[.!?…؟]$/.test(w.w)) push(); } push();
}
function spread(words, parts, a, b) { // if the times of the words are broken, share the time in which somebody speaks between the words
  const bits = parts.map(([s, e]) => [Math.max(a, s), Math.min(b, e)]).filter(([s, e]) => e > s), all = bits.reduce((n, [s, e]) => n + e - s, 0), size = words.reduce((n, w) => n + w.w.length + 2, 0), when = v => { for (const [s, e] of bits) { if (v <= e - s) return s + v; v -= e - s; } return bits[bits.length - 1][1]; };
  let n = 0; for (const w of words) { w.a = when(n / size * all); n += w.w.length + 2; w.b = Math.max(w.a + .08, when(n / size * all - .01)); } return words;
}
function fit(m, w, len) { // no chopped sentences. w: all words, also the ones up to 6 seconds after the clip. Gives back the words that stay.
  const stop = q => /[.!?…؟]["'”»)\]]*$/.test(q.w), all = w.filter(q => q.a < len - .05); if (!all.length || m.saved || (playing && playing.m === m)) return all;
  const last = all.length - 1, talk = all.length > 7 && all.reduce((a, q) => a + Math.min(q.b, len) - q.a, 0) > len * .45; let i = 0, j = last, a = 0, b = len; // talk: somebody speaks most of the time
  if (!stop(w[j])) { const n = w.findIndex((q, k) => k > j && stop(q)); if (n > 0 && w[j].b > len - 1.2) j = n; else if (talk) for (let k = j; k > 0 && w[k].b > len * .6; k--) if (stop(w[k])) { j = k; break; } } // finish the sentence, or stop before it
  if (talk && /^\p{Ll}/u.test(w[0].w)) i = Math.max(0, w.findIndex((q, k) => k > 0 && stop(w[k - 1]) && q.a < len * .3)); if (talk) { a = Math.max(0, w[i].a - .2); b = w[j].b + .4; } else if (j > last) b = w[j].b + .4;
  b = Math.min(b, A.duration - m.start, a + 60); if (b - a < Math.min(len, Math.max(8, len * .6))) { i = 0; j = last; a = 0; b = len; } if (a < .1 && Math.abs(b - len) < .2) return w.slice(i, j + 1);
  m.end = m.start + b; m.start += a; m.peak = clamp(m.peak, m.start + .2, m.end - .2); m.beats = m.caps = null; if (m.card) { when(m); if (!busy) foot(); draw($('.vgraph')); posters(); } return w.slice(i, j + 1).map(q => ({ ...q, a: q.a - a, b: q.b - a }));
}
/* ---------- keep the face in the picture ---------- */
const big = f => f[4] - f[2] > .16; // small faces, like a webcam in the corner of a game, don't move the camera
function pathOf(ts, faces, cuts) { // times are counted from the start of the whole video
  let last = null; const seen = [], mid = a => a.map(p => p.x).sort((p, q) => p - q)[a.length >> 1]; ts.forEach((t, i) => { const f = faces[i].filter(big).map(([, l, u, r, d]) => ({ t, x: (l + r) / 2, h: d - u })); if (!f.length) return; const top = f.reduce((a, b) => b.h > a.h ? b : a), near = last && f.find(g => Math.abs(g.x - last.x) < .12); last = near && top.h < near.h * 1.5 ? near : top; seen.push(last); });
  if (seen.length < ts.length * .45) return null; const path = [{ t: ts[0], x: seen[0].x }];
  seen.forEach((s, i) => { const now = path[path.length - 1].x, x = mid(seen.slice(i, i + 3)); if (Math.abs(s.x - now) < .07 || Math.abs(x - now) < .07) return; const from = i ? seen[i - 1].t : ts[0], cut = Math.abs(x - now) > .2, key = cuts.find(k => k > from && k <= s.t + .02); path.push({ t: !cut ? s.t - .35 : key != null ? key : (from + s.t) / 2, x, cut }); });
  return path;
}
async function follow(m) {
  if (!(A.w > A.h * 1.1)) return; const f = facts, input = new M.Input({ source: new M.BlobSource(A.file), formats: M.ALL_FORMATS });
  try {
    const sink = new M.CanvasSink(await input.getPrimaryVideoTrack(), { width: 320, height: 240, fit: 'fill' }), a = m.start, b = m.end, look = async ts => { const pics = []; for await (const r of sink.canvasesAtTimestamps(ts)) pics.push(r ? r.canvas.getContext('2d').getImageData(0, 0, 320, 240).data.slice() : new Uint8ClampedArray(307200)); return (await ask('faces', { pics })).faces; };
    const keys = f.keys.filter(k => k >= a && k < b - .2), step = Math.max(1, Math.ceil(keys.length / 8)), few = keys.length < 3 ? [.1, .5, .9].map(p => a + p * (b - a)) : keys.filter((_, i) => i % step === 0); if ((await look(few)).filter(x => x.some(big)).length < few.length * .4) return; // a quick look first: most game videos have no big face
    const ts = []; for (let t = a + .2; t < b; t += .5) ts.push(t); m.path = pathOf(ts, await look(ts), f.keys); face(m);
  } finally { try { input.dispose(); } catch (_) {} }
}
const aimOf = m => m.aim || (m.aim = follow(m).catch(e => { console.warn('faces', e.message || e); m.aim = null; }));
async function aims() { const mine = list; for (const m of mine) { if (list !== mine || !opt.face) return; await aimOf(m); } }
const said = m => (m.lines || []).map(l => l.words.map(w => w.w).join(' ')).join(' ').trim(), pending = m => opt.lang !== 'off' && (m.hear === 'wait' || m.hear === 'busy');
async function listen() { // clip by clip, the strongest first
  if (listening) return; listening = true; const mine = job; oops = '';
  while (mine === job) { const m = opt.lang === 'off' ? null : list.find(m => m.hear === 'wait'); if (!m) break; const lang = opt.lang; m.hear = 'busy'; top(); state(m);
    try { await hear(m, lang); if (mine !== job) return; m.caps = null; m.hear = lang !== opt.lang ? 'wait' : m.lines.length ? 'done' : 'none'; }
    catch (e) { if (mine !== job) return; console.warn('captions failed', e.message || e); m.hear = 'fail'; for (const o of list) if (o.hear === 'wait') { o.hear = 'fail'; state(o); } oops = 'The captions could not be made. Check your internet.'; }
    words(m); face(m); state(m); wake(); }
  if (mine === job) { listening = false; top(); write(); }
}

/* ---------- titles, descriptions and hashtags ---------- */
const TASK = `You write the texts for short clips that were cut from one longer video. The owner of the video posts them on YouTube Shorts, TikTok and Reels. Think briefly. Answer with JSON only: {"clips":[{"n":1,"hook":{"en":"...","ru":"..."},"title":{"en":"...","ru":"..."},"about":{"en":"...","ru":"..."},"tags":{"en":["..."],"ru":["..."]},"score":50}]}
The texts must sound like a normal person typed them on a phone in ten seconds. They must never sound like an advertisement, a news headline or an AI. Write as the owner: "i", "my", "we". Use easy everyday words, the way friends write to each other.
hook: the words on the video, 2 to 6 words. Just say the one thing that makes people stay. For a tank game that could be: "one shell left", "he never saw me", "i thought it was over".
title: 3 to 8 words, same style. For a tank game: "1 shell vs 5 tanks", "my last shell did this", "he should have looked left".
about: one short sentence, like a message to a friend. For a tank game: "didn't think this one would hit".
ru: write it new, the way Russians really write in chats, not as a translation. For a tank game: "остался один снаряд", "он меня так и не заметил", "думал всё, конец".
tags: 2 or 3 simple hashtags for each language, without spaces, that people really search for.
These examples only show the style. Write about this video.
Never use: exclamation marks, emojis, colons, dashes, quotation marks, Title Case, ALL CAPS. Never use words like epic, insane, crazy, wild, unbelievable, incredible, ultimate, iconic, legendary, moment, "you won't believe", "watch as", "have you ever", "can you believe", "what would you do", "wait for it". Don't ask the viewers a question.
Be honest: use only what the words of the clip and the owner say. Never invent names, numbers or events, and never claim more than they say: do not write that I won, beat somebody or broke a record if the words do not say it. Every clip gets different texts.
If a clip has no spoken words, you don't know what happens in it. Then only say what the owner wrote, in other words. Don't make up feelings, places, hits or results.
score: 0 to 100, how likely a stranger stops scrolling and watches to the end, judged by the spoken words: a strong first sentence, a clear story, a good ending. Be strict and use the whole range. 50 is normal.`;
const human = (s, end) => { // takes out what a person wouldn't type
  let t = tidy(s).replace(/\s*[—–]\s*/g, ', ').replace(/[“”«»"]/g, '').replace(/!+/g, '').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').replace(/\s+([,.?])/g, '$1').replace(/\s+/g, ' ').trim(); if (!end) t = t.replace(/[.:;,]+$/, '');
  const w = t.split(' '), up = w.filter(x => /^\p{Lu}\p{Ll}/u.test(x)).length, own = new Set(tidy(opt.about).split(' ')); return w.length > 3 && up > w.length * .6 ? w.map((x, i) => i && !own.has(x) && /^\p{Lu}\p{Ll}/u.test(x) ? x[0].toLowerCase() + x.slice(1) : x).join(' ') : t; };
const tagsOf = v => (Array.isArray(v) ? v : []).map(t => '#' + String(t).replace(/[^\p{L}\p{N}_]/gu, '').toLowerCase()).filter(t => t.length > 2 && t !== '#shorts').slice(0, 3), latin = a => { const b = a.filter(t => /^#[a-z0-9_]+$/.test(t)); return b.length ? b : a; };
const tidy = s => String(s || '').replace(/\s+/g, ' ').trim(), pair = (o, f = tidy) => ({ en: f(o && o.en), ru: f(o && o.ru) }), known = m => !!tidy(opt.about) || said(m).split(' ').length > 5;
async function write(again) {
  if (writing) { rewrite = rewrite || !!again; return; } const need = list.filter(m => known(m) && !pending(m) && (again || (!m.text && (m.tries || 0) < 2))); if (!need.length || (!again && list.some(pending))) { wake(); return top(); }
  const mine = job, me = writing = new AbortController(); bad = ''; top(); need.forEach(m => { m.tries = (m.tries || 0) + 1; state(m); });
  try {
    const { askWriter } = await import('../bubblereel/engines.js?v=11'), user = `The owner says the video is about: ${tidy(opt.about) || '(nothing written)'}\n` + need.map(m => `Clip ${m.n}, ${Math.round(m.end - m.start)} seconds, ${m.why.join(', ').toLowerCase()}. Spoken words: ${said(m) ? JSON.stringify(said(m).slice(0, 700)) : 'none'}`).join('\n');
    const got = await askWriter(TASK, user, { signal: me.signal, patience: 50000, max: 130000, check: j => { const c = (Array.isArray(j.clips) ? j.clips : []).map(c => ({ n: +c.n, score: clamp(+c.score || 0, 0, 100), hook: pair(c.hook, human), title: pair(c.title, human), about: pair(c.about, x => human(x, true)), tags: Array.isArray(c.tags) ? { en: latin(tagsOf(c.tags)), ru: tagsOf(c.tags) } : { en: latin(tagsOf(c.tags && c.tags.en)), ru: tagsOf(c.tags && c.tags.ru) } })).filter(c => c.title.en && c.title.ru); if (c.length < need.length * .6) throw Object.assign(new Error('not every clip'), { code: 'bad' }); return c; } });
    if (mine !== job) return; for (const m of need) { const c = got.find(c => c.n === m.n); if (!c) continue; const about = l => `${c.about[l]}\n${[...new Set(['#shorts', ...c.tags[l]])].join(' ')}`; m.text = { hook: c.hook, title: c.title, about: { en: about('en'), ru: about('ru') } }; m.ai = said(m) ? c.score : 0; m.hook = null; texts(m); face(m); }
  } catch (e) { if (mine !== job || me.signal.aborted) return; console.warn('titles failed', e.message || e); bad = 'The free writer is busy. Press "Write titles" again in a minute.'; }
  finally { if (writing === me) writing = null; if (mine === job) { const more = rewrite; rewrite = false; list.forEach(state); wake(); top(); if (more) write(true); else if (!bad) write(); } }
}

/* ---------- the screen ---------- */
let M = null, api = null, A = null, facts = null, list = [], lists = {}, L = 60, run = null, root = null, busy = false, playing = null, job = 0, spoken = '', listening = false, writing = null, rewrite = false, loading = null, oops = '', bad = '', sleepers = []; const kept = new Map(), easel = new Look();
const opt = { pic: 'sharp', lang: 'auto', title: 'auto', zoom: true, about: '', style: 'plain', face: true, name: '' }; try { const o = JSON.parse(localStorage.getItem('viral.look') || '{}'); if (o.v !== 2) delete o.style; Object.assign(opt, o, { about: '' }); } catch (_) {}
const remember = () => { try { localStorage.setItem('viral.look', JSON.stringify({ v: 2, pic: opt.pic, lang: opt.lang, title: opt.title, zoom: opt.zoom, style: opt.style, face: opt.face, name: opt.name })); } catch (_) {} }, wake = () => { const s = sleepers; sleepers = []; s.forEach(f => f()); };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }, $ = s => root.querySelector(s);
const clock = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const hookOf = m => opt.title === 'off' ? '' : m.hook != null ? m.hook : m.text ? m.text.hook[opt.title !== 'auto' ? opt.title : spoken === 'ru' ? 'ru' : 'en'] : '';
const clipOf = m => { if (!m.caps || m.drawn !== opt.style) { m.caps = chunks((m.lines || []).flatMap(l => l.words), opt.style); m.drawn = opt.style; } if (!m.beats) m.beats = hits(facts, m); return { pic: opt.pic, title: tidy(hookOf(m)), caps: opt.lang === 'off' ? [] : m.caps, beats: opt.zoom ? m.beats : [], dur: m.end - m.start, style: opt.style, name: tidy(opt.name), path: opt.face && m.path ? m.path.map(p => ({ ...p, t: p.t - m.start })) : null }; };
export function close() { job++; if (run) run.abort(); if (writing) writing.abort(); run = writing = null; busy = listening = false; for (const k in lists) for (const m of lists[k]) if (m.hear === 'busy') m.hear = 'wait'; wake(); quiet(); if (ear) ear.stop(); if (root) root.classList.add('hidden'); if (api) { api.Modal.open = false; api.Modal.cancel = () => {}; } }
export async function open(theApi, asset) {
  api = theApi; if (!root) { root = el('section', { id: 'viral', className: 'hidden' }); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Viral clips'); document.body.append(root); }
  if (run) run.abort(); job++; listening = false; if (A !== asset) { A = asset; facts = null; list = []; lists = {}; spoken = ''; kept.clear(); const n = A.name.replace(/\.[^.]+$/, '').replace(/[_\-.]+/g, ' ').trim(); opt.about = / /.test(n) && /\p{L}{3}/u.test(n) && !/^(vid|img|mov|pxl|dsc|video|movie|screen|record|whatsapp|snapchat|untitled|my video)|\d{5}/i.test(n) ? n.slice(0, 80) : ''; }
  api.Modal.open = true; api.Modal.cancel = () => { if (!busy) close(); }; root.classList.remove('hidden');
  root.replaceChildren(el('header', { className: 'vhead' }, el('h1', { textContent: 'Viral clips' }), el('span', { className: 'vname', textContent: A.name }), el('button', { className: 'ib', textContent: '✕', title: 'Close', onclick: () => { if (!busy) close(); } })), el('div', { className: 'vmain' }), el('footer', { className: 'vfoot' })); if (facts) return results();
  const c = run = new AbortController(), bar = el('div'), pct = el('b', { textContent: '0%' });
  $('.vmain').replaceChildren(el('div', { className: 'vwait' }, el('h2', { textContent: 'Looking for the strongest moments' }), el('div', { className: 'progress' }, bar), el('p', {}, pct, ' of ', el('span', { textContent: clock(A.duration) }), ' checked. The video stays on your computer.'))); $('.vfoot').replaceChildren(el('button', { textContent: 'Cancel', onclick: close }));
  try {
    loadFonts().then(() => faces()); M = M || await lib(); const f = await measure(M, A.file, { signal: c.signal, onProgress: p => { bar.style.width = `${p * 100}%`; pct.textContent = `${Math.round(p * 100)}%`; } }); if (run !== c) return; run = null; facts = f; results();
  } catch (e) { if (run !== c || e.code === 'stop') return; run = null; console.warn(e);
    $('.vmain').replaceChildren(el('div', { className: 'vwait' }, el('h2', { textContent: 'This video could not be read' }), el('p', { textContent: 'Its format is unusual. Try an MP4 file, or use Auto Shorts, which cuts any video that plays here into equal parts.' })));
    $('.vfoot').replaceChildren(el('button', { textContent: 'Close', onclick: close }), el('button', { className: 'primary', textContent: 'Open Auto Shorts', onclick: () => { close(); api.autoShorts(); } })); }
}
const seg = (label, opts, now, set) => { const box = el('div', { className: 'seg' }); for (const [v, name] of opts) box.append(el('button', { textContent: name, className: v === now ? 'on' : '', onclick: e => { if (busy) return; for (const b of box.children) b.classList.toggle('on', b === e.target); set(v); } })); return el('div', { className: 'vpick' }, el('span', { textContent: label }), box); };
const pick = (label, opts, now, set) => { const s = el('select', { onchange: () => set(s.value) }); for (const [v, name] of opts) s.append(el('option', { value: v, textContent: name })); s.value = now; return el('label', { className: 'vpick' }, el('span', { textContent: label }), s); };
function setLang(v) { const was = opt.lang; opt.lang = v; remember(); if (v !== 'off' && v !== was && !(was === 'off' && list.every(m => m.lines))) { spoken = ''; for (const k in lists) for (const m of lists[k]) { if (m.hear !== 'busy') m.hear = 'wait'; m.lines = m.caps = null; } } oops = ''; list.forEach(m => { words(m); state(m); }); faces(); top(); if (v !== 'off') listen(); else write(); }
function results() {
  quiet(); list = lists[L] = lists[L] || pickMoments(facts, L).map(m => ({ ...m, hear: 'wait' })); const graph = el('canvas', { className: 'vgraph', title: 'The energy of your video. The bright parts are your clips.' }), about = el('input', { type: 'text', value: opt.about, maxLength: 160, placeholder: 'For example: my best tank battles in War Thunder', oninput: () => { opt.about = about.value; } });
  const go = el('button', { textContent: 'Write titles', className: 'vwrite', onclick: () => { if (busy) return; if (!list.some(known)) { about.focus(); return; } write(true); } }); about.onkeydown = e => { if (e.key === 'Enter') go.click(); };
  $('.vmain').replaceChildren(graph, el('div', { className: 'vtools' },
    seg('Length', [[15, '15 s'], [30, '30 s'], [60, '60 s']], L, v => { if (v === L) return; L = v; results(); }), seg('Picture', [['sharp', 'Sharp'], ['whole', 'Whole picture'], ['fill', 'Fill the screen']], opt.pic, v => { opt.pic = v; remember(); faces(); }),
    pick('Captions', [['auto', 'Find the language'], ['en', 'English'], ['ru', 'Русский'], ['ar', 'العربية'], ['tr', 'Türkçe'], ['fa', 'فارسی'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['off', 'No captions']], opt.lang, setLang),
    pick('Caption style', [['plain', 'Natural'], ['pop', 'Yellow word'], ['green', 'Green word'], ['box', 'Purple box'], ['one', 'One big word'], ['clean', 'Calm subtitles']], opt.style, v => { opt.style = v; remember(); faces(); }),
    pick('Text on the video', [['auto', 'Automatic'], ['en', 'English'], ['ru', 'Русский'], ['off', 'No text']], opt.title, v => { opt.title = v; remember(); list.forEach(texts); faces(); }), el('label', { className: 'vpick' }, el('input', { type: 'checkbox', checked: opt.zoom, onchange: e => { opt.zoom = e.target.checked; remember(); } }), 'Small zooms on loud moments'),
    el('label', { className: 'vpick' }, el('input', { type: 'checkbox', checked: opt.face, onchange: e => { opt.face = e.target.checked; remember(); faces(); if (opt.face) aims(); } }), 'Follow the face'),
    el('label', { className: 'vpick' }, el('span', { textContent: 'Your channel name' }), el('input', { type: 'text', className: 'vme', maxLength: 30, value: opt.name, placeholder: '@yourchannel', oninput: e => { opt.name = e.target.value; remember(); faces(); } }))),
    el('div', { className: 'vabout' }, el('label', {}, el('span', { textContent: 'What is this video about? The AI needs it for good titles.' }), about), go), el('p', { className: 'vtop', id: 'vtop' }), el('div', { className: 'vlist' }, ...list.map(card)));
  draw(graph); faces(); posters(); foot(); top(); scores(); if (opt.face) aims(); if (opt.lang === 'off') write(); else listen();
}
let names = null; const tongue = () => { const c = opt.lang === 'auto' ? spoken : opt.lang; if (!c || c === 'off') return ''; try { return (names = names || new Intl.DisplayNames(['en'], { type: 'language' })).of(c) || ''; } catch (_) { return ''; } };
const scoreOf = m => { const e = clamp((m.score - .3) / .5, 0, 1) * 100; return Math.round(clamp(m.ai ? .45 * e + .55 * m.ai : 8 + e * .87, 5, 99)); }; // a guess: sound and movement, and what the AI writer thinks of the words
function scores() { const best = list.length > 1 ? list.reduce((a, b) => scoreOf(b) > scoreOf(a) ? b : a) : null; for (const m of list) { if (!m.card) continue; const s = scoreOf(m), p = m.card.querySelector('.vscore'); p.querySelector('b').textContent = s; p.className = `vscore ${s >= 75 ? 'hi' : s >= 50 ? 'ok' : ''}`; m.card.querySelector('.vbest').hidden = m !== best; } }
function when(m) { if (m.card) m.card.querySelector('.vwhen').textContent = `${clock(m.start)} to ${clock(m.end)}, ${Math.round(m.end - m.start)} seconds, about ${MB(sizeOf(m))}. ${m.why[0]}${m.why[1] ? ', ' + m.why[1].toLowerCase() : ''}.`; }
function top() { // one line that says what is going on
  if (!root || !facts || !$('#vtop')) return; const p = $('#vtop'), mb = b => Math.round(b / 1e6), i = list.filter(m => !pending(m)).length + 1; p.replaceChildren(); p.className = 'vtop';
  if (list.some(pending) && listening) p.append(loading && loading.total > 3e6 && loading.loaded < loading.total ? `Getting the free caption helper: ${mb(loading.loaded)} of ${mb(loading.total)} MB. Only the first time.` : `Listening to clip ${Math.min(i, list.length)} of ${list.length} to make the captions${tongue() ? ` in ${tongue()}` : ''}. You can already play the clips.`);
  else if (writing) p.append('The free AI is writing titles and descriptions from the words in your clips. This takes about a minute. The video itself stays on your computer.');
  else if (oops) { p.classList.add('bad'); p.append(oops + ' ', el('button', { textContent: 'Try again', onclick: () => { list.forEach(m => { if (m.hear === 'fail') m.hear = 'wait'; }); listen(); } })); }
  else if (bad) { p.classList.add('bad'); p.append(bad); }
  else if (!list.some(m => m.text)) p.append('Nobody speaks in these clips. Write above what the video is about, press "Write titles", and the AI makes the texts.');
  else p.append(`Ready. The moments were picked by ${facts.E.heard ? 'sound' : ''}${facts.E.heard && facts.E.moves ? ' and ' : ''}${facts.E.moves ? 'movement' : ''}, and a machine wrote the texts, so check each clip before you post it.`);
  if (opt.lang === 'auto' && /^(fa|ar|ur|tr|ps|sd|az)$/.test(spoken) && list.some(m => (m.lines || []).length)) p.append(` The captions are in ${tongue()}. If you speak Kurdish in this video, choose "No captions", because the free helper can't write Kurdish yet.`);
}
function foot() { const n = list.length; $('.vfoot').replaceChildren(el('span', { className: 'hint', id: 'vnote', textContent: n > 1 ? `About ${MB(list.reduce((a, m) => a + sizeOf(m), 0))} together. If the browser asks to download several files, press Allow.` : n ? `About ${MB(sizeOf(list[0]))}` : '' }), el('button', { className: 'primary vsave', textContent: n > 1 ? `Save all ${n} clips` : 'Save this clip', onclick: () => save(list, true) })); }
function card(m) {
  const field = (k, lang) => { const i = el(k === 'title' ? 'input' : 'textarea', { ...(k === 'title' ? { type: 'text', maxLength: 100 } : {}), className: `v-${k}-${lang}`, placeholder: k === 'title' ? 'Title' : 'Description and hashtags', oninput: () => { m.text = m.text || { hook: pair(), title: pair(), about: pair() }; m.text[k][lang] = i.value; } }); return i; };
  const copy = (k, lang) => el('button', { textContent: k === 'title' ? 'Copy title' : 'Copy description', onclick: async e => { const b = e.currentTarget, was = k === 'title' ? 'Copy title' : 'Copy description', i = m.card.querySelector(`.v-${k}-${lang}`); if (!i.value) return; try { await navigator.clipboard.writeText(i.value); } catch (_) { i.focus(); i.select(); document.execCommand('copy'); } b.textContent = 'Copied'; setTimeout(() => b.textContent = was, 1300); } });
  const side = (lang, name) => el('div', { className: 'vlang' }, el('h3', { textContent: name }), field('title', lang), field('about', lang), el('div', { className: 'btnrow' }, copy('title', lang), copy('about', lang)));
  const hook = el('input', { type: 'text', className: 'v-hook', maxLength: 80, dir: 'auto', placeholder: 'Text on the video', oninput: () => { m.hook = hook.value; face(m); } }), alone = list.length === 1;
  m.card = el('article', { className: 'vclip' }, el('div', { className: 'vpic' }, el('canvas', { width: 540, height: 960 }), el('button', { className: 'vplay', title: 'Play this clip', innerHTML: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>', onclick: () => play(m) }), el('i', { className: 'vbar' })),
    el('div', { className: 'vtext' }, el('div', { className: 'vhd' }, el('h2', { textContent: alone ? 'Your clip' : `Clip ${m.n}` }), el('span', { className: 'vbest', textContent: 'Best', hidden: true }), el('span', { className: 'vscore', title: 'A guess from the sound, the movement and the words. It is not a promise.' }, el('b'), ' viral score')), el('p', { className: 'hint vwhen' }), el('p', { className: 'vstate' }), el('label', { className: 'vhook' }, el('span', { textContent: 'Text on the video' }), hook), el('div', { className: 'vlangs' }, side('en', 'English'), side('ru', 'Русский')), el('details', { className: 'vwords' }, el('summary', { textContent: 'Check and fix the captions' }), el('div')),
      el('div', { className: 'btnrow' }, el('button', { className: 'vone primary', textContent: m.saved ? 'Saved' : 'Save this clip', onclick: () => save([m]) }), el('button', { className: 'vedit', textContent: 'Edit more', title: 'Open this clip with its captions in the editor', onclick: () => { if (busy) return; const one = inEditor(m); close(); api.edit(A, [one]); } }))));
  texts(m); words(m); state(m); when(m); return m.card;
}
const inEditor = m => { const c = clipOf(m), y = layout(c.pic, A.w, A.h), cw = y.crop[2] / A.w, x = c.path ? clamp(aimAt(c.path, m.peak - m.start), cw / 2, 1 - cw / 2) : .5; return { n: m.n, midX: (.5 - x) / cw, start: m.start, end: m.end, clip: c, titleY: y.title / H, capsY: y.caps / H, midY: (y.box[1] + y.box[3] / 2) / H, full: y.full }; };
function texts(m) { if (!m.card) return; const c = m.card, put = (s, v) => { const i = c.querySelector(s); if (document.activeElement !== i) i.value = v || ''; }; c.querySelector('.vhook').hidden = opt.title === 'off'; put('.v-hook', hookOf(m)); for (const l of ['en', 'ru']) for (const k of ['title', 'about']) put(`.v-${k}-${l}`, m.text && m.text[k][l]); scores(); }
function words(m) { // the captions, phrase by phrase, to fix wrong words
  if (!m.card) return; const d = m.card.querySelector('.vwords'); d.hidden = opt.lang === 'off' || !(m.lines || []).length; d.querySelector('div').replaceChildren(...(m.lines || []).map(l => { const from = l.words[0].a, to = l.words[l.words.length - 1].b, i = el('input', { type: 'text', dir: 'auto', value: l.words.map(w => w.w).join(' '), onchange: () => {
    const w = i.value.trim().split(/\s+/).filter(Boolean); if (w.length === l.words.length) l.words.forEach((o, k) => o.w = w[k]); else { const size = w.map(x => x.length + 2), all = size.reduce((p, q) => p + q, 0); let t = from; l.words = w.map((x, k) => { const e = t + (to - from) * size[k] / all, r = { w: x, a: t, b: e }; t = e; return r; }); } m.caps = null; face(m); } }); return el('label', {}, el('span', { textContent: clock(m.start + from) }), i); }));
}
function state(m) { if (!m.card) return; const p = m.card.querySelector('.vstate'), now = opt.lang !== 'off' && m.hear === 'busy', s = opt.lang === 'off' || m.hear === 'done' ? '' : { wait: 'Captions: waiting', busy: 'Captions: listening now', none: 'Nobody speaks here, so it needs no captions.', fail: 'No captions yet' }[m.hear], w = writing && !m.text && known(m); p.textContent = now || (s && !w) ? s : w ? 'Writing the texts' : ''; p.hidden = !p.textContent; p.classList.toggle('on', now || !!w); }
const faces = () => { if (root && facts) list.forEach(m => face(m)); };
function face(m, src, t) { // paints the preview exactly like the saved file
  if (!m.card) return; const x = m.card.querySelector('canvas').getContext('2d', { alpha: false }), c = clipOf(m); if (src) return easel.paint(x, .5, src, t, { ...c, key: playing });
  const p = kept.get(m.peak); if (!p || (playing && playing.m === m)) return; const k = p.width / A.w, still = { w: A.w, h: A.h, draw: (g, sx, sy, sw, sh, ...d) => g.drawImage(p, sx * k, sy * k, sw * k, sh * k, ...d) }, near = c.caps.find(o => o.b > m.peak - m.start) || c.caps[0], at = near ? near.a + .2 : 1; // one still picture, with the caption that belongs to it
  easel.paint(x, .5, still, 1, { ...c, key: p, still: true, path: c.path && [{ t: 0, x: aimAt(c.path, m.peak - m.start) }], beats: [], caps: near ? [{ ...near, a: .5, b: 2, words: near.words.map(w => ({ ...w, a: w.a - at + 1, b: w.b - at + 1 })) }] : [] });
}
async function posters() { // a real picture of the strongest second of each clip
  const mine = list, need = mine.filter(m => !kept.has(m.peak)).sort((a, b) => a.peak - b.peak); if (!need.length) return; const input = new M.Input({ source: new M.BlobSource(A.file), formats: M.ALL_FORMATS });
  try { const sink = new M.CanvasSink(await input.getPrimaryVideoTrack(), { width: Math.min(1280, A.w) }); let i = 0; for await (const r of sink.canvasesAtTimestamps(need.map(m => m.peak))) { const m = need[i++]; if (list !== mine) break; if (!r) continue; const c = el('canvas', { width: r.canvas.width, height: r.canvas.height }); c.getContext('2d').drawImage(r.canvas, 0, 0); kept.set(m.peak, c); face(m); } } catch (e) { console.warn('no preview picture', e.message || e); } finally { try { input.dispose(); } catch (_) {} }
}
function draw(cv) {
  const E = facts.E, dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth * dpr, h = cv.clientHeight * dpr, x = cv.getContext('2d'); cv.width = w; cv.height = h; const n = Math.floor(w / (4 * dpr)), hi = Math.max(.2, at(E.e, .995));
  for (let i = 0; i < n; i++) { const a = Math.floor(i / n * E.e.length), b = Math.max(a + 1, Math.floor((i + 1) / n * E.e.length)); let v = 0; for (let k = a; k < b; k++) v = Math.max(v, E.e[k]); const t = (i + .5) / n * facts.dur, hot = list.some(m => t >= m.start && t <= m.end), y = clamp(v / hi * (h - 18 * dpr), 2 * dpr, h - 18 * dpr); x.fillStyle = hot ? '#ff4d6d' : '#4a4b55'; x.fillRect(i * w / n, h - y, 2.6 * dpr, y); }
  x.fillStyle = '#ececf1'; x.font = `600 ${12 * dpr}px system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'top'; for (const m of list) x.fillText(m.n, clamp((m.start + m.end) / 2 / facts.dur * w, 6 * dpr, w - 6 * dpr), 0);
  cv.onclick = e => { const t = (e.offsetX / cv.clientWidth) * facts.dur, m = list.find(m => t >= m.start && t <= m.end); if (m) m.card.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
}
function quiet() { if (!playing) return; const { v, m } = playing; playing = null; v.pause(); v.removeAttribute('src'); v.load(); if (m.card) { m.card.classList.remove('on'); m.card.querySelector('.vbar').style.width = '0'; } face(m); }
function play(m) {
  const again = playing && playing.m === m; quiet(); if (again || busy) return; const v = el('video', { src: A.url, playsInline: true }), p = playing = { v, m }, src = { w: A.w, h: A.h, draw: (c, ...a) => c.drawImage(v, ...a) }; m.card.classList.add('on'); v.currentTime = m.start; v.play().catch(() => {});
  v.ontimeupdate = () => { if (playing === p && v.currentTime >= m.end) quiet(); }; const tick = () => { if (playing !== p) return; const t = v.currentTime - m.start; if (v.ended || t >= m.end - m.start) return quiet(); if (v.readyState >= 2 && !v.seeking && t >= -.1) { face(m, src, t); m.card.querySelector('.vbar').style.width = `${clamp(t / (m.end - m.start), 0, 1) * 100}%`; } requestAnimationFrame(tick); }; tick();
}
async function save(items, all) {
  if (busy) return; quiet(); busy = true; const c = run = new AbortController(), mine = job, base = api.cleanName(A.name.replace(/\.[^.]+$/, '')).slice(0, 60), bar = el('div'), note = el('span', { className: 'hint' }), skip = el('button', { textContent: 'Save without waiting', hidden: true }); root.classList.add('saving'); items.forEach(m => m.saved = false); let done = 0, bytes = 0, wrong = null, go = false; const mobile = phone(), made = [], sleep = awake();
  skip.onclick = () => { go = true; wake(); }; $('.vfoot').replaceChildren(el('div', { className: 'vprog' }, el('div', { className: 'progress' }, bar), note), skip, el('button', { textContent: 'Stop', onclick: () => { c.abort(); wake(); } }));
  for (const m of [...items].sort((a, b) => a.n - b.n)) {
    const b = m.card.querySelector('.vone'), of = items.length > 1 ? `clip ${done + 1} of ${items.length}` : 'your clip', say = p => { bar.style.width = `${(done + p) / items.length * 100}%`; note.textContent = `${mobile ? 'Making' : 'Saving'} ${of}, ${Math.round(p * 100)}%${mobile ? '. Keep this page open.' : ''}`; b.textContent = `${Math.round(p * 100)}%`; }, noTitle = () => opt.title !== 'off' && !m.text && !bad && (writing ? known(m) : list.some(pending));
    while (!go && !c.signal.aborted && mine === job && (pending(m) || noTitle())) { note.textContent = pending(m) ? `Waiting for the captions of ${of}` : `Waiting for the title of ${of}`; skip.hidden = false; await new Promise(r => { sleepers.push(r); setTimeout(r, 1000); }); } skip.hidden = true; if (opt.face && !c.signal.aborted) await Promise.race([aimOf(m), new Promise(r => setTimeout(r, 25000))]); if (c.signal.aborted || mine !== job) break; say(0);
    try { const blob = await saveClip(M, A.file, m, { clip: clipOf(m), fps: facts.fps, gain: gainOf(facts, m), bits: bitsOf(facts, m), signal: c.signal, onProgress: say }); const f = { blob, name: `${base}-viral-${m.n}.mp4` }; if (mobile) made.push(f); else give([f]); m.saved = true; b.textContent = mobile ? 'Ready' : 'Saved'; done++; bytes += blob.size; await new Promise(r => setTimeout(r, 350)); }
    catch (e) { b.textContent = 'Save this clip'; if (e.code === 'stop') break; wrong = e; console.warn(e.message || e); break; }
  }
  sleep(); if (mine !== job) return; busy = false; run = null; root.classList.remove('saving'); foot(); if (made.length) { items.forEach(m => { if (m.saved) m.card.querySelector('.vone').textContent = 'Save again'; }); await give(made); } // a phone shows the finished clips with a button for each
  if (wrong) { const rest = items.filter(m => !m.saved).map(inEditor); close(); api.record(A, rest); return; } // this browser can't do it the fast way: record while playing
  if (mobile) return; if (all && done === items.length && items.some(m => m.text)) give([{ blob: new Blob(['\ufeff' + items.filter(m => m.text).map(m => `CLIP ${m.n}  (${base}-viral-${m.n}.mp4, viral score ${scoreOf(m)})\n\nEnglish\n${m.text.title.en}\n${m.text.about.en}\n\nРусский\n${m.text.title.ru}\n${m.text.about.ru}\n`).join('\n----------\n\n')], { type: 'text/plain' }), name: `${base}-titles.txt` }]);
  api.toast(c.signal.aborted ? `Stopped. ${done} of ${items.length} saved.` : items.length > 1 ? `Saved all ${done} clips, ${MB(bytes)} together. Look in your Downloads folder.` : `Saved, ${MB(bytes)}. Look in your Downloads folder.`, 5000);
}
addEventListener('resize', () => { if (root && !root.classList.contains('hidden') && facts && $('.vgraph')) draw($('.vgraph')); });
