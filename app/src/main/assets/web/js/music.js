// Gakusei — music. Three sections, each its own shuffled playlist:
//   GAME  plays during matches · ZONE plays while someone is in the Zone · WORLD plays outside games (the school, menus).
// Every song (the built-in ones and the ones you IMPORT) can sit in any sections. Characters can have their own Zone song.
// The Zone: the match song keeps playing silently underneath while the Zone song fades in at the same moment the match
// song fades out — when the Zone ends (or its song ends) the match song fades straight back in, right where it would be.
// Dialogs and QTEs don't turn the music down: it gets a reverb (if this phone's WebView can't route the songs through
// WebAudio, it just stays as it is).
'use strict';
(function (GK) {
  const M = (GK.music = { mode: 'off', vol: 0, zvol: 0, fade: 1.6, zone: null, last: {}, urls: {} });
  const PL = () => window.GK_PLAYLIST || { tracks: [] };
  const DEF_SECTIONS = { 'koushu.mp3': ['game'], 'raising-the-curtain.mp3': ['game', 'world'], 'gyakushuu.mp3': ['zone'] };
  // ---------------------------------------------------------------- the library
  M.imported = () => GK.store.get('songs', []);
  M.library = function () {
    const ST = GK.settings, sec = ST.songSections || {};
    const files = [...new Set((PL().tracks || []).concat(PL().zone ? [PL().zone] : []))];
    const built = files.map((f) => ({ id: f, name: (PL().names && PL().names[f]) || f, builtin: true, sections: sec[f] || DEF_SECTIONS[f] || (f === PL().zone ? ['zone'] : ['game']) }));
    return built.concat(M.imported().map((s) => Object.assign({}, s, { builtin: false })));
  };
  M.allSongs = () => M.library().map((s) => s.id);
  M.nameOf = (id) => { const s = M.library().find((x) => x.id === id); return s ? s.name : id; };
  M.setSections = function (id, sections) {
    const imp = M.imported(), i = imp.findIndex((s) => s.id === id);
    if (i >= 0) { imp[i].sections = sections; GK.store.set('songs', imp); return; }
    GK.settings.songSections = Object.assign({}, GK.settings.songSections || {}, { [id]: sections }); GK.saveSettings();
  };
  M.list = (section) => M.library().filter((s) => s.sections.includes(section));
  // your Zone song: the one you picked, or (🎲, the default) a different one from the Zone list every time
  M.zoneSong = () => { const z = GK.settings.zoneSong, L = M.list('zone'); if (z && z !== 'random' && L.some((s) => s.id === z)) return z; return L.length ? GK.pick(L).id : null; };
  M.zoneMine = () => { const z = GK.settings.zoneSong; return z && z !== 'random' ? z : 'random'; };
  // imported songs live in IndexedDB as files; they play from a blob URL
  M.importFile = async function (file, sections) {
    const id = 'imp_' + GK.uid(), name = file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 60);
    await GK.idb.set('song_' + id, file);
    const imp = M.imported(); imp.push({ id, name, sections: sections || ['game'] }); GK.store.set('songs', imp);
    return id;
  };
  M.remove = async function (id) { await GK.idb.del('song_' + id); GK.store.set('songs', M.imported().filter((s) => s.id !== id)); if (M.urls[id]) { URL.revokeObjectURL(M.urls[id]); delete M.urls[id]; } };
  M.rename = (id, name) => { const imp = M.imported(), s = imp.find((x) => x.id === id); if (s) { s.name = name; GK.store.set('songs', imp); } };
  async function urlOf(id) {
    if (!id) return null;
    if (!String(id).startsWith('imp_')) return 'music/' + id;
    if (M.urls[id]) return M.urls[id];
    const blob = await GK.idb.get('song_' + id); if (!blob) return null;
    return (M.urls[id] = URL.createObjectURL(blob));
  }

  // ---------------------------------------------------------------- the players (+ the reverb graph)
  function mk() { const a = new Audio(); a.preload = 'auto'; a.volume = 0; return a; }
  M.el = null; M.zel = null;
  function ensure() {
    if (M.el) return;
    M.el = mk(); M.zel = mk();
    M.el.addEventListener('ended', () => M.next());
    M.el.addEventListener('error', () => setTimeout(() => M.next(), 800));
    M.zel.addEventListener('ended', () => { M.zoneDone = true; }); // the Zone song ran out: the match song comes back
    setupFx();
  }
  // WebAudio routing for the reverb: dry + wet (a synthetic hall). If it turns out the WebView mutes routed media,
  // we notice (silence while it's playing) and go back to plain playback for good.
  function setupFx() {
    if (GK.settings.musicFx === false) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ctx = (M.ctx = new AC());
      const conv = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      conv.buffer = ir;
      M.dry = ctx.createGain(); M.wet = ctx.createGain(); M.dry.gain.value = 1; M.wet.gain.value = 0;
      M.an = ctx.createAnalyser(); M.an.fftSize = 256;
      conv.connect(M.wet); M.wet.connect(ctx.destination); M.dry.connect(ctx.destination); M.dry.connect(M.an);
      M.gains = [M.el, M.zel].map((a) => { const src = ctx.createMediaElementSource(a), g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(M.dry); g.connect(conv); a.volume = 1; return g; });
      M.fx = true; M.fxCheck = 0;
    } catch (e) { M.fx = false; }
  }
  function fxWatch(dt) {
    if (!M.fx || M.fxOk || !M.an) return;
    const a = M.el.paused ? M.zel : M.el; if (a.paused || (a === M.el ? M.vol : M.zvol) < 0.05 || a.currentTime < 0.5) return;
    if (M.ctx.state === 'suspended') M.ctx.resume();
    const buf = new Uint8Array(M.an.fftSize); M.an.getByteTimeDomainData(buf);
    if (buf.some((v) => Math.abs(v - 128) > 2)) { M.fxOk = true; return; }
    M.fxCheck += dt;
    if (M.fxCheck > 2.5) { // silence: routed media is blocked here — go back to plain audio
      GK.settings.musicFx = false; GK.saveSettings();
      const t0 = M.el.currentTime, src0 = M.el.src, z0 = M.zel.src, zt = M.zel.currentTime;
      M.el.pause(); M.zel.pause(); M.el = null; M.zel = null; M.fx = false;
      ensure(); M.el.src = src0; M.el.currentTime = t0; if (M.mode !== 'off') M.el.play().catch(() => {});
      if (z0) { M.zel.src = z0; M.zel.currentTime = zt; if (M.zone) M.zel.play().catch(() => {}); }
    }
  }

  // ---------------------------------------------------------------- what's playing
  M.setMode = function (mode) {
    if (!GK.settings.sound) mode = 'off';
    if (M.mode === mode && (mode === 'off' || (M.el && !M.el.paused))) return;
    ensure(); M.mode = mode; M.zone = null; M.zoneDone = false;
    if (mode === 'off') { M.target = 0; return; }
    M.next();
  };
  M.start = () => M.setMode('game'); // (older callers)
  M.stop = () => M.setMode('off');
  M.next = async function () {
    if (!M.el || M.mode === 'off') return;
    const L = M.list(M.mode); if (!L.length) { M.el.pause(); return; }
    // a shuffle bag per section: every song plays once (in a random order) before any repeats
    M.bag = M.bag || {}; let bag = (M.bag[M.mode] || []).filter((id) => L.some((s) => s.id === id));
    if (!bag.length) { bag = GK.shuffle(L.map((s) => s.id)); if (bag.length > 1 && bag[0] === M.last[M.mode]) bag.push(bag.shift()); }
    const pick = L.find((s) => s.id === bag.shift()) || GK.pick(L); M.bag[M.mode] = bag;
    M.last[M.mode] = pick.id;
    const url = await urlOf(pick.id); if (!url) return;
    M.el.src = url; M.el.play().catch(() => {}); M.nowPlaying = pick.id;
  };
  // the Zone: whose song? the player's own first, otherwise the character's (if they have one)
  function zoneOwner(m) {
    if (!m) return null;
    const u = m.user; if (u && u.zoneT > 0) return { p: u, song: (GK.pinfo && GK.pinfo('you').zoneSong) || M.zoneSong() };
    for (const p of m.players) if (p.zoneT > 0 && !p.benched) { const s = GK.pinfo && GK.pinfo(p.id).zoneSong; if (s) return { p, song: s }; }
    return null;
  }
  async function startZone(z) {
    M.zone = z.p.id; M.zoneDone = false;
    const url = await urlOf(z.song); if (!url) return;
    M.zel.src = url; try { M.zel.currentTime = 0; } catch (e) { /* */ } M.zel.play().catch(() => {});
  }
  // preview a song from the menu (tap again to stop)
  M.preview = async function (id) {
    if (!M.pv) M.pv = new Audio();
    if (M.pvf === id && !M.pv.paused) { M.pv.pause(); M.pvf = null; return false; }
    M.pvf = id; M.pv.src = await urlOf(id); M.pv.volume = Math.min(1, 0.6 * (GK.settings.musicVol == null ? 0.8 : GK.settings.musicVol) / 0.8); M.pv.play().catch(() => {}); return true;
  };
  M.stopPreview = () => { if (M.pv) M.pv.pause(); M.pvf = null; };
  // every frame: crossfades, the Zone handover, the reverb under dialogs
  M.update = function (m, dt) {
    if (!M.el) return;
    if (!GK.settings.sound && M.mode !== 'off') M.mode = 'off';
    // who's in the Zone (matches only)
    const z = M.mode === 'game' ? zoneOwner(m) : null;
    if (z && M.zone !== z.p.id && !M.zoneDone) startZone(z);
    if (!z && M.zone) { M.zone = null; M.zoneDone = false; }
    const zoneOn = !!M.zone && !M.zoneDone;
    const step = dt / M.fade;
    const mainUp = M.mode !== 'off' && !zoneOn && !(m && m.phase === 'over' && M.mode === 'game');
    M.vol = GK.clamp(M.vol + (mainUp ? step : -step) * 0.55, 0, 0.55);
    M.zvol = GK.clamp(M.zvol + (zoneOn ? step : -step) * 0.65, 0, 0.65);
    const mv = GK.settings.musicVol == null ? 0.8 : GK.settings.musicVol, k = mv / 0.8; // the music slider (0.8 = how it always sounded)
    if (M.fx && M.gains) { M.gains[0].gain.value = M.vol * k; M.gains[1].gain.value = M.zvol * k; if (M.ctx.state === 'suspended') M.ctx.resume(); } else { M.el.volume = Math.min(1, M.vol * k); M.zel.volume = Math.min(1, M.zvol * k); }
    // the match song never stops under the Zone (silent), so it comes back exactly where it would be
    if (M.mode !== 'off' && M.el.paused && M.el.src && M.el.readyState > 1 && !M.el.ended) M.el.play().catch(() => {});
    if (M.mode === 'off' && M.vol <= 0 && !M.el.paused) M.el.pause();
    if (!zoneOn && M.zvol <= 0 && !M.zel.paused) M.zel.pause();
    // dialogs / duels / menus: reverb instead of quieter
    const dialog = !!(document.querySelector('#modal.on') || (GK.qte && GK.qte.active) || (GK.chat && GK.chat.active));
    if (M.fx) {
      const w = dialog ? 0.75 : 0, d = dialog ? 0.78 : 1;
      M.wet.gain.value += (w - M.wet.gain.value) * Math.min(1, dt * 4); M.dry.gain.value += (d - M.dry.gain.value) * Math.min(1, dt * 4);
      fxWatch(dt);
    }
  };
  // the world outside games has its own loop (called from the school frame and the title)
  setInterval(() => { if (!GK.match || GK.mode === 'school' || GK.mode === 'story' || GK.mode === 'title') M.update(null, 0.25); }, 250);
})(window.GK);
