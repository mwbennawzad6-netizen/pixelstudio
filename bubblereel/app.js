/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
/* Bubblereel: runs the whole job and shows it. Every step has a backup, so a job always ends in a finished video. */
import { Err, sleep, store, HF, Helper, clipMakers, pictureMakers, freePhoto } from './engines.js?v=13';
import { writeScript, describeLines, translateCaps, toVoiceWords, simpleScript, linesOnly, splitLines, postText, notForFamilies, PLAN } from './writer.js?v=13';
import { Stage, saveFilm, mixSound, timeWords, chunkWords, loadFonts, pickMove, SIZES } from './film.js?v=13';
import { themeFor } from './scenes.js?v=13';
import { videos, box } from './store.js?v=13';
import { phone, give, notice } from '../site/keep.js?v=1';

{ let k = 7; for (const c of location.hostname) k = (k * 31 + c.charCodeAt(0)) >>> 0; if (window.__blocked || k !== 1149542384 && !/^(localhost|127\.0\.0\.1)$|\.translate\.goog$/.test(location.hostname)) throw new Error('This page only works at https://mwbennawzad6-netizen.github.io/pixelstudio/'); }
const $ = s => document.querySelector(s), body = document.body;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids) if (k != null) e.append(k); return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const slug = s => (s || 'bubblereel-video').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'bubblereel-video';

/* ---------- looks ---------- */
const LOOKS = [
  { id: 'film', name: 'Movie', sw: '#e6a15a,#28384d', pic: 'cinematic film still, %s, natural light, shallow depth of field, 35mm, realistic, highly detailed', clip: 'Cinematic live-action shot. ' },
  { id: 'real', name: 'Real life', sw: '#9ec6e8,#4b7a46', pic: 'documentary photograph, %s, true to life colours, sharp, natural', clip: 'Realistic documentary footage. ' },
  { id: 'toon', name: '3D cartoon', sw: '#ffd15c,#f0567a', pic: '3D animated movie frame, %s, soft light, rounded friendly shapes, rich colours', clip: '3D animated movie shot. ' },
  { id: 'anime', name: 'Anime', sw: '#a5d8ff,#ff9ec4', pic: 'hand-drawn 2D anime film frame, %s, painted background, soft colours, clean lines', clip: 'Hand-drawn 2D anime film shot. ' },
  { id: 'paint', name: 'Painting', sw: '#f2d7a6,#5f8f94', pic: 'storybook gouache and watercolour painting, %s, visible brush texture, gentle light', clip: 'Moving storybook watercolour painting. ' },
  { id: 'dark', name: 'Dark story', sw: '#52647d,#0b0f18', pic: 'moody film still, %s, mist, deep shadows, one light source, suspense, no blood', clip: 'Moody, misty, dark live-action shot, suspense, no blood. ' },
  { id: 'clay', name: 'Clay', sw: '#f3a683,#7a5195', pic: 'handmade claymation miniature set, %s, visible fingerprints in clay, studio light', clip: 'Stop-motion claymation shot. ' },
  { id: 'paper', name: 'Paper cut', sw: '#fff1cf,#d4574e', pic: 'layered paper cut-out diorama, %s, soft shadows between the layers', clip: 'Layered paper cut-out diorama, gentle stop-motion. ' },
];
const IDEAS = ['A lighthouse keeper who saves a ship on the darkest night', 'Why patience is stronger than anger', 'The last tree in a desert city', 'What lives at the very bottom of the sea'];
$('#looks').append(...LOOKS.map((l, i) => { const [a, b] = l.sw.split(','), dot = el('i'); dot.style.background = `linear-gradient(135deg,${a} 45%,${b} 55%)`; return el('label', { className: 'opt' }, el('input', { type: 'radio', name: 'look', value: l.id, checked: i === 0 }), dot, el('span', { textContent: l.name })); }));
$('#seeds').append(...IDEAS.map(t => el('button', { type: 'button', textContent: t, onclick: () => { $('#prompt').value = t; $('#prompt').focus(); } })));

/* remember choices */
const form = $('#idea'), val = n => (form.querySelector(`[name=${n}]:checked`) || {}).value;
{ const p = store.get('prefs', {}); for (const n of ['ratio', 'seconds', 'look']) { const r = p[n] && form.querySelector(`[name=${n}][value="${p[n]}"]`); if (r) r.checked = true; } for (const n of ['voice', 'lang', 'nature']) if (p[n] && [...$('#' + n).options].some(o => o.value === p[n])) $('#' + n).value = p[n]; }
const readOpts = () => ({ mode: val('mode'), ratio: val('ratio'), seconds: +val('seconds'), look: val('look'), voice: $('#voice').value, lang: $('#lang').value, nature: $('#nature').value });
form.addEventListener('change', () => { const { mode, ...p } = readOpts(); store.set('prefs', p); syncForm(); });
function syncForm() { const own = val('mode') === 'own'; $('#lenField').hidden = own; $('#seeds').hidden = own; $('#ownNote').hidden = !own; $('#prompt').placeholder = own ? 'Write or paste your words here. Each sentence becomes one scene.' : 'For example: a boy finds a map inside an old clock'; $('#prompt').rows = own ? 7 : 4; if (!job) setShape(val('ratio')); }

/* ---------- live demo in the glass ---------- */
let demo = null, demoOn = true, demoTurn = 0;
function setShape(r) { const s = $('#stage'); if (s.dataset.ratio === r && demo) return; s.dataset.ratio = r; startDemo(r); }
async function startDemo(ratio) {
  const turn = ++demoTurn, st = new Stage(ratio, 1 / 3), say = ['Type an idea', 'Bubblereel tells the story', 'draws every scene', 'and saves your video'], th = [['sea', 'sunset', 4], ['mosque', 'night', 12], ['mountain', 'dawn', 7], ['space', 'night', 9]]; if (demo) demo.close(); demo = st;
  await loadFonts(); await st.load(say.map((s, i) => ({ dur: 3.4, theme: { kind: th[i][0], mood: th[i][1], seed: th[i][2] }, caps: chunkWords(timeWords(s, .35, 2.7)) })), 30); const cv = $('#demo'); cv.width = st.W; cv.height = st.H; const x = cv.getContext('2d'); let t0 = performance.now(), last = 0, busy = false; const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const tick = async now => { if (turn !== demoTurn) return; if (demoOn && !document.hidden && !busy && now - last > 38) { busy = true; last = now; try { await st.draw(still ? 2 : ((now - t0) / 1000) % (st.dur - .5)); x.drawImage(st.cv, 0, 0); } catch (_) {} busy = false; if (still) return; } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}

/* ---------- the job ---------- */
let job = null, voiceHelper = null, depthHelper = null;
const NAMES = { ltx: 'AI clip', wan: 'AI clip', sana: 'AI clip', hidream: 'AI picture', flux: 'AI picture', pollinations: 'AI picture', horde: 'AI picture', photo: 'Free photo', reuse: 'AI picture, new angle', paint: 'Drawn by Bubblereel' };
const lookOf = o => LOOKS.find(l => l.id === o.look) || LOOKS[0];
const PEOPLE = /\b(?:(?:wo|fisher|crafts|post|fire|police|business|horse|sports|noble|country|gentle|watch)?m[ae]n|(?:grand|step|god)?(?:mothers?|fathers?|parents?|child|children)|boys?|girls?|people|person|kids?|baby|toddler|teen\w*|lady|crowd|family|sons?|daughters?|brothers?|sisters?|uncle|aunt|grandpa|grandma|mum|mom|dad|husband|wife|couple|friends?|neighbou?rs?|keepers?|farmers?|sailors?|captain|crew|teachers?|students?|kings?|queens?|princ\w+|soldiers?|guards?|workers?|builders?|miners?|travell?ers?|explorers?|climbers?|hikers?|astronauts?|pilots?|drivers?|riders?|runners?|dancers?|singers?|painters?|artists?|writers?|scientists?|doctors?|nurses?|engineers?|gardeners?|bakers?|potters?|cooks?|chefs?|tailors?|carpenters?|blacksmiths?|shepherds?|merchants?|hunters?|villagers?|passengers?|guests?|owners?|elders?|scholars?|heroe?s?)\b/i;
const picPrompt = (j, s) => lookOf(j.opts).pic.replace('%s', s.show.replace(/[.\s]+$/, '')) + (PEOPLE.test(s.show) ? ', modest everyday clothing' : '') + ', no text, no letters, no watermark';
const clipPrompt = (j, s) => lookOf(j.opts).clip + s.show.replace(/[.\s]+$/, '') + '. ' + (s.motion ? s.motion.replace(/[.\s]+$/, '') + '.' : 'Slow camera move.');
const airOf = s => /snow|blizzard/i.test(s.show) ? 'snow' : /\brain|storm/i.test(s.show) ? 'rain' : /firefl|night forest/i.test(s.show) ? 'firefly' : /dust|desert|fog|mist|sunbeam|candle|fire|old|ancient/i.test(s.show) ? 'dust' : 'none';
const guess = s => s.say.split(/\s+/).length / 2.45 + .6;
const has = s => !!(s.clip || s.picture);

async function shrink(blob, max = 2048) {
  const bm = await createImageBitmap(blob), k = Math.min(1, max / Math.max(bm.width, bm.height)); if (k === 1 && blob.size < 1.5e6) { bm.close && bm.close(); return blob; }
  const c = el('canvas', { width: Math.round(bm.width * k), height: Math.round(bm.height * k) }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close(); return await new Promise((r, e) => c.toBlob(b => b ? r(b) : e(new Error('blob')), 'image/jpeg', .93));
}
function addScene(j, s, i) { return { id: Math.random().toString(36).slice(2, 9), say: s.say, cap: s.cap || '', show: s.show, motion: s.motion || '', photo: s.photo || '', seed: Math.floor(Math.random() * 1e6) + 1, i, claims: new Map(), state: '', by: '' }; }

async function start(opts, text) {
  const stop = new AbortController(), j = job = { opts, text, stop, hurry: new AbortController(), scenes: [], step: 'write', done: new Set(), t0: Date.now(), p: 0, notes: '' };
  stop.signal.addEventListener('abort', () => j.hurry.abort(), { once: true }); demoOn = false; body.classList.remove('ready'); body.classList.add('working'); showWork(); keepAwake(true); setP(.02);
  try {
    const voiceOn = opts.voice !== 'none'; if (voiceOn) warmVoice(j);
    const creep = setInterval(() => { if (job !== j || j.done.has('write') || stop.signal.aborted) return clearInterval(creep); setP(Math.min(.095, j.p + .0022)); }, 1000);
    // 1. words
    let plan = null; const lines = opts.mode === 'own' ? splitLines(text) : null;
    try { plan = lines ? await describeLines({ lines, signal: j.hurry.signal, onState: s => tell(j, 'write', s) }) : await writeScript({ idea: text, seconds: opts.seconds, signal: j.hurry.signal, onState: s => tell(j, 'write', s) }); j.simple = !!plan.simple; }
    catch (e) { if (stop.signal.aborted) throw new Err('stop'); const long = splitLines(text); plan = lines ? linesOnly(lines) : long.length > 2 ? linesOnly(long.slice(0, PLAN[opts.seconds].n + 2)) : simpleScript(text, PLAN[opts.seconds].n); j.simple = true; if (j.hurry.signal.aborted) j.hurry = again(j); }
    j.title = plan.title; j.ambience = plan.ambience; j.scenes = plan.scenes.map((s, i) => addScene(j, s, i)); j.own = lines; captions(j); mark(j, 'write'); setP(.1); drawScenes(j);
    // 2. voice and scenes at the same time
    j.step = 'make'; j.tMake = Date.now(); steps(j); await Promise.all([voiceOn ? speakAll(j) : (mark(j, 'voice'), 0), makeVisuals(j)]); if (stop.signal.aborted) throw new Err('stop');
    // 3. film
    await finish(j);
  } catch (e) { if (e.code === 'stop' || stop.signal.aborted) return; console.error(e); fail(j, e); }
  finally { if (job === j) keepAwake(false); }
}
function captions(j) { j.capsJob = translateCaps(j.scenes, j.opts.lang, { own: j.own, signal: j.stop.signal }).then(() => { if (j.result && !/TEXTAREA/.test((document.activeElement || {}).tagName)) drawScenes(j); }, () => {}); }
const TONGUE = { ku: 'Kurdish', ar: 'Arabic', ru: 'Russian' };
const again = j => { const c = new AbortController(); j.stop.signal.addEventListener('abort', () => c.abort(), { once: true }); return c; };

/* voice */
function warmVoice(j) {
  voiceHelper = voiceHelper || new Helper(); voiceHelper.onProgress = m => { if (job === j && m.total > 1e6) { j.voiceLoad = m.loaded / m.total < 1 ? `Getting the voice ready, ${Math.round(m.loaded / 1e6)} of ${Math.round(m.total / 1e6)} MB. Only the first time.` : ''; steps(j); } };
  j.voiceReady = voiceHelper.ask('voice.load', {}, { idle: 90000, signal: j.stop.signal }).then(() => { j.voiceLoad = ''; return true; }, () => false);
}
function trimVoice(a, rate) { // cut the silence at both ends, even out the loudness
  let pk = 0; for (let i = 0; i < a.length; i += 2) { const v = Math.abs(a[i]); if (v > pk) pk = v; } if (pk < .003) throw new Err('bad', 'silent'); const th = pk * .02; let s = 0, e = a.length - 1; while (s < e && Math.abs(a[s]) < th) s++; while (e > s && Math.abs(a[e]) < th) e--; s = Math.max(0, s - Math.round(rate * .03)); e = Math.min(a.length, e + Math.round(rate * .09)); const o = a.slice(s, e), k = .86 / pk, f = Math.round(rate * .012); for (let i = 0; i < o.length; i++) o[i] *= k * Math.min(1, i / f, (o.length - i) / f); return o;
}
async function speakOne(j, s) {
  const text = s.say.replace(/&/g, ' and ').replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim(); let last; if (!/[a-z]{2}/i.test(text)) throw new Err('bad', 'not English');
  for (let i = 0; i < 2; i++) { try { const r = await voiceHelper.ask('voice.say', { text, voice: j.opts.voice, speed: 1.04 }, { idle: 150000, signal: j.stop.signal }); s.audio = trimVoice(r.audio, r.rate); s.rate = r.rate; s.spoken = s.say + '|' + j.opts.voice; return; } catch (e) { if (e.code === 'stop') throw e; last = e; } } throw last;
}
async function speakAll(j) {
  const ok = await j.voiceReady; if (j.stop.signal.aborted) throw new Err('stop'); if (!ok) { j.noVoice = true; mark(j, 'voice'); return; }
  let n = 0; for (const s of j.scenes) { j.voiceNow = `Scene ${s.i + 1} of ${j.scenes.length}`; steps(j); try { await speakOne(j, s); n++; } catch (e) { if (e.code === 'stop') throw e; if (n === 0 && s.i > 0) { j.noVoice = true; break; } } bump(j); } if (!n) j.noVoice = true; j.voiceNow = ''; mark(j, 'voice');
}

/* clips and pictures */
async function makeVisuals(j) {
  const S = j.scenes, sig = j.hurry.signal, t0 = Date.now(), patience = (100 + S.length * 70) * 1000, off = new AbortController(), kill = () => off.abort(); sig.addEventListener('abort', kill, { once: true }); const timer = setTimeout(kill, patience);
  const need = () => S.filter(s => !has(s)), over = () => off.signal.aborted || !need().length, dead = new Set();
  const say = (s, who) => st => { if (off.signal.aborted || (who === 'clip' ? s.clip : has(s))) return; s.claims.set(who, st); s.state = describe(who, st); cardOf(j, s); }; // a slower server can still report about a scene that is ready
  const goal = HF.token ? S.length : Math.min(3, S.length); // without an account there are only a few free clips a day: the opening scenes get them
  const clips = (async () => {
    let misses = 0, made = 0; if (!HF.token && Date.now() < store.get('cliprest', 0)) return;
    for (const s of S) { for (const m of clipMakers) {
      if (off.signal.aborted || HF.blocked || made >= goal) return; if (misses >= 2 && !HF.token) { store.set('cliprest', Date.now() + 3600e3); return; } if (s.clip || dead.has(m.id) || (m.keyOnly && !HF.token) || (m.needsPicture && !s.picture)) continue;
      try { s.claims.set('clip', { s: 'start', at: Date.now() }); s.state = 'Asking for an AI clip'; cardOf(j, s); const r = await m.run({ prompt: clipPrompt(j, s), motion: s.motion || s.show, picture: s.picture, ratio: j.opts.ratio, dur: guess(s), seed: s.seed, signal: off.signal, onState: say(s, 'clip') }); s.clip = r.blob; s.by = m.id; misses = 0; made++; got(j, s); }
      catch (e) { if (e.code === 'stop' || e.code === 'quota') return; misses++; if (e.code === 'down' || e.code === 'net') dead.add(m.id); } finally { s.claims.delete('clip'); if (!s.clip) { s.state = has(s) ? '' : 'Waiting for its turn'; cardOf(j, s); } }
    } }
  })();
  const pick = who => { // last scenes first, so pictures and clips meet in the middle
    const open = need().filter(s => !s.claims.has(who)).reverse(); return open.find(s => !s.claims.size) || open.sort((a, b) => a.claims.size - b.claims.size).find(s => old(s, 60000)) || null;
  };
  const lane = async (id, strikes) => { const m = pictureMakers[id]; let bad = 0;
    while (!over() && !dead.has(id)) {
      const s = pick(id); if (!s) { await sleep(700, off.signal).catch(() => {}); continue; } const at = Date.now(); s.claims.set(id, { s: 'start', at });
      try { const raw = await m.run({ prompt: picPrompt(j, s), ratio: j.opts.ratio, seed: s.seed, signal: off.signal, onState: st => say(s, id)({ ...st, at }) }), p = await shrink(raw); if (!s.picture) { s.picture = p; if (!s.clip) s.by = id; got(j, s); } bad = 0; }
      catch (e) { if (e.code === 'stop') return; if (e.code === 'quota' || e.code === 'down' || ++bad >= strikes) { dead.add(id); return; } await sleep(1500 * bad, off.signal).catch(() => {}); } finally { s.claims.delete(id); }
    } };
  const old = (s, ms) => [...s.claims.values()].every(c => Date.now() - (c.at || t0) > ms);
  const later = async () => { // smaller pictures, so it only joins when the sharp maker is off, or when scenes are left that nobody is making after 75 s
    try { while (!over() && !dead.has('hidream') && (Date.now() - t0 < 75000 || !need().some(s => old(s, 80000)))) await sleep(1000, off.signal); } catch (_) {} return over() ? 0 : lane('pollinations', 2); };
  const lanes = navigator.onLine === false ? [] : [lane('hidream', 3), sleep(2500, off.signal).then(() => lane('hidream', 3), () => {}), later(), clips.then(() => HF.token && !HF.blocked ? lane('flux', 2) : 0), sleep(60000, off.signal).then(() => lane('horde', 1), () => {})];
  const watch = setInterval(() => { if (job !== j) return; for (const s of S) for (const [who, st] of s.claims) if (st.s === 'wait' && !has(s)) { s.state = describe(who, st); const t = document.querySelector(`#c${s.id} .tag`); if (t) t.textContent = s.state; } bump(j); steps(j); }, 1000);
  try { if (lanes.length) await Promise.race([Promise.allSettled(lanes.slice(0, 3)).then(() => Promise.allSettled(lanes)), (async () => { while (!over()) await sleep(500); })()]); if (!off.signal.aborted) { j.extra = true; await Promise.race([clips, sleep(HF.token ? 300000 : 100000, off.signal)]); } } catch (_) {} finally { clearInterval(watch); clearTimeout(timer); kill(); }
  for (const s of S) if (has(s) && s.state) { s.state = ''; cardOf(j, s); }
  if (j.stop.signal.aborted) throw new Err('stop'); await fillGaps(j); mark(j, 'make');
}
async function fillGaps(j) { // nothing came back for these scenes: use a backup, never leave a hole
  const S = j.scenes, miss = S.filter(s => !has(s)); if (!miss.length) return; const real = /film|real|dark/.test(j.opts.look), good = S.filter(s => s.picture && /hidream|flux|pollinations|horde/.test(s.by)), online = navigator.onLine !== false, c = new AbortController(), t = setTimeout(() => c.abort(), 26000);
  const reuse = s => { if (!good.length) return false; const a = good.reduce((b, x) => Math.abs(x.i - s.i) < Math.abs(b.i - s.i) ? x : b); s.picture = a.picture; s.depth = a.depth; s.crop = [{ z: 1.42, x: .1, y: -.1 }, { z: 1.5, x: -.1, y: .09 }, { z: 1.36, x: 0, y: .13 }][s.i % 3]; s.by = 'reuse'; return true; };
  await Promise.all(miss.map(async (s, k) => { s.state = 'Finding a backup'; cardOf(j, s); if (!(real && online) && reuse(s)) return; if (online) { try { await sleep(k * 400); s.picture = await shrink(await freePhoto({ words: s.photo || s.show, ratio: j.opts.ratio, signal: c.signal })); s.by = 'photo'; return; } catch (_) {} } if (reuse(s)) return; s.by = 'paint'; }));
  clearTimeout(t); for (const s of miss) { s.state = ''; if (s.by === 'photo') deepen(j, s); cardOf(j, s); }
}
function got(j, s) { s.state = ''; if (s.picture && !s.clip) deepen(j, s); if (job === j) { cardOf(j, s); pour(j, s); bump(j); steps(j); } }
function deepen(j, s) { // 3D depth for the camera move; a nice extra, never required
  if (j.noDepth || s.depth || !s.picture) return; depthHelper = depthHelper || new Helper(); const p = s.picture; s.depthJob = shrink(p, 900).then(b => depthHelper.ask('depth.run', { blob: b }, { idle: 90000, signal: j.stop.signal })).then(d => { if (s.picture === p) s.depth = d; }).catch(() => { j.noDepth = true; });
}

/* film */
async function finish(j) {
  const S = j.scenes, { opts } = j; j.step = 'film'; steps(j); setP(Math.max(j.p, .84)); const tongue = TONGUE[opts.lang], caps = Promise.race([j.capsJob, sleep(115000)]);
  j.capsWait = !!tongue; caps.then(() => { j.capsWait = false; steps(j); }); await Promise.all([caps, Promise.race([Promise.allSettled(S.map(s => s.depthJob)), sleep(60000)])]); if (j.stop.signal.aborted) throw new Err('stop');
  j.noCaps = !tongue || S.every(s => s.cap) ? '' : `${S.some(s => s.cap) ? `Some ${tongue}` : `The ${tongue}`} captions could not be made this time, so English is shown instead.`;
  const LEAD = .16; let at = 0, lastPaint = ''; const seenPaint = new Set(), day = ['night', 'dawn', 'day', 'sunset'], themeOf = s => { const t = themeFor(`${s.show} ${s.photo}`, s.seed); if (!has(s)) { for (let k = 0; k < 4 && seenPaint.has(t.kind + t.mood); k++) t.mood = day[(day.indexOf(t.mood) + 1) % 4]; if (t.kind + t.mood === lastPaint) t.mood = day[(day.indexOf(t.mood) + 1) % 4]; lastPaint = t.kind + t.mood; seenPaint.add(lastPaint); } return t; };
  const speaks = s => opts.voice !== 'none' && !j.noVoice && s.audio, lenOf = s => speaks(s) ? s.audio.length / s.rate : clamp(guess(s) + .5, 2.6, 8);
  // Short sentences would make the film shorter than the length the person picked: hold each picture a little longer, 1.3 s at most.
  const hold = opts.mode === 'own' ? 0 : clamp((opts.seconds * .93 - S.reduce((a, s) => a + lenOf(s) + LEAD + .34, .61)) / S.length, 0, 1.3);
  const voices = [], cuts = [], list = S.map((s, i) => {
    const spoken = speaks(s), len = lenOf(s), dur = LEAD + len + hold + (i === S.length - 1 ? .95 : .34), text = opts.lang === 'off' ? '' : (opts.lang !== 'en' && s.cap) || s.say; if (spoken) voices.push({ at: at + LEAD, audio: s.audio, rate: s.rate }); if (i) cuts.push(at); at += dur;
    return { dur, kind: s.clip ? 'clip' : 'pic', clip: s.clip, picture: s.picture, depth: s.depth, crop: s.crop, theme: themeOf(s), move: pickMove(s.motion, s.i), air: airOf(s), caps: text ? chunkWords(timeWords(text, LEAD, LEAD + len - .08)) : null };
  });
  await loadFonts(list.flatMap(s => (s.caps || []).flatMap(c => c.words.map(w => w.w))).join(' ').slice(0, 400)); let sound = null; const nature = opts.nature === 'off' ? 'off' : j.ambience; try { if (voices.length || (nature !== 'off')) sound = await mixSound({ dur: at, voices, nature, cuts }); } catch (e) { console.warn('sound', e); if (voices.length) { try { sound = await mixSound({ dur: at, voices, nature: 'off', cuts: [] }); } catch (_) {} } }
  let lastShow = 0; const small = $('#film'); const r = await saveFilm({ title: j.title, ratio: opts.ratio, scenes: list, sound, hd: (navigator.deviceMemory || 8) >= 4 }, { signal: j.stop.signal, onProgress: (p, cv) => { if (job !== j) return; setP(.85 + .15 * p); j.filmP = p; steps(j); if (performance.now() - lastShow > 260) { lastShow = performance.now(); let c = small.querySelector('canvas'); if (!c) { c = el('canvas', { width: Math.round(cv.width / 4), height: Math.round(cv.height / 4), className: 'on' }); small.append(c); } c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); } } });
  j.result = r; j.durs = list.map(l => l.dur); j.caps = list.map(l => l.caps); j.nature = nature; mark(j, 'film'); setP(1); j.name = slug(j.title) + '.' + r.ext; await videos.add({ id: Date.now(), title: j.title, name: j.name, ratio: opts.ratio, blob: r.blob, dur: r.dur }); showDone(j);
}

/* ---------- screen ---------- */
const STEPS = [['write', 'Write the words'], ['voice', 'Say the words'], ['make', 'Make the scenes'], ['film', 'Put the film together']];
const wait = u => Math.max(1, Math.ceil((u - Date.now()) / 1000));
function describe(who, st) { const what = who === 'clip' ? 'AI clip' : 'AI picture'; if (st.s === 'queue') return `${what}: in line at a free server`; if (st.s === 'wait') return `${what}: next free turn in ${wait(st.until)} s`; if (st.s === 'work') return `${what}: ${Math.round(st.p * 100)}%`; return `Making an ${what}`; }
function tell(j, k, st) { clearInterval(j.tellTick); j.said = j.opts.mode === 'own' ? 'Planning a picture for each sentence.' : j.opts.seconds > 30 ? 'Writing your story. A long one can take a minute.' : 'Writing your story. This takes about half a minute.'; if (st.s === 'wait') { const show = () => { if (job !== j || j.done.has('write')) return clearInterval(j.tellTick); j.said = `The free writer takes one idea at a time. Your turn is in ${wait(st.until)} s.`; steps(j); }; show(); j.tellTick = setInterval(show, 1000); return; } steps(j); }
function mark(j, k) { j.done.add(k); if (job === j) { bump(j); steps(j); } }
function setP(p) { if (!job) return; job.p = Math.max(job.p, Math.min(1, p)); $('#blow').style.setProperty('--p', job.p.toFixed(3)); $('#pct').textContent = Math.round(job.p * 100) + '%'; }
function bump(j) { if (job !== j || !j.scenes.length || j.step === 'film') return; const n = j.scenes.length, v = j.noVoice || j.done.has('voice') ? 1 : j.scenes.filter(s => s.audio).length / n, k = j.done.has('make') ? 1 : j.scenes.filter(has).length / n; setP(.1 + .18 * v + .56 * k); }
function left(j) { const n = j.scenes.filter(s => !has(s)).length, v = j.done.has('voice') ? 0 : j.scenes.filter(s => !s.audio).length; const got = j.scenes.length - n, per = got ? clamp((Date.now() - j.tMake) / 1000 / got, 9, 70) : 24; const s = Math.max(n * per, v * 13) + 30, m = Math.ceil(s / 60); return m <= 1 ? 'About a minute left.' : `About ${m} minutes left.`; }
function steps(j) {
  if (job !== j || j.result) return; const n = j.scenes.length, ready = j.scenes.filter(has).length; const info = { write: j.done.has('write') ? (j.simple ? 'The free writer was busy, so these are simple words. You can change them at the end.' : j.title) : j.said || '', voice: j.done.has('voice') ? (j.noVoice ? 'The voice could not load, so this one has captions only.' : '') : j.voiceLoad || j.voiceNow || '', make: j.done.has('make') || !n ? '' : j.extra && ready === n && j.scenes.some(s => s.claims.has('clip')) ? 'All pictures are ready. Adding a moving AI clip.' : `${ready} of ${n} ready`, film: j.step !== 'film' ? '' : j.capsWait ? 'Translating the captions.' : `${Math.round((j.filmP || 0) * 100)}% saved` };
  const now = k => !j.done.has(k) && (k === 'write' ? true : k === 'film' ? j.step === 'film' : j.done.has('write') || (k === 'voice' && j.voiceLoad)); $('#steps').replaceChildren(...STEPS.filter(([k]) => k !== 'voice' || j.opts.voice !== 'none').map(([k, t]) => el('li', { className: j.done.has(k) ? 'ok' : now(k) ? 'now' : '' }, el('span', { textContent: t }, info[k] ? el('small', { textContent: info[k] }) : null)))); $('#workNote').textContent = j.step === 'film' ? 'Almost done.' : n ? left(j) + ' Keep this tab open.' : 'Keep this tab open.'; const f = $('#finishNow'); if (f) f.disabled = !(j.step === 'make' && n && !j.done.has('make')) || j.hurry.signal.aborted;
}
function pour(j, s) { const f = $('#film'); let e; if (s.clip) { e = el('video', { muted: true, loop: true, playsInline: true, autoplay: true, src: url(s.clip) }); e.play && e.play().catch(() => {}); } else if (s.picture) e = el('img', { alt: '', src: url(s.picture) }); else return; f.append(e); requestAnimationFrame(() => setTimeout(() => { e.classList.add('on'); [...f.children].slice(0, -2).forEach(x => x.remove()); }, 40)); }
const urls = new WeakMap(); const url = b => { if (!urls.has(b)) urls.set(b, URL.createObjectURL(b)); return urls.get(b); };
function thumb(s) { const t = el('div', { className: 'thumb' + (!has(s) && s.state ? ' busy' : '') }); if (s.clip) t.append(el('video', { src: url(s.clip), muted: true, playsInline: true, preload: 'metadata' })); else if (s.picture) t.append(el('img', { src: url(s.picture), alt: s.show.slice(0, 120) })); return t; }
function card(j, s) {
  const li = el('li', { id: 'c' + s.id }), tag = s.state || (has(s) || s.by ? NAMES[s.by] || '' : 'Waiting for its turn');
  if (!j.result) { li.append(thumb(s), el('div', {}, el('p', { textContent: s.say, dir: 'auto' }), el('p', { className: 'tag', textContent: tag }))); return li; }
  const ta = el('textarea', { value: s.say, dir: 'auto', rows: 2, oninput: () => { s.say = ta.value; dirty(j); } }); ta.setAttribute('aria-label', `Words of scene ${s.i + 1}`);
  let cap = null; if (['ku', 'ar', 'ru'].includes(j.opts.lang)) { cap = el('textarea', { value: s.cap || '', dir: 'auto', rows: 2, className: 'cap', placeholder: 'Caption', oninput: () => { s.cap = cap.value; s.capFor = s.say; dirty(j); } }); cap.setAttribute('aria-label', `Caption of scene ${s.i + 1}`); }
  li.append(thumb(s), el('div', {}, ta, cap, el('p', { className: 'tag', textContent: tag }), el('div', { className: 'acts' }, el('button', { type: 'button', textContent: 'New picture', disabled: !!s.state, onclick: () => redo(j, s) }), j.scenes.length > 1 ? el('button', { type: 'button', textContent: 'Remove', disabled: !!s.state, onclick: () => { j.scenes = j.scenes.filter(x => x !== s); j.scenes.forEach((x, i) => x.i = i); drawScenes(j); dirty(j); } }) : null))); return li;
}
function cardOf(j, s) { if (job !== j) return; const o = document.getElementById('c' + s.id); if (o) { const a = document.activeElement; if (j.result && o.contains(a) && a.tagName === 'TEXTAREA') { const t = o.querySelector('.tag'); if (t) t.textContent = s.state || NAMES[s.by] || ''; return; } o.replaceWith(card(j, s)); } }
function drawScenes(j) { if (job === j) $('#scenes').replaceChildren(...j.scenes.map(s => card(j, s))); }
function showWork() { form.hidden = true; $('#work').hidden = false; $('#post').hidden = true; $('#again').hidden = true; $('#workTitle').textContent = 'Making your video'; $('#scenes').replaceChildren(); $('#film').replaceChildren(); $('#final').hidden = true; $('#final').removeAttribute('src'); $('#blow').hidden = false; $('#blow').style.setProperty('--p', 0); $('#demo').hidden = true; $('#stage').dataset.ratio = job.opts.ratio; $('#under').textContent = 'The glass grows as your scenes arrive.'; $('#steps').hidden = false; $('#listTitle').hidden = false; $('#listTitle').textContent = 'Scenes';
  $('#acts').replaceChildren(el('button', { type: 'button', id: 'finishNow', textContent: 'Finish now', title: 'Stop waiting and use what is ready', disabled: true, onclick: e => { e.target.disabled = true; job.hurry.abort(); } }), el('button', { type: 'button', textContent: 'Stop', onclick: () => { job.stop.abort(); home(); } })); steps(job); if (innerWidth <= 860) scrollTo({ top: 0, behavior: 'smooth' }); }
function showDone(j) {
  if (job !== j) return; const r = j.result, v = $('#final'); j.dirty = false; if (j.url) URL.revokeObjectURL(j.url); j.url = URL.createObjectURL(r.blob); v.src = j.url; v.hidden = false; $('#blow').hidden = true; $('#film').replaceChildren(); body.classList.remove('working'); body.classList.add('ready'); if (innerWidth <= 860) scrollTo({ top: 0, behavior: 'smooth' }); $('#steps').hidden = true; $('#workTitle').textContent = 'Your video is ready'; const ai = j.scenes.filter(s => s.clip).length, lost = [j.noVoice && j.opts.voice !== 'none' ? 'The voice could not load this time.' : '', j.noCaps].filter(Boolean);
  $('#workNote').textContent = `${j.title}. ${Math.round(r.dur)} seconds, ${r.w} by ${r.h}` + (ai ? `, ${ai} moving AI ${ai === 1 ? 'clip' : 'clips'}.` : '.') + (lost.length ? ` ${lost.join(' ')} Press Update video to try again.` : ''); $('#under').textContent = 'When you post it, turn on the "AI-made" label on YouTube, Facebook or TikTok.';
  $('#acts').replaceChildren(el('a', { className: 'btn', id: 'save', href: j.url, download: j.name, textContent: 'Save video', onclick: e => { if (phone()) { e.preventDefault(); give([{ blob: j.result.blob, name: j.name }]); } } }), el('button', { type: 'button', textContent: 'Open in video editor', onclick: e => toEditor(j, e.target) }), el('button', { type: 'button', textContent: 'Title and description', onclick: e => writePost(j, e.target) }), el('button', { type: 'button', textContent: 'New video', onclick: home })); $('#save').classList.add('go'); $('#save').classList.remove('btn'); $('#listTitle').textContent = 'Change a scene'; drawScenes(j); switches(j); dirty(j, lost.length > 0); }
// The same video in another language or with another voice: pick it, then press Update video.
function switches(j) { const tip = el('p', { className: 'fine', textContent: 'A machine translates the captions. Read them below and fix wrong words before you post.' }), read = () => { tip.hidden = !TONGUE[j.opts.lang]; }; const copy = (id, name, then) => { const s = $('#' + id).cloneNode(true); s.removeAttribute('id'); s.value = j.opts[id]; s.onchange = () => { j.opts[id] = s.value; if (then) then(); dirty(j); }; return el('label', { textContent: name }, s); }; $('#again').replaceChildren(copy('lang', 'Captions', () => { for (const s of j.scenes) { s.cap = ''; s.capFor = ''; } captions(j); drawScenes(j); read(); }), copy('voice', 'Voice'), tip); read(); $('#again').hidden = false; }
function dirty(j, on = true) { let b = $('#update'); if (!on) { b && b.remove(); return; } if (!b) { b = el('button', { type: 'button', id: 'update', className: 'go', textContent: 'Update video', onclick: () => update(j) }); $('#acts').prepend(b); $('#save') && ($('#save').className = 'btn'); } b.disabled = j.scenes.some(s => s.state); }
async function redo(j, s) {
  s.state = 'Making a new AI picture'; cardOf(j, s); dirty(j); s.seed = Math.floor(Math.random() * 1e6) + 1; const c = new AbortController(), lim = setTimeout(() => c.abort(), 240000), ask = id => pictureMakers[id].run({ prompt: picPrompt(j, s), ratio: j.opts.ratio, seed: s.seed, signal: c.signal, onState: st => { if (c.signal.aborted) return; s.state = describe(id, st); cardOf(j, s); } }).then(b => ({ b, id }));
  try { const main = ask('hidream'); main.catch(() => {}); const r = await Promise.any([main, Promise.race([main.then(() => sleep(9e5, c.signal), () => {}), sleep(60000, c.signal)]).then(() => ask('pollinations')), ...(HF.token && !HF.blocked ? [ask('flux')] : [])]), b = await shrink(r.b); s.picture = b; s.clip = null; s.depth = null; s.crop = null; s.by = r.id; s.state = ''; deepen(j, s); } catch (_) { s.state = ''; $('#workNote').textContent = 'The free picture servers are busy. Wait a minute and press New picture again.'; } finally { clearTimeout(lim); c.abort(); } cardOf(j, s); dirty(j);
}
async function update(j) {
  j.stop = new AbortController(); j.result = null; j.step = 'make'; j.p = .3; j.done = new Set(['write', 'make']); body.classList.remove('ready'); body.classList.add('working'); keepAwake(true); $('#final').pause(); $('#final').hidden = true; $('#blow').hidden = false; $('#steps').hidden = false; $('#post').hidden = true; $('#again').hidden = true; $('#workTitle').textContent = 'Updating your video'; $('#acts').replaceChildren(el('button', { type: 'button', textContent: 'Stop', onclick: () => { j.stop.abort(); home(); } })); drawScenes(j); steps(j); setP(.3);
  try { await toVoiceWords(j.scenes, j.opts.lang, j.stop.signal); for (const s of j.scenes) if (s.capFor !== s.say) s.cap = ''; captions(j);
    if (j.opts.voice !== 'none') { const todo = j.scenes.filter(s => !s.audio || s.spoken !== s.say + '|' + j.opts.voice); for (const s of todo) s.audio = null; if (todo.length) { warmVoice(j); j.noVoice = !(await j.voiceReady); if (!j.noVoice) for (const s of todo) { j.voiceNow = `Scene ${s.i + 1}`; steps(j); await speakOne(j, s).catch(e => { if (e.code === 'stop') throw e; }); } if (!j.scenes.some(s => s.audio)) j.noVoice = true; } } mark(j, 'voice'); await finish(j); }
  catch (e) { if (e.code === 'stop' || j.stop.signal.aborted) return; console.error(e); fail(j, e); } finally { if (job === j) keepAwake(false); }
}
function fail(j, e) { if (job !== j) return; body.classList.remove('working'); $('#workTitle').textContent = 'This browser could not save the video'; $('#workNote').textContent = /cannot save video/.test(e.message || '') ? e.message : 'Your scenes are still here. Close other tabs and press Try again, or open Bubblereel in Chrome, Edge or Brave.'; $('#acts').replaceChildren(el('button', { type: 'button', className: 'go', textContent: 'Try again', onclick: () => j.scenes.length ? update(j) : start(j.opts, j.text) }), el('button', { type: 'button', textContent: 'New video', onclick: home })); }
function home() { if (job) { job.stop.abort(); const v = $('#final'); v.pause(); v.hidden = true; v.removeAttribute('src'); } job = null; keepAwake(false); body.classList.remove('working', 'ready'); form.hidden = false; $('#work').hidden = true; $('#blow').hidden = true; $('#demo').hidden = false; $('#under').textContent = 'This little film was drawn by Bubblereel in your browser.'; demoOn = true; setShape(val('ratio')); }

async function writePost(j, b) {
  b.disabled = true; const p = $('#post'); p.hidden = false; p.replaceChildren(el('p', { textContent: 'Writing a title and description…' })); const say = st => { if (st.s === 'wait') p.replaceChildren(el('p', { textContent: `The free writer needs a short break. ${wait(st.until)} s left.` })); };
  const tick = setInterval(() => { const n = store.get('textnext', 0); if (n > Date.now() && p.childElementCount === 1) say({ s: 'wait', until: n }); }, 1000);
  try { const r = await postText({ title: j.title, lines: j.scenes.map(s => s.say), onState: say }), part = (t, x) => { const txt = `${x.title}\n\n${x.description}`, c = el('button', { type: 'button', textContent: 'Copy', onclick: async () => { try { await navigator.clipboard.writeText(txt); c.textContent = 'Copied'; } catch (_) { c.textContent = 'Select the text and copy it'; } setTimeout(() => c.textContent = 'Copy', 1800); } }); return el('div', {}, el('h4', { textContent: t }), el('pre', { textContent: txt }), c); }; p.replaceChildren(part('English', r.en), ...(r.ru.title ? [part('Русский', r.ru)] : []), ...(r.tags.length ? [el('div', {}, el('h4', { textContent: 'Tags' }), el('pre', { textContent: r.tags.join(', ') }))] : [])); }
  catch (_) { p.replaceChildren(el('p', { textContent: 'The free writer is busy. Wait a minute and press Title and description again.' })); } finally { clearInterval(tick); b.disabled = false; }
}

/* send to the video editor */
function wav(a, rate) { const b = new DataView(new ArrayBuffer(44 + a.length * 2)), w = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); }; w(0, 'RIFF'); b.setUint32(4, 36 + a.length * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, a.length * 2, true); for (let i = 0; i < a.length; i++) b.setInt16(44 + i * 2, clamp(a[i], -1, 1) * 32767, true); return new Blob([b], { type: 'audio/wav' }); }
async function toEditor(j, b) {
  b.disabled = true; b.textContent = 'Opening…'; try {
    const still = async s => { const st = new Stage(j.opts.ratio, .6); await st.load([{ dur: 4, theme: themeFor(`${s.show} ${s.photo}`, s.seed) }], 30); await st.draw(1.5, false); const o = await new Promise(r => st.cv.toBlob(r, 'image/jpeg', .92)); st.close(); return o; }; const scenes = [];
    for (let i = 0; i < j.scenes.length; i++) { const s = j.scenes[i]; scenes.push({ kind: s.clip ? 'video' : 'image', blob: s.clip || s.picture || await still(s), dur: j.durs[i], voice: s.audio && !j.noVoice && j.opts.voice !== 'none' ? wav(s.audio, s.rate) : null, lead: .16, caps: (j.caps[i] || []).map(c => ({ text: c.words.map(w => w.w).join(' '), a: c.a, b: c.b })) }); }
    if (!(await box.put('toEditor', { title: j.title, ratio: j.opts.ratio, scenes, at: Date.now() }))) throw 0; location.href = '../video/?from=ai#ai-scenes';
  } catch (_) { b.disabled = false; b.textContent = 'Open in video editor'; $('#workNote').textContent = 'This browser would not pass the scenes on. Save the video, then open the Video editor and add it there.'; }
}

/* ---------- small things ---------- */
let lock = null; async function keepAwake(on) { try { if (on) { lock = await navigator.wakeLock.request('screen'); } else if (lock) { await lock.release(); lock = null; } } catch (_) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && body.classList.contains('working')) keepAwake(true); });
addEventListener('beforeunload', e => { if (body.classList.contains('working')) { e.preventDefault(); e.returnValue = ''; } });
form.addEventListener('submit', e => { e.preventDefault(); const t = $('#prompt').value.trim(), n = $('#formNote'), bad = m => { n.className = 'fine bad'; n.textContent = m; $('#prompt').focus(); }; if (t.replace(/\s/g, '').length < 3) return bad('Type an idea first. One sentence is enough.'); if (notForFamilies(t)) return bad('Bubblereel only makes family-friendly videos. Try a different idea.'); n.className = 'fine'; n.textContent = 'Usually 3 to 6 minutes. There is never any music.'; start(readOpts(), t); });
$('#prompt').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) form.requestSubmit(); });
const keyNote = (t, bad) => { $('#keyNote').textContent = t; $('#keyNote').className = 'fine' + (bad ? ' bad' : ''); };
$('#openKey').onclick = () => { $('#key').value = ''; keyNote(HF.token ? 'A token is saved. Bubblereel uses it for AI clips.' : HF.blocked ? "Today's free clips are used up on this internet connection. They come back within a day, or add a token." : ''); $('#keyDrop').hidden = !HF.token; $('#keyBox').showModal(); };
$('#keySave').onclick = async () => { const t = $('#key').value.trim(); if (!/^hf_\w{20,}$/.test(t)) return keyNote('A token starts with hf_ and is about 37 characters long.', true); keyNote('Checking…'); try { const n = await HF.whoami(t); HF.setToken(t); $('#key').value = ''; $('#keyDrop').hidden = false; keyNote(`Saved. Hello, ${n}.`); } catch (e) { keyNote(e.code === 'bad' ? 'Hugging Face did not accept this token. Copy it again and paste it here.' : 'Hugging Face did not answer. Check your internet and press Save token again.', true); } };
$('#key').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#keySave').click(); } });
$('#keyDrop').onclick = () => { HF.setToken(''); $('#keyDrop').hidden = true; keyNote('Token removed from this browser.'); };
$('#openShelf').onclick = async () => { const box = $('#shelfBox'), ul = $('#shelf'), list = await videos.list(); ul.replaceChildren(...(list.length ? list.map(v => { const u = URL.createObjectURL(v.blob), play = () => { const p = $('#shelfPlayer'); p.hidden = false; p.src = u; p.muted = false; p.volume = 1; p.play().catch(() => {}); p.scrollIntoView({ block: 'nearest' }); }, li = el('li', {}, el('video', { src: u, preload: 'metadata', controls: false, muted: true, playsInline: true, title: 'Play', onclick: play }), el('div', {}, el('p', { textContent: v.title, dir: 'auto', style: 'margin:0;font-weight:700' }), el('p', { className: 'fine', style: 'margin:2px 0 0', textContent: `${Math.round(v.dur)} seconds, ${new Date(v.id).toLocaleDateString()}` }), el('div', { className: 'acts' }, el('button', { type: 'button', textContent: 'Play', onclick: play }), el('button', { type: 'button', textContent: 'Save video', onclick: () => give([{ blob: v.blob, name: v.name }]) }), el('button', { type: 'button', textContent: 'Delete', onclick: async () => { await videos.del(v.id); li.remove(); if (!ul.children.length) ul.append(el('li', { textContent: 'No videos yet.' })); } })))); return li; }) : [el('li', { style: 'display:block', textContent: 'No videos yet. Type an idea and press Make my video.' })])); box.showModal(); };

$('#shelfBox').addEventListener('close', () => { const p = $('#shelfPlayer'); p.pause(); p.removeAttribute('src'); p.load(); p.hidden = true; });

{ const n = notice(); if (n) form.prepend(n); }
syncForm(); window.Bubblereel = { get job() { return job; }, start, HF, SIZES };
