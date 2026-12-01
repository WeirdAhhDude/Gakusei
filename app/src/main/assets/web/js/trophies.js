// Gakusei — TROPHIES (achievements, like the console games): unlock them across quick play, tournaments and the story.
// A toast when you get one, a list on the title screen (🏅). Global — not per story slot.
'use strict';
(function (GK) {
  const A = (GK.trophies = {});
  const LIST = [
    ['firstWin', '🏀', 'First win', 'Win a game.'], ['dunk', '💥', 'Rim rocker', 'Dunk in a game.'], ['three', '🎯', 'From downtown', 'Hit a three.'],
    ['poster', '🖼', 'Poster boy', 'Dunk on a defender so hard he comes to complain.'], ['ankles', '🦶', 'Ankle breaker', 'Break someone\'s ankles.'],
    ['zone', '⚡', 'Into the Zone', 'Enter the Zone.'], ['sp', '✨', 'Special technique', 'Use your SP move.'], ['triple', '🔟', 'Triple-double-ish', '10 points and 5 assists in one game.'],
    ['champ', '🏆', 'Champions', 'Win a tournament.'], ['jabber', '🐉', 'Monkeys, huh?', 'Beat Jabberwock.'], ['teiko', '🌈', 'Miracle killer', 'Beat Teikō or the Vorpal Swords.'],
    ['declare', '📣', 'Monday, 8:40', 'Shout your goal from the roof.'], ['thief', '🚓', 'Citizen\'s arrest', 'Tackle a pickpocket.'], ['street', '🏙', 'King of the river', 'Win the riverside 3-on-3.'],
    ['goldfish', '🐟', 'Summer memories', 'Scoop a goldfish at the festival.'], ['friends', '🤝', 'Not a stranger any more', 'Have 10 friends in a story.'], ['dating', '💗', 'Youth!', 'Start dating someone.'],
    ['bread', '🥖', 'The bread war', 'Win the lunch bread rush.'], ['worker', '💴', 'Part-timer', 'Work a shift at Maji Burger.'], ['brave', '🛡', 'Not on my watch', 'Stand up to the delinquents.'],
  ];
  A.LIST = LIST;
  const got = () => GK.store.raw.get('trophies', {});
  A.has = (id) => !!got()[id];
  A.unlock = function (id) {
    const g = got(); if (g[id]) return; const t = LIST.find((x) => x[0] === id); if (!t) return;
    g[id] = Date.now(); try { localStorage.setItem('gk_trophies', JSON.stringify(g)); } catch (e) { /* */ }
    GK.emit('toast', `${t[1]} Trophy: ${t[2]}`, 3); GK.emit('sfx', 'zone');
  };
  A.show = function (back) {
    const g = got(), n = Object.keys(g).length;
    const card = GK.hud.modal(`<h2>🏅 Trophies <small class="muted">${n}/${LIST.length}</small></h2><div class="trl">${LIST.map(([id, ic, name, how]) => `<div class="tr ${g[id] ? 'on' : ''}"><span>${g[id] ? ic : '🔒'}</span><b>${GK.esc(name)}</b><small>${GK.esc(how)}</small></div>`).join('')}</div><div class="row end"><button class="btn" data-back id="trOk">Done</button></div>`, 'wide');
    card.querySelector('#trOk').onclick = back;
  };
  // ---------------------------------------------------------------- listening
  GK.on('score', (e) => { const m = GK.match; if (!m || m.autoplay || !e.s.user) return; if (e.f && e.f.shotKind === 'dunk') A.unlock('dunk'); if (e.value === 3) A.unlock('three'); });
  GK.on('zone', (p) => { if (p && p.user && GK.match && !GK.match.autoplay) A.unlock('zone'); });
  GK.on('final', (m) => {
    if (!m || m.autoplay || !m.user) return;
    const win = m.teams[0].score > m.teams[1].score, u = m.user.st, opp = m.teams[1].def.id;
    if (win) A.unlock('firstWin');
    if (win && opp === 'jabberwock') A.unlock('jabber');
    if (win && (opp === 'teiko' || opp === 'vorpal')) A.unlock('teiko');
    if (u && u.pts >= 10 && u.ast >= 5) A.unlock('triple');
    if ((m.memo || []).some((x) => x.c === 'ANK' && x.a === 'you')) A.unlock('ankles');
  });
  const memo0 = GK.memo;
  GK.memo = function (code, a) { memo0.apply(this, arguments); if (code === 'SP' && a && a.user && GK.match && !GK.match.autoplay) A.unlock('sp'); };
  GK.on('toast', (t) => { if (typeof t !== 'string') return; if (/You got the LAST yakisoba/.test(t)) A.unlock('bread'); if (/scooped a goldfish/.test(t)) A.unlock('goldfish'); });
  GK.on('banner', (b) => { if (!b || !b.text) return; if (/GOT HIM/.test(b.text)) A.unlock('thief'); if (/CHAMPIONS/.test(b.text) && /3-on-3/.test(b.sub || '')) A.unlock('street'); });
  GK.on('say', (e) => { if (e && e.p && GK.match && GK.match.mlife && /better|Do that again|interested|Enjoy it/.test(e.text) && GK.match.log && GK.match.log.slice(-6).some((l) => /→ you/.test(l.text))) A.unlock('poster'); });
})(window.GK);
