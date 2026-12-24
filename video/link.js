/* © 2026 mwbennawzad6-netizen. All rights reserved. Do not copy: see https://mwbennawzad6-netizen.github.io/pixelstudio/terms/ */
/* "Paste a link". A link to a video file (Dropbox, archive.org, any .mp4 that its website shares) is fetched here, by the visitor's own browser.
   YouTube, TikTok and other video websites don't allow that. For those this shows how the owner gets the file, and then goes on to Viral clips. */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SITES = { YouTube: 'youtube.com youtu.be youtube-nocookie.com', TikTok: 'tiktok.com', Instagram: 'instagram.com', Facebook: 'facebook.com fb.watch fb.com', Twitch: 'twitch.tv', Kick: 'kick.com', X: 'x.com twitter.com', Vimeo: 'vimeo.com', Snapchat: 'snapchat.com', Telegram: 't.me telegram.me' };
export function read(text) { // what kind of link is it?
  const t = String(text || '').trim(); if (!t || /\s/.test(t)) return null; let u; try { u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t); } catch (_) { return null; }
  const host = u.hostname.toLowerCase(); if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) && host !== 'localhost') return null; if (host !== 'localhost') u.protocol = 'https:';
  const is = d => host === d || host.endsWith('.' + d), site = Object.keys(SITES).find(k => SITES[k].split(' ').some(is));
  if (site === 'YouTube') { const id = [u.searchParams.get('v'), host.endsWith('youtu.be') ? u.pathname.split('/')[1] : '', (u.pathname.match(/^\/(?:shorts|live|embed|v|video)\/([^/]+)/) || [])[1]].find(x => /^[\w-]{11}$/.test(x || '')); return { kind: 'youtube', site, id, url: u.href }; }
  if (site) return { kind: 'site', site, url: u.href };
  if (is('drive.google.com') || is('docs.google.com')) { const id = (u.pathname.match(/\/d\/([\w-]{10,})/) || [])[1] || u.searchParams.get('id'); return { kind: 'drive', site: 'Google Drive', id: /^[\w-]{10,}$/.test(id || '') ? id : '', url: u.href }; }
  if (is('dropbox.com')) { u.hostname = 'dl.dropboxusercontent.com'; u.searchParams.delete('dl'); u.searchParams.set('raw', '1'); return { kind: 'file', site: 'Dropbox', url: u.href }; }
  return { kind: 'file', site: host.replace(/^www\./, ''), url: u.href };
}
const out = (url, text) => `<a class="lnbtn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
function steps(api, title, first, list, notes) { // the way to get the file yourself
  api.modal(esc(title), `<div>${first}</div><ol class="lnsteps">${list.map(l => `<li>${l}</li>`).join('')}</ol>${notes.map(n => `<div class="hint">${n}</div>`).join('')}`, [{ label: 'Cancel', cancel: true }, { label: 'Choose the file', primary: true, onClick: () => { api.pick(); } }]);
}
const OTHERS = 'Is it somebody else\'s video? Ask the owner for the file. Posting other people\'s videos without permission can bring your channel a copyright strike.';
export function use(api, text) {
  const l = read(text); if (!l) { api.toast('This is not a link. Copy the whole address of the video and paste it here.', 4000); return; }
  if (l.kind === 'youtube' && !l.id) { api.toast('This link opens a channel or a list. Open one video and copy its link.', 4500); return; }
  if (l.kind === 'youtube') return steps(api, 'Get your video from YouTube', 'YouTube doesn\'t let other websites take videos by link. If this is your own video, you can get the file yourself:',
    [`${out(`https://studio.youtube.com/video/${l.id}/edit`, 'Open this video in YouTube Studio')}`, 'Press the three dots <b>⋮</b>, then <b>Download</b>. If you don\'t see them, press <b>Content</b> on the left: the same dots are next to your video.', 'Come back here and press <b>Choose the file</b>. The viral clips start by themselves.'],
    ['YouTube gives the file in 720p or 360p. If you still have your original video, choose that one, because it is sharper.', OTHERS]);
  if (l.kind === 'drive') return steps(api, 'Get your video from Google Drive', 'Google Drive doesn\'t let other websites take files by link, but it takes only a moment:', [out(l.id ? `https://drive.google.com/uc?export=download&id=${l.id}` : l.url, 'Download it from Google Drive'), 'Press <b>Choose the file</b>. The viral clips start by themselves.'], []);
  if (l.kind === 'site') return steps(api, `Get your video from ${l.site}`, `${esc(l.site)} doesn't let other websites take videos by link. If this is your own video:`, [out(l.url, `Open it on ${l.site}`), 'Save the video there, or use the original file from your phone or computer.', 'Press <b>Choose the file</b>. The viral clips start by themselves.'], [OTHERS]);
  return get(api, l);
}
async function get(api, l) { // a normal link to a video file
  const c = new AbortController(), mb = b => (b / 1e6).toFixed(b < 1e7 ? 1 : 0); api.modal('Getting your video', '<div class="progress"><div id="lnBar"></div></div><div class="hint" id="lnTxt">Connecting</div>', [{ label: 'Cancel', cancel: true, onClick: () => c.abort() }]); const $ = s => document.querySelector(s);
  try {
    const r = await fetch(l.url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw Object.assign(new Error('status ' + r.status), { code: 'gone', status: r.status });
    const type = (r.headers.get('content-type') || '').split(';')[0].toLowerCase(), total = +r.headers.get('content-length') || 0, rd = r.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break;
      if (!got) { const h = String.fromCharCode(...value.slice(0, 12)), ok = /^(video|audio)\//.test(type) || /^....(ftyp|moov|mdat|wide|free|skip)/s.test(h) || h.startsWith('\x1aE\xdf\xa3') || h.startsWith('RIFF'); if (!ok) { c.abort(); throw Object.assign(new Error('no video'), { code: 'page' }); } }
      parts.push(value); got += value.length; const b = $('#lnBar'), t = $('#lnTxt'); if (b && total) b.style.width = `${Math.min(100, got / total * 100)}%`; if (t) t.textContent = total ? `${mb(got)} of ${mb(total)} MB` : `${mb(got)} MB`; }
    if (!got) throw Object.assign(new Error('empty'), { code: 'page' }); let name = 'video'; try { name = decodeURIComponent(new URL(l.url).pathname.split('/').pop()) || name; } catch (_) {} if (!/\.(mp4|mov|webm|mkv|m4v|avi|3gp|ts|mts)$/i.test(name)) name += type.includes('webm') ? '.webm' : '.mp4';
    api.close(); await api.importFiles([new File(parts, name, { type: /^video\//.test(type) ? type : '' })], 'viral');
  } catch (e) {
    if (e.name === 'AbortError' && !e.code) return; console.warn('link failed', e.message || e);
    if (e.code === 'gone') { api.close(); api.toast(`This link doesn't work (error ${e.status}). Check it, or make a new link.`, 5000); return; }
    steps(api, e.code === 'page' ? 'This link opens a page, not a video' : 'This website keeps its files closed', e.code === 'page' ? 'A link works here only if it is the address of the video file itself. The quick way:' : `${esc(l.site)} doesn't let other pages take its files, or your internet stopped. The quick way:`, [out(l.url, 'Open the link'), 'Download the video there.', 'Press <b>Choose the file</b>. The viral clips start by themselves.'], []);
  }
}
