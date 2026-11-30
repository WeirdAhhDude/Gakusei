// Gakusei — match music: a shuffled playlist on a loop (never the same song twice in a row), a separate track that
// takes over while you're in the Zone, and ducking (quieter) during duels, dialogs and menus. The songs live in
// web/music/ and are listed in music/playlist.js — no songs listed = silence (the synthesized SFX still play).
'use strict';
(function (GK) {
  const M = (GK.music = { el: null, zel: null, last: null, on: false, vol: 0, zvol: 0 });
  const list = () => (window.GK_PLAYLIST && window.GK_PLAYLIST.tracks) || [];
  const zoneSrc = () => window.GK_PLAYLIST && window.GK_PLAYLIST.zone;
  function mk() { const a = new Audio(); a.preload = 'auto'; a.volume = 0; return a; }
  M.next = function () {
    const L = list(); if (!L.length) return;
    let pick = L[Math.floor(Math.random() * L.length)];
    if (L.length > 1) while (pick === M.last) pick = L[Math.floor(Math.random() * L.length)];
    M.last = pick; M.el.src = 'music/' + pick; M.el.play().catch(() => {});
  };
  M.start = function () {
    if (!list().length) return;
    if (!M.el) { M.el = mk(); M.el.addEventListener('ended', () => M.next()); M.el.addEventListener('error', () => setTimeout(M.next, 500)); }
    if (zoneSrc() && !M.zel) { M.zel = mk(); M.zel.loop = true; M.zel.src = 'music/' + zoneSrc(); }
    M.on = true; M.next();
  };
  M.stop = function () { M.on = false; if (M.el) M.el.pause(); if (M.zel) M.zel.pause(); };
  // every frame: fade between the playlist and the Zone track, duck under duels / dialogs / menus
  M.update = function (m, dt) {
    if (!M.on || !M.el) return;
    const u = m && m.user, zone = !!(u && u.zoneT > 0 && M.zel), modal = document.querySelector('#modal.on') || GK.qte && GK.qte.active;
    const duck = !GK.settings.sound ? 0 : modal ? 0.22 : 1;
    const tv = (zone ? 0 : 0.5) * duck, tz = (zone ? 0.6 : 0) * duck, k = Math.min(1, dt * 2.5);
    M.vol += (tv - M.vol) * k; M.zvol += (tz - M.zvol) * k;
    M.el.volume = GK.clamp(M.vol, 0, 1);
    if (M.zel) { M.zel.volume = GK.clamp(M.zvol, 0, 1); if (zone && M.zel.paused) M.zel.play().catch(() => {}); if (!zone && M.zvol < 0.01 && !M.zel.paused) M.zel.pause(); }
    if (m && m.phase === 'over' && M.vol < 0.02) M.stop();
  };
})(window.GK);
