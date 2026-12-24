/* Bubblereel engines: every free AI service Bubblereel can use, and what to do when one says no.
   Rule: a function here either returns a real result or throws an Err with a code.
   Nothing here ever talks to the person; app.js decides what to show. */

export class Err extends Error {
  constructor(code, message, extra = {}) { super(message || code); this.code = code; Object.assign(this, extra); }
}
// codes: quota (free limit used up) | busy (server full) | down (server off) | net | timeout | bad (unusable answer) | stop (person pressed stop)

export const sleep = (ms, signal) => new Promise((res, rej) => {
  if (signal && signal.aborted) return rej(new Err('stop'));
  const t = setTimeout(() => { signal && signal.removeEventListener('abort', off); res(); }, ms);
  const off = () => { clearTimeout(t); rej(new Err('stop')); };
  signal && signal.addEventListener('abort', off, { once: true });
});

async function http(url, opts = {}, ms = 30000, signal) {
  const c = new AbortController(); let timedOut = false;
  const t = setTimeout(() => { timedOut = true; c.abort(); }, ms), off = () => c.abort();
  if (signal) { if (signal.aborted) { clearTimeout(t); throw new Err('stop'); } signal.addEventListener('abort', off, { once: true }); }
  try { return await fetch(url, { credentials: 'omit', ...opts, signal: c.signal }); }
  catch (e) { throw new Err(signal && signal.aborted ? 'stop' : timedOut ? 'timeout' : 'net', String(e && e.message || e)); }
  finally { clearTimeout(t); signal && signal.removeEventListener('abort', off); }
}
// Reading the body can hang too, so it gets its own time limit.
function limit(p, ms, signal) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Err('timeout')), ms), off = () => rej(new Err('stop'));
    signal && signal.addEventListener('abort', off, { once: true });
    p.then(res, e => rej(e instanceof Err ? e : new Err('net', String(e && e.message || e)))).finally(() => { clearTimeout(t); signal && signal.removeEventListener('abort', off); });
  });
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('bubblereel.' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem('bubblereel.' + k) : localStorage.setItem('bubblereel.' + k, JSON.stringify(v)); } catch (_) {} },
};
export { store };

export async function checkImage(blob, minBytes = 6000) {
  if (!blob || blob.size < minBytes || (blob.type && !/^image\//.test(blob.type))) throw new Err('bad', 'not a picture');
  let bm; try { bm = await createImageBitmap(blob); } catch (_) { throw new Err('bad', 'broken picture'); }
  // A single flat colour means a blocked or failed picture.
  const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0, 16, 16);
  const d = x.getImageData(0, 0, 16, 16).data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const size = { w: bm.width, h: bm.height }; bm.close && bm.close();
  if (hi - lo < 6) throw new Err('bad', 'empty picture');
  return size;
}

/* ------------------------------------------------------------------ */
/* Hugging Face Spaces: free shared GPUs. Real AI clips + fast pictures */
/* ------------------------------------------------------------------ */
const SPACES = {
  ltx:   { host: 'https://lightricks-ltx-2-3.hf.space', api: 'generate_video' },              // Lightricks, official: text -> clip
  wan:   { host: 'https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space', api: 'generate_video' }, // Hugging Face team: picture -> clip
  sana:  { host: 'https://efficient-large-model-sana-video-2-5.hf.space', api: 'generate' },   // NVIDIA, official: text -> clip
  flux:  { host: 'https://black-forest-labs-flux-1-schnell.hf.space', api: 'infer' },          // Black Forest Labs, official: picture
  hidream: { host: 'https://hidream-ai-hidream-o1-image-dev.hf.space', api: '_generate_wrapped', open: true }, // HiDream, official, runs on their own servers: picture
  step:  { host: 'https://stepfun-ai-step-3-7-flash-dev.hf.space', api: 'chat_with_step', open: true },         // StepFun, official, runs on their own servers: words
};
const cfgCache = new Map();
export const HF = {
  token: store.get('hfkey', '') || '',
  setToken(t) { this.token = (t || '').trim(); store.set('hfkey', this.token || null); store.set('hfblock', null); },
  get blockedUntil() { const b = store.get('hfblock', null); return b && b.key === !!this.token ? b.until : 0; },
  get blocked() { return Date.now() < this.blockedUntil; },
  block(ms) { store.set('hfblock', { until: Date.now() + ms, key: !!this.token }); },
  async whoami(t) {
    const r = await http('https://huggingface.co/api/whoami-v2', { headers: { Authorization: 'Bearer ' + t } }, 15000);
    if (!r.ok) throw new Err('bad', 'That key was not accepted.');
    const j = await limit(r.json(), 8000); return j.name || 'your account';
  },
};
// The person's key is only ever sent to the official servers above that need it.
const authHeaders = open => HF.token && !open ? { Authorization: 'Bearer ' + HF.token } : {};

function classify(msg) {
  msg = String(msg || '');
  if (/runs limit|quota|exceeded your/i.test(msg)) {
    const m = msg.match(/try again in\s+(?:(\d+)\s*days?,?\s*)?(\d+):(\d+):(\d+)/i);
    return new Err('quota', msg, { retryMs: m ? ((+m[1] || 0) * 86400 + +m[2] * 3600 + +m[3] * 60 + +m[4]) * 1000 : 0 });
  }
  if (/no gpu|queue timeout|queue is full|too busy|high demand|currently available/i.test(msg)) return new Err('busy', msg);
  return new Err('bad', msg || 'the server gave no result');
}

// Some servers send their answer in pieces: the first message is whole, later ones only say what changed.
function patch(obj, edits) {
  for (const [action, path, value] of edits || []) {
    if (!path.length) { obj = action === 'append' ? (obj || '') + value : value; continue; }
    let o = obj; for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
    const k = path[path.length - 1];
    if (action === 'append') o[k] += value; else if (action === 'add' && Array.isArray(o)) o.splice(+k, 0, value); else if (action === 'delete') { Array.isArray(o) ? o.splice(+k, 1) : delete o[k]; } else o[k] = value;
  }
  return obj;
}

async function gradio(space, data, { signal, timeout = 150000, queueMax = 150000, onState } = {}) {
  const { host, api, open } = space, auth = authHeaders(open);
  let cfg = cfgCache.get(host);
  if (!cfg) {
    const r = await http(host + '/config', { headers: auth }, 20000, signal);
    if (!r.ok) throw new Err('down', 'server is off (' + r.status + ')');
    let j; try { j = await limit(r.json(), 15000, signal); } catch (e) { throw e.code === 'stop' ? e : new Err('down', 'server is waking up'); }
    const dep = (j.dependencies || []).find(d => String(d.api_name || '').replace(/^\//, '') === api);
    if (!dep) throw new Err('down', 'server changed');
    cfg = { prefix: j.api_prefix || '', fn: dep.id != null ? dep.id : j.dependencies.indexOf(dep) }; cfgCache.set(host, cfg);
  }
  const base = host + cfg.prefix, session_hash = Math.random().toString(36).slice(2, 13);
  const jr = await http(base + '/queue/join?', { method: 'POST', headers: { 'Content-Type': 'application/json', ...auth }, body: JSON.stringify({ data, event_data: null, fn_index: cfg.fn, trigger_id: null, session_hash }) }, 25000, signal);
  if (!jr.ok) { cfgCache.delete(host); throw new Err(jr.status === 503 || jr.status === 429 ? 'busy' : 'down', 'join ' + jr.status); }
  const { event_id } = await limit(jr.json(), 10000, signal).catch(() => ({}));

  // Listen to the job. Any silence longer than 50 s counts as a dead connection.
  const c = new AbortController(); let why = null, quiet = 0;
  let hard = setTimeout(() => { why = 'busy'; c.abort(); }, queueMax); // time in line; restarted when the work begins
  const poke = () => { clearTimeout(quiet); quiet = setTimeout(() => { why = 'timeout'; c.abort(); }, 50000); };
  const stop = () => { why = 'stop'; c.abort(); };
  signal && signal.addEventListener('abort', stop, { once: true });
  const cancelJob = () => { try { fetch(base + '/cancel', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', ...auth }, body: JSON.stringify({ session_hash, fn_index: cfg.fn, event_id }) }).catch(() => {}); } catch (_) {} };
  poke();
  try {
    if (signal && signal.aborted) { why = 'stop'; throw new Err('stop'); }
    const r = await fetch(base + '/queue/data?session_hash=' + session_hash, { credentials: 'omit', headers: { Accept: 'text/event-stream', ...auth }, signal: c.signal });
    if (!r.ok || !r.body) throw new Err('net', 'stream ' + r.status);
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', partial = null;
    for (;;) {
      const { done, value } = await rd.read(); if (done) break; poke();
      buf += dec.decode(value, { stream: true }); let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        let m; try { m = JSON.parse(line.slice(5)); } catch (_) { continue; }
        if (m.msg === 'estimation') onState && onState({ s: 'queue', rank: m.rank, eta: m.rank_eta });
        else if (m.msg === 'process_starts') { clearTimeout(hard); hard = setTimeout(() => { why = 'timeout'; c.abort(); }, timeout); onState && onState({ s: 'start', eta: m.eta }); }
        else if (m.msg === 'progress') { const p = (m.progress_data || [])[0]; if (p && p.length) onState && onState({ s: 'work', p: Math.min(1, (p.index || 0) / p.length) }); }
        else if (m.msg === 'process_generating' && m.success !== false && m.output && Array.isArray(m.output.data)) { try { partial = partial ? m.output.data.map((d, k) => patch(partial[k], d)) : m.output.data; } catch (_) {} }
        else if (m.msg === 'process_completed') {
          try { rd.cancel(); } catch (_) {}
          if (m.success === false || (m.output && m.output.error)) throw classify(m.output && m.output.error);
          const end = (m.output && m.output.data) || [];
          return partial && (!end.length || end[0] == null || end.some(x => x && x.__type__ === 'update')) ? partial : end;
        }
        else if (m.msg === 'unexpected_error') throw classify(m.message);
        else if (m.msg === 'queue_full') throw new Err('busy', 'queue is full');
      }
    }
    throw new Err('net', 'the connection closed early');
  } catch (e) {
    if (why) { cancelJob(); throw new Err(why); }
    throw e instanceof Err ? e : new Err('net', String(e && e.message || e));
  } finally { clearTimeout(hard); clearTimeout(quiet); signal && signal.removeEventListener('abort', stop); }
}

// Popular servers run several copies; a file can be missing on one of them for a moment, so ask again.
async function grabFile({ host, open }, f, signal, ms = 60000) {
  if (f && f.video) f = f.video;
  let url = f && (f.url || f.path); if (!url) throw new Err('bad', 'no file came back');
  if (!/^https?:/.test(url)) url = host + '/gradio_api/file=' + url;
  let last;
  for (let i = 0; i < 5; i++) {
    try { const r = await http(url, { headers: authHeaders(open) }, ms, signal); if (r.ok) return await limit(r.blob(), ms, signal); last = new Err('bad', 'file ' + r.status); }
    catch (e) { if (e.code === 'stop') throw e; last = e; }
    await sleep(700 * (i + 1), signal);
  }
  throw last;
}
async function sendFile(host, blob, name, signal) {
  const cfg = cfgCache.get(host), fd = new FormData(); fd.append('files', new File([blob], name, { type: blob.type || 'image/jpeg' }));
  const r = await http(host + ((cfg && cfg.prefix) || '/gradio_api') + '/upload', { method: 'POST', body: fd, headers: authHeaders() }, 45000, signal);
  if (!r.ok) throw new Err('net', 'upload ' + r.status);
  const [path] = await limit(r.json(), 10000, signal); return { path, orig_name: name, meta: { _type: 'gradio.FileData' } };
}
async function onHF(fn) {
  if (HF.blocked) throw new Err('quota', 'free limit used for now');
  try { return await fn(); }
  catch (e) { if (e.code === 'quota') HF.block(Math.min(Math.max(e.retryMs || 3 * 3600e3, 10 * 60e3), 24 * 3600e3)); throw e; }
}

const CLIP_SIZE = { '9:16': [640, 1152], '16:9': [1152, 640], '1:1': [832, 832] };
async function checkClip(blob) {
  if (!blob || blob.size < 20000) throw new Err('bad', 'empty clip');
  const url = URL.createObjectURL(blob), v = document.createElement('video'); v.muted = true; v.preload = 'metadata';
  try {
    await limit(new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Err('bad', 'broken clip')); v.src = url; }), 15000);
    if (!v.videoWidth || !(v.duration > 0.8)) throw new Err('bad', 'broken clip');
    return { w: v.videoWidth, h: v.videoHeight, dur: v.duration };
  } finally { v.removeAttribute('src'); URL.revokeObjectURL(url); }
}

const NEG = 'static, still picture, blurry, low quality, distorted, deformed, extra limbs, subtitles, text, letters, watermark, logo, nudity';
export const clipMakers = [
  { id: 'ltx', needsPicture: false, async run({ prompt, ratio, dur, seed, signal, onState }) {
    return onHF(async () => {
      const [w, h] = CLIP_SIZE[ratio], d = Math.min(9, Math.max(3, Math.ceil(dur * 2) / 2));
      const out = await gradio(SPACES.ltx, [null, prompt + ' Natural ambient sound only. No music, no speech, no text on screen.', d, false, seed, false, h, w], { signal, timeout: 150000, queueMax: HF.token ? 150000 : 70000, onState });
      if (!out[0]) throw new Err('bad', 'the server could not make it');
      const blob = await grabFile(SPACES.ltx, out[0], signal), info = await checkClip(blob); return { blob, ...info };
    });
  } },
  { id: 'wan', needsPicture: true, async run({ motion, picture, dur, seed, signal, onState }) {
    return onHF(async () => {
      const f = await sendFile(SPACES.wan.host, picture, 'scene.jpg', signal);
      const out = await gradio(SPACES.wan, [f, motion + '. Smooth natural motion, cinematic.', 4, NEG, Math.min(5, Math.max(2.5, dur)), 1, 1, seed, false], { signal, timeout: 150000, queueMax: HF.token ? 150000 : 70000, onState });
      if (!out[0]) throw new Err('bad', 'the server could not make it');
      const blob = await grabFile(SPACES.wan, out[0], signal), info = await checkClip(blob); return { blob, ...info };
    });
  } },
  { id: 'sana', needsPicture: false, keyOnly: true, async run({ prompt, ratio, dur, seed, signal, onState }) {
    if (ratio === '1:1') throw new Err('bad', 'no square clips here');
    return onHF(async () => {
      const out = await gradio(SPACES.sana, [prompt + ' Natural ambience only, no music, no speech.', dur > 6 ? 10 : 5, 8, seed, true, ratio === '16:9' ? 'landscape' : 'portrait', 'tae'], { signal, timeout: 200000, onState });
      const blob = await grabFile(SPACES.sana, out[0], signal), info = await checkClip(blob); return { blob, ...info };
    });
  } },
];

/* ------------------------------------------------------------------ */
/* Pictures                                                            */
/* ------------------------------------------------------------------ */
export const PIC_SIZE = { '9:16': [768, 1344], '16:9': [1344, 768], '1:1': [1024, 1024] };

async function fluxPicture({ prompt, ratio, seed, signal, onState }) {
  return onHF(async () => {
    const [w, h] = PIC_SIZE[ratio], out = await gradio(SPACES.flux, [prompt, seed, false, w, h, 4], { signal, timeout: 90000, onState });
    const blob = await grabFile(SPACES.flux, out[0], signal, 30000); await checkImage(blob); return blob;
  });
}

// Main picture maker: sharp 1440x2560 pictures, MIT licence, no account. About 30-50 s each, two at a time.
async function hidreamPicture({ prompt, ratio, seed, signal, onState }) {
  const out = await gradio(SPACES.hidream, [prompt, ratio, false, seed], { signal, timeout: 170000, queueMax: 200000, onState });
  const blob = await grabFile(SPACES.hidream, out[0], signal, 60000); await checkImage(blob); return blob;
}

// Pollinations' no-account door: one picture per ~45 s for each internet connection.
const poll = { get next() { return store.get('pollnext', 0); }, set next(v) { store.set('pollnext', Math.min(v, Date.now() + 90000)); } };
async function pollinationsPicture({ prompt, ratio, seed, signal, onState }) {
  const [w, h] = { '9:16': [576, 1024], '16:9': [1024, 576], '1:1': [768, 768] }[ratio]; let fails = 0;
  const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt.slice(0, 900)) + `?width=${w}&height=${h}&seed=${seed}&safe=true&private=true`;
  for (;;) {
    const wait = poll.next - Date.now();
    if (wait > 0) { onState && onState({ s: 'wait', until: poll.next }); await sleep(Math.min(wait, 90000), signal); }
    onState && onState({ s: 'start', eta: 6 });
    let r; poll.next = Date.now() + 46000;
    try { r = await http(url, {}, 75000, signal); }
    catch (e) { if (e.code === 'stop' || ++fails >= 3) throw e; poll.next = Date.now() + 8000; continue; }
    if (r.ok) {
      const blob = await limit(r.blob(), 40000, signal);
      try { await checkImage(blob); return blob; } catch (e) { if (++fails >= 3) throw e; continue; }
    }
    const ra = Math.min(60, Math.max(3, +(r.headers.get('retry-after') || 0) || 12)); poll.next = Date.now() + (ra + 1) * 1000;
    if (r.status === 402 || r.status === 429) { if (++fails >= 9) throw new Err('busy', 'free pictures are busy'); } // just our turn to wait
    else if (++fails >= 7) throw new Err('busy', 'free pictures are busy');
  }
}

// AI Horde: volunteers' computers. Often full for visitors without an account, so it only helps when it can.
async function hordePicture({ prompt, ratio, seed, signal, onState }) {
  const H = { 'Content-Type': 'application/json', apikey: '0000000000', 'Client-Agent': 'bubblereel:1:github.com/mwbennawzad6-netizen/pixelstudio' };
  const [w, h] = { '9:16': [576, 1024], '16:9': [1024, 576], '1:1': [768, 768] }[ratio];
  const r = await http('https://aihorde.net/api/v2/generate/async', { method: 'POST', headers: H, body: JSON.stringify({ prompt: prompt.slice(0, 700) + ' ### nude, nsfw, text, watermark, blurry, deformed', params: { width: w, height: h, steps: 20, n: 1, cfg_scale: 5, sampler_name: 'k_euler_a', karras: true, seed: String(seed) }, nsfw: false, censor_nsfw: true, r2: true, slow_workers: true, models: ['AlbedoBase XL (SDXL)', 'Juggernaut XL', 'AlbedoBase XL 3.1'] }) }, 20000, signal);
  if (!r.ok) throw new Err('busy', 'horde ' + r.status);
  const { id } = await limit(r.json(), 8000, signal); if (!id) throw new Err('busy');
  const t0 = Date.now(); let bad = 0;
  try {
    for (;;) {
      await sleep(5000, signal);
      let c; try { c = await limit((await http('https://aihorde.net/api/v2/generate/check/' + id, {}, 15000, signal)).json(), 8000, signal); bad = 0; } catch (e) { if (e.code === 'stop' || ++bad > 4) throw e; continue; }
      if (c.is_possible === false || c.faulted) throw new Err('busy', 'no helper is free');
      if (c.done) break;
      onState && onState({ s: 'queue', eta: c.wait_time });
      if (Date.now() - t0 > 240000 || (Date.now() - t0 > 15000 && c.wait_time > 240)) throw new Err('busy', 'the line is too long');
    }
  } catch (e) { fetch('https://aihorde.net/api/v2/generate/status/' + id, { method: 'DELETE' }).catch(() => {}); throw e; }
  const s = await limit((await http('https://aihorde.net/api/v2/generate/status/' + id, {}, 20000, signal)).json(), 10000, signal), g = (s.generations || [])[0];
  if (!g || !g.img || g.censored || (g.gen_metadata || []).some(m => m.type === 'censorship')) throw new Err('bad', 'picture was blocked');
  const blob = /^https?:/.test(g.img) ? await limit((await http(g.img, {}, 30000, signal)).blob(), 20000, signal) : await (await fetch('data:image/webp;base64,' + g.img)).blob();
  await checkImage(blob); return blob;
}
export const pictureMakers = {
  hidream: { id: 'hidream', run: hidreamPicture },
  flux: { id: 'flux', run: fluxPicture },
  pollinations: { id: 'pollinations', run: pollinationsPicture },
  horde: { id: 'horde', run: hordePicture },
};

// Backup only: free photos with no rights reserved (CC0 / public domain).
const usedPhotos = new Set();
export async function freePhoto({ words, ratio, signal }) {
  const q = words.replace(/[^\w\s]/g, ' ').trim().split(/\s+/).slice(0, 3).join(' '); if (!q) throw new Err('bad');
  const ask = async x => { const r = await http('https://api.openverse.org/v1/images/?q=' + encodeURIComponent(x) + '&license=cc0,pdm&page_size=20&mature=false&size=large,medium', {}, 15000, signal); if (!r.ok) throw new Err('busy', 'photos ' + r.status); return (await limit(r.json(), 8000, signal)).results || []; };
  let list = await ask(q); if (!list.length && q.includes(' ')) list = await ask(q.split(' ').pop());
  const want = ratio === '16:9' ? 1.6 : ratio === '1:1' ? 1.1 : 0.8;
  list = list.filter(p => p.thumbnail && !usedPhotos.has(p.id) && p.width >= 800).sort((a, b) => Math.abs(a.width / a.height - want) - Math.abs(b.width / b.height - want));
  for (const p of list.slice(0, 4)) {
    try { const r = await http(p.thumbnail + '?full_size=true', {}, 25000, signal); if (!r.ok) continue; const blob = await limit(r.blob(), 20000, signal); await checkImage(blob); usedPhotos.add(p.id); return blob; }
    catch (e) { if (e.code === 'stop') throw e; }
  }
  throw new Err('bad', 'no photo');
}

/* ------------------------------------------------------------------ */
/* Words                                                               */
/* ------------------------------------------------------------------ */
const asJSON = t => {
  t = String(t || ''); const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) throw new Err('bad', 'no JSON');
  try { return JSON.parse(t.slice(a, b + 1)); } catch (_) { try { return JSON.parse(t.slice(a, b + 1).replace(/,\s*([}\]])/g, '$1').replace(/[\u0000-\u001f]+/g, ' ')); } catch (_) { throw new Err('bad', 'broken JSON'); } }
};
// The better writer: tells a real story, but thinks for about 25 s first.
async function storyWriter(system, user, check, signal, patience) {
  let last;
  for (let i = 0; i < 2; i++) {
    try {
      const out = await gradio(SPACES.step, [JSON.stringify([{ role: 'system', content: system }, { role: 'user', content: user }]), 'low', patience > 55000 ? 12000 : 8000, 0.7], { signal, timeout: patience + 45000, queueMax: 30000 });
      let o; try { o = JSON.parse(out[0]); } catch (_) { throw new Err('bad', 'unreadable answer'); }
      if (!o || !o.content) throw new Err('bad', 'empty answer');
      return check(asJSON(o.content));
    } catch (e) { last = e instanceof Err ? e : new Err('bad', String(e && e.message || e)); if (last.code !== 'bad') throw last; }
  }
  throw last;
}
// The quick writer: answers in about 6 s, one turn per 45 s for each internet connection.
const words = { get next() { return store.get('textnext', 0); }, set next(v) { store.set('textnext', Math.min(v, Date.now() + 90000)); } };
async function quickWriter(system, user, check, signal, onState, tries = 4) {
  let last = new Err('busy');
  for (let i = 0; i < tries; i++) {
    const wait = words.next - Date.now(); if (wait > 0) { onState && onState({ s: 'wait', until: words.next }); await sleep(wait, signal); }
    onState && onState({ s: 'start' });
    try {
      words.next = Date.now() + 46000;
      const r = await http('https://text.pollinations.ai/openai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'openai', messages: [{ role: 'system', content: system }, { role: 'user', content: user }], response_format: { type: 'json_object' }, private: true, seed: Math.floor(Math.random() * 1e6) }) }, 60000, signal);
      if (!r.ok) { const ra = Math.min(60, Math.max(3, +(r.headers.get('retry-after') || 0) || 10)); words.next = Date.now() + (ra + 1) * 1000; last = new Err('busy', 'writer ' + r.status); continue; }
      const j = await limit(r.json(), 40000, signal), t = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      return check(asJSON(t));
    } catch (e) { if (e.code === 'stop') throw e; last = e instanceof Err ? e : new Err('bad', String(e.message || e)); if (e.code === 'net') words.next = Date.now() + 4000; }
  }
  throw last;
}
// Ask the better writer; if it says no or takes too long, the quick one steps in. check() turns an answer into a result or throws.
// patience = how long the better writer may think before the quick one's answer is good enough.
export async function askWriter(system, user, { signal, onState, check = x => x, patience = 46000, max = patience + 60000, quickExtra = '' } = {}) {
  if (signal && signal.aborted) throw new Err('stop');
  const c = new AbortController(), off = () => c.abort(); signal && signal.addEventListener('abort', off, { once: true });
  const better = storyWriter(system, user, check, c.signal, patience); better.catch(() => {}); onState && onState({ s: 'start' });
  const enough = sleep(max, c.signal).then(() => { throw new Err('busy', 'no writer answered in time'); }); enough.catch(() => {});
  try {
    const first = await Promise.race([better.catch(() => null), sleep(patience - 12000, c.signal).then(() => null)]); if (first) return first;
    const quick = quickWriter(system + quickExtra, user, check, c.signal, onState); quick.catch(() => {});
    return await Promise.race([better.catch(() => quick), sleep(12000, c.signal).then(() => Promise.any([better, quick])), enough]);
  } catch (e) { if (signal && signal.aborted) throw new Err('stop'); throw e instanceof Err ? e : new Err('busy', 'no writer is free'); }
  finally { signal && signal.removeEventListener('abort', off); c.abort(); }
}

/* ------------------------------------------------------------------ */
/* Captions in other languages: MyMemory, free, 5000 letters a day      */
/* ------------------------------------------------------------------ */
const CODE = { ku: 'ckb', ar: 'ar', ru: 'ru' };
export const inLang = (t, lang) => lang === 'ru' ? /[\u0400-\u04FF]/.test(t) : lang === 'ku' ? /[ێۆڕڵەڤ]/.test(t) : lang === 'ar' ? /[\u0621-\u064A]/.test(t) && !/[ێۆڕڵەڤپچژگ]/.test(t) : /[a-z]/i.test(t);
export async function translate(text, lang, { signal, toEnglish = false } = {}) {
  const code = CODE[lang]; if (!code) throw new Err('bad', 'language');
  let last;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await http('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text.slice(0, toEnglish ? 240 : 480)) + '&langpair=' + (toEnglish ? code + '|en' : 'en|' + code), {}, 15000, signal);
      if (!r.ok) throw new Err(r.status === 429 ? 'quota' : 'busy', 'translator ' + r.status);
      const j = await limit(r.json(), 8000, signal), t = String(j.responseData && j.responseData.translatedText || '').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
      if (/MYMEMORY WARNING/i.test(t) || +j.responseStatus === 429) throw new Err('quota', 'translator limit');
      if (!t || /INVALID|QUERY LENGTH|PLEASE SELECT/.test(t) || !(toEnglish ? /[a-z]{2}/i.test(t) : lang === 'ku' ? /[\u0600-\u06FF]/.test(t) : inLang(t, lang))) throw new Err('bad', 'no translation');
      return t;
    } catch (e) { if (e.code === 'stop' || e.code === 'quota') throw e; last = e; await sleep(900, signal); }
  }
  throw last;
}

/* ------------------------------------------------------------------ */
/* On-device helpers: voice and depth (worker.js)                      */
/* ------------------------------------------------------------------ */
export class Helper {
  constructor() { this.jobs = new Map(); this.n = 0; this.onProgress = null; this.lastBeat = Date.now(); }
  start() {
    if (this.w) return;
    this.w = new Worker(new URL('./lib/worker.js?v=12', import.meta.url), { type: 'module' });
    this.w.onmessage = e => {
      const m = e.data; this.lastBeat = Date.now();
      if (m.type === 'progress') { this.onProgress && this.onProgress(m); return; }
      const j = this.jobs.get(m.id); if (!j) return; this.jobs.delete(m.id); m.type === 'done' ? j.res(m.res) : j.rej(new Err('bad', m.error));
    };
    this.w.onerror = e => { e.preventDefault && e.preventDefault(); this.kill(new Err('bad', e.message || 'helper stopped')); };
  }
  kill(err = new Err('stop')) { for (const j of this.jobs.values()) j.rej(err); this.jobs.clear(); try { this.w && this.w.terminate(); } catch (_) {} this.w = null; }
  // idle = how long the helper may stay silent before we give up on it
  ask(type, args, { idle = 120000, signal } = {}) {
    return new Promise((res, rej) => {
      if (signal && signal.aborted) return rej(new Err('stop'));
      try { this.start(); } catch (e) { return rej(new Err('bad', String(e))); }
      const id = ++this.n; this.lastBeat = Date.now();
      const tick = setInterval(() => { if (Date.now() - this.lastBeat > idle) { end(); this.kill(new Err('timeout')); rej(new Err('timeout')); } }, 2000);
      const off = () => { end(); this.jobs.delete(id); rej(new Err('stop')); };
      const end = () => { clearInterval(tick); signal && signal.removeEventListener('abort', off); };
      signal && signal.addEventListener('abort', off, { once: true });
      this.jobs.set(id, { res: v => { end(); res(v); }, rej: e => { end(); rej(e); } });
      this.w.postMessage({ id, type, args });
    });
  }
}
