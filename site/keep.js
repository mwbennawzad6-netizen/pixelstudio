/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
/* Saving on a phone. A normal download is not enough there: an iPhone puts it in the Files app instead of Photos, and pages that are open inside
   other apps (Telegram, Instagram, Facebook) ignore it. So a phone gets a screen with the finished files and big buttons.
   On an iPhone the button opens the share menu, where "Save Video" puts the video in Photos. On Android it goes to Downloads, which the Gallery shows. */
const UA = navigator.userAgent, apple = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
export const phone = () => navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;
const inside = () => phone() && !navigator.standalone && (/; wv\)|FBAN|FBAV|Instagram|Telegram|Snapchat|musical_ly|Bytedance|\bLine\/|MicroMessenger/i.test(UA) || (apple && !/Safari\//.test(UA)));
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
export function awake() { let l = null, over = false; try { navigator.wakeLock.request('screen').then(x => { if (over) x.release(); else l = x; }).catch(() => {}); } catch (_) {} return () => { over = true; if (l) l.release().catch(() => {}); l = null; }; } // the screen stays on while a video is being made
function style() {
  if (document.getElementById('kpcss')) return; document.head.append(el('style', { id: 'kpcss', textContent: `
dialog.kp{box-sizing:border-box;width:100%;max-width:100%;height:100%;max-height:100%;margin:0;padding:18px 16px 32px;border:0;background:#101114;color:#ececf1;overflow:auto;font-size:16px;line-height:1.5}
.kp>div{max-width:460px;margin:0 auto;display:grid;gap:14px}.kp h2{margin:0;font-size:22px;line-height:1.25}.kp p{margin:0;color:#c9cad3}.kp .kpsay{color:#8ff0b5;min-height:1.5em}
.kp section{display:grid;gap:10px;padding-bottom:18px;border-bottom:1px solid #2c2d35}.kp video,.kp img{display:block;max-width:100%;max-height:44vh;margin:0 auto;border-radius:12px;background:#000}.kp small{color:#9a9ba6;text-align:center;overflow-wrap:anywhere}
.kpbtn{box-sizing:border-box;display:block;width:100%;padding:15px 12px;border:0;border-radius:12px;background:#ff4d6d;color:#fff;font:inherit;font-size:17px;font-weight:700;text-align:center;text-decoration:none;cursor:pointer}.kpbtn.b{background:#2b2c35;font-weight:600;font-size:16px;padding:12px}
.kpnote{display:grid;gap:10px;margin:0 0 14px;padding:12px;border-radius:12px;background:#3a2a12;color:#ffe2b0;font-size:14px;line-height:1.45;text-align:left}` }));
}
export function notice() { // a page inside another app can't save files: say so before the work starts
  if (!inside()) return null; style(); const link = location.href.split('#')[0], copy = el('button', { type: 'button', className: 'kpbtn b', textContent: 'Copy the link', onclick: async () => { try { await navigator.clipboard.writeText(link); copy.textContent = 'Copied. Paste it in your browser.'; } catch (_) { prompt('Copy this link and open it in your browser:', link); } } });
  return el('div', { className: 'kpnote' }, el('div', { textContent: `This page is open inside another app, and there it can't save videos to your phone. Open it in ${apple ? 'Safari' : 'Chrome'}.` }), apple ? null : el('a', { className: 'kpbtn', href: `intent://${link.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`, textContent: 'Open in Chrome' }), copy);
}
export function give(files) { // files: [{ blob, name }]
  if (!phone()) { for (const f of files) { const url = URL.createObjectURL(f.blob), a = el('a', { href: url, download: f.name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 60000); } return; }
  style(); const n = files.length, pic = files.every(f => /^image\//.test(f.blob.type)), what = pic ? 'picture' : 'video', word = pic ? 'Image' : 'Video', all = files.map(f => ({ ...f, url: URL.createObjectURL(f.blob), file: new File([f.blob], f.name, { type: f.blob.type || 'video/mp4' }) }));
  const can = list => { try { return !!navigator.share && !!navigator.canShare && navigator.canShare({ files: list }); } catch (_) { return false; } }, say = el('p', { className: 'kpsay' }), tell = t => { say.textContent = t; };
  const share = async (list, save) => { try { await navigator.share({ files: list }); tell(save && apple ? `If you chose "Save ${word}", it is in your Photos now.` : ''); } catch (e) { if (e.name !== 'AbortError') tell(apple ? 'The menu did not open. Press "Save to Files" instead.' : 'This is too big for the share menu. Press "Save to my phone", then share it from your Gallery.'); } };
  const btn = (text, onclick, soft) => el('button', { type: 'button', className: soft ? 'kpbtn b' : 'kpbtn', textContent: text, onclick }), link = (f, text, soft) => el('a', { className: soft ? 'kpbtn b' : 'kpbtn', href: f.url, download: f.name, textContent: text, onclick: () => tell(apple ? 'Look in the Files app, under Downloads.' : 'Saving. Look in your Gallery, or in the Files app under Downloads.') });
  const menu = apple && can([all[0].file]), box = el('dialog', { className: 'kp' }), close = btn('Close', () => box.close(), true);
  box.append(el('div', {}, el('h2', { textContent: n > 1 ? `Your ${n} ${what}s are ready` : `Your ${what} is ready` }), notice(),
    el('p', { textContent: menu ? `Press the button, then choose "Save ${word}". It goes to your Photos.` : apple ? `Press the button and choose Download. The ${what} goes to the Files app.` : `Press the button. You find the ${what} in your Gallery, or in the Files app under Downloads.` }),
    n > 1 && menu && can(all.map(f => f.file)) ? btn(`Save all ${n} to Photos`, () => share(all.map(f => f.file), true)) : null, say,
    ...all.map(f => el('section', {}, pic ? el('img', { src: f.url, alt: '' }) : el('video', { controls: true, playsInline: true, preload: 'metadata' }, el('source', { src: f.url + '#t=0.1', type: f.blob.type || 'video/mp4' })), el('small', { textContent: `${f.name}, ${(f.blob.size / 1e6).toFixed(f.blob.size < 1e7 ? 1 : 0)} MB` }),
      menu ? btn('Save to Photos', () => share([f.file], true)) : link(f, 'Save to my phone'), menu ? link(f, 'Save to Files', true) : can([f.file]) ? btn('Share', () => share([f.file]), true) : null)),
    el('p', { textContent: `Nothing happens? Press and hold the ${what}, then choose Save or Download.` }), close));
  document.body.append(box); return new Promise(done => { box.onclose = () => { all.forEach(f => setTimeout(() => URL.revokeObjectURL(f.url), 60000)); box.remove(); done(); }; box.showModal(); box.scrollTop = 0; });
}
