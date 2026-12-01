// Gakusei — ACTION CODES: what people agree to in a conversation actually happens on the court.
// The AI (or the offline keyword patterns) answers a talk with lines AND a list of codes ("feed the player",
// "double him", "freeze him out", "hard foul", "fight"…). The game checks each code, applies it for a while, and the
// team AI reads them when it decides who to pass to, when to shoot, who to guard and how hard to play.
// Also: Ⓐ COURT TALK — hold A and talk to EVERYONE on the floor (your team and theirs), pick who you talk to,
// nobody has to answer. Throwing a *punch* starts a fight (and the referee sees it).
'use strict';
(function (GK) {
  const K = (GK.codes = {});
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));
  const M = () => GK.match;
  // ---------------------------------------------------------------- the catalogue (what the AI may use)
  K.CATALOG = {
    feed: 'who (teammate ids that agree) keep feeding the ball to target (an id, or "player") — e.g. the player asked for the ball',
    iso: 'everyone clears out for target to go one-on-one',
    shoot_more: 'who gets a green light: shoots more, passes less',
    pass_more: 'who looks to pass more, shoots less',
    freeze_out: 'who (sulking, angry) refuses to pass to target',
    tempo: 'value "fast" or "slow" for the team of who',
    defense: 'value "press", "pack", "switch" or "man" for the team of who',
    double: 'the team of who sends two defenders at target (an opponent id or "player")',
    guard: 'who takes target as his man',
    crash: 'who crashes the offensive boards',
    hype: 'who is fired up (more adrenaline, more effort)',
    tilt: 'who is rattled / tilted (worse shooting for a while)',
    hard_foul: 'who will hit target with a hard foul next time he is close',
    sit: 'who asks to come out of the game',
    fight: 'who throws hands at target right now (a scuffle; the referee will see it)',
    trash: 'who trash-talks target (target gets either rattled or fired up, his call)',
    deny: 'who face-guards target: glued to him, denies him the ball (target = an opponent id or "player")',
    post: 'who posts up on the block and wants it inside',
    screen: 'who sets a screen for target (a teammate id or "player")',
    sp: 'who uses his SP move as soon as he can (his special technique)',
    timeout: 'the team of who calls a timeout at the next chance',
    sub_in: 'who (players on the court that agreed to sit) go to the bench and target (a bench player id) comes in',
    hack: 'who fouls target on purpose next time he is close (stop the clock / send a bad shooter to the line)',
    calm: 'who calms down: no more tilt, no hard fouls, no fights for a while',
    help: 'who sags off to help on target (a driver, a big, the Zone) — more help defence',
  };
  K.prompt = () => `ACTION CODES — when someone actually AGREES or DECIDES to do something on the court, add it to "do" (otherwise leave "do" empty; refusing is fine). Codes: ${Object.entries(K.CATALOG).map(([k, v]) => `${k}: ${v}`).join('; ')}. Format: {"code": name, "who": id or [ids], "target": id or "player", "value": string}. "who" must be people present who agreed. Example: the player says "give me all the balls" and two teammates agree → {"code":"feed","who":["a","b"],"target":"player"}.`;
  K.KEYS = ', "do": [{"code": "", "who": "", "target": "", "value": ""}], "trust": {"id": -0.2..0.2}';

  // ---------------------------------------------------------------- store (per match)
  const list = () => { const m = M(); if (!m) return []; m.codes = m.codes || []; return m.codes; };
  const byId = (id) => { const m = M(); if (!m) return null; if (id === 'player' || id === 'you' || id === 'user') return m.user; return m.players.find((p) => p.id === id) || m.players.find((p) => nm(p).toLowerCase() === String(id).toLowerCase()) || null; };
  const benchById = (id) => { const m = M(); if (!m) return null; const b = m.teams.flatMap((t) => t.bench || []); return b.find((p) => p.id === id) || b.find((p) => nm(p).toLowerCase() === String(id).toLowerCase()) || null; };
  K.byId = byId;
  const live = (c) => { const m = M(); return m && c.until > m.time; };
  K.active = (code) => list().filter((c) => c.code === code && live(c));
  const has = (code, who, target) => K.active(code).some((c) => (!who || c.who.includes(who.id)) && (!target || c.target === target.id));
  K.has = has;
  // ---------------------------------------------------------------- hooks the AI reads
  K.passBias = (p, o) => { let v = 0; if (has('feed', p, o) || K.active('feed').some((c) => c.target === o.id && c.team === p.team.i && !c.who.length)) v += 0.9; if (has('pass_more', p)) v += 0.2; if (has('iso', null, o) && o.team === p.team) v += 0.4; if (has('shoot_more', p)) v -= 0.2;
    if (K.active('deny').some((c) => c.target === o.id && c.team !== p.team.i)) v -= 0.45; // he's being face-guarded
    if (has('post', o)) { const C = GK.COURT; if (C.distHoop(o.x, o.y, o.attackSide) < 3.4) v += 0.35; }
    return v; };
  // the defender told to face-guard someone: who, and is he on him?
  K.denying = (p) => { const c = K.active('deny').find((x) => x.who.includes(p.id)); return c ? byId(c.target) : null; };
  K.posting = (p) => has('post', p);
  K.calm = (p) => has('calm', p);
  K.helping = (p) => { const c = K.active('help').find((x) => x.who.includes(p.id)); return c ? byId(c.target) : null; };
  K.frozenOut = (p, o) => has('freeze_out', p, o);
  K.shootBias = (p) => (has('shoot_more', p) ? 0.35 : 0) - (has('pass_more', p) ? 0.3 : 0) + (K.active('iso').some((c) => c.target === p.id) ? 0.25 : 0) - (K.active('feed').some((c) => c.who.includes(p.id) && c.target !== p.id) ? 0.25 : 0);
  K.doubled = (h, defTeam) => K.active('double').some((c) => c.target === h.id && c.team === defTeam.i);
  K.crash = (p) => has('crash', p);
  K.tilted = (p) => has('tilt', p);

  // ---------------------------------------------------------------- applying a batch
  // raw: [{code, who, target, value}] from the AI; side: 'team' | 'opp' | null (who is allowed to obey)
  K.apply = function (raw, opts = {}) {
    const m = M(); if (!m || !Array.isArray(raw)) return [];
    const done = [];
    for (const r of raw.slice(0, 6)) {
      if (!r || !K.CATALOG[r.code]) continue;
      const who = (Array.isArray(r.who) ? r.who : r.who ? [r.who] : []).map(byId).filter((p) => p && !p.user && !p.benched);
      const target = r.target ? (r.code === 'sub_in' ? benchById(r.target) : byId(r.target)) : null;
      if (opts.allowed) { for (let i = who.length - 1; i >= 0; i--) if (!opts.allowed.includes(who[i].id)) who.splice(i, 1); }
      const team = who[0] ? who[0].team : target && r.code === 'feed' ? target.team : null;
      const c = { code: r.code, who: who.map((p) => p.id), target: target ? target.id : null, value: r.value || null, team: team ? team.i : null, until: m.time + (r.code === 'hard_foul' || r.code === 'hack' ? 40 : r.code === 'tilt' || r.code === 'hype' ? 30 : r.code === 'sp' ? 14 : r.code === 'deny' || r.code === 'help' ? 40 : 50), by: opts.by || 'talk' };
      const txt = K.effect(c, who, target, team);
      if (txt) { if (c.until > m.time) list().push(c); done.push(txt); m.ref.log('🗣 ' + txt); }
    }
    return done;
  };
  // immediate effects + a readable summary (or null if it made no sense)
  K.effect = function (c, who, target, team) {
    const m = M(), names = who.map(nm).join(' & '), T = target ? nm(target) : '';
    const ts = team ? GK.ai.teamState(team) : null;
    switch (c.code) {
      case 'feed': return target ? `${names || 'The team'} will feed ${T}` : null;
      case 'iso': if (!target) return null; if (ts && target.user) ts.until.iso = m.time + 30; return `Clear out for ${T}`;
      case 'shoot_more': return who.length ? `${names}: green light` : null;
      case 'pass_more': return who.length ? `${names} will share the ball` : null;
      case 'freeze_out': return who.length && target ? `${names} won't pass to ${T}` : null;
      case 'tempo': if (!ts) return null; ts.offense2 = /slow|calm|clock/i.test(c.value || '') ? 'slow' : 'push'; ts.until.offense = m.time + 45; c.until = 0; return `${team.def.short}: ${ts.offense2 === 'slow' ? 'slow it down' : 'push the pace'}`;
      case 'defense': { if (!ts) return null; const v = /press|tight|pressure/i.test(c.value || '') ? 'pressure' : /pack|zone|sag|paint/i.test(c.value || '') ? 'pack' : /switch/i.test(c.value || '') ? 'switch' : 'man'; ts.defense2 = v; ts.until.defense = m.time + 45; c.until = 0; return `${team.def.short} defense: ${GK.TACTICS.defense[v].label}`; }
      case 'double': return target && team && target.team !== team ? `${team.def.short} will double ${T}` : null;
      case 'guard': if (!target || !who.length || target.team === who[0].team) return null; { const p = who[0], prev = m.players.find((q) => q.team === p.team && q !== p && q.man === target); if (prev) prev.man = p.man; p.man = target; } c.until = 0; return `${nm(who[0])} takes ${T}`;
      case 'crash': return who.length ? `${names} crash the boards` : null;
      case 'hype': who.forEach((p) => { p.addAdren(18); p.breath2(4); p.d.mood = GK.clamp((p.d.mood || 0) + 0.2, -1, 1); p.say(GK.pick(['LET\'S GO!', 'Yeah!!', 'Hah! Bring it!', '*fired up*']), 1.4); }); return who.length ? `${names} fired up` : null;
      case 'tilt': who.forEach((p) => { p.d.mood = GK.clamp((p.d.mood || 0) - 0.25, -1, 1); p.addAdren(-10); }); return who.length ? `${names} rattled` : null;
      case 'hard_foul': return who.length && target && target.team !== who[0].team ? `${names} looking to put ${T} on the floor` : null;
      case 'sit': who.forEach((p) => { const sub = p.team.bench.find((b) => !b.fouledOut && !b.injT && b.stamina > 50 && !b.user); if (sub) m.substitute(p, sub, 'asked out'); }); c.until = 0; return who.length ? `${names} asks out` : null;
      case 'fight': if (!who.length || !target) return null; c.until = 0; K.scuffle(who[0], target); return `${nm(who[0])} goes after ${T}!`;
      case 'deny': if (!who.length || !target || target.team === who[0].team) return null; { const p = who[0], prev = m.players.find((q) => q.team === p.team && q !== p && q.man === target); if (prev) prev.man = p.man; p.man = target; } return `${names} face-guards ${T}`;
      case 'post': return who.length ? `${names} posts up` : null;
      case 'screen': { if (!who.length || !target || target.team !== who[0].team) return null; const ts2 = GK.ai.teamState(who[0].team); ts2.screen = { by: who[0], for: target, until: m.time + 6, set: false }; c.until = 0; return `${nm(who[0])} comes to screen for ${T}`; }
      case 'sp': { const ok = who.filter((p) => GK.sp && GK.sp.of(p)); if (!ok.length) return null; c.who = ok.map((p) => p.id); return `${ok.map(nm).join(' & ')}: SP ready (${ok.map((p) => GK.SP[GK.sp.of(p)].name).join(', ')})`; }
      case 'timeout': { const tm = who[0] ? who[0].team : null; if (!tm || tm.timeouts <= 0) return null; c.until = 0; m.ref.requestTimeout(tm.i); return `${tm.def.short} call a timeout`; }
      case 'sub_in': { if (!target || !who.length || target.fouledOut || target.injT || target.user) return null; const out = who[0]; if (out.team !== target.team || !out.team.bench.includes(target)) return null; c.until = 0; m.substitute(out, target, 'talked it over'); return `${nm(target)} checks in for ${nm(out)}`; }
      case 'hack': return who.length && target && target.team !== who[0].team ? `${names} will foul ${T} on purpose` : null;
      case 'calm': who.forEach((p) => { p.d.mood = GK.clamp((p.d.mood || 0) + 0.15, -1, 1); for (const x of list()) if ((x.code === 'tilt' || x.code === 'hard_foul' || x.code === 'fight') && x.who.includes(p.id)) x.until = 0; }); return who.length ? `${names} calms down` : null;
      case 'help': return who.length && target ? `${names} will help on ${T}` : null;
      case 'trash': if (!who.length || !target) return null; c.until = 0; { const t = target; if (!t.user) { if (t.brain.composure > 0.6 || Math.random() < 0.4) { t.addAdren(10); t.say(GK.pick(['Heh. Say it again after this.', 'Watch me.', '…noted.']), 1.6); } else { t.d.mood = GK.clamp((t.d.mood || 0) - 0.2, -1, 1); list().push({ code: 'tilt', who: [t.id], target: null, team: t.team.i, until: m.time + 25 }); } } } return `${names} trash-talks ${T}`;
    }
    return null;
  };

  // ---------------------------------------------------------------- per-frame: hard fouls waiting to happen
  K.tick = function (m, dt) {
    if (!m.codes || m.phase !== 'live') return;
    for (const c of m.codes) {
      if (c.code === 'sp' && live(c) && GK.sp) { for (const id of c.who) { const p = byId(id); if (p && !p.user && !p.benched && GK.sp.use(p, true)) c.who = c.who.filter((x) => x !== id); } if (!c.who.length) c.until = 0; continue; }
      if (c.code === 'hack' && live(c)) {
        const t = byId(c.target); if (!t || t.benched) continue;
        for (const id of c.who) { const p = byId(id); if (!p || p.benched || p.state === 'down') continue; if (GK.dist(p, t) < 1.2 && t.hasBall) { c.until = 0; m.ref.foul(p, t, 'intentional foul'); p.say(GK.pick(['Sorry.', 'Go shoot your free throws.', '…']), 1.2); break; } }
        continue;
      }
      if (c.code !== 'hard_foul' || !live(c)) continue;
      const t = byId(c.target); if (!t || t.benched) continue;
      for (const id of c.who) {
        const p = byId(id); if (!p || p.benched || p.state === 'down') continue;
        if (GK.dist(p, t) < 1.05 && (t.hasBall || t.state === 'shoot' || t.state === 'layup' || Math.random() < 0.3)) {
          c.until = 0; t.knockDown(1.2); GK.emit('kick', 1.2); GK.emit('crowd', 'ooh');
          m.ref.foul(p, t, 'hard foul'); p.say(GK.pick(['Oops.', 'My bad~', 'Stay down.', '…']), 1.4);
          if (t.brain && t.brain.temper > 0.75 && Math.random() < 0.5) setTimeout(() => { if (GK.match === m && m.phase !== 'over') K.scuffle(t, p); }, 900);
          return;
        }
      }
    }
  };

  // ---------------------------------------------------------------- a scuffle on the court (two players, no chat)
  // Play stops, they shove, teammates pull them apart. Both get a technical; the one who started it may be thrown out.
  K.scuffle = function (a, b) {
    const m = M(); if (!m || m.phase === 'over' || a === b) return;
    if (a.user || b.user) { K.userFight(a.user ? b : a, a.user ? 'player' : 'npc'); return; }
    GK.sideline && GK.sideline.fight(m, (a.x + b.x) / 2, (a.y + b.y) / 2);
    GK.emit('banner', { text: 'SCUFFLE!', sub: `${nm(a)} and ${nm(b)}`, kind: 'ref' }); GK.emit('crowd', 'ooh'); GK.emit('kick', 1.4); GK.cine('steal', a);
    a.say(GK.pick(['You want some?!', 'Say that again!', 'COME ON!']), 2); b.say(GK.pick(['Get off me!', 'Back off!', 'Hah?!']), 2);
    b.stagger(0.8, 0.4); a.stagger(0.5, 0.1);
    m.ref.log(`Scuffle: ${nm(a)} goes after ${nm(b)}`);
    m.events.push({ kind: 'fight', a, b, t: m.clock });
    K.ejectCheck(a, b, 0.5);
  };
  // the referee: technicals for both, the instigator maybe thrown out (FIBA: fighting = disqualifying foul)
  K.ejectCheck = function (starter, other, pEject) {
    const m = M(); if (!m) return;
    const r = m.ref; starter.st.pf++; other.st.pf++;
    r.whistle('TECHNICAL FOULS', `${nm(starter)} & ${nm(other)} — unsportsmanlike`);
    const out = Math.random() < pEject * (GK.settings.refStrict || 1);
    if (out) {
      r.log(`${nm(starter)} is DISQUALIFIED for fighting`);
      GK.emit('banner', { text: 'EJECTED', sub: `${nm(starter)} — disqualifying foul`, kind: 'ref' });
      starter.fouledOut = true;
      if (starter.user) setTimeout(() => { if (GK.match === m && !starter.benched) m.benchUser('ejected'); }, 600);
      else { const sub = starter.team.bench.find((b) => !b.fouledOut && !b.injT && !b.user); if (sub) m.substitute(starter, sub, 'ejected'); }
    } else r.log(`Technical fouls on ${nm(starter)} and ${nm(other)}`);
    r.dead(1.6, { type: 'inbound', team: other.team, spot: { x: GK.COURT.L / 2, y: -0.6 } });
  };
  // you're in it: the chat turns into a fight (Mirehollow's turn-based system), then the ref deals with it
  K.userFight = function (foe, starter) {
    const m = M(); if (!m || !foe) return;
    GK.sideline && GK.sideline.fight(m, (foe.x + m.user.x) / 2, (foe.y + m.user.y) / 2);
    const c = GK.chat.c;
    const run = (cc) => {
      GK.fight.begin(cc, [{ id: foe.id, name: nm(foe), power: GK.clamp(Math.round(1 + foe.str * 1.6 + foe.brain.aggression * 1.6), 1, 5) }], {
        starter, onEnd: (how) => {
          m.ref.log(how === 'win' ? `You beat ${nm(foe)} in a fight` : how === 'lose' ? `${nm(foe)} beat you in a fight` : `The fight with ${nm(foe)} is broken up`);
          if (how === 'lose' || how === 'win') { const loser = how === 'win' ? foe : m.user; loser.knockDown(2); loser.b2 = Math.max(5, loser.b2 - 15); }
          setTimeout(() => { GK.chat.close(); if (GK.match === m) K.ejectCheck(starter === 'player' ? m.user : foe, starter === 'player' ? foe : m.user, 0.6); }, 1400);
        },
      });
    };
    if (c && GK.chat.active) run(c);
    else { K.courtTalk({ focus: foe, opener: starter === 'npc' ? `${nm(foe)} grabs your jersey and swings!` : null, onReady: run }); }
  };

  // ---------------------------------------------------------------- Ⓐ COURT TALK
  const AUD = ['everyone', 'team', 'them'];
  K.courtTalk = function (opts = {}) {
    const m = M(); if (!m || m.phase === 'over' || GK.chat.active) return;
    const u = m.user, only = opts.only, mates = u.team.onCourt.filter((p) => !p.user && !p.benched && (!only || only.includes(p))), them = m.teams[1 - u.team.i].onCourt.filter((p) => !p.benched && (!only || only.includes(p)));
    const all = mates.concat(them); if (!all.length) return;
    GK.paused = true;
    let aud = 0;
    const SUG = ['Give me the ball.', 'CMON DEFENSE!', 'Move the ball!', 'Slow down, use the clock.', 'Push it!', 'Box out!', 'Double their best guy.', 'Is that all you got?'];
    const member = (p) => Object.assign(GK.qte.member(p), p.team !== u.team ? { sub: `${p.team.def.short} · ${p.d.pos}`, col: '#5a8ad8' } : {});
    const c = GK.chat.open({
      members: all.map(member), title: 'ON THE COURT', freeze: false, listen: true,
      logTitle: `Court talk · ${m.teams[0].score}-${m.teams[1].score}, ${GK.fmtClock(m.clock)}`,
      placeholder: 'Talk… (tap a portrait to talk to one · *actions* in asterisks)',
      opener: opts.opener ? (Array.isArray(opts.opener) ? opts.opener : [{ who: 'narrator', say: opts.opener }]) : null,
      quick: [{ label: 'Back to the game ▶', cls: 'go', fn: (cc) => cc.close() }, { label: '🎯 To: everyone', cls: 'aud', fn: (cc, btn) => { aud = (aud + 1) % 3; if (btn) btn.textContent = '🎯 To: ' + AUD[aud]; } }].concat(SUG.map((t) => ({ label: t, fn: (cc) => cc.send(t) }))),
      onClose: () => { GK.paused = false; GK.fight.hide(); },
      onSend: async (text, to, ctl) => K.reply(text, to, ctl, { mates, them, aud: AUD[aud] }),
    });
    if (opts.focus) setTimeout(() => GK.chat.setTarget && GK.chat.setTarget(opts.focus.id), 30);
    if (opts.onReady) setTimeout(() => opts.onReady(GK.chat.c), 60);
    return c;
  };
  // one turn of court talk: violence → fight; AI lines + codes; offline patterns otherwise
  K.reply = async function (text, to, ctl, { mates, them, aud }) {
    const m = M(), u = m.user, F = GK.fight, c = ctl.c, all = mates.concat(them);
    const words = (t) => ' ' + t.toLowerCase().replace(/[^a-z0-9ōūāēī ]+/g, ' ') + ' ';
    const hit = (t, p) => p.name.replace(/ #\d+$/, '').toLowerCase().split(' ').some((w) => w.length > 1 && words(t).includes(' ' + w + ' '));
    const named = (t) => all.find((p) => hit(t, p)) || m.teams.flatMap((tm) => tm.bench || []).find((p) => !p.user && hit(t, p)); // (someone on the bench can be dragged into it too)
    const target = (to && all.find((p) => p.id === to)) || (text && named(F.actsOf(text) || text)) || null;
    let combat = null;
    if (text && F.isAttack(text) && !F.inFight(c)) {
      const foe = target || (aud === 'team' ? GK.pick(mates) : null) || them.sort((a, b) => GK.dist(a, u) - GK.dist(b, u))[0];
      if (foe) { K.userFight(foe, 'player'); }
    }
    if (F.inFight(c)) combat = F.playerMove(c, text, to);
    const audTxt = to ? '' : aud === 'team' ? ' (to his own team)' : aud === 'them' ? ' (to the other team)' : ' (to everyone on the floor)';
    if (GK.llm.on('aiTalk')) {
      const pn = GK.llm.playerName();
      const r = await GK.llm.group({
        members: all.map((p) => { const fe = GK.relOf ? all.filter((o) => o !== p).map((o) => { const r = GK.relOf(p.id.replace(/_2$/, ''), o.id.replace(/_2$/, '')); return r && r.l !== 'teammate' ? `${o.name.replace(/ #\d+$/, '')}: ${r.l} (${r.v})` : null; }).filter(Boolean).join(', ') : ''; return { id: p.id, name: p.name.replace(/ #\d+$/, ''), persona: `${p.team === u.team ? 'TEAMMATE of the player' : 'OPPONENT (' + p.team.def.name + ')'}; ${GK.qte.persona(p)}${p.team === u.team ? `; trust in ${pn}: ${(p.d.trust + (p.trustDelta || 0)).toFixed(2)}` : ''}; temper ${p.brain.temper.toFixed(1)}${fe ? '; feelings about people here: ' + fe : ''}` }; }),
        setting: `The game is frozen for a moment; ${pn} (the player) talks on the court${audTxt}. Teammates and opponents can both hear and may answer, ignore him, or talk among themselves. Opponents may trash talk back, get fired up, or decide to target him.${combat ? '\nCOMBAT (this turn): ' + combat : F.inFight(c) ? '\nA FIGHT is going on right now on the court.' : ''}`,
        context: GK.llm.matchContext(m), history: c.lines.map((l) => ({ who: l.who === 'player' ? pn : (all.find((p) => p.id === l.who) || {}).name || l.who, text: l.text })), text, to,
        maxWords: 24, extra: K.prompt() + ' Violence is real: if the player hits someone, they react for real (fight back, shove, get pulled apart).', keys: K.KEYS, maxTokens: 600,
      });
      if (r) {
        const d = r.data || {};
        const applied = K.apply(d.do, { by: 'talk' });
        for (const id in d.trust || {}) { const p = all.find((q) => q.id === id); if (p && p.team === u.team) p.trustDelta = GK.clamp((p.trustDelta || 0) + GK.clamp(Number(d.trust[id]) || 0, -0.2, 0.2), -0.5, 0.5); }
        const lines = r.lines.slice();
        applied.forEach((t) => lines.push({ who: 'narrator', say: '✔ ' + t }));
        return { lines, after: () => { if (F.inFight(c)) F.afterTurn(c); } };
      }
    }
    // offline: the old keyword patterns for your team, and a few canned reactions from the other side
    if (F.inFight(c)) return { lines: [{ who: (F.alive(c)[0] || {}).id || them[0].id, say: GK.pick(['Gah—!', 'You\'ll pay for that!', '*shoves back*', 'Is that all?']) }], after: () => F.afterTurn(c) };
    if (!text) return { lines: Math.random() < 0.5 ? [{ who: GK.pick(all).id, say: GK.pick(['…', 'Focus.', 'Let\'s go.', '*catches breath*']) }] : [] };
    const lines = [];
    if (aud !== 'them' && !(to && them.some((p) => p.id === to))) {
      const r0 = GK.ai.teamTalk(text);
      let ls = r0.lines.filter((l) => !to || l.p.id === to); ls = ls.filter((l, i) => i === 0 || Math.random() < 0.45);
      ls.forEach((l) => lines.push({ who: l.p.id, say: l.line }));
      if (r0.applied) lines.push({ who: 'narrator', say: '✔ The team goes with it: ' + r0.applied }); else if (r0.ignored) lines.push({ who: 'narrator', say: '✖ Most of them ignore you.' });
    }
    if (aud !== 'team' && (to ? them.some((p) => p.id === to) : Math.random() < 0.6)) {
      const o = (to && them.find((p) => p.id === to)) || GK.pick(them);
      const rude = /trash|weak|suck|bad|slow|soft|scrub|can't|easy|that all|loser|bum/i.test(text);
      lines.push({ who: o.id, say: rude ? GK.pick(['Talk is cheap.', 'Hah. We\'ll see.', 'Keep talking.', '…you\'re next.']) : GK.pick(['…', 'Huh?', 'Whatever.', 'Play the game.']) });
      if (rude && o.brain.temper > 0.6 && Math.random() < 0.5) { const t = K.apply([{ code: Math.random() < 0.5 ? 'double' : 'hard_foul', who: o.id, target: 'player' }]); t.forEach((x) => lines.push({ who: 'narrator', say: '✔ ' + x })); }
    }
    return { lines };
  };
})(window.GK);
