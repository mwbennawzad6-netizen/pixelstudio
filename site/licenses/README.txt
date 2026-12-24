Open-source parts of this website
=================================
The website itself is © 2026 mwbennawzad6-netizen, all rights reserved (see /LICENSE).
These parts were made by other people and keep their own licences. Thank you to everyone who made them.
The full licence texts are in this folder.

Program parts
- bubblereel/lib/worker.js, built from bubblereel/src/worker.js  -  GPL-3.0 as a whole (GPL-3.0.txt), because it contains eSpeak NG.
  Its complete source: bubblereel/src/worker.js plus the packages below; how to build it is in /README.md.
    eSpeak NG, inside phonemizer.js      GPL-3.0      https://github.com/espeak-ng/espeak-ng
    phonemizer.js 1.2.1                  Apache-2.0   https://github.com/xenova/phonemizer.js
    kokoro-js 1.2.1                      Apache-2.0   https://github.com/hexgrad/kokoro
    transformers.js 3.8.1                Apache-2.0   https://github.com/huggingface/transformers.js
- bubblereel/lib/ort-wasm-simd-threaded.wasm and .js   ONNX Runtime Web, MIT (onnxruntime-MIT.txt)   https://github.com/microsoft/onnxruntime
- bubblereel/lib/mediabunny.min.js                     mediabunny, MPL-2.0 (MPL-2.0.txt)             https://github.com/Vanilagy/mediabunny
- video/lib/hear.js                                    transformers.js 3.8.1, Apache-2.0, and ONNX Runtime Web, MIT
- video/lib/face.onnx                                  Ultra-Light-Fast-Generic-Face-Detector-1MB, MIT (ultraface-MIT.txt)  https://github.com/Linzaer/Ultra-Light-Fast-Generic-Face-Detector-1MB
- video/lib/silero_vad.onnx                            Silero VAD, MIT (silero-MIT.txt)              https://github.com/snakers4/silero-vad
- site/jspdf.umd.min.js                                jsPDF 4.2.1, MIT (jspdf-MIT.txt)              https://github.com/parallax/jsPDF

Fonts, all SIL Open Font License 1.1
- site/fonts/tiktok-sans-*: TikTok Sans, Copyright 2024 TikTok Inc. (https://github.com/tiktok/TikTokSans)
- bubblereel/fonts: Rubik, Unbounded, Vazirmatn
- site/fonts: Poppins, Cairo, Noto Naskh Arabic, Bebas Neue, Lobster, Pacifico

AI models and free services the AI video maker and Viral clips ask for work (not part of this website)
- Voice: Kokoro-82M, Apache-2.0 (runs on the visitor's computer)
- Depth: Depth Anything V2 Small, Apache-2.0 (runs on the visitor's computer)
- Captions: Whisper base and small by OpenAI, Apache-2.0 (runs on the visitor's computer)
- Words: StepFun Step 3.7 Flash and Pollinations free services
- Translations: MyMemory free service
- Pictures: HiDream-O1-Image-Dev, MIT; FLUX.1 [schnell], Apache-2.0; Pollinations and AI Horde free services
- Clips: LTX-2.3 by Lightricks, LTX-2 Community License; Wan 2.2, Apache-2.0; SANA-Video 2.5, Apache-2.0
- Backup photos: Openverse, only pictures marked CC0 or public domain
