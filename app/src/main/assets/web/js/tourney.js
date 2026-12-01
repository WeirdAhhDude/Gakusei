// Gakusei — TOURNAMENTS (quick play): pick your team, eight schools in a knockout bracket (canon schools, guests and
// made-up ones), quarter-finals → semi-finals → the final. You play your games; the others are simulated. Saved, so you
// can leave and come back. Reputation never moves in quick play.
'use strict';
(function (GK) {
  const T = (GK.tourney = {});
  const esc = GK.esc, H = () => GK.hud;
  const POOL = ['home', 'seirin', 'kaijo', 'shutoku', 'too', 'yosen', 'rakuzan', 'shohoku', 'away', 'kirisaki', 'seiho', 'shinkyo'];
  const ROUND = ['Quarter-finals', 'Semi-finals', 'Final'];
  T.state = () => GK.store.raw.get('tourney', null);
  const save = (st) => { try { localStorage.setItem('gk_tourney', JSON.stringify(st)); } catch (e) { /* */ } };
  // an entry: { key, seed, name } — 'random' entries carry their own seed (their name, kit and roster come from it)
  const defOf = (e) => (e.key === 'random' ? GK.randomTeamDef(e.seed) : GK.TEAMS[e.key] || GK.TEAMS.away);
  const rosterOf = (e) => GK.rosterFor(e.key, e.seed);
  // how good a team is (for the simulated games): its best five, by radar
  const power = (e) => rosterOf(e).filter((d) => !d.user && !d.manager).map((d) => Object.values(GK.radarOf(d.r)).reduce((a, v) => a + v, 0)).sort((a, b) => b - a).slice(0, 5).reduce((a, v) => a + v, 0) / 5;
  T.setup = function (back) {
    const ST = GK.settings;
    const card = H().modal(`<h2>🏆 Tournament</h2><p class="muted small">Eight schools, single elimination: quarter-finals, semi-finals, final. You play your team's games; the rest are simulated.</p>
      <label class="crow"><span>Your team</span><select id="tTeam">${GK.TEAM_CHOICES.filter(([, k]) => k !== 'seirinB').map(([l, k]) => `<option value="${k}" ${(ST.homeTeam || 'seirin') === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label class="crow"><span>Games</span><select id="tMode">${[3, 4, 5].map((n) => `<option value="${n}" ${n === 5 ? 'selected' : ''}>${n}v${n}</option>`).join('')}</select></label>
      <label class="crow"><span>Length</span><select id="tMin">${[2, 3, 5].map((n) => `<option value="${n}" ${n === 3 ? 'selected' : ''}>${n} min</option>`).join('')}</select></label>
      <div class="row end"><button class="btn ghost" data-back id="tBack">Back</button><button class="btn" id="tGo">Draw the bracket ▶</button></div>`, 'wide');
    card.querySelector('#tBack').onclick = back;
    card.querySelector('#tGo').onclick = () => T.start(card.querySelector('#tTeam').value, +card.querySelector('#tMode').value, +card.querySelector('#tMin').value);
  };
  T.start = function (mine, mode, minutes) {
    const seed = Date.now() % 100000;
    const others = GK.shuffle(POOL.filter((k) => k !== mine)).slice(0, 5).map((k) => ({ key: k, seed: seed + k.length }));
    const randoms = [1, 2].map((i) => ({ key: 'random', seed: seed * 3 + i * 977 }));
    const entries = GK.shuffle(others.concat(randoms)); entries.splice(GK.randi(0, 7), 0, { key: mine, seed, mine: true });
    entries.forEach((e) => (e.name = defOf(e).name));
    const st = { mode, minutes, entries, rounds: [[[0, 1], [2, 3], [4, 5], [6, 7]].map(([a, b]) => ({ a, b, score: null }))], round: 0, out: false, champion: null, started: Date.now() };
    save(st); T.show();
  };
  T.show = function () {
    const st = T.state(); if (!st) return T.setup(() => H().title());
    const E = st.entries, mineI = E.findIndex((e) => e.mine);
    if (st.champion != null && E[st.champion].mine && GK.trophies) GK.trophies.unlock('champ');
    const col = (r) => (st.rounds[r] || []).map((g) => { const w = g.score ? (g.score[0] > g.score[1] ? g.a : g.b) : null; const row = (i, s) => `<div class="tb ${E[i].mine ? 'me' : ''} ${w === i ? 'w' : w != null ? 'l' : ''}"><i style="background:${defOf(E[i]).jersey};border-color:${defOf(E[i]).trim}"></i>${esc(E[i].name)}<b>${s == null ? '' : s}</b></div>`; return `<div class="tg">${row(g.a, g.score && g.score[0])}${row(g.b, g.score && g.score[1])}</div>`; }).join('');
    const next = T.nextGame(st);
    const card = H().modal(`<h2>🏆 Tournament</h2><p class="muted small">${st.mode}v${st.mode} · ${st.minutes} min${st.champion != null ? '' : ' · ' + ROUND[st.round]}</p>
      <div class="tbr">${[0, 1, 2].map((r) => `<div class="tcol"><small>${ROUND[r]}</small>${col(r) || '<div class="tg empty">—</div>'}</div>`).join('')}</div>
      ${st.champion != null ? `<div class="tchamp">${E[st.champion].mine ? '🏆 CHAMPIONS! 🏆' : `🏆 ${esc(E[st.champion].name)} win it all`}</div>` : st.out ? '<p class="tout">You\'re out. The tournament goes on without you.</p>' : ''}
      <div class="row end"><button class="btn ghost" id="tQuit">${st.champion != null ? 'Done' : 'Leave (saved)'}</button>${st.champion == null && st.out ? '<button class="btn ghost" id="tSim">Simulate the rest</button>' : ''}${st.champion == null && !st.out && next ? `<button class="btn" id="tPlay">Play: vs ${esc(E[next.opp].name)} ▶</button>` : ''}<button class="btn ghost" id="tNew">New tournament</button></div>`, 'wide');
    card.querySelector('#tQuit').onclick = () => { if (st.champion != null) GK.store.raw.del('tourney'); H().title(); };
    card.querySelector('#tNew').onclick = () => { GK.store.raw.del('tourney'); T.setup(() => T.show()); };
    const sim = card.querySelector('#tSim'); if (sim) sim.onclick = () => { while (T.state().champion == null) { T.simRound(T.state()); } T.show(); };
    const pl = card.querySelector('#tPlay'); if (pl) pl.onclick = () => T.play();
  };
  // the user's game in the current round (null if they're out)
  T.nextGame = function (st) {
    const mineI = st.entries.findIndex((e) => e.mine);
    const g = (st.rounds[st.round] || []).find((x) => (x.a === mineI || x.b === mineI) && !x.score);
    return g ? { g, opp: g.a === mineI ? g.b : g.a } : null;
  };
  T.play = function () {
    const st = T.state(), n = T.nextGame(st); if (!n) return;
    const E = st.entries, mine = E.find((e) => e.mine), opp = E[n.opp];
    H().close(); GK.mode = 'tourney-match';
    GK.start({ mode: st.mode, minutes: st.minutes, homeTeam: mine.key === 'random' ? 'random' : mine.key, awayTeam: opp.key === 'random' ? 'random' : opp.key, homeDef: defOf(mine), awayDef: defOf(opp), homeRoster: mine.key === 'random' ? rosterOf(mine) : null, awayRoster: rosterOf(opp), court: 'host', seed: opp.seed, tournament: true });
  };
  // a simulated game: the stronger team usually wins
  function simGame(st, g) {
    const pa = power(st.entries[g.a]) + GK.rand(-14, 14), pb = power(st.entries[g.b]) + GK.rand(-14, 14);
    const base = st.minutes * 4 + GK.randi(4, 12), diff = GK.randi(1, 12);
    g.score = pa >= pb ? [base + diff, base] : [base, base + diff];
  }
  T.simRound = function (st) {
    for (const g of st.rounds[st.round]) if (!g.score) simGame(st, g);
    T.advance(st);
  };
  T.advance = function (st) {
    const R = st.rounds[st.round];
    if (R.some((g) => !g.score)) { save(st); return; }
    const winners = R.map((g) => (g.score[0] > g.score[1] ? g.a : g.b));
    const mineI = st.entries.findIndex((e) => e.mine);
    if (!winners.includes(mineI)) st.out = true;
    if (winners.length === 1) { st.champion = winners[0]; save(st); return; }
    st.round++; st.rounds[st.round] = []; for (let i = 0; i < winners.length; i += 2) st.rounds[st.round].push({ a: winners[i], b: winners[i + 1], score: null });
    save(st);
  };
  // back from the user's game: record it, simulate the others, show the bracket
  T.afterMatch = function (m) {
    const st = T.state(); if (!st) return H().title();
    const n = T.nextGame(st);
    if (n && m && m.teams) { const mineI = st.entries.findIndex((e) => e.mine), my = m.teams[0].score, th = m.teams[1].score === my ? m.teams[1].score - 1 : m.teams[1].score; n.g.score = n.g.a === mineI ? [my, th] : [th, my]; }
    for (const g of st.rounds[st.round]) if (!g.score) simGame(st, g);
    T.advance(st);
    GK.mode = 'title'; T.show();
  };
})(window.GK);
