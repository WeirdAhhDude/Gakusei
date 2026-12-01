// Gakusei — core: namespace, math helpers, settings, events.
// Everything lives on the global GK object (no build step, plain scripts in order).
'use strict';
window.GK = window.GK || {};
(function (GK) {
  GK.VERSION = '0.10.0';
  // ---------------------------------------------------------------- math
  GK.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  GK.lerp = (a, b, t) => a + (b - a) * t;
  GK.rand = (a = 0, b = 1) => a + Math.random() * (b - a);
  GK.randi = (a, b) => Math.floor(GK.rand(a, b + 1));
  GK.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  GK.chance = (p) => Math.random() < p;
  GK.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  GK.dist2 = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  GK.angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  GK.angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
  GK.norm = (x, y) => { const L = Math.hypot(x, y) || 1; return { x: x / L, y: y / L, len: Math.hypot(x, y) }; };
  // distance from point p to segment a-b, and the closest t along it
  GK.segDist = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6;
    const t = GK.clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1);
    return { d: Math.hypot(px - (ax + dx * t), py - (ay + dy * t)), t };
  };
  GK.shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  GK.seeded = (seed) => { let s = seed >>> 0 || 1; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); r.pick = (a) => a[Math.floor(r() * a.length)]; return r; };
  GK.fmtClock = (t) => { t = Math.max(0, t); if (t < 10) return t.toFixed(1); const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + String(s).padStart(2, '0'); };
  GK.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  GK.shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f >= 1) { r += (255 - r) * (f - 1); g += (255 - g) * (f - 1); b += (255 - b) * (f - 1); } else { r *= f; g *= f; b *= f; }
    return '#' + [r, g, b].map((v) => Math.round(GK.clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  };

  // stat curve: 60 is "normal" (×1). It's not linear on purpose — this is Kuroko, not a sim. It bends upward smoothly
  // (no jump at 100: 98 and 100 are almost the same), so each point near the top is worth more than the one before:
  // 70 ≈ ×1.2, 80 ≈ ×1.55, 90 ≈ ×1.95, 100 ≈ ×2.6 (and the Zone pushes it past that). The low end really hurts
  // (40 ≈ ×0.7, 20 ≈ ×0.33). Used wherever a stat sizes a window, a burst, a chance or a distance.
  GK.sk = (v) => { const t = ((v == null ? 60 : v) - 60) / 40; return t >= 0 ? 1 + 0.6 * t + 1.0 * t * t : Math.max(0.3, 1 + 0.55 * t + 0.12 * t * Math.abs(t)); };
  // the same curve squeezed to 0 (40, poor) … 1 (100, elite) — for things that go from "worst" to "best"
  GK.sk01 = (v) => GK.clamp((GK.sk(v) - 0.695) / 1.905, 0, 1.4);
  GK.uid = () => Math.random().toString(36).slice(2, 10);

  // ---------------------------------------------------------------- native bridge & http (OpenRouter calls go through
  // the Android app's native HTTP so there's no CORS; in a desktop browser plain fetch is used)
  const pending = {};
  window.GKNative = { resolve(id, status, text) { const p = pending[id]; if (!p) return; delete pending[id]; p({ status, text }); } };
  GK.nativeWait = (id, fn) => { pending[id] = fn; };
  GK.isNative = () => !!(window.AndroidBridge && window.AndroidBridge.isNative && window.AndroidBridge.isNative());
  GK.http = function (method, url, headers, body) {
    if (GK.isNative()) return new Promise((resolve) => { const id = GK.uid(); pending[id] = resolve; window.AndroidBridge.http(id, method, url, JSON.stringify(headers || {}), body || ''); });
    return fetch(url, { method, headers, body: method === 'GET' ? undefined : body }).then(async (r) => ({ status: r.status, text: await r.text() })).catch((e) => ({ status: 0, text: JSON.stringify({ error: { message: 'Network error: ' + e.message } }) }));
  };

  // ---------------------------------------------------------------- events
  const listeners = {};
  GK.on = (ev, fn) => (listeners[ev] = listeners[ev] || []).push(fn);
  GK.emit = (ev, data) => (listeners[ev] || []).forEach((f) => f(data));

  // ---------------------------------------------------------------- storage & settings
  // story slots keep their own phone, reputation, HP and chat log: those keys get the slot's prefix while it's open
  const SCOPED = new Set(['threads', 'numbers', 'inbox', 'rep', 'hp', 'chatlog']);
  const sk = (k) => (GK.store.scope && SCOPED.has(k) ? GK.store.scope + ':' + k : k);
  GK.store = {
    scope: null,
    get(k, def) { try { const v = localStorage.getItem('gk_' + sk(k)); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem('gk_' + sk(k), JSON.stringify(v)); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem('gk_' + sk(k)); } catch (e) { /* */ } },
    raw: { get(k, def) { try { const v = localStorage.getItem('gk_' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }, del(k) { try { localStorage.removeItem('gk_' + k); } catch (e) { /* */ } } },
    keys() { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('gk_')) out.push(k.slice(3)); } } catch (e) { /* */ } return out; },
  };
  // ---------------------------------------------------------------- IndexedDB (imported portraits & songs are too big for localStorage)
  GK.idb = (function () {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      try { const r = indexedDB.open('gakusei', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); }
    }));
    const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('kv', mode); const st = t.objectStore('kv'); const q = fn(st); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
    return {
      get: (k) => tx('readonly', (st) => st.get(k)).catch(() => null),
      set: (k, v) => tx('readwrite', (st) => st.put(v, k)).catch((e) => { console.warn('idb', e); return null; }),
      del: (k) => tx('readwrite', (st) => st.delete(k)).catch(() => null),
      keys: () => tx('readonly', (st) => st.getAllKeys()).catch(() => []),
    };
  })();
  // a colour as words (for the AI: "the guy with the blue slicked-back hair")
  const NAMED = [['black', '#151215'], ['black', '#1c1a1e'], ['dark brown', '#3a2a22'], ['brown', '#6a4228'], ['light brown', '#8a5a30'], ['blonde', '#e8c860'], ['sandy', '#c89a50'], ['red', '#d81f2a'], ['dark red', '#8a1a1a'], ['orange', '#f08a30'], ['pink', '#e88ab8'], ['magenta', '#b83a6a'], ['purple', '#8a4ad8'], ['navy', '#2a3048'], ['blue', '#2a6ae8'], ['light blue', '#7ac8ff'], ['green', '#3aa86a'], ['white', '#f4f4f8'], ['silver', '#c8c8d0'], ['grey', '#8a8a90'], ['amber', '#e8a030'], ['gold', '#e8c84a']];
  GK.colorName = (hex) => {
    if (!hex || hex[0] !== '#') return '';
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    let best = '', bd = 1e9;
    for (const [name, h] of NAMED) { const m = parseInt(h.slice(1), 16), d = (r - ((m >> 16) & 255)) ** 2 + (g - ((m >> 8) & 255)) ** 2 + (b - (m & 255)) ** 2; if (d < bd) { bd = d; best = name; } }
    return best;
  };
  GK.settings = Object.assign({
    mode: 5,            // players per side: 1..5
    minutes: 2,         // game length
    difficulty: 'normal',
    sound: true,
    easyPass: false,    // tap a teammate to pass without holding SHOOT
    refStrict: 0.7,     // how many contacts become fouls
    showCones: true,
    // AI (OpenRouter) — the key stays on this device only
    apiKey: '', model: 'google/gemini-2.5-flash', temperature: 0.9, thinking: 'off',
    aiDuels: true, aiCoach: true, aiStudents: true, aiTalk: true, aiRemember: true, aiPhone: true,
    customRules: '',    // the player's own rules for the AI (like Mirehollow's context rules)
    story: true,        // the main story premise (the player is a gaijin who just moved to Japan)
    storyText: '',      // an edited premise (empty = the default one)
    stealMarks: true,   // test aid: a green O / red X over the ball handler (can you steal it right now?)
    textSpeed: 'normal',
  }, GK.store.get('settings', {}));
  GK.settings.refStrict = 0.45; // 0.2: the refs let more contact go (fewer whistles)
  GK.saveSettings = () => GK.store.set('settings', GK.settings);
})(window.GK);
// ---------------------------------------------------------------- saving like Mirehollow: a full backup file, restore points
// inside the app, and an auto-backup file you pick once (choose Google Drive in the picker = a cloud save)
(function (GK) {
  const toast = (t, s) => GK.emit('toast', t, s);
  GK.backup = {
    // everything Gakusei keeps on this device (never your API key). Imported songs are left out — they're big files.
    async build() {
      const data = {};
      GK.store.keys().forEach((k) => { data[k] = GK.store.get(k, null); });
      if (data.settings) { data.settings = Object.assign({}, data.settings); delete data.settings.apiKey; }
      const blobs = {};
      for (const k of await GK.idb.keys()) if (String(k).startsWith('portrait_')) blobs[k] = await GK.idb.get(k);
      return { format: 'gakusei-backup', version: 1, exported: new Date().toISOString(), app: GK.VERSION, data, blobs };
    },
    async export() {
      const b = await GK.backup.build(), text = JSON.stringify(b), name = 'gakusei-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      if (GK.isNative() && window.AndroidBridge.saveFile) window.AndroidBridge.saveFile(name, text);
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
      return Object.keys(b.blobs).length;
    },
    async import(text) {
      const d = JSON.parse(text);
      if (!d || d.format !== 'gakusei-backup' || !d.data) throw new Error('not a Gakusei backup');
      const key = GK.settings.apiKey;
      GK.store.keys().forEach((k) => GK.store.del(k));
      for (const k in d.data) GK.store.set(k, d.data[k]);
      for (const k of await GK.idb.keys()) if (String(k).startsWith('portrait_')) await GK.idb.del(k);
      for (const k in d.blobs || {}) await GK.idb.set(k, d.blobs[k]);
      Object.assign(GK.settings, GK.store.get('settings', {})); GK.settings.apiKey = key; GK.saveSettings();
      GK.emit('restored'); return true;
    },
    // an old file can't silently eat newer progress
    compare(text) {
      let d; try { d = JSON.parse(text); } catch (e) { return null; }
      if (!d || !d.data) return null;
      const games = (x) => ((x && x.career) || []).length, mine = games({ career: GK.store.get('career', []) }), theirs = games(d.data);
      const cast = ((d.data.cast) || []).length, myCast = GK.store.get('cast', []).length;
      if (theirs < mine || cast < myCast) return `⚠ This backup has LESS progress than this phone (${theirs} games / ${cast} remembered people vs ${mine} / ${myCast} here). You'd lose what's in between.`;
      return null;
    },
    async snapshot(reason) {
      const b = await GK.backup.build(), key = 'rp_' + Date.now();
      await GK.idb.set(key, JSON.stringify(b));
      const list = GK.store.get('restorePoints', []);
      list.push({ key, t: Date.now(), reason: reason || 'autosave', games: (b.data.career || []).length, cast: (b.data.cast || []).length });
      while (list.length > 8) { const old = list.shift(); await GK.idb.del(old.key); }
      GK.store.set('restorePoints', list);
    },
    points: () => GK.store.get('restorePoints', []).slice().reverse(),
    async restore(key) { const text = await GK.idb.get(key); if (!text) throw new Error('missing'); return GK.backup.import(text); },
    autoName: () => (GK.isNative() && window.AndroidBridge.autoBackupName ? window.AndroidBridge.autoBackupName() : ''),
    chooseAuto() { if (GK.isNative() && window.AndroidBridge.chooseAutoBackup) window.AndroidBridge.chooseAutoBackup('gakusei-autobackup.json'); },
    onAutoChosen(name) { if (!name) { toast('No auto-backup file chosen.'); return; } toast(`💾 Auto-backup on: ${name}`, 3.5); GK.backup.autoSave(true); GK.emit('autobackup'); },
    async autoSave(force) {
      if (!GK.backup.autoName() || GK.backup._writing) return;
      const now = Date.now();
      if (!force && now - (GK.backup._lastAuto || 0) < 4 * 60 * 1000) return;
      if (force && now - (GK.backup._lastAuto || 0) < 20 * 1000) return;
      GK.backup._lastAuto = now; GK.backup._writing = true;
      try { const b = await GK.backup.build(); window.AndroidBridge.writeAutoBackup(JSON.stringify(b)); } catch (e) { GK.backup._writing = false; }
    },
    onAutoWritten(ok, err) { GK.backup._writing = false; GK.store.set('lastAutoBackup', { t: Date.now(), ok, err }); if (!ok) toast('⚠ Auto-backup failed: ' + err, 4); GK.emit('autobackup'); },
    readAuto() { return new Promise((resolve, reject) => { const id = GK.uid(); GK.nativeWait(id, (r) => (r.status === 200 ? resolve(r.text) : reject(new Error(r.text || 'could not read')))); window.AndroidBridge.readAutoBackup(id); }); },
  };
  // a restore point now and then, and the auto-backup file every few minutes / when you leave the app
  setInterval(() => { GK.backup.autoSave(false); }, 60 * 1000);
  setTimeout(() => { const pts = GK.store.get('restorePoints', []); const lastT = pts.length ? pts[pts.length - 1].t : 0; if (Date.now() - lastT > 6 * 3600 * 1000) GK.backup.snapshot('daily'); }, 8000);
})(window.GK);
