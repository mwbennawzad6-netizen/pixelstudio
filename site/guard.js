/* © 2026 mwbennawzad6-netizen. All rights reserved. Terms: https://mwbennawzad6-netizen.github.io/pixelstudio/terms/
   This website works at its own address only. If the files are copied to another address, or a page is shown inside
   somebody else's website (a trick used to steal clicks), visitors get a link to the real one instead. */
(() => {
  'use strict';
  const real = 'https://mwbennawzad6-netizen.github.io/pixelstudio/', here = location.hostname;
  const own = here === new URL(real).hostname || here === 'localhost' || here === '127.0.0.1' || here.endsWith('.translate.goog');
  let framed = false; try { framed = window.self !== window.top && window.top.location.hostname !== here; } catch (_) { framed = true; }
  if (own && !framed) return;
  Object.defineProperty(window, '__blocked', { value: true }); // the tools look at this and don't start
  document.documentElement.style.visibility = 'hidden';
  const el = (tag, text, css) => { const e = document.createElement(tag); if (text) e.textContent = text; if (css) e.style.cssText = css; return e; };
  const show = () => {
    const body = el('body', '', 'margin:0;padding:0;overflow:auto;min-height:100vh;display:grid;place-items:center;background:#d9ebe6;color:#0b2f2b;font:18px/1.55 system-ui,sans-serif'), box = el('main', '', 'padding:28px;max-width:31em');
    const a = el('a', own ? 'Open the real page' : 'Open the real website', 'display:inline-block;margin-top:18px;padding:12px 20px;border-radius:12px;background:#0b2f2b;color:#fff;text-decoration:none;font-weight:600');
    a.href = own ? location.href : real; a.target = '_top'; a.rel = 'noopener';
    box.append(el('h1', own ? 'This page is inside another website' : 'This is a copy', 'margin:0 0 8px;font:700 28px/1.2 system-ui,sans-serif'), el('p', own ? 'To keep you safe it only works on its own. Open it in its own tab.' : 'Somebody copied this website without permission. It does not work here, and it may not be safe.', 'margin:0'), a);
    body.append(box); document.querySelectorAll('link[rel=stylesheet],style').forEach(e => e.remove()); document.title = own ? document.title : 'This is a copy';
    document.body ? document.body.replaceWith(body) : document.documentElement.append(body); document.documentElement.style.cssText = '';
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', show) : show();
})();
