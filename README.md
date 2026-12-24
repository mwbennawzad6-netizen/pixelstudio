# PixelStudio, ClipStudio & Bubblereel

Free creative tools that run in your web browser.

- **Bubblereel** (AI video maker): https://mwbennawzad6-netizen.github.io/pixelstudio/bubblereel/
  Type an idea and get a finished video: script, voice, AI clips and pictures, captions, MP4. No account, no credits, no music.
- **ClipStudio** (video editor): https://mwbennawzad6-netizen.github.io/pixelstudio/video/
  Timeline, trim & split, speed, filters, transitions, text & stickers, voice recording, sound effects, **Viral clips** (finds the strongest moments of a long video and saves each one as a vertical clip of up to 60 seconds), Auto Shorts (cut into equal parts), export MP4. Can open the scenes of a Bubblereel video.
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

## Copyright, privacy and protection

© 2026 mwbennawzad6-netizen. All rights reserved: this is **not** an open-source project. See [LICENSE](LICENSE), the [Terms of Use](https://mwbennawzad6-netizen.github.io/pixelstudio/terms/) and the [Privacy Policy](https://mwbennawzad6-netizen.github.io/pixelstudio/privacy/). Parts made by other people keep their own licences, listed in [site/licenses](site/licenses/README.txt).

How the site protects itself:

- **Only its own code runs.** Every page has a Content-Security-Policy that allows scripts from this site only: no inline scripts, no scripts from other sites. A new outside service has to be added to `connect-src` in `bubblereel/index.html`, and to the Privacy Policy.
- **Copies don't work.** `site/guard.js` and the start of each `app.js` (also `bubblereel/film.js`) check the address of the page. If the site moves to a new address, change it in all of these places.
- **No framing.** The pages refuse to run inside other people's websites.
- **Project files are not trusted.** The photo editor checks every value in a project file before using it.
- **Nothing from Google or a CDN.** Fonts and the PDF tool are kept in `site/`.

## For whoever edits the code

`bubblereel/` has no build step. `app.js` runs the job, `engines.js` talks to the free services, `writer.js` makes the script, `film.js` draws and saves the video, `scenes.js` paints the backup scenes, `store.js` keeps finished videos in the browser. After changing a file, raise the `?v=` number where it is loaded. The photo editor is `index.html` + `app.js`, the video editor is `video/index.html` + `video/app.js`. Its Viral clips screen: `video/moments.js` reads the loudness of the sound and the size of every video frame and picks the strongest parts, `video/lib/hear.js` (a web worker, built from `video/src/hear.js`) writes down the spoken words and finds faces (`video/lib/face.onnx`) on the visitor's computer, `video/look.js` draws the clip (sharp picture, title, captions, zooms), `video/backdrop.js` makes the soft background, and `video/viral.js` is the screen, asks the free AI writer for titles, and saves with mediabunny. Only the spoken words go to the writer, never the video. `site/keep.js` is the screen that saves files on a phone (share menu on an iPhone, download on Android). `video/link.js` is the link box: links to a video file are fetched by the visitor's browser; for YouTube, TikTok and Google Drive, which don't allow that, it shows how the owner downloads the file.

Only `lib/worker.js` (voice and depth) is bundled, from `src/worker.js`:

    npm i @huggingface/transformers@3.8.1 kokoro-js@1.2.1 esbuild
    npx esbuild src/worker.js --bundle --minify --format=esm --alias:onnxruntime-web=onnxruntime-web/wasm --alias:path=./empty.js --alias:fs/promises=./empty.js --alias:fs=./empty.js --alias:url=./empty.js --outfile=lib/worker.js
    # the listener of Viral clips, with the same options, from video/src/hear.js to video/lib/hear.js

(`empty.js` is a file with only `export default {}`.)
