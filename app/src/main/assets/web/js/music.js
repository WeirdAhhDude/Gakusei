// Gakusei — match music: a shuffled playlist on a loop (never the same song twice in a row) and your Zone song.
// When you enter the Zone the match music starts fading out and, at the same moment, the Zone song fades in from its
// start; when the Zone ends it crossfades back the same way. Everything ducks (quieter) during duels, dialogs, menus.
// Songs live in web/music/ and are listed in music/playlist.js. Your Zone song is picked in the title screen.
'use strict';
(function (GK) {
  const M = (GK.music = { el: null, zel: null, last: null, on: false, vol: 0, zvol: 0, zone: false, fade: 1.6 });
  const PL = () => window.GK_PLAYLIST || { tracks: [] };
  M.allSongs = () => { const p = PL(); return [...new Set((p.tracks || []).concat(p.zone ? [p.zone] : []))]; };
  M.nameOf = (f) => (PL().names && PL().names[f]) || f;
  M.zoneSong = () => GK.settings.zoneSong || PL().zone || null;
  const list = () => (PL().tracks || []).filter((t) => t !== M.zoneSong() || (PL().tracks || []).length < 2);
  function mk() { const a = new Audio(); a.preload = 'auto'; a.volume = 0; return a; }
  M.next = function () {
    const L = list(); if (!L.length || !M.el) return;
    let pick = L[Math.floor(Math.random() * L.length)];
    if (L.length > 1) while (pick === M.last) pick = L[Math.floor(Math.random() * L.length)];
    M.last = pick; M.el.src = 'music/' + pick; M.el.play().catch(() => {});
  };
  M.start = function () {
    if (!list().length && !M.zoneSong()) return;
    if (!M.el) { M.el = mk(); M.el.addEventListener('ended', () => M.next()); M.el.addEventListener('error', () => setTimeout(M.next, 800)); }
    if (!M.zel) { M.zel = mk(); M.zel.loop = true; }
    const zs = M.zoneSong(); if (zs && !M.zel.src.endsWith(zs)) M.zel.src = 'music/' + zs;
    M.on = true; M.zone = false; M.vol = 0; M.zvol = 0; M.next();
  };
  M.stop = function () { M.on = false; if (M.el) M.el.pause(); if (M.zel) M.zel.pause(); };
  // preview a song from the menu (tap again to stop)
  M.preview = function (f) {
    if (!M.pv) M.pv = mk();
    if (M.pvf === f && !M.pv.paused) { M.pv.pause(); M.pvf = null; return false; }
    M.pvf = f; M.pv.src = 'music/' + f; M.pv.volume = 0.6; M.pv.play().catch(() => {}); return true;
  };
  M.stopPreview = () => { if (M.pv) M.pv.pause(); M.pvf = null; };
  // every frame: linear crossfades (both start together), ducking under dialogs and menus
  M.update = function (m, dt) {
    if (!M.on || !M.el) return;
    const u = m && m.user, zoneNow = !!(u && u.zoneT > 0 && M.zel && M.zel.src);
    if (zoneNow && !M.zone) { M.zone = true; try { M.zel.currentTime = 0; } catch (e) { /* not loaded yet */ } M.zel.play().catch(() => {}); }
    if (!zoneNow && M.zone) { M.zone = false; if (M.el.paused) M.el.play().catch(() => {}); }
    const modal = document.querySelector('#modal.on') || (GK.qte && GK.qte.active) || (GK.talk && GK.talk.open);
    const duck = !GK.settings.sound ? 0 : modal ? 0.22 : 1, step = dt / M.fade;
    const mainUp = !M.zone && !(m && m.phase === 'over');
    M.vol = GK.clamp(M.vol + (mainUp ? step : -step * (M.zone ? 1 : 0.4)) * 0.55, 0, 0.55);
    M.zvol = GK.clamp(M.zvol + (M.zone ? step : -step) * 0.65, 0, 0.65);
    M.el.volume = GK.clamp(M.vol * duck, 0, 1);
    M.zel.volume = GK.clamp(M.zvol * duck, 0, 1);
    if (!M.zone && M.zvol <= 0 && !M.zel.paused) M.zel.pause();
    if (M.zone && M.vol <= 0 && !M.el.paused) M.el.pause();
  };
})(window.GK);
