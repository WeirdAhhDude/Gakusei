// Gakusei — boot.
'use strict';
(function (GK) {
  GK.start = function (opts) {
    document.querySelector('#hud').classList.remove('hidden');
    GK.paused = false;
    GK.newMatch(Object.assign({ seed: Date.now() }, opts));
    if (!opts.autoplay && GK.music) GK.music.setMode('game');
    if (!opts.autoplay && !opts.skipMatchups) { GK.paused = true; GK.hud.matchups(GK.match, () => { GK.hud.close(); GK.paused = false; }, true); }
  };
  GK.onPause = function () {
    GK.backup && GK.backup.autoSave(true);
    if (GK.mode !== 'school' && GK.mode !== 'story' && GK.match && !GK.match.autoplay && GK.match.phase !== 'over' && !document.querySelector('#modal').classList.contains('on') && !(GK.chat && GK.chat.active)) GK.hud.pause();
  };
  // texts arrive while you're at school
  setInterval(() => { if ((GK.mode === 'school' || GK.mode === 'story') && GK.phone) GK.phone.tick(); }, 5000);
  function boot() {
    try {
      GK.render.init(document.querySelector('#world'));
      GK.input.init();
      GK.hud.init();
      // a quiet attract mode behind the menu: the AI plays itself
      GK.newMatch({ mode: 5, minutes: 10, autoplay: true, seed: 1 });
      requestAnimationFrame(GK.loop);
      GK.hud.title();
      // debug hook: ?autoplay=1 runs a full AI-vs-AI game with the HUD on
      if (/autoplay=1/.test(location.search)) { GK.hud.close(); GK.start({ mode: 5, minutes: 2, autoplay: true }); }
    } catch (e) {
      document.body.innerHTML = '<pre style="color:#fff;padding:20px;white-space:pre-wrap">Gakusei failed to start:\n' + (e && e.stack || e) + '</pre>';
    }
  }
  window.addEventListener('load', boot);
})(window.GK);
