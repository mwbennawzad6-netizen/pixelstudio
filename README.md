# PixelStudio, ClipStudio & Bubblereel

Free creative tools that run in your web browser.

- **Bubblereel** (AI video maker): https://mwbennawzad6-netizen.github.io/pixelstudio/bubblereel/
  Type an idea and get a finished video: script, voice, AI clips and pictures, captions, MP4. No account, no credits, no music.
- **ClipStudio** (video editor): https://mwbennawzad6-netizen.github.io/pixelstudio/video/
  Timeline, trim & split, speed, filters, transitions, text & stickers, voice recording, sound effects, Auto Shorts (cut into 60-second parts), export MP4. Can open the scenes of a Bubblereel video.
- **PixelStudio** (photo editor): https://mwbennawzad6-netizen.github.io/pixelstudio/
  Layers, brush, eraser, text (Arabic & Kurdish too), shapes, crop, adjustments, remove white background, sticker outline, A4 sheets from images, export PNG / JPG / PDF.

Works best in Google Chrome, Microsoft Edge or Brave.

In PixelStudio and ClipStudio your photos and videos never leave your device. Bubblereel sends your idea, the script and the scene descriptions to free online services (StepFun, Pollinations, HiDream, Hugging Face, AI Horde, and MyMemory for translations) because they make the words, pictures and clips. The voice, the captions and the finished video are made on your own computer.

## How Bubblereel keeps going

Every step has a backup, so a busy free server never stops a video.

| Step | First choice | If that is busy |
| --- | --- | --- |
| Words | StepFun writer (about 25 seconds) | Pollinations text AI, then a simple built-in writer |
| Kurdish, Arabic, Russian captions | MyMemory translator | the AI writer translates, then English captions |
| Voice | Kokoro, on your computer | captions only, with a button to try again |
| Moving clips | LTX-2.3, then Wan 2.2 (free, a few each day) | AI pictures with a 3D camera move |
| Pictures | HiDream (large and sharp) | Pollinations, AI Horde, free photos, another angle of a finished picture, a scene drawn by the browser |
| Saving | MP4 in Full HD | 720p, then screen recording |

## For whoever edits the code

`bubblereel/` has no build step. `app.js` runs the job, `engines.js` talks to the free services, `writer.js` makes the script, `film.js` draws and saves the video, `scenes.js` paints the backup scenes, `store.js` keeps finished videos in the browser. After changing a file, raise the `?v=` number where it is loaded.

Only `lib/worker.js` (voice and depth) is bundled, from `src/worker.js`:

    npm i @huggingface/transformers@3.8.1 kokoro-js@1.2.1 esbuild
    npx esbuild src/worker.js --bundle --minify --format=esm --alias:onnxruntime-web=onnxruntime-web/wasm --alias:path=./empty.js --alias:fs/promises=./empty.js --alias:fs=./empty.js --alias:url=./empty.js --outfile=lib/worker.js

(`empty.js` is a file with only `export default {}`.)
