// Gakusei — core: namespace, math helpers, settings, events.
// Everything lives on the global GK object (no build step, plain scripts in order).
'use strict';
window.GK = window.GK || {};
(function (GK) {
  GK.VERSION = '0.4.0';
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

  // stat curve: 60 is "normal" (×1). It's not linear on purpose — this is Kuroko, not a sim: 100 is about ×2,
  // 140 is ridiculous (×4), and the low end really hurts (40 ≈ ×0.67). Used wherever a stat sizes a window or a burst.
  GK.sk = (v) => { const t = ((v == null ? 60 : v) - 60) / 40; return Math.max(0.3, 1 + 0.55 * t + 0.35 * t * Math.abs(t) * (t > 0 ? 1.4 : 0.6)); };
  GK.uid = () => Math.random().toString(36).slice(2, 10);

  // ---------------------------------------------------------------- native bridge & http (OpenRouter calls go through
  // the Android app's native HTTP so there's no CORS; in a desktop browser plain fetch is used)
  const pending = {};
  window.GKNative = { resolve(id, status, text) { const p = pending[id]; if (!p) return; delete pending[id]; p({ status, text }); } };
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
  GK.store = {
    get(k, def) { try { const v = localStorage.getItem('gk_' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem('gk_' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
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
    aiDuels: true, aiCoach: true, aiStudents: true, aiTalk: true, aiRemember: true,
  }, GK.store.get('settings', {}));
  GK.settings.refStrict = 0.45; // 0.2: the refs let more contact go (fewer whistles)
  GK.saveSettings = () => GK.store.set('settings', GK.settings);
})(window.GK);
