// Gakusei — MATCH LIFE: people on the court have an EFFORT level and react to what happens, on their own.
//  • EFFORT comes from who they are (workhorses and hustlers give everything, lazy geniuses coast) and from the game: a
//    competitive player behind on the scoreboard digs in; a lazy one wakes up when it gets close, or when someone shows
//    him up; a big lead makes the proud ones relax. High effort = faster feet, harder defence, more adrenaline — and the
//    ones who can get into the Zone start hunting for it ("…fine. I'll get serious.").
//  • Lazy stars can SHOW UP LATE (yes, Aomine): they're missing at tip-off and walk in a few minutes into the game.
//  • NPCs come to YOU: you posterize the other team's best scorer and he walks up after the play ("Don't get the idea
//    you're better than me.") and doubles his effort; you break someone's ankles, steal from them, block them; a teammate
//    comes over for a high-five after a big play — or to tell you to pass the ball. Nothing is scripted per character:
//    it's their temperament and traits (and the AI writes the line, if it's on). Tap Ⓐ right after to answer them.
'use strict';
(function (GK) {
  const L = (GK.mlife = {});
  const M = () => GK.match;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));
  const tr = (p, k) => GK.hasTrait && GK.hasTrait(p.d, k);
  // ---------------------------------------------------------------- effort
  L.baseEffort = function (p) {
    let e = 1;
    if (tr(p, 'workhorse')) e += 0.18; if (tr(p, 'competitive')) e += 0.1; if (tr(p, 'teamfirst')) e += 0.05; if (tr(p, 'leader')) e += 0.05;
    if (tr(p, 'lazy')) e -= 0.28; if (tr(p, 'sleepy')) e -= 0.1; if (tr(p, 'snacks')) e -= 0.05;
    if (GK.isPS && (GK.isPS(p, 'hustler') || GK.isPS(p, 'energy') || GK.isPS(p, 'runner'))) e += 0.1;
    if (p.d.preset === 'lazyTalent') e -= 0.12; if (p.d.preset === 'workhorse') e += 0.1;
    return GK.clamp(e, 0.55, 1.3);
  };
  L.init = function (m) {
    m.mlife = { q: [], cd: {}, userShots: 0, userStreak: 0, missStreak: 0, t: 0 };
    for (const t of m.teams) for (const p of t.roster) {
      p.effort0 = L.baseEffort(p); p.effort = p.effort0; p.effortBoost = 0; p.effortBoostT = 0; p.zoneHunt = false;
      if (p.brain) p._hustle0 = p.brain.hustle;
      // the lazy genius doesn't make it to tip-off (sometimes)
      if (!p.user && m.teamSize >= 4 && tr(p, 'lazy') && (p.d.preset === 'lazyTalent' || tr(p, 'sleepy')) && Math.random() < 0.4) {
        p.lateUntil = (m.clock || 120) * GK.rand(0.15, 0.32);
        if (t.onCourt.includes(p)) { const sub = t.bench.filter((b) => !b.user && !b.lateUntil).sort((a, b) => (a.d.pos === p.d.pos ? -1 : 0) - (b.d.pos === p.d.pos ? -1 : 0))[0]; if (sub) m.substitute(p, sub, 'not here yet'); }
        m.ref.log(`${nm(p)} isn't here yet…`);
      }
    }
  };
  L.boost = function (p, n, secs, why) {
    if (!p || p.user) return;
    p.effortBoost = Math.max(p.effortBoost || 0, n); p.effortBoostT = Math.max(p.effortBoostT || 0, secs);
    if (!p.zoneHunt && p.d.triggers && p.d.triggers.length && n >= 0.3 && (tr(p, 'proud') || tr(p, 'competitive') || tr(p, 'rival') || tr(p, 'lazy'))) { p.zoneHunt = true; p.say(GK.pick(['…fine. I\'ll get serious.', 'Okay. Now I\'m awake.', 'You asked for it.', 'Heh. Let\'s go.']), 2); M().ref.log(`${nm(p)} is getting serious${why ? ' (' + why + ')' : ''}`); }
  };
  L.tick = function (m, dt) {
    const S = m.mlife; if (!S) return;
    S.t -= dt;
    if (S.t <= 0) {
      S.t = 1;
      const elapsed = m.time, total = elapsed + Math.max(0, m.clock);
      for (const t of m.teams) {
        const diff = t.score - m.teams[1 - t.i].score, late = total > 0 ? elapsed / total : 0;
        for (const p of t.roster) {
          if (p.user || p.effort0 == null) continue;
          let e = p.effort0;
          if (diff < 0) e += Math.min(0.35, -diff * 0.025) * (tr(p, 'competitive') || tr(p, 'proud') || tr(p, 'workhorse') || tr(p, 'rival') ? 1.3 : tr(p, 'lazy') ? 0.8 : 1) * (0.6 + late * 0.8);
          if (diff > 12 && (tr(p, 'lazy') || tr(p, 'proud') || p.d.preset === 'lazyTalent')) e -= 0.15; // cruising
          if (Math.abs(diff) <= 4 && late > 0.75) e += 0.12; // crunch time
          if (p.effortBoostT > 0) { p.effortBoostT -= 1; e += p.effortBoost; } else p.effortBoost = 0;
          p.effort = GK.clamp(e, 0.5, 1.55);
          if (p.brain && p._hustle0 != null) p.brain.hustle = GK.clamp(p._hustle0 * (0.55 + 0.45 * p.effort), 0, 1);
          if (!p.zoneHunt && p.effort > 1.3 && p.d.triggers && p.d.triggers.length && !p.benched) L.boost(p, 0.1, 5, 'losing');
          if (p.zoneHunt && p.effort < 1.05) p.zoneHunt = false;
          // the late arrival walks in
          if (p.lateUntil && elapsed >= p.lateUntil && !p.arrived) { p.arrived = true; GK.emit('banner', { text: `${nm(p).split(' ').pop().toUpperCase()} ARRIVES`, sub: GK.pick(['*yawn* …did it start already?', 'Sorry, I overslept.', 'Who\'s winning? Doesn\'t matter.']), kind: 'big' }); m.ref.log(`${nm(p)} finally shows up`); GK.emit('crowd', 'ooh'); }
        }
        // the coach puts the late star straight in at the next stoppage
        if (m.phase === 'dead' || m.phase === 'inbound') for (const p of t.bench.filter((b) => b.arrived && !b.inAfterLate && !b.fouledOut)) {
          const out = t.onCourt.filter((q) => !q.user).sort((a, b) => Object.values(a.radar).reduce((x, v) => x + v, 0) - Object.values(b.radar).reduce((x, v) => x + v, 0))[0];
          if (out) { p.inAfterLate = true; m.substitute(out, p, 'he\'s finally here'); }
        }
      }
    }
    // people walking over to talk to you
    for (const it of S.q) {
      const p = it.p; if (it.done || p.benched || p.state === 'down') { it.done = true; continue; }
      it.t -= dt;
      const u = m.user; if (!u || u.benched) { it.done = true; continue; }
      if (GK.dist(p, u) < 1.6 || (it.t < 2 && GK.dist(p, u) < 4)) { it.done = true; deliver(m, it); }
      else if (it.t <= 0) it.done = true;
    }
    S.q = S.q.filter((x) => !x.done);
    L.huddleTick(m);
  };
  // the AI hook: someone with something to say walks over (when play is stopped, or he's off the ball nearby)
  L.goal = function (m, p) {
    const S = m.mlife; if (!S) return false;
    const it = S.q.find((x) => x.p === p && !x.done); if (!it || p.hasBall) return false;
    const u = m.user, stopped = m.phase === 'dead' || m.phase === 'inbound' || m.phase === 'ft';
    if (!stopped && GK.dist(p, u) > 6) return false;
    p.ai = p.ai || { t: 0 }; p.ai.goal = { x: u.x + Math.cos(it.a) * 1.1, y: u.y + Math.sin(it.a) * 0.8, sprint: GK.dist(p, u) > 5, face: u, tol: 0.4 };
    return true;
  };
  function queue(m, p, kind, line, effect) {
    const S = m.mlife; if (!S || !p || p.user || p.benched) return;
    if ((S.cd[p.id] || -99) > m.time - 25 || S.q.length >= 2) return;
    S.cd[p.id] = m.time; S.cooldownAll = m.time;
    S.q.push({ p, kind, line, effect, t: 9, a: Math.random() * 6.28 });
  }
  async function deliver(m, it) {
    const p = it.p; let line = it.line;
    p.face = Math.atan2(m.user.y - p.y, m.user.x - p.x);
    if (GK.llm && GK.llm.on('aiTalk') && GK.llm.say) {
      try { const r = await GK.llm.say({ who: p.name, persona: (GK.qte && GK.qte.persona ? GK.qte.persona(p) : p.d.persona || ''), situation: `In a basketball game (score ${m.teams[0].score}-${m.teams[1].score}). ${it.kind}. ${p.name} walks up to the player (${GK.llm.playerName ? GK.llm.playerName() : 'the player'}) to say something short to his face. Example of the vibe: "${line}"`, maxWords: 14, allowSilence: false }); if (r && typeof r === 'string') line = r.replace(/^["“]|["”]$/g, ''); } catch (e) { /* keep the canned line */ }
    }
    if (GK.match !== m) return;
    p.say(line, 2.6); m.ref.log(`🗣 ${nm(p)} → you: "${line}"`);
    if (it.effect) it.effect();
    m.mlife.replyTo = { p, until: m.time + 4 };
    if (!m.autoplay) GK.emit('toast', `💬 ${nm(p)} is talking to you — Ⓐ to answer`, 2.2);
  }
  const best = (team) => team.onCourt.slice().sort((a, b) => b.st.pts - a.st.pts)[0];
  const tough = (p) => tr(p, 'proud') || tr(p, 'competitive') || tr(p, 'hotheaded') || tr(p, 'rival') || tr(p, 'selfish');
  const LINES = {
    poster: { meek: ['I-I\'m sorry! …but I won\'t let that happen again!', 'S-sorry… next time I\'ll stop you.'], hothead: ['You think that makes you better than me?!', 'Do that again. I DARE you.'], cold: ['Don\'t get the idea you\'re better than me.', '…Enjoy it. It won\'t happen twice.'], captain: ['Nice. Now watch what happens next.'], default: ['Lucky. Let\'s not make you think you\'re better.', 'Hah… alright. Now I\'m interested.'] },
    ankle: { meek: ['Ow… s-sorry, I\'ll get up!'], hothead: ['Get that cheap move out of here!'], cold: ['…That was the last time.'], default: ['Okay. That one hurt my pride.', 'Next time I\'m not falling for it.'] },
    steal: { meek: ['Ah— sorry! I\'ll get it back!'], hothead: ['Give it back. Now.'], cold: ['…Noted.'], default: ['Hey! Watch your hands!', 'Fine. My turn next.'] },
    blocked: { hothead: ['Not in my house!'], cold: ['Is that all you\'ve got?'], default: ['Get that weak stuff outta here!'] },
    hype: { default: ['NICE!! *high-five*', 'That\'s what I\'m talking about!', 'Hell yeah, partner!'], cold: ['…not bad.'], quiet: ['*fist bump*'] },
    hog: { hothead: ['OI. Pass the damn ball!', 'We\'re out here too, you know!'], captain: ['Use your teammates. That\'s an order.'], default: ['Hey… maybe look for us sometimes?', 'Pass it once in a while!'] },
    thanks: { default: ['Great pass!', 'I owe you one.'], cold: ['…good pass.'], quiet: ['*nods at you*'] },
  };
  const lineOf = (k, p) => { const T = LINES[k]; return GK.pick((T.meek && (tr(p, 'coward') || (tr(p, 'polite') && !tr(p, 'proud'))) && T.meek) || T[p.d.lines] || T.default || T.cold); };
  // ---------------------------------------------------------------- what happened on the court
  GK.on('score', (e) => {
    const m = M(); if (!m || !m.mlife || GK.simulating && !m.autoplay) return;
    const s = e.s, f = e.f, u = m.user; if (!u) return;
    if (s.user) {
      m.mlife.userStreak++; m.mlife.missStreak = 0;
      // the defender who got scored on
      const d = m.players.filter((o) => o.team !== s.team && !o.benched).sort((a, b) => GK.dist(a, s) - GK.dist(b, s))[0];
      if (d && GK.dist(d, s) < 2.2 && f && (f.shotKind === 'dunk' || f.shotKind === 'layup')) {
        const star = best(d.team) === d && d.st.pts >= 4;
        if (tough(d) || star) queue(m, d, `${nm(d)}${star ? ' (his team\'s top scorer)' : ''} just got ${f.shotKind === 'dunk' ? 'posterized (dunked on)' : 'scored on'} by the player`, lineOf('poster', d), () => { L.boost(d, star ? 0.45 : 0.3, 40, 'got shown up'); d.addAdren(14); });
      }
      if (m.mlife.userStreak >= 2 && Math.random() < 0.5) { const t = u.team.onCourt.filter((o) => !o.user && !o.benched && !tr(o, 'selfish'))[0]; if (t) queue(m, t, 'the player is on a scoring run', lineOf('hype', t), () => { t.addAdren(6); }); }
    } else {
      if (s.team === u.team) m.mlife.userStreak = 0;
      if (e.assist && e.assist.user && Math.random() < 0.5) queue(m, s, 'the player just assisted his basket', lineOf('thanks', s), () => { s.trustDelta = (s.trustDelta || 0) + 0.03; });
    }
  });
  GK.on('shot', (e) => { const m = M(); if (!m || !m.mlife || !e || !e.s || !e.s.user) return; m.mlife.userShots++; });
  const memo0 = GK.memo;
  GK.memo = function (code, a, b) {
    memo0.apply(this, arguments);
    const m = M(); if (!m || !m.mlife || !a || !b) return;
    if (code === 'ANK' && a.user && tough(b)) queue(m, b, `the player broke ${nm(b)}'s ankles (he fell)`, lineOf('ankle', b), () => L.boost(b, 0.35, 35, 'ankles broken'));
    if (code === 'STL' && a.user && tough(b)) queue(m, b, `the player stole the ball from ${nm(b)}`, lineOf('steal', b), () => L.boost(b, 0.25, 25, 'got stripped'));
    if (code === 'BLK' && b.user && (tr(a, 'proud') || tr(a, 'hotheaded'))) { a.say(lineOf('blocked', a), 1.8); L.boost(a, 0.15, 20); }
    if (code === 'BLK' && a.user && tough(b)) L.boost(b, 0.2, 20, 'got blocked');
  };
  // a ball hog: missed shots in a row while open teammates waited
  GK.on('miss', (e) => {
    const m = M(); if (!m || !m.mlife || !e || !e.s || !e.s.user) return;
    const S = m.mlife; S.missStreak = (S.missStreak || 0) + 1; S.userStreak = 0;
    if (S.missStreak >= 3) { S.missStreak = 0; const t = m.user.team.onCourt.filter((o) => !o.user && !o.benched && (tr(o, 'hotheaded') || tr(o, 'leader') || tr(o, 'competitive') || o.d.lines === 'captain'))[0]; if (t) queue(m, t, 'the player keeps missing shots instead of passing', lineOf('hog', t), () => { t.trustDelta = (t.trustDelta || 0) - 0.04; }); }
  });

  // ================================================================ NPCs talking among themselves (it pauses at the next dead ball)
  // a turnover between two teammates, a run by the other team, someone in the Zone, canon rivals scoring on each other —
  // they stop and talk; you overhear (and can jump in).
  const TALK = {
    turnover: (a, b) => [[b, GK.pick(['What was that pass?!', 'Look where you\'re throwing it!', 'Seriously?'])], [a, GK.pick(['My bad. I got it next time.', 'You were supposed to cut!', '…sorry.'])]],
    run: (c, x, y) => [[c, GK.pick(['Settle down! One stop at a time!', 'Hey. Breathe. We\'re fine.', 'Stop panicking! Defense first!'])], [x, GK.pick(['Yeah!', 'Got it, captain.', 'One stop.'])], [y, GK.pick(['Let\'s go!', 'Right!', '…okay.'])]],
    zone: (z, x) => [[x, GK.pick([`${z.name.split(' ')[0]}'s eyes… he's in the Zone.`, 'Feed him. Just give him the ball.', 'Don\'t get in his way.'])], [z, GK.pick(['…', 'Give it to me.', 'Stay out of my way.'])]],
    rivals: (a, b, l) => [[a, GK.pick(['Is that all you\'ve got?', 'You haven\'t changed at all.', 'Don\'t get comfortable.'])], [b, GK.pick(['Talk after you score.', 'Heh. Same to you.', 'This isn\'t over.'])]],
  };
  function huddle(m, kind, members, lines, setting) {
    const S = m.mlife; if (!S || m.autoplay || (S.hT || -99) > m.time - 40 || (S.hN || 0) >= 4 || S.huddle) return;
    S.huddle = { kind, members, lines, setting };
  }
  L.huddleTick = function (m) {
    const S = m.mlife; if (!S || !S.huddle || GK.chat.active || GK.paused || (GK.qte && GK.qte.active)) return;
    if (m.phase !== 'dead' && m.phase !== 'inbound') return;
    const H0 = S.huddle; S.huddle = null; S.hT = m.time; S.hN = (S.hN || 0) + 1;
    const mem = H0.members.filter((p) => p && !p.benched); if (mem.length < 2) return;
    const open = async () => {
      let lines = H0.lines.filter(([p]) => mem.includes(p)).map(([p, t]) => ({ who: p.id, say: t }));
      if (GK.llm && GK.llm.on('aiTalk')) {
        try {
          const r = await GK.llm.group({ members: mem.map((p) => ({ id: p.id, name: nm(p), persona: (GK.qte.persona ? GK.qte.persona(p) : '') + (GK.relOf ? '; feelings: ' + mem.filter((o) => o !== p).map((o) => { const x = GK.relOf(p.id.replace(/_2$/, ''), o.id.replace(/_2$/, '')); return x ? `${nm(o)} — ${x.l}` : ''; }).filter(Boolean).join(', ') : '') })), setting: `A stoppage in the game (${m.teams[0].score}-${m.teams[1].score}). ${H0.setting} They talk AMONG THEMSELVES (2–3 short lines, the player only overhears).`, context: GK.llm.matchContext(m), history: [], text: '', maxWords: 18 });
          if (r && r.lines && r.lines.length) lines = r.lines;
        } catch (e) { /* the canned lines */ }
      }
      if (GK.match !== m || GK.chat.active) return;
      GK.codes.courtTalk({ only: mem, opener: [{ who: 'narrator', say: `⏸ ${H0.setting}` }].concat(lines) });
    };
    open();
  };
  GK.on('score', (e) => {
    const m = M(); if (!m || !m.mlife || m.autoplay) return;
    const s = e.s, them = m.teams[1 - s.team.i], run = s.team.run || 0;
    if (run >= 6 && run < 9) { const t = them.onCourt.filter((p) => !p.user), c = t.find((p) => tr(p, 'leader') || p.d.lines === 'captain') || t[0]; if (c && t.length >= 3) huddle(m, 'run', [c].concat(t.filter((p) => p !== c).slice(0, 2)), TALK.run(c, ...t.filter((p) => p !== c).slice(0, 2)), `${them.def.short} is getting run off the floor (${run}-0) — they pull together.`); }
    if (!s.user && GK.relOf) { const d = them.onCourt.filter((o) => !o.user).sort((a, b) => GK.dist(a, s) - GK.dist(b, s))[0]; const r = d && GK.relOf(s.id.replace(/_2$/, ''), d.id.replace(/_2$/, '')); if (r && r.l !== 'teammate' && Math.abs(r.v) >= 15 && GK.dist(d, s) < 3) huddle(m, 'rivals', [s, d], TALK.rivals(s, d, r.l), `${nm(s)} just scored on ${nm(d)} (${r.l}).`); }
  });
  GK.on('zone', (p) => { const m = M(); if (!m || !m.mlife || m.autoplay || !p || p.user) return; const x = p.team.onCourt.find((o) => o !== p && !o.user); if (x) huddle(m, 'zone', [x, p], TALK.zone(p, x), `${nm(p)} has entered the Zone.`); });
  const memo1 = GK.memo;
  GK.memo = function (code, a, b) {
    memo1.apply(this, arguments);
    const m = M(); if (!m || !m.mlife || m.autoplay || !b || code !== 'STL') return;
    // b lost the ball: the teammate who was waiting for it has words
    const mate = b.team.onCourt.filter((o) => o !== b && !o.user && !b.user).sort((x, y) => GK.dist(x, b) - GK.dist(y, b))[0];
    if (mate && !b.user && (tr(mate, 'hotheaded') || tr(mate, 'proud') || tr(mate, 'leader') || Math.random() < 0.25)) huddle(m, 'turnover', [b, mate], TALK.turnover(b, mate), `${nm(b)} just lost the ball; ${nm(mate)} isn't happy.`);
  };
})(window.GK);
