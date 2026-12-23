/* Saves finished videos on this computer (IndexedDB). If the browser says no, Viblow still works, it just can't remember. */
let dbp = null;
function open() {
  if (!dbp) dbp = new Promise((res, rej) => {
    let r; try { r = indexedDB.open('viblow', 1); } catch (e) { return rej(e); }
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('videos')) d.createObjectStore('videos', { keyPath: 'id' }); if (!d.objectStoreNames.contains('box')) d.createObjectStore('box'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); setTimeout(() => rej(new Error('slow')), 6000);
  }).catch(e => { dbp = null; throw e; });
  return dbp;
}
async function run(name, mode, fn) { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(name, mode), q = fn(t.objectStore(name)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('full')); }); }
export const videos = {
  async add(v) { try { await run('videos', 'readwrite', s => s.put(v)); const all = await this.list(); for (const o of all.slice(12)) await this.del(o.id); return true; } catch (_) { return false; } },
  async list() { try { return (await run('videos', 'readonly', s => s.getAll())).sort((a, b) => b.id - a.id); } catch (_) { return []; } },
  async del(id) { try { await run('videos', 'readwrite', s => s.delete(id)); } catch (_) {} },
};
export const box = {
  async put(k, v) { try { await run('box', 'readwrite', s => s.put(v, k)); return true; } catch (_) { return false; } },
  async take(k) { try { return await run('box', 'readonly', s => s.get(k)); } catch (_) { return null; } },
};
