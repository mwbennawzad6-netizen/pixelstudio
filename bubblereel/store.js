/* Saves finished videos on this computer (IndexedDB). If the browser says no, Bubblereel still works, it just can't remember. */
let dbp = null;
function open() {
  if (!dbp) dbp = new Promise((res, rej) => {
    let r; try { r = indexedDB.open('bubblereel', 1); } catch (e) { return rej(e); }
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('videos')) d.createObjectStore('videos', { keyPath: 'id' }); if (!d.objectStoreNames.contains('box')) d.createObjectStore('box'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); setTimeout(() => rej(new Error('slow')), 6000);
  }).catch(e => { dbp = null; throw e; });
  return dbp;
}
async function run(name, mode, fn) { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(name, mode), q = fn(t.objectStore(name)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('full')); }); }
// Videos finished before the tool got its new name: bring them along once, then remove the old box.
const moved = (async () => {
  try {
    const old = (await indexedDB.databases()).find(d => /^vi[a-z]{2}ow$/.test(d.name || '')); if (!old) return;
    const o = await new Promise((res, rej) => { const r = indexedDB.open(old.name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const list = o.objectStoreNames.contains('videos') ? await new Promise((res, rej) => { const q = o.transaction('videos').objectStore('videos').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }) : [];
    const word = [...old.name.replace(/^v/, 'V')].map(c => c.charCodeAt(0));
    for (const v of list) { // the old name was also in each file's hidden comment: blank it out, same length, so the file stays valid
      try { const b = new Uint8Array(await v.blob.arrayBuffer()); for (let i = b.indexOf(word[0]); i >= 0 && i < b.length - word.length; i = b.indexOf(word[0], i + 1)) if (word.every((c, k) => b[i + k] === c)) b.fill(32, i, i + word.length); v.blob = new Blob([b], { type: v.blob.type }); } catch (_) {}
      await run('videos', 'readwrite', s => s.put(v));
    }
    o.close(); indexedDB.deleteDatabase(old.name);
  } catch (_) {}
})();
export const videos = {
  async add(v) { try { await run('videos', 'readwrite', s => s.put(v)); const all = await this.list(); for (const o of all.slice(12)) await this.del(o.id); return true; } catch (_) { return false; } },
  async list() { await moved; try { return (await run('videos', 'readonly', s => s.getAll())).sort((a, b) => b.id - a.id); } catch (_) { return []; } },
  async del(id) { try { await run('videos', 'readwrite', s => s.delete(id)); } catch (_) {} },
};
export const box = {
  async put(k, v) { try { await run('box', 'readwrite', s => s.put(v, k)); return true; } catch (_) { return false; } },
  async take(k) { try { return await run('box', 'readonly', s => s.get(k)); } catch (_) { return null; } },
};
