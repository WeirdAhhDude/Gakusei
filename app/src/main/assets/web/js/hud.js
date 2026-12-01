// Gakusei — HUD & screens: scoreboard, minimap, bars, context buttons, pass chips, speech bubbles,
// banners, the call menu (📣), team talk (Ⓐ), the timeout huddle (review, subs, tactics), the free-throw
// meter, pause, setup and the final box score with what your teammates think of you.
'use strict';
(function (GK) {
  const H = (GK.hud = {});
  const $ = (s) => document.querySelector(s);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = GK.esc, C = GK.COURT;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));

  H.init = function () {
    $('#btnCall').onclick = () => H.toggleCalls();
    { const b = $('#btnTalk'); let held = null, fired = false; // tap: the closest player · hold: everyone on the floor
      b.onpointerdown = (e) => { e.preventDefault(); fired = false; clearTimeout(held); held = setTimeout(() => { fired = true; GK.codes.courtTalk(); }, 550); };
      b.onpointerup = (e) => { e.preventDefault(); clearTimeout(held); if (!fired) H.talk(); };
      b.onpointerleave = () => clearTimeout(held); b.title = 'Talk (hold: everyone)'; }
    $('#btnBench').onclick = () => H.coach(); $('#btnBench').style.display = 'none'; // the bench is a place now: walk there (Ⓐ)
    $('#btnZone').onclick = () => { GK.zoneForce(); };
    $('#btnSP').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const u = GK.match && GK.match.user; if (u) GK.sp.use(u); });
    $('#btnSP2').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const u = GK.match && GK.match.user; if (u) GK.sp.use2(u); });
    $('#btnPause').onclick = () => H.pause();
    $('#btnTO').onclick = () => { const m = GK.match; if (m && m.ref.requestTimeout(0)) H.toast(m.phase === 'timeout' ? 'Timeout!' : 'Timeout called'); };
    GK.on('banner', H.banner);
    GK.on('toast', H.toast);
    GK.on('coach', (t) => H.toast('📋 Coach: “' + t + '”', 4));
    GK.on('say', () => {});
    GK.on('timeout', (t) => H.timeout(t));
    GK.on('final', (m) => { GK.sideline && GK.sideline.final(m); setTimeout(() => H.final(m), m.side && !m.autoplay ? 5600 : 1500); });
    GK.on('score', ({ s, value, f }) => { const m = GK.match; const paint = f && (f.shotKind === 'layup' || f.shotKind === 'dunk' || C.distHoop(s.x, s.y, s.attackSide) < 3); m.paint = m.paint || [0, 0]; m.threes = m.threes || [0, 0]; if (paint) m.paint[s.team.i] += value; if (value === 3) m.threes[s.team.i]++; });
    buildCalls();
  };

  // ================================================================ per-frame HUD
  H.frame = function (m, dt) {
    if (!m) return;
    const u = m.user, T = m.teams;
    // scoreboard
    $('#sbHome').textContent = T[0].score; $('#sbAway').textContent = T[1].score;
    $('#sbClock').textContent = (m.period > 1 ? 'OT ' : '') + GK.fmtClock(m.clock);
    const sc = Math.ceil(Math.max(0, m.shotClock));
    $('#sbShot').textContent = m.poss >= 0 && m.phase !== 'tip' ? sc : '–';
    $('#sbShot').classList.toggle('low', sc <= 5 && m.phase === 'live');
    $('#sbPoss').className = 'poss ' + (m.poss === 0 ? 'l' : m.poss === 1 ? 'r' : '');
    $('#sbFoulsH').textContent = '●'.repeat(Math.min(5, T[0].fouls)) + '○'.repeat(Math.max(0, 5 - T[0].fouls));
    $('#sbFoulsA').textContent = '●'.repeat(Math.min(5, T[1].fouls)) + '○'.repeat(Math.max(0, 5 - T[1].fouls));
    $('#btnTO').textContent = 'TIMEOUT ×' + T[0].timeouts; $('#btnTO').disabled = T[0].timeouts <= 0 || m.phase === 'over';
    // bars
    if (u) {
      $('#b1Fill').style.width = u.b1 + '%';
      $('#b1Fill').style.background = u.b1 > 45 ? '#7ae8ff' : u.b1 > 18 ? '#e8c84a' : '#e8604a';
      $('#b2Fill').style.width = Math.min(100, u.b2) + '%';
      $('#b2Fill').style.background = u.b2 > 50 ? '#5ad07a' : u.b2 > 25 ? '#e8c84a' : '#e8604a';
      $('#b2Over').style.width = Math.max(0, u.b2 - 100) * 2 + '%';
      $('#adrFill').style.width = u.adren + '%';
      $('#adrBar').classList.toggle('zone', u.zoneT > 0);
      $('#adrBar').classList.toggle('max', !!u.adrenLock && !(u.zoneT > 0));
      // once it's maxed, show how close you are to your trigger(s)
      const sty = u.d.triggers || [], T = u.trig, prog = { ace: () => `ACE ${u.team.score ? Math.round(u.st.pts / u.team.score * 100) : 0}%`, defender: () => `DEF ${Math.min(3, T.defender)}/3`, playmaker: () => `PLAY ${Math.min(3, T.playmaker)}/3`, emperor: () => `EMP ${T.emperor && T.emperor.poss === m.possId ? T.emperor.drops.size : 0}/2` };
      $('#adrLabel').textContent = u.zoneT > 0 ? (u.zoneK < 1 ? 'ZONE (fading)' : 'ZONE') : u.adrenLock ? 'MAX · ' + (sty.map((k) => prog[k] && prog[k]()).join(' · ') || 'no style') : 'ADRENALINE';
      $('#b2Label').textContent = u.cramp ? '2ND — CRAMP' : u.injT > 0 ? '2ND — HURT' : '2ND BREATH';
    }
    // buttons
    const role = GK.input.role();
    setBtn('#btnMain', role.main, u && u.benched); setBtn('#btnSec', role.sec, u && (u.benched || (u.hasBall && !u.dribbling))); setBtn('#btnGuard', role.guard, u && u.benched);
    $('#btnRush').classList.toggle('off', !u || u.b1 < 6 || u.benched || !!u.gasp);
    // cooldowns: the button goes dark and a white number counts down
    if (u) {
      cdSet('#btnRush', u.rushCd);
      // the SP button: only if you have one; it glows while active; in the Zone it turns gold
      const spk = GK.sp.of(u), spb = $('#btnSP');
      spb.style.display = spk ? '' : 'none';
      if (spk) { const s = GK.SP[spk]; spb.style.setProperty('--c', s.col); const sm = spb.querySelector('small'); if (sm.dataset.k !== spk) { sm.dataset.k = spk; sm.textContent = s.name.split(' ')[0]; } spb.classList.toggle('on', GK.sp.has(u, spk) || u.spArm === spk); spb.classList.toggle('zone', u.zoneT > 0); spb.classList.toggle('alt', !!(u.spAlt && u.spOn === 'mirror')); cdSet('#btnSP', u.spAlt && u.spOn === 'mirror' && !u.spAltUsed ? 0 : u.spCd || 0); }
      { const k2 = GK.sp.of2 && GK.sp.of2(u), b2 = $('#btnSP2'); b2.style.display = k2 ? '' : 'none';
        if (k2) { const s = GK.SP[k2], alt = u.sp2Alt === k2 && !u.sp2AltUsed && u.sp2AltT > 0; b2.style.setProperty('--c', s.col); const sm = b2.querySelector('small'); if (sm.dataset.k !== k2) { sm.dataset.k = k2; sm.textContent = s.name.split(/[ &']/)[0]; } b2.classList.toggle('on', u.sp2On === k2); b2.classList.toggle('zone', u.zoneT > 0); b2.classList.toggle('alt', alt); cdSet('#btnSP2', alt ? 0 : u.sp2Cd || 0); } }
      const dribCd = role.sec === 'DRIBBLE' ? Math.max(0, u.invCdFor() - (m.time - u.invAt)) : 0;
      cdSet('#btnSec', role.sec === 'STEAL' ? u.stealCd : dribCd, role.sec === 'DRIBBLE');
      GK.input.markers();
    }
    $('#btnMain').classList.toggle('hot', !!(u && u.state === 'gather'));
    const passing = GK.input.mainRole === 'pass' && GK.input.passHold && u && u.hasBall;
    $('#btnMain').classList.toggle('pass', !!passing);
    if (passing && GK.input.target) $('#btnMain').style.setProperty('--tc', GK.input.target.d.dot || '#fff');
    // teammate chips (tap = pick your pass target)
    renderChips(m);
    // bubbles & floats
    renderBubbles(m);
    // bench / spectating
    $('#benchNote').classList.toggle('on', !!(u && u.benched));
    if (u && u.benched) $('#benchNote').textContent = `🪑 On the bench — back in ~${Math.max(0, Math.ceil(m.userBenchT))}s (at a dead ball)`;
    // 3-second warning
    const clearIt = !!(u && m.half && !m.cleared && m.poss === 0 && m.phase === 'live' && u.hasBall);
    $('#warn3').classList.toggle('on', !!(u && ((u.keyT > 1.8 && u.onOffense) || clearIt)));
    $('#warn3').textContent = clearIt ? 'CLEAR IT — take it behind the arc ↑' : '3 SECONDS — get out of the lane!';
  };
  function cdSet(sel, t, soft) {
    const b = $(sel); let i = b.querySelector('.cd'); if (!i) { i = document.createElement('i'); i.className = 'cd'; b.appendChild(i); }
    const on = t > 0.05; b.classList.toggle('oncd', on); b.classList.toggle('soft', on && !!soft);
    const txt = on ? (t < 9.95 ? t.toFixed(1) : String(Math.ceil(t))) : ''; if (i.textContent !== txt) i.textContent = txt;
  }
  function setBtn(sel, label, off) { const b = $(sel); if (b.dataset.l !== label) { b.dataset.l = label; b.querySelector('b').textContent = label; } b.classList.toggle('off', !!off); }
  function renderChips(m) {
    const u = m.user, row = $('#passRow'), mates = u.team.onCourt.filter((p) => !p.user);
    const key = mates.map((p) => p.id).join();
    if (row.dataset.k !== key) {
      row.dataset.k = key; row.innerHTML = '';
      mates.forEach((p) => {
        const c = h(`<button class="chip" data-id="${p.id}" style="--dot:${p.d.dot || '#fff'}"><em></em><b>${p.d.num}</b><span>${esc(nm(p).split(' ').pop())}</span><i></i></button>`);
        c.addEventListener('pointerdown', (e) => { e.preventDefault(); GK.input.tapMate(p); });
        row.appendChild(c);
      });
    }
    const t = GK.input.target, feint = u.hasBall && u.state === 'gather' && u.held;
    row.classList.toggle('live', u.hasBall);
    row.classList.toggle('feint', feint);
    row.querySelectorAll('.chip').forEach((c) => {
      const p = mates.find((q) => q.id === c.dataset.id); if (!p) return;
      const open = GK.ai.openness(p); c.classList.toggle('open', open > 2.4 && m.phase === 'live' && p.onOffense);
      c.classList.toggle('sel', t === p);
      c.querySelector('i').style.width = Math.min(100, p.b2) + '%';
    });
  }
  const bubbleEls = new Map();
  function renderBubbles(m) {
    const layer = $('#bubbles'); const seen = new Set();
    for (const p of m.players) {
      if (!p.bubble || p.benched) continue;
      let el = bubbleEls.get(p.id);
      if (!el) { el = h('<div class="bub"></div>'); layer.appendChild(el); bubbleEls.set(p.id, el); }
      if (el.dataset.t !== p.bubble.text) { el.dataset.t = p.bubble.text; el.textContent = p.bubble.text; el.className = 'bub ' + (p.team.i === 0 ? 'home' : 'away') + (p.user ? ' me' : ''); }
      const s = GK.render.toScreen(m, p.x, p.y, p.z + p.height + 0.35);
      el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -100%)`;
      el.style.opacity = Math.min(1, p.bubble.t * 3);
      seen.add(p.id);
    }
    for (const [id, el] of bubbleEls) if (!seen.has(id)) { el.remove(); bubbleEls.delete(id); }
    // floating +points
    const fl = $('#floats'); fl.innerHTML = '';
    for (const f of m.floats) { const s = GK.render.toScreen(m, f.x, f.y, (f.z || 2.4) + f.t * 1.2); const e = h(`<div class="float${f.small ? ' sm' : ''}">${esc(f.text)}</div>`); e.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%,-50%)`; e.style.opacity = 1 - f.t / 1.2; e.style.color = f.col; fl.appendChild(e); }
  }
  // ================================================================ messages
  let bannerT = null;
  H.banner = function ({ text, sub, kind }) {
    const b = $('#banner'); b.className = 'on ' + (kind || '');
    b.innerHTML = `<b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    clearTimeout(bannerT); bannerT = setTimeout(() => (b.className = ''), kind === 'zone' ? 2200 : 1500);
  };
  H.toast = function (text, secs = 2.6) {
    const t = h(`<div class="toast">${esc(text)}</div>`); $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), secs * 1000); setTimeout(() => t.remove(), secs * 1000 + 400);
  };

  // ================================================================ 📣 calls
  const CALLS = [['ball', 'Ball!'], ['screen', 'Screen me!'], ['iso', 'Iso — clear out'], ['shoot', 'Shoot it!'], ['drive', 'Attack!'], ['defense', 'D up!'], ['switch', 'Switch!'], ['help', 'Help!'], ['slow', 'Slow down'], ['push', 'Push it!']];
  function buildCalls() {
    const box = $('#callMenu'); box.innerHTML = '';
    CALLS.forEach(([k, label]) => { const b = h(`<button class="callb">${label}</button>`); b.onclick = () => { GK.ai.call(k); H.toggleCalls(false); }; box.appendChild(b); });
  }
  H.toggleCalls = function (on) { const box = $('#callMenu'); box.classList.toggle('on', on == null ? !box.classList.contains('on') : on); };

  // ================================================================ modals
  H.modal = function (html, cls) { const md = $('#modal'); md.innerHTML = ''; const card = h(`<div class="card ${cls || ''}">${html}</div>`); md.appendChild(card); md.classList.add('on'); return card; };
  H.close = function () { $('#modal').classList.remove('on'); $('#modal').innerHTML = ''; };
  H.back = function () { if ($('#modal').classList.contains('on')) { const r = $('#modal [data-back]'); if (r) r.click(); return true; } H.pause(); return true; };
  GK.ui = { back: H.back, toast: H.toast };

  // ---- Ⓐ team talk: the game freezes and it's a group chat (Mirehollow-style): your teammates' portraits, whoever has
  // something to say says it (nobody is forced to answer), and they decide whether to listen
  // Ⓐ (red): talk to whoever's closest — anyone standing near you two is in the conversation too
  H.talk = function () {
    const m = GK.match; if (!m || !m.user) return GK.codes.courtTalk();
    if (GK.sideline && GK.sideline.nearBench(m)) return H.coach(); // at the bench: the coach and your bench mates
    const u = m.user, all = m.players.filter((p) => !p.user && !p.benched).sort((a, b) => GK.dist(a, u) - GK.dist(b, u));
    const rp = m.mlife && m.mlife.replyTo && m.mlife.replyTo.until > m.time && !m.mlife.replyTo.p.benched ? m.mlife.replyTo.p : null; // answering someone who just talked to you
    const t = rp || all[0]; if (!t) return;
    const near = all.filter((p) => p === t || GK.dist(p, u) < 4.2 || GK.dist(p, t) < 2.4).slice(0, 5);
    return GK.codes.courtTalk({ only: near, focus: t });
  };
  H.teamTalkOld = function () {
    const m = GK.match; if (!m || m.phase === 'over' || GK.chat.active) return;
    const team = m.user.team.onCourt.filter((p) => !p.user && !p.benched); if (!team.length) return;
    GK.paused = true;
    const SUG = ['CMON DEFENSE!', 'Move the ball!', 'Give me the ball.', 'Slow down, use the clock.', 'Push it!', 'Box out!', 'Good job, keep going!'];
    GK.chat.open({
      members: team.map((p) => GK.qte.member(p)), title: 'TEAM TALK', freeze: false, listen: true,
      logTitle: `Team talk · ${m.teams[0].score}-${m.teams[1].score}, ${GK.fmtClock(m.clock)}`,
      placeholder: 'Talk to the team… (tap a portrait to talk to one)',
      quick: [{ label: 'Back to the game ▶', cls: 'go', fn: (c) => c.close() }].concat(SUG.map((t) => ({ label: t, fn: (c) => c.send(t) }))),
      onClose: () => { GK.paused = false; },
      onSend: async (text, to, ctl) => {
        let r = await GK.ai.teamTalkAI(text, to, ctl.c.lines).catch(() => null);
        if (!r) { // offline: the keyword patterns — and only some of them bother to answer
          if (!text) return { lines: Math.random() < 0.5 ? [{ who: GK.pick(team).id, say: GK.pick(['…', 'Focus.', 'Let\'s go.', '*catches breath*']) }] : [] };
          r = GK.ai.teamTalk(text);
          let ls = r.lines.filter((l) => !to || l.p.id === to); ls = ls.filter((l, i) => i === 0 || Math.random() < 0.45);
          r.lines = ls;
        }
        const lines = r.lines.map((l) => ({ who: l.p.id, say: l.line }));
        if (r.applied) lines.push({ who: 'narrator', say: '✔ The team goes with it: ' + r.applied }); else if (r.ignored) lines.push({ who: 'narrator', say: '✖ Most of them ignore you.' });
        return { lines };
      },
    });
  };

  // ---- the timeout huddle: game review, substitutions, tactics
  H.review = function (m, team) {
    const out = [], ev = m.events, u = m.user, opp = m.teams[1 - team.i];
    const coach = (t) => out.push({ who: 'Coach Hayami', t });
    const voice = (p, kind) => {
      const L = { hothead: { open: 'WHY DIDN\'T YOU PASS?! I was WIDE open!', tired: 'I\'m fine. I\'m FINE.' }, quiet: { open: '…I was open, you know.', tired: '*breathing hard*' }, captain: { open: 'Look for the open man. We had him.', tired: 'I can go. Don\'t worry about me.' }, giant: { open: 'I was open under the basket… sorry, I should\'ve called louder.', tired: 'My legs are heavy…' }, rookie: { open: 'I-I was open! Sorry!', tired: 'I can still run! …mostly.' }, cold: { open: 'Whatever. Shoot it all yourself then.', tired: 'Tired. Sub me.' }, bot: { open: 'I was open.', tired: 'Tired.' } }[p.d.lines || 'bot'];
      return L[kind];
    };
    if (team.i === 0) {
      const ign = ev.filter((e) => e.kind === 'ignoredOpen');
      const who = [...new Set(ign.map((e) => e.who))].slice(0, 2);
      who.forEach((p) => out.push({ who: nm(p), t: voice(p, 'open') }));
      const to = ev.filter((e) => e.kind === 'turnover').length;
      if (to >= 2) { const cap = team.roster.find((p) => p.d.captain && !p.benched) || team.onCourt[0]; out.push({ who: nm(cap), t: `Take care of the ball. That's ${to} turnovers.` }); }
      if (u.st.pf >= 3) coach(`You're on ${u.st.pf} fouls. Stay down on defense.`);
      if ((m.userIdleT || 0) > 12 || ev.some((e) => e.kind === 'benched' && e.why === 'lazy')) coach('You\'re walking out there. Move your feet or sit.');
      if (u.st.ast >= 2) out.push({ who: nm(GK.pick(team.onCourt.filter((p) => !p.user)) || u), t: 'Keep finding us like that.' });
      if (u.st.pts >= 8) out.push({ who: nm(team.roster.find((p) => p.d.captain) || u), t: 'You\'re hot. Keep shooting.' });
    }
    m.paint = m.paint || [0, 0]; m.threes = m.threes || [0, 0];
    if (m.paint[opp.i] >= 6 && m.paint[opp.i] >= opp.score * 0.55) coach('They\'re living in the paint. Pack it in.');
    if (m.threes[opp.i] >= 2) coach('Close out on their shooters!');
    if (opp.run >= 6) coach(`${opp.run} straight points. Wake up.`);
    team.onCourt.forEach((p) => { if (p.cramp) out.push({ who: nm(p), t: 'I think I got a cramp…' }); else if (p.stamina < 30 && !p.user) out.push({ who: nm(p), t: voice(p, 'tired') }); });
    const diff = team.score - opp.score;
    coach(diff < -6 ? `We're down ${-diff}. One stop at a time.` : diff < 0 ? 'Still close. Execute.' : diff > 6 ? 'Good. Don\'t relax.' : 'Tight game. Every possession counts.');
    return out;
  };
  H.timeout = function (team) {
    const m = GK.match; GK.emit('sfx', 'whistle');
    if (team.i !== 0) { // their huddle: they sub and adjust; you just wait
      GK.ai.autoSubs(m);
      const ts = GK.ai.teamState(team); if (m.paint && m.paint[0] > m.threes[0] * 3) ts.defense = 'pack';
      const card = H.modal(`<h2>${esc(team.def.name)} timeout</h2><p class="muted">They huddle up. Catch your breath.</p><div class="row end"><button class="btn" data-back id="toGo">Continue ▶</button></div>`);
      card.querySelector('#toGo').onclick = () => { H.close(); m.ref.resumeFromTimeout(); };
      return;
    }
    const lines = H.review(m, team);
    const ts = GK.ai.teamState(team);
    const off = Object.entries(GK.TACTICS.offense), def = Object.entries(GK.TACTICS.defense);
    const card = H.modal(`<h2>タイム — Timeout</h2>
      <div class="sbmini">${team.def.short} ${team.score} – ${m.teams[1].score} ${m.teams[1].def.short} · ${GK.fmtClock(m.clock)}</div>
      <div class="chat">${lines.map((l) => `<div class="ln"><b>${esc(l.who)}</b> ${esc(l.t)}</div>`).join('')}</div>
      <h3>Substitutions <small class="muted">tap a player on the court, then one on the bench</small></h3>
      <div class="subs"><div class="col" id="onC"></div><div class="col" id="benchC"></div></div>
      <h3>Tactics</h3>
      <div class="row wrap"><label>Offense <select id="tOff">${off.map(([k, v]) => `<option value="${k}" ${ts.offense === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
      <label>Defense <select id="tDef">${def.map(([k, v]) => `<option value="${k}" ${ts.defense === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label></div>
      <div class="row end"><button class="btn ghost" id="toMu">Matchups</button><button class="btn" data-back id="toGo">Back to the court ▶</button></div>`, 'huddle');
    let pickOn = null;
    const draw = () => {
      const on = card.querySelector('#onC'), be = card.querySelector('#benchC'); on.innerHTML = '<h4>Court</h4>'; be.innerHTML = '<h4>Bench</h4>';
      const row = (p) => h(`<button class="pl ${pickOn === p ? 'sel' : ''} ${p.cramp ? 'hurt' : ''}"><b>#${p.d.num} ${esc(nm(p))}</b> <small>${p.d.pos}</small><i style="width:${p.stamina}%"></i>${p.cramp ? '<em>cramp</em>' : p.fouledOut ? '<em>fouled out</em>' : p.st.pf ? `<em>${p.st.pf} PF</em>` : ''}</button>`);
      team.onCourt.forEach((p) => { const r = row(p); r.onclick = () => { if (p.user) { H.toast('You can\'t sub yourself out (the coach can, though).'); return; } pickOn = pickOn === p ? null : p; draw(); }; on.appendChild(r); });
      team.bench.forEach((p) => { const r = row(p); r.onclick = () => { if (!pickOn) { H.toast('Pick someone on the court first'); return; } if (p.fouledOut) { H.toast('Fouled out.'); return; } if (p.user) { H.toast('Coach decides when you go back in.'); return; } m.substitute(pickOn, p, 'timeout'); pickOn = null; draw(); }; be.appendChild(r); });
    };
    draw();
    card.querySelector('#tOff').onchange = (e) => { ts.offense = e.target.value; };
    card.querySelector('#tDef').onchange = (e) => { ts.defense = e.target.value; };
    card.querySelector('#toGo').onclick = () => { H.close(); team.run = 0; m.ref.resumeFromTimeout(); };
    card.querySelector('#toMu').onclick = () => H.matchups(m, () => H.timeout(team));
  };

  // ---- free throws: stop the needle in the green
  H.ftMeter = function (ft, done) {
    const el = $('#ftMeter'); el.classList.add('on');
    el.innerHTML = `<div class="ftlab">FREE THROW ${ft.i + 1}/${ft.n} — tap SHOOT / the screen when the needle is in the green</div><div class="ftbar"><div class="ftzone"></div><div class="ftneedle"></div></div>`;
    const needle = el.querySelector('.ftneedle'); let t = 0, raf = 0, last = performance.now(), over = false;
    const speed = 1.5 + Math.random() * 0.4;
    const loop = (now) => { if (over) return; t += (now - last) / 1000; last = now; const ph = (t * speed) % 2, v = ph < 1 ? ph : 2 - ph; needle.style.left = (v * 100) + '%'; el.dataset.v = v; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const fire = (e) => { if (e) e.preventDefault(); if (over) return; over = true; cancelAnimationFrame(raf); const v = +el.dataset.v; const q = GK.clamp(1 - Math.abs(v - 0.5) * 2.6, 0, 1); el.classList.remove('on'); el.innerHTML = ''; window.removeEventListener('keydown', key); $('#btnMain').removeEventListener('pointerdown', fire, true); el.removeEventListener('pointerdown', fire); done(q); };
    const key = (e) => { if (e.key === 'j' || e.key === ' ' || e.key === 'Enter') fire(e); };
    window.addEventListener('keydown', key); $('#btnMain').addEventListener('pointerdown', fire, true); el.addEventListener('pointerdown', fire);
  };

  // ---- pause menu
  H.pause = function () {
    const m = GK.match; if (!m || $('#modal').classList.contains('on')) return;
    GK.paused = true;
    const S = GK.settings;
    const T = m.teams, tl = (k, ic, label, dis) => `<button class="tic" id="${k}" ${dis ? 'disabled' : ''}><i>${ic}</i><span>${label}</span></button>`;
    const card = H.modal(`<h2>Paused</h2>
      <div class="psb"><b>${esc(T[0].def.short)}</b> ${T[0].score} – ${T[1].score} <b>${esc(T[1].def.short)}</b><small>${GK.fmtClock(m.clock != null ? m.clock : 0)}${m.period > 1 ? ' · OT' : ''}</small></div>
      <button class="btn big" data-back id="pRes">Resume ▶</button>
      <div class="ticons pgr">${tl('pTO', '⏱', 'Timeout ' + T[0].timeouts, T[0].timeouts <= 0)}${tl('pMu', '🛡', 'Matchups')}${tl('pPl', '📊', 'Players')}${tl('pLog', '📋', 'Match log')}${tl('pCL', '📜', 'Chats')}${tl('pSnd', S.sound ? '🔊' : '🔇', 'Sound')}</div>
      <button class="btn ghost pco" id="pCo">${m.user.benched ? '🙋 Ask to go back in' : '🪑 Ask the coach for a rest'}</button>
      <button class="lnk" id="pQuit">Quit to menu</button>`, 'pausec');
    card.querySelector('#pRes').onclick = () => { H.close(); GK.paused = false; };
    card.querySelector('#pTO').onclick = () => { H.close(); GK.paused = false; m.ref.requestTimeout(0); };
    card.querySelector('#pLog').onclick = () => H.logView(m, () => { H.close(); H.pause(); });
    card.querySelector('#pPl').onclick = () => H.players(m, () => { H.close(); H.pause(); });
    card.querySelector('#pCL').onclick = () => GK.chat.openLog(true);
    card.querySelector('#pMu').onclick = () => H.matchups(m, () => { H.close(); H.pause(); });
    card.querySelector('#pSnd').onclick = () => { H.close(); H.music(() => { H.close(); H.pause(); }); };
    card.querySelector('#pCo').onclick = () => { H.close(); GK.paused = false; H.coach(); };
    card.querySelector('#pQuit').onclick = () => { GK.paused = false; H.close(); const mm = GK.match; GK.match = null; GK.music && GK.music.stop(); if (GK.mode === 'story-match') { GK.story.afterMatch(mm, true); } else if (GK.mode === 'tourney-match') { GK.mode = 'title'; GK.tourney.show(); } else if (GK.mode === 'school-match') { GK.school.resume(); } else H.title(); };
    if (GK.mode === 'story-match') card.querySelector('#pQuit').textContent = 'Leave the game (back to the story)';
  };
  H.logView = function (m, back) {
    const card = H.modal(`<h2>Match log</h2><div class="log">${m.log.slice().reverse().map((l) => `<div><i>${l.period > 1 ? 'OT ' : ''}${GK.fmtClock(l.t)}</i> <b>${l.score}</b> ${esc(l.text)}</div>`).join('') || '<p class="muted">Nothing yet.</p>'}</div><div class="row end"><button class="btn" data-back id="lgB">Back</button></div>`, 'wide');
    card.querySelector('#lgB').onclick = back;
  };

  // ---- the final whistle: box score and what your teammates think
  H.final = function (m) {
    if (GK.mode === 'story' || GK.match !== m) return; // (already back in the story)
    const T = m.teams, win = T[0].score > T[1].score;
    GK.emit('crowd', win ? 'cheer' : 'ooh');
    const cols = ['MIN', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TO', 'FG', '3P', 'FT', 'PF', '+/-'];
    const row = (p) => { const s = p.st; return `<tr class="${p.user ? 'me' : ''}"><td>#${p.d.num} ${esc(nm(p))}</td><td>${Math.round((s.sec || 0) / 60 * 10) / 10}</td><td><b>${s.pts}</b></td><td>${s.oreb + s.dreb}</td><td>${s.ast}</td><td>${s.stl}</td><td>${s.blk}</td><td>${s.tov}</td><td>${s.fgm}/${s.fga}</td><td>${s.tpm}/${s.tpa}</td><td>${s.ftm}/${s.fta}</td><td>${s.pf}</td><td>${s.pm > 0 ? '+' : ''}${s.pm}</td></tr>`; };
    const table = (t) => `<div class="boxw"><table class="box"><tr><th>${esc(t.def.name)}</th>${cols.map((c) => `<th>${c}</th>`).join('')}</tr>${t.roster.filter((p) => p.st.sec > 0).map(row).join('') || `<tr><td colspan="${cols.length + 1}" class="muted">—</td></tr>`}</table></div>`;
    const us = m.user.st, tile = (v, l) => `<div class="fst"><b>${v}</b><small>${l}</small></div>`;
    const mine = `<div class="fline">${tile(us.pts, 'PTS')}${tile(us.oreb + us.dreb, 'REB')}${tile(us.ast, 'AST')}${tile(us.stl, 'STL')}${tile(us.fgm + '/' + us.fga, 'FG')}</div>`;
    // teammates' impressions (trust changes) — this is what the story side will remember
    const ignored = m.events.filter((e) => e.kind === 'ignoredOpen').length, u = m.user;
    const imp = T[0].roster.filter((p) => !p.user && p.st.sec > 0).map((p) => {
      let d = (p.trustDelta || 0) + u.st.ast * 0.01 - u.st.tov * 0.01 + (win ? 0.03 : -0.02) - (m.events.some((e) => e.kind === 'benched' && e.why === 'lazy') ? 0.05 : 0);
      d = Math.round(d * 100) / 100;
      const L = d > 0.05 ? ({ hothead: 'Tch. …You actually passed. Not bad.', captain: 'Good game. That\'s how we play.', quiet: '…thanks for the passes.', giant: 'You made it easy for me!', rookie: 'You were amazing!!', cold: 'Hm. Fine.' })[p.d.lines] : d < -0.05 ? ({ hothead: 'Next time, pass the damn ball.', captain: 'We need to talk about shot selection.', quiet: '…', giant: 'I was open a lot… it\'s okay.', rookie: 'I-it\'s fine! Probably!', cold: 'Play alone then.' })[p.d.lines] : ({ hothead: 'Whatever.', captain: 'We\'ll get better.', quiet: '*nods*', giant: 'Good game.', rookie: 'Good game!', cold: '…' })[p.d.lines];
      const stored = GK.store.get('trust', {}); stored[p.id] = GK.clamp((stored[p.id] != null ? stored[p.id] : p.d.trust) + d, 0, 1); GK.store.set('trust', stored);
      return `<div class="ln"><b>${esc(nm(p))}</b> ${esc(L || '…')} <small class="${d >= 0 ? 'up' : 'down'}">trust ${d >= 0 ? '+' : ''}${d}</small></div>`;
    }).join('');
    const career = GK.store.get('career', []); career.push({ at: Date.now(), mode: m.teamSize, score: [T[0].score, T[1].score], you: u.st, ignored, memo: (m.memo || []).slice(-60) }); GK.store.set('career', career.slice(-50));
    const card = H.modal(`<h2 class="${win ? 'win' : 'loss'}">${win ? '勝利 — WIN' : '敗北 — LOSS'}</h2>
      <div class="fsc"><div><b>${esc(T[0].def.short)}</b><small>${esc(T[0].def.name)}</small></div><em>${T[0].score} – ${T[1].score}</em><div><b>${esc(T[1].def.short)}</b><small>${esc(T[1].def.name)}</small></div></div>
      <h3>Your game</h3>${mine}
      ${m.teamSize > 1 && imp ? `<h3>The team</h3><div class="chat">${imp}</div>` : ''}
      <details class="fbox"><summary>Box score</summary>${table(T[0])}${table(T[1])}</details>
      <div class="row end"><button class="btn ghost" id="fLog">Log</button><button class="btn ghost" id="fMenu">Menu</button><button class="btn" id="fAgain">Rematch</button></div>`, 'wide finalc');
    card.querySelector('#fLog').onclick = () => H.logView(m, () => H.final(m));
    card.querySelector('#fMenu').onclick = () => { H.close(); GK.match = null; H.title(); };
    if (GK.mode === 'school-match') { const mb = card.querySelector('#fMenu'); mb.textContent = 'Back to school'; mb.onclick = () => { H.close(); GK.match = null; GK.music && GK.music.stop(); GK.school.resume(); }; }
    if (GK.mode === 'tourney-match') { const mb = card.querySelector('#fMenu'); mb.textContent = 'Continue tournament ▶'; mb.onclick = () => { H.close(); GK.match = null; GK.music && GK.music.stop(); GK.tourney.afterMatch(m); }; card.querySelector('#fAgain').style.display = 'none'; }
    if (GK.mode === 'story-match') { const mb = card.querySelector('#fMenu'); mb.textContent = 'Continue ▶'; mb.onclick = () => { H.close(); GK.match = null; GK.music && GK.music.stop(); GK.story.afterMatch(m); }; card.querySelector('#fAgain').style.display = 'none'; }
    card.querySelector('#fAgain').onclick = () => { H.close(); GK.start(m.settings); };
  };

  // ---- the radar chart (5 stats)
  H.drawRadar = function (cv, rad, col) {
    const RAD = GK.RADAR, n = RAD.length;
    const x = cv.getContext('2d'), W = cv.width, Hh = cv.height, cx = W / 2, cy = Hh / 2 + 4, R = Math.min(W, Hh) / 2 - 28;
    x.clearRect(0, 0, W, Hh);
    const pt = (i, f) => { const a = -Math.PI / 2 + i * Math.PI * 2 / n; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
    x.strokeStyle = 'rgba(0,0,0,0.15)'; x.lineWidth = 1;
    for (const f of [0.25, 0.5, 0.75, 1]) { x.beginPath(); for (let i = 0; i < n; i++) { const [px, py] = pt(i, f); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.stroke(); }
    for (let i = 0; i < n; i++) { const [px, py] = pt(i, 1); x.beginPath(); x.moveTo(cx, cy); x.lineTo(px, py); x.stroke(); }
    x.beginPath(); RAD.forEach(([k], i) => { const [px, py] = pt(i, GK.clamp((rad[k] || 0) / 100, 0.05, 1)); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath();
    x.fillStyle = col + '66'; x.fill(); x.strokeStyle = col; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#1c1a20'; x.font = 'bold 8.5px sans-serif'; x.textBaseline = 'middle';
    RAD.forEach(([k, l], i) => {
      let [px, py] = pt(i, 1.2); const a = -Math.PI / 2 + i * Math.PI * 2 / n;
      x.textAlign = Math.cos(a) > 0.3 ? 'right' : Math.cos(a) < -0.3 ? 'left' : 'center';
      if (Math.cos(a) > 0.3) px = Math.min(W - 1, px + 12); if (Math.cos(a) < -0.3) px = Math.max(1, px - 12);
      x.fillText(l, px, py - 5); x.fillText(String(rad[k] != null ? rad[k] : '–'), px, py + 5);
    });
  };
  const BUDGET = 290, RMIN = 40, RMAX = 95;
  H.defaultRadar = () => ({ shoot: 72, speed: 72, defence: 74, handle: 72 });
  H.players = function (m, back) {
    const teamCol = (p) => (p.team.i === 0 ? '#b8232f' : '#1d2b5a');
    const card = H.modal(`<h2>Players</h2><p class="muted small">Tap anyone for their info: triggers, traits, playstyle, portrait, avatar, Zone song.</p><div class="pgrid2"></div><div class="row end"><button class="btn" data-back id="plB">Back</button></div>`, 'wide');
    const g = card.querySelector('.pgrid2');
    m.players.forEach((p) => {
      const el = h(`<div class="pcard"><b>#${p.d.num} ${esc(nm(p))}</b><small>${esc((GK.PLAYSTYLES[p.d.playstyle] || {}).label || '—')}</small><small>${(p.d.triggers || []).map((k) => GK.TRIGGERS[k].label.replace('The ', '')).join(' · ') || 'no traits'}</small></div>`);
      const c = document.createElement('canvas'); c.width = 280; c.height = 280; c.style.width = '140px'; c.style.height = '140px';
      el.insertBefore(c, el.children[1]); g.appendChild(el);
      el.onclick = () => GK.info.ofPlayer(p, () => H.players(m, back));
      const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); const fake = { getContext: () => x, width: 140, height: 140 }; H.drawRadar(fake, p.radar, teamCol(p));
    });
    card.querySelector('#plB').onclick = back;
  };
})(window.GK);
// 0.6: the scoreboard shows whoever is actually playing (names and kit colours)
(function (GK) {
  GK.on('match', (m) => {
    const sb = document.querySelector('#scoreboard'); if (!sb) return;
    const [a, b] = m.teams.map((t) => t.def);
    const hn = sb.querySelector('.tm.home .nm'), an = sb.querySelector('.tm.away .nm');
    if (hn) hn.textContent = a.short; if (an) an.textContent = b.short;
    const dark = (c) => { const v = parseInt(String(c).slice(1, 7), 16); return ((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11 < 150; };
    const col = (d) => (dark(d.jersey) ? d.jersey : d.trim);
    const th = sb.querySelector('.tm.home'), ta = sb.querySelector('.tm.away');
    if (th) th.style.background = col(a); if (ta) ta.style.background = col(b);
  });
})(window.GK);
