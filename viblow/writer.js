/* Viblow writer: turns an idea into scenes. Asks the free text AI first; if it is busy, writes something simple itself. */
import { askWriter } from './engines.js?v=2';

export const LANGS = { en: 'English', ku: 'Central Kurdish (Sorani), in Arabic script', ar: 'Arabic', ru: 'Russian' };
export const PLAN = { 15: { n: 3, w: '9 to 11' }, 30: { n: 6, w: '9 to 11' }, 45: { n: 8, w: '11 to 13' }, 60: { n: 10, w: '12 to 14' } };

const RULES = `Rules:
- "say": natural spoken English, easy words, no emojis, no hashtags, no stage directions.
- "show": what the camera sees, 20 to 35 words: subject, place, light, distance. Say the main subject's look again in every scene so all scenes match. Never ask for text, letters, logos or screens in the picture.
- "motion": what moves and how the camera moves, at most 14 words.
- "photo": 2 or 3 words naming a landscape, object, animal or building that fits (never a person).
- People are modestly dressed. No nudity, romance, gore, alcohol, drugs, gambling or hate. Never show or name a real living person.
- Religious topics: be respectful. Never picture God, prophets, angels or companions; show places, nature or light instead. Never quote or invent scripture or hadith.
- If the idea is not right for families, write a safe video about the nearest good topic.
- Do not state numbers or facts unless you are sure they are true.`;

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

function tidy(j, n, lang) {
  const list = Array.isArray(j.scenes) ? j.scenes : Array.isArray(j) ? j : []; const scenes = list.map(s => ({ say: clean(s.say), cap: lang && lang !== 'en' ? clean(s.cap) : '', show: clean(s.show), motion: clean(s.motion), photo: clean(s.photo) })).filter(s => s.say.split(' ').length >= 2).slice(0, n);
  for (const s of scenes) { if (!s.show) s.show = s.say; if (!/[.!?]$/.test(s.say)) s.say += '.'; }
  return { title: clean(j.title).slice(0, 70) || 'My video', ambience: ['wind', 'rain', 'sea', 'fire', 'birds', 'none'].includes(String(j.ambience).toLowerCase()) ? String(j.ambience).toLowerCase() : 'wind', scenes };
}

export async function writeScript({ idea, seconds, lang, signal, onState }) {
  const { n, w } = PLAN[seconds], cap = lang && lang !== 'en' && lang !== 'off';
  const sys = `You write scripts for short, family-friendly videos. Answer with JSON only:
{"title":"at most 6 words","ambience":"wind|rain|sea|fire|birds|none","scenes":[{"say":"...",${cap ? `"cap":"the same sentence translated into ${LANGS[lang]}",` : ''}"show":"...","motion":"...","photo":"..."}]}
Exactly ${n} scenes. Every "say" is one sentence of ${w} words. The first is a hook that makes people stop scrolling. Each scene moves the story on. The last one closes it with a clear ending.
The idea can be in any language; "say", "show", "motion" and "photo" are always English.
${RULES}`;
  const j = await askWriter(sys, 'Idea: ' + idea.slice(0, 1200), { signal, onState }), s = tidy(j, n, lang);
  if (s.scenes.length < Math.min(3, n)) throw new Error('too short'); return s;
}

export async function describeLines({ lines, lang, signal, onState }) {
  const cap = lang && lang !== 'en' && lang !== 'off';
  const sys = `You plan pictures for a short, family-friendly video. You get numbered sentences. Answer with JSON only:
{"title":"at most 6 words","ambience":"wind|rain|sea|fire|birds|none","scenes":[{"say":"...",${cap ? `"cap":"the sentence in ${LANGS[lang]}",` : ''}"show":"...","motion":"...","photo":"..."}]}
Exactly ${lines.length} scenes, in the same order. "say" is the sentence copied word for word; if it is not English, translate it into natural English.
${RULES}`;
  const j = await askWriter(sys, lines.map((l, i) => `${i + 1}. ${l}`).join('\n'), { signal, onState }), s = tidy(j, lines.length, lang);
  if (s.scenes.length !== lines.length) throw new Error('lines do not match');
  s.scenes.forEach((x, i) => { if (/^[\x00-\u024F\u2010-\u2027]+$/.test(lines[i])) x.say = lines[i]; }); return s;
}

export function linesOnly(lines) { return { title: capFirst(lines[0].split(' ').slice(0, 6).join(' ').replace(/[.,!?]+$/, '')), ambience: 'wind', simple: true, scenes: lines.map((l, i) => ({ say: l, cap: '', show: l + ', ' + SHOTS[i % SHOTS.length], motion: '', photo: l.split(' ').filter(w => w.length > 4).slice(-2).join(' ') || 'nature' })) }; }

export async function postText({ title, lines, signal, onState }) {
  const sys = `You write YouTube Shorts titles and descriptions. Answer with JSON only: {"en":{"title":"...","description":"..."},"ru":{"title":"...","description":"..."},"tags":["..."]}
Title: under 70 characters, honest, makes people curious, no clickbait lies, no ALL CAPS. Description: 2 short sentences, then 3 hashtags. "ru" is natural Russian, not word-for-word. 8 tags in English.`;
  const j = await askWriter(sys, `Video: ${title}\n${lines.join(' ')}`, { signal, onState }), t = x => ({ title: String(x && x.title || '').trim(), description: String(x && x.description || '').trim() });
  const r = { en: t(j.en), ru: t(j.ru), tags: (Array.isArray(j.tags) ? j.tags : []).map(String).slice(0, 12) }; if (!r.en.title) throw new Error('empty'); return r;
}

const BAD = /\b(porn\w*|nude\w*|naked|nsfw|sex(?:y|ual\w*)?|hentai|erotic\w*|onlyfans|strip(?:per|tease)|lingerie|boobs?|blowjob|orgasm|fetish|rape\w*|incest|behead\w*|gore|terroris\w*|suicide|self.?harm)\b|порно|голая|голый|эротик|секс|سكس|إباحي|اباحي|عاري|سێکس|ڕووت/iu;
export const notForFamilies = t => BAD.test(t || '');
