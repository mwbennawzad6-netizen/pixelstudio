// Viral clips, the listener: runs on the visitor's own computer.
//  1) speech - Silero VAD (MIT) finds where somebody talks, so that music and noise are never turned into words
//  2) lang   - Whisper says which language it is
//  3) words  - Whisper (OpenAI, Apache-2.0) writes the words down, with the time of every word
//  4) faces  - Ultra-Light-Fast face detector (MIT) says where faces are, not whose they are, to keep them in the picture
// Built with: npx esbuild src/hear.js --bundle --minify --format=esm (see README)
import { env, pipeline, Tensor } from '@huggingface/transformers';
import * as ort from 'onnxruntime-web';

const sleep = ms => new Promise(r => setTimeout(r, ms)), rawFetch = self.fetch.bind(self), RATE = 16000;
self.fetch = async (input, init) => { // model files are big: retry a dropped download instead of failing
  let last;
  for (let i = 0; i < 3; i++) { try { const r = await rawFetch(input, init); if (r.ok || r.status === 404 || r.status === 206) return r; last = r; } catch (e) { last = e; } await sleep(900 * (i + 1)); }
  if (last instanceof Response) return last; throw last;
};
env.allowLocalModels = false;
try { env.useBrowserCache = typeof caches !== 'undefined'; } catch (_) { env.useBrowserCache = false; }
const lib = f => new URL('../../bubblereel/lib/' + f, self.location.href).href;
env.backends.onnx.wasm.wasmPaths = { mjs: lib('ort-wasm-simd-threaded.js'), wasm: lib('ort-wasm-simd-threaded.wasm') };
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) >> 1)) : 1;
env.backends.onnx.wasm.proxy = false;

let vad = null, face = null; const ears = {}, files = {};
const progress = p => { if (p && p.status === 'progress' && /\.onnx/.test(String(p.file || ''))) { files[p.name + p.file] = [p.loaded || 0, p.total || 0]; const v = Object.values(files); self.postMessage({ progress: true, loaded: v.reduce((a, b) => a + b[0], 0), total: v.reduce((a, b) => a + b[1], 0) }); } };
// transformers.js 3.8.1 looks for the words in twice as many frames as there is sound (it forgets that Whisper halves them). In the empty half all numbers are equal, and then every word can land on the last frame.
const inside = p => { const m = p.model, own = m._extract_token_timestamps; m._extract_token_timestamps = function (out, heads, n, step) { return own.call(this, out, heads, n ? Math.max(10, Math.min(1500, Math.ceil(n / 2))) : n, step); }; return p; };
const ear = size => ears[size] = ears[size] || pipeline('automatic-speech-recognition', `onnx-community/whisper-${size}_timestamped`, { dtype: 'q8', device: 'wasm', progress_callback: progress }).then(inside).catch(e => { ears[size] = null; throw e; });

const jobs = {
  // [[start, end], ...] in seconds
  async speech({ pcm }) {
    vad = vad || await ort.InferenceSession.create(new Uint8Array(await (await self.fetch(new URL('./silero_vad.onnx', self.location.href))).arrayBuffer()), { executionProviders: ['wasm'] });
    const N = 512, C = 64, sr = new ort.Tensor('int64', BigInt64Array.from([BigInt(RATE)]), []), probs = []; let state = new ort.Tensor('float32', new Float32Array(256), [2, 1, 128]), before = new Float32Array(C);
    for (let i = 0; i + N <= pcm.length; i += N) { const x = new Float32Array(N + C); x.set(before); x.set(pcm.subarray(i, i + N), C); before = x.slice(N); const r = await vad.run({ input: new ort.Tensor('float32', x, [1, N + C]), state, sr }); state = r.stateN; probs.push(r.output.data[0]); }
    const dt = N / RATE, out = []; let a = -1, quiet = 0;
    probs.forEach((p, i) => { if (p >= .5) { if (a < 0) a = i; quiet = 0; } else if (a >= 0 && p < .35 && ++quiet * dt >= .32) { out.push([a, i - quiet + 1]); a = -1; quiet = 0; } }); if (a >= 0) out.push([a, probs.length - quiet]);
    return { parts: out.filter(([s, e]) => (e - s) * dt >= .25).map(([s, e]) => [Math.max(0, s * dt - .12), Math.min(pcm.length / RATE, e * dt + .18)]) };
  },
  async lang({ pcm }) {
    const p = await ear('base'), g = p.model.generation_config, { input_features } = await p.processor(pcm), r = await p.model({ input_features, decoder_input_ids: new Tensor('int64', BigInt64Array.from([BigInt(g.decoder_start_token_id)]), [1, 1]) });
    const L = r.logits.data, ids = Object.entries(g.lang_to_id), top = Math.max(...ids.map(([, id]) => L[id])); let sum = 0; const all = ids.map(([k, id]) => { const v = Math.exp(L[id] - top); sum += v; return [k.replace(/[<|>]/g, ''), v]; }).sort((a, b) => b[1] - a[1]);
    return { lang: all[0][0], sure: all[0][1] / sum, next: all[1][0] };
  },
  // up to 29 seconds of sound; times are counted from its start
  async words({ pcm, lang, size }) {
    const p = await ear(size), t = performance.now(), r = await p(pcm, { return_timestamps: 'word', language: lang, task: 'transcribe', max_new_tokens: Math.min(420, Math.round(pcm.length / RATE * 9) + 24) });
    return { words: (r.chunks || []).map(c => ({ t: c.text, a: c.timestamp[0], b: c.timestamp[1] })), took: (performance.now() - t) / 1000 };
  },
  // pics: small pictures, 320 x 240, RGBA. Gives back for every picture [[how sure, left, top, right, bottom], ...] from 0 to 1
  async faces({ pics }) {
    face = face || await ort.InferenceSession.create(new Uint8Array(await (await self.fetch(new URL('./face.onnx', self.location.href))).arrayBuffer()), { executionProviders: ['wasm'] });
    const W = 320, H = 240, N = W * H, x = new Float32Array(3 * N), out = [], same = (a, b) => { const w = Math.min(a[3], b[3]) - Math.max(a[1], b[1]), h = Math.min(a[4], b[4]) - Math.max(a[2], b[2]), i = w > 0 && h > 0 ? w * h : 0; return i / ((a[3] - a[1]) * (a[4] - a[2]) + (b[3] - b[1]) * (b[4] - b[2]) - i) > .3; };
    for (const p of pics) { for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) x[c * N + i] = (p[i * 4 + c] - 127) / 128;
      const r = await face.run({ [face.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, H, W]) }), s = r.scores.data, b = r.boxes.data, all = [], keep = []; for (let i = 0; i * 2 < s.length; i++) if (s[i * 2 + 1] > .75) all.push([s[i * 2 + 1], b[i * 4], b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3]]);
      for (const f of all.sort((u, v) => v[0] - u[0])) if (keep.length < 8 && !keep.some(k => same(k, f))) keep.push(f); out.push(keep); }
    return { faces: out };
  },
  async load({ size }) { await ear(size); return {}; },
};
let line = Promise.resolve(); // one job at a time
self.onmessage = e => { const { id, job, args } = e.data; line = line.then(async () => { try { self.postMessage({ id, ok: await jobs[job](args || {}) }); } catch (err) { self.postMessage({ id, bad: String(err && err.message || err).slice(0, 300) }); } }); };
