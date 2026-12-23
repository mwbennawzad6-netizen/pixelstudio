// Bubblereel AI worker: runs on the visitor's own computer. Two jobs:
//  1) voice  - Kokoro text-to-speech (Apache-2.0)
//  2) depth  - Depth Anything V2 Small (Apache-2.0), used for the 3D camera moves
// Built with: npx esbuild src/worker.js --bundle --minify --format=esm (see README)
import { env, pipeline, RawImage } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const rawFetch = self.fetch.bind(self);
// Model files are big: retry a dropped download instead of failing.
self.fetch = async (input, init) => {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await rawFetch(input, init);
      if (r.ok || r.status === 404 || r.status === 206) return r;
      last = r;
    } catch (e) { last = e; }
    await sleep(900 * (i + 1));
  }
  if (last instanceof Response) return last;
  throw last;
};

env.allowLocalModels = false;
try { env.useBrowserCache = typeof caches !== 'undefined'; } catch (_) { env.useBrowserCache = false; }
env.backends.onnx.wasm.wasmPaths = { mjs: new URL('./ort-wasm-simd-threaded.js', self.location.href).href, wasm: new URL('./ort-wasm-simd-threaded.wasm', self.location.href).href };
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) >> 1)) : 1;
env.backends.onnx.wasm.proxy = false;

let tts = null, depth = null;
const progress = what => p => {
  if (p && p.status === 'progress' && /\.onnx/.test(String(p.file || ''))) self.postMessage({ type: 'progress', what, loaded: p.loaded || 0, total: p.total || 0 });
};

const jobs = {
  async 'voice.load'() {
    if (!tts) tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm', progress_callback: progress('voice') });
    return {};
  },
  async 'voice.say'({ text, voice, speed }) {
    await jobs['voice.load']();
    const a = await tts.generate(text, { voice, speed });
    const audio = a.audio instanceof Float32Array ? a.audio : new Float32Array(a.audio);
    return { audio, rate: a.sampling_rate, transfer: [audio.buffer] };
  },
  async 'depth.load'() {
    if (!depth) {
      depth = await pipeline('depth-estimation', 'onnx-community/depth-anything-v2-small', { dtype: 'q8', device: 'wasm', progress_callback: progress('depth') });
      try { depth.processor.image_processor.size = { width: 392, height: 392 }; } catch (_) {}
    }
    return {};
  },
  async 'depth.run'({ blob }) {
    await jobs['depth.load']();
    const image = await RawImage.fromBlob(blob);
    const { predicted_depth: t } = await depth(image);
    const dims = t.dims, h = dims[dims.length - 2], w = dims[dims.length - 1], src = t.data;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < src.length; i++) { const v = src[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
    const out = new Uint8Array(w * h), k = hi > lo ? 255 / (hi - lo) : 0;
    for (let i = 0; i < out.length; i++) out[i] = (src[i] - lo) * k;
    return { data: out, w, h, transfer: [out.buffer] };
  },
};

let chain = Promise.resolve();
self.onmessage = e => {
  const { id, type, args } = e.data || {};
  chain = chain.then(async () => {
    try {
      const { transfer = [], ...res } = await jobs[type](args || {});
      self.postMessage({ type: 'done', id, res }, transfer);
    } catch (err) { self.postMessage({ type: 'fail', id, error: String((err && err.message) || err).slice(0, 300) }); }
  });
};
self.postMessage({ type: 'ready' });
