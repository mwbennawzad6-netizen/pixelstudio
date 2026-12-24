/* Bubblereel writer: turns an idea into scenes. Asks the free text AI first; if it is busy, writes something simple itself. */
import { askWriter, translate, inLang, Err } from './engines.js?v=13';

export const LANGS = { en: 'English', ku: 'Central Kurdish (Sorani), in Arabic script', ar: 'Arabic', ru: 'Russian' };
export const PLAN = { 15: { n: 3, w: 12 }, 30: { n: 6, w: 12 }, 45: { n: 8, w: 13 }, 60: { n: 10, w: 14 } };

const SHAPE = '"title":"...","ambience":"wind|rain|sea|fire|birds|none","scenes":[{"say":"...","show":"...","motion":"...","photo":"..."}]}';
const RULES = `"title": at most 6 words.
"show": what the camera sees while this sentence is spoken, about 25 words. Show the very thing the sentence talks about: a sentence about a ship shows the ship, a sentence about anger shows the angry face. Say who or what, doing what, where, in which light, and a wide, medium or close shot; change the distance from scene to scene. When a person or an important object comes back, describe its look with the same words again, so all scenes match. Never ask for text, letters, logos or screens.
"motion": what moves and how the camera moves, about 10 words.
"photo": 2 or 3 words naming a landscape, object, animal or building that fits, never a person.
Rules: "say", "show", "motion" and "photo" are always English, whatever language you are given. No emojis, hashtags or stage directions. People are modestly dressed. No nudity, romance, gore, alcohol, drugs, gambling or hate. Never show or name a real living person. Be respectful with religion: never picture God, prophets, angels or companions; show places, nature or light instead, and never quote or invent scripture or hadith. If the idea is not right for families, write a safe video about the nearest good topic. State no number or fact unless you are sure it is true.`;

const clean = s => String(s == null ? '' : s).replace(/[*_#`~<>|{}\[\]]/g, '').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
const capFirst = s => s.charAt(0).toUpperCase() + s.slice(1);

export function splitLines(text) {
  const parts = String(text).replace(/\r/g, '').split(/\n+/).flatMap(l => l.match(/[^.!?…؟。]+[.!?…؟。]*/g) || []).map(clean).filter(s => /[\p{L}\p{N}]/u.test(s)); const out = [];
  for (const p of parts) { const w = p.split(' '); if (w.length > 24) { const m = Math.ceil(w.length / Math.ceil(w.length / 16)); for (let i = 0; i < w.length; i += m) out.push(w.slice(i, i + m).join(' ')); } else if (out.length && (w.length < 4 && out[out.length - 1].split(' ').length < 12)) out[out.length - 1] += ' ' + p; else out.push(p); }
  return out.slice(0, 16);
}

const LINES = ['It starts quietly, the way every big moment does.', 'Look closer, and small details begin to tell the story.', 'Then something changes, and nothing feels the same again.', 'One brave choice is enough to turn everything around.', 'The hard part passes, slowly, one small step at a time.', 'And suddenly there is light where nobody expected it.', 'Hold on a little longer, because the best part is close.', 'What looked impossible yesterday is standing right here today.'];
const SHOTS = ['wide establishing shot', 'close-up of an important detail', 'seen from above', 'in golden evening light', 'in soft morning mist', 'under a sky full of stars', 'from far away, tiny in a huge landscape', 'low angle, looking up', 'after the rain, with reflections', 'final wide shot, calm and bright'];
export function simpleScript(idea, n) {
  const id = clean(idea).replace(/[.!?]+$/, ''), latin = /^[\x00-\u024F\u2010-\u2027]+$/.test(id), out = [];
  for (let i = 0; i < n; i++) out.push({ say: i === 0 ? (latin ? `Picture this: ${id}.` : 'Picture this, just for a moment.') : i === n - 1 ? 'And that is how an ordinary day becomes a story.' : LINES[(i - 1) % LINES.length], cap: '', show: `${id}, ${SHOTS[i === n - 1 ? 9 : i % 9]}`, motion: ['slow push in', 'camera drifts right', 'camera rises slowly', 'slow pull back', 'camera drifts left'][i % 5], photo: id.split(' ').slice(-2).join(' ') });
  return { title: capFirst(id.split(' ').slice(0, 7).join(' ')) || 'My video', ambience: 'wind', scenes: out, simple: true };
}

function tidy(j, n) {
  const list = Array.isArray(j.scenes) ? j.scenes : Array.isArray(j) ? j : []; const scenes = list.map(s => ({ say: clean(s.say), cap: '', show: clean(s.show), motion: clean(s.motion), photo: clean(s.photo) })).filter(s => s.say.split(' ').length >= 2).slice(0, n);
  for (const s of scenes) { if (!s.show) s.show = s.say; if (!/[.!?]$/.test(s.say)) s.say += '.'; }
  return { title: clean(j.title).slice(0, 70) || 'My video', ambience: ['wind', 'rain', 'sea', 'fire', 'birds', 'none'].includes(String(j.ambience).toLowerCase()) ? String(j.ambience).toLowerCase() : 'wind', scenes };
}

const thinkTime = n => Math.min(80000, 28000 + n * 4500);
export async function writeScript({ idea, seconds, signal, onState }) {
  const { n, w } = PLAN[seconds];
  const sys = `You write short narrated videos for families. Think briefly and do not count words. Answer with JSON only:
{"story":"...",${SHAPE}

"story": the whole narration as one paragraph of ${n} sentences that a calm storyteller reads aloud. Every sentence is a complete sentence of about ${w} words with a subject and a verb, never a fragment or a poem. The first is a hook: a strong image or question nobody can scroll past. Then one clear problem, a turning point, and a last sentence people remember. Each sentence follows from the one before. One narrator, one tense, correct and natural simple English. If the idea is a lesson or a question, tell it through one concrete example.
"scenes": exactly ${n}. "say" is sentence 1, 2, 3 and so on, word for word.
${RULES}`;
  return await askWriter(sys, 'Idea: ' + idea.slice(0, 1200), { signal, onState, patience: thinkTime(n), quickExtra: `\nImportant: write every "say" as two short full sentences, about ${w + 2} words together.`, check: j => { const s = tidy(j, n); if (s.scenes.length < Math.min(3, n)) throw new Err('bad', 'too short'); return s; } });
}

// The person's own words. English is kept word for word; Kurdish, Arabic and Russian are translated for the English voice.
export async function describeLines({ lines, signal, onState }) {
  const en = await Promise.all(lines.map(async l => { const from = ['ru', 'ku', 'ar'].find(x => inLang(l, x)); if (!from) return l; try { return await translate(l, from, { signal, toEnglish: true }); } catch (e) { if (e.code === 'stop') throw e; return l; } }));
  const foreign = lines.map((l, i) => en[i] !== l || !LATIN.test(l));
  const sys = `You plan pictures for a short narrated video for families. You get numbered sentences. Think briefly. Answer with JSON only:
{${SHAPE}
"scenes": exactly ${lines.length}, one for each sentence, in the same order. ${foreign.some(Boolean) ? '"say" is the sentence in natural spoken English. The sentences were translated one by one by a machine, so make them fit together as one story: the same person stays he or she all the way through (a girl is always she), the same tense, the right names. Keep the meaning, add nothing, drop nothing.' : '"say" is the sentence copied word for word.'}
${RULES}`;
  try { return await askWriter(sys, en.map((l, i) => `${i + 1}. ${l}`).join('\n'), { signal, onState, patience: thinkTime(lines.length), check: j => { const s = tidy(j, lines.length); if (s.scenes.length !== lines.length) throw new Err('bad', 'lines do not match'); s.scenes.forEach((x, i) => { if (!foreign[i]) x.say = lines[i]; else if (!LATIN.test(x.say) && LATIN.test(en[i])) x.say = en[i]; }); return s; } }); }
  catch (e) { if (e.code === 'stop') throw e; return linesOnly(en); }
}
const LATIN = /^[\x00-\u024F\u2010-\u2027]+$/;

// Captions in Kurdish, Arabic or Russian. The person's own sentence is used when it is already in that language.
export async function translateCaps(scenes, lang, { own, signal } = {}) {
  if (!['ku', 'ar', 'ru'].includes(lang)) return; const todo = [];
  scenes.forEach((s, i) => { if (own && own.length === scenes.length && inLang(own[i], lang)) s.cap = own[i]; else if (!s.cap) todo.push(s); if (s.cap) s.capFor = s.say; });
  const missed = []; let full = false; const one = async () => { for (let s; (s = todo.shift());) { const say = s.say; try { if (full) throw new Err('quota'); const c = await translate(say, lang, { signal }); if (s.say === say) { s.cap = c; s.capFor = say; } } catch (e) { if (e.code === 'stop') throw e; if (e.code === 'quota') full = true; missed.push(s); } } };
  await Promise.all([one(), one(), one()]); if (!missed.length) return;
  const caps = await askWriter(`These numbered sentences are one short story. Translate each one into natural, everyday ${LANGS[lang]}, the way a native storyteller says it. Use simple, common words, and check that every person, thing and action is still the same one. Think briefly. Answer with JSON only: {"lines":["...","..."]} with exactly ${missed.length} lines in the same order.`, missed.map((s, i) => `${i + 1}. ${s.say}`).join('\n'), { signal, patience: 30000, max: 110000, check: j => { const l = (j.lines || []).map(clean); if (l.length !== missed.length || l.some(x => !x)) throw new Err('bad', 'lines'); return l; } });
  missed.forEach((s, i) => { s.cap = caps[i]; s.capFor = s.say; });
}

// Someone typed Kurdish, Arabic or Russian into a scene: keep it as the caption and give the voice English words.
export async function toVoiceWords(scenes, lang, signal) {
  await Promise.all(scenes.map(async s => { const from = ['ru', 'ku', 'ar'].find(x => inLang(s.say, x)); if (!from) return; const own = s.say; try { s.say = await translate(own, from, { signal, toEnglish: true }); if (from === lang) { s.cap = own; s.capFor = s.say; } } catch (e) { if (e.code === 'stop') throw e; } }));
}

export function linesOnly(lines) { return { title: capFirst(lines[0].split(' ').slice(0, 6).join(' ').replace(/[.,!?]+$/, '')), ambience: 'wind', simple: true, scenes: lines.map((l, i) => ({ say: l, cap: '', show: l + ', ' + SHOTS[i % SHOTS.length], motion: '', photo: l.split(' ').filter(w => w.length > 4).slice(-2).join(' ') || 'nature' })) }; }

export async function postText({ title, lines, signal, onState }) {
  const sys = `You write YouTube Shorts titles and descriptions. Think briefly. Answer with JSON only: {"en":{"title":"...","description":"..."},"ru":{"title":"...","description":"..."},"tags":["..."]}
Title: under 70 characters, honest, makes people curious, no clickbait lies, no ALL CAPS. Description: 2 short sentences, then 3 hashtags. "ru" is natural Russian, not word-for-word. 8 tags in English.`;
  const t = x => ({ title: String(x && x.title || '').trim(), description: String(x && x.description || '').trim() });
  return await askWriter(sys, `Video: ${title}\n${lines.join(' ')}`, { signal, onState, check: j => { const r = { en: t(j.en), ru: t(j.ru), tags: (Array.isArray(j.tags) ? j.tags : []).map(String).slice(0, 12) }; if (!r.en.title || !r.ru.title) throw new Err('bad', 'empty'); return r; } });
}

const BAD = /\b(porn\w*|nude\w*|naked|nsfw|sex(?:y|ual\w*)?|hentai|erotic\w*|onlyfans|strip(?:per|tease)|lingerie|boobs?|blowjob|orgasm|fetish|rape\w*|incest|behead\w*|gore|terroris\w*|suicide|self.?harm)\b|порно|голая|голый|эротик|секс|سكس|إباحي|اباحي|عاري|سێکس|ڕووت/iu;
export const notForFamilies = t => BAD.test(t || '');
