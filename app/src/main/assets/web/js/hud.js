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
    $('#btnTalk').onclick = () => H.talk();
    $('#btnPause').onclick = () => H.pause();
    $('#btnTO').onclick = () => { const m = GK.match; if (m && m.ref.requestTimeout(0)) H.toast(m.phase === 'timeout' ? 'Timeout!' : 'Timeout called'); };
    GK.on('banner', H.banner);
    GK.on('toast', H.toast);
    GK.on('coach', (t) => H.toast('📋 Coach: “' + t + '”', 4));
    GK.on('say', () => {});
    GK.on('timeout', (t) => H.timeout(t));
    GK.on('final', (m) => setTimeout(() => H.final(m), 1500));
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
      $('#stamFill').style.width = u.stamina + '%';
      $('#stamFill').style.background = u.stamina > 50 ? '#5ad07a' : u.stamina > 22 ? '#e8c84a' : '#e8604a';
      $('#adrFill').style.width = u.adren + '%';
      $('#adrBar').classList.toggle('zone', u.zoneT > 0);
      $('#adrLabel').textContent = u.zoneT > 0 ? `ZONE ${u.zoneT.toFixed(0)}s` : 'ADRENALINE';
      $('#stamLabel').textContent = u.cramp ? 'STAMINA — CRAMP' : 'STAMINA';
    }
    // buttons
    const role = GK.input.role();
    setBtn('#btnMain', role.main, u && u.benched); setBtn('#btnSec', role.sec, u && (u.benched || (u.hasBall && !u.dribbling))); setBtn('#btnGuard', role.guard, u && u.benched);
    $('#btnRush').classList.toggle('off', !u || u.rushCd > 0 || u.stamina < 6 || u.benched);
    $('#btnMain').classList.toggle('hot', !!(u && u.state === 'gather'));
    // pass chips
    renderChips(m);
    // bubbles & floats
    renderBubbles(m);
    // minimap
    renderMini(m);
    // bench / spectating
    $('#benchNote').classList.toggle('on', !!(u && u.benched));
    if (u && u.benched) $('#benchNote').textContent = `🪑 On the bench — back in ~${Math.max(0, Math.ceil(m.userBenchT))}s (at a dead ball)`;
    // 3-second warning
    $('#warn3').classList.toggle('on', !!(u && u.keyT > 1.8 && u.onOffense));
  };
  function setBtn(sel, label, off) { const b = $(sel); if (b.dataset.l !== label) { b.dataset.l = label; b.querySelector('b').textContent = label; } b.classList.toggle('off', !!off); }
  function renderChips(m) {
    const u = m.user, row = $('#passRow'), mates = u.team.onCourt.filter((p) => !p.user);
    const key = mates.map((p) => p.id).join();
    if (row.dataset.k !== key) {
      row.dataset.k = key; row.innerHTML = '';
      mates.forEach((p, i) => { const c = h(`<button class="chip" data-id="${p.id}"><b>${p.d.num}</b><span>${esc(nm(p).split(' ').pop())}</span><i></i></button>`); c.addEventListener('pointerdown', (e) => { e.preventDefault(); GK.input.passTo(p); }); row.appendChild(c); });
    }
    const can = u.hasBall && (GK.input.holdMain || u.state === 'gather' || GK.settings.easyPass);
    row.classList.toggle('live', can);
    row.querySelectorAll('.chip').forEach((c) => {
      const p = mates.find((q) => q.id === c.dataset.id); if (!p) return;
      const open = GK.ai.openness(p); c.classList.toggle('open', open > 2.4 && m.phase === 'live' && p.onOffense);
      c.querySelector('i').style.width = p.stamina + '%';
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
    for (const f of m.floats) { const s = GK.render.toScreen(m, f.x, f.y, 2.4 + f.t * 1.2); const e = h(`<div class="float">${esc(f.text)}</div>`); e.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%,-50%)`; e.style.opacity = 1 - f.t / 1.2; e.style.color = f.col; fl.appendChild(e); }
  }
  function renderMini(m) {
    const c = $('#mini'), x = c.getContext('2d'), W = c.width, Hh = c.height, sx = W / C.L, sy = Hh / C.W;
    x.clearRect(0, 0, W, Hh);
    x.fillStyle = 'rgba(200,140,80,0.55)'; x.fillRect(0, 0, W, Hh);
    x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1; x.strokeRect(0.5, 0.5, W - 1, Hh - 1);
    x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, Hh); x.stroke();
    x.fillStyle = 'rgba(184,35,47,0.5)'; x.fillRect(0, (C.hoopY - 2.45) * sy, 5.8 * sx, 4.9 * sy); x.fillRect(W - 5.8 * sx, (C.hoopY - 2.45) * sy, 5.8 * sx, 4.9 * sy);
    for (const p of m.players) {
      if (p.benched) continue;
      x.fillStyle = p.team.i === 0 ? '#f4efe4' : '#2a3c80'; x.strokeStyle = p.team.i === 0 ? '#b8232f' : '#e8b830';
      x.beginPath(); x.arc(p.x * sx, p.y * sy, p.user ? 3.2 : 2.6, 0, 7); x.fill(); x.stroke();
      if (p.user) { x.strokeStyle = '#ffd84a'; x.beginPath(); x.arc(p.x * sx, p.y * sy, 5, 0, 7); x.stroke(); }
    }
    x.fillStyle = '#ff8a2a'; x.beginPath(); x.arc(m.ball.x * sx, m.ball.y * sy, 1.8, 0, 7); x.fill();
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

  // ---- Ⓐ team talk: the game freezes, you say something, they react (keyword patterns for now; AI later)
  H.talk = function () {
    const m = GK.match; if (!m || m.phase === 'over') return;
    GK.paused = true;
    const card = H.modal(`<h2>Team talk</h2><p class="muted">The game is frozen. Say something to your team — they decide whether to listen.</p>
      <div class="chat" id="talkLog"></div>
      <div class="sugg">${['CMON DEFENSE!', 'Move the ball!', 'Give me the ball.', 'Slow down, use the clock.', 'Push it!', 'Feed Tanaka inside.', 'Box out!', 'Good job, keep going!'].map((s) => `<button class="sg">${s}</button>`).join('')}</div>
      <div class="row"><input id="talkIn" maxlength="140" placeholder="Say something… e.g. CMON DEFENSE"><button class="btn" id="talkGo">Say</button></div>
      <div class="row end"><button class="btn ghost" data-back id="talkBack">Back to the game ▶</button></div>`, 'talk');
    const log = card.querySelector('#talkLog');
    const say = (text) => {
      if (!text.trim()) return;
      log.appendChild(h(`<div class="ln me"><b>You</b> ${esc(text)}</div>`));
      const r = GK.ai.teamTalk(text);
      r.lines.forEach((l, i) => setTimeout(() => { log.appendChild(h(`<div class="ln"><b>${esc(nm(l.p))}</b> ${esc(l.line)}</div>`)); log.scrollTop = log.scrollHeight; }, 250 + i * 320));
      setTimeout(() => { log.appendChild(h(`<div class="ln sys">${r.applied ? '✔ The team goes with it: ' + esc(r.applied) : r.ignored ? '✖ Most of them ignore you.' : '…'}</div>`)); log.scrollTop = log.scrollHeight; }, 300 + r.lines.length * 320);
      card.querySelector('#talkIn').value = '';
    };
    card.querySelector('#talkGo').onclick = () => say(card.querySelector('#talkIn').value);
    card.querySelector('#talkIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') say(e.target.value); e.stopPropagation(); });
    card.querySelectorAll('.sg').forEach((b) => (b.onclick = () => say(b.textContent)));
    card.querySelector('#talkBack').onclick = () => { H.close(); GK.paused = false; };
    setTimeout(() => card.querySelector('#talkIn').focus(), 50);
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
      <div class="row end"><button class="btn" data-back id="toGo">Back to the court ▶</button></div>`, 'huddle');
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
    const card = H.modal(`<h2>Paused</h2>
      <div class="col"><button class="btn" data-back id="pRes">Resume ▶</button>
      <button class="btn ghost" id="pTO" ${m.teams[0].timeouts <= 0 ? 'disabled' : ''}>Call timeout (${m.teams[0].timeouts} left)</button>
      <button class="btn ghost" id="pLog">Match log</button>
      <label class="tog"><input type="checkbox" id="pSnd" ${S.sound ? 'checked' : ''}> Sound</label>
      <label class="tog"><input type="checkbox" id="pEasy" ${S.easyPass ? 'checked' : ''}> Easy passing (tap a teammate without holding SHOOT)</label>
      <button class="btn ghost" id="pQuit">Quit to menu</button></div>`);
    card.querySelector('#pRes').onclick = () => { H.close(); GK.paused = false; };
    card.querySelector('#pTO').onclick = () => { H.close(); GK.paused = false; m.ref.requestTimeout(0); };
    card.querySelector('#pLog').onclick = () => H.logView(m, () => { H.close(); GK.paused = false; });
    card.querySelector('#pSnd').onchange = (e) => { S.sound = e.target.checked; GK.saveSettings(); };
    card.querySelector('#pEasy').onchange = (e) => { S.easyPass = e.target.checked; GK.saveSettings(); };
    card.querySelector('#pQuit').onclick = () => { GK.paused = false; H.close(); GK.match = null; H.title(); };
  };
  H.logView = function (m, back) {
    const card = H.modal(`<h2>Match log</h2><div class="log">${m.log.slice().reverse().map((l) => `<div><i>${l.period > 1 ? 'OT ' : ''}${GK.fmtClock(l.t)}</i> <b>${l.score}</b> ${esc(l.text)}</div>`).join('') || '<p class="muted">Nothing yet.</p>'}</div><div class="row end"><button class="btn" data-back id="lgB">Back</button></div>`, 'wide');
    card.querySelector('#lgB').onclick = back;
  };

  // ---- the final whistle: box score and what your teammates think
  H.final = function (m) {
    const T = m.teams, win = T[0].score > T[1].score;
    GK.emit('crowd', win ? 'cheer' : 'ooh');
    const cols = ['MIN', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TO', 'FG', '3P', 'FT', 'PF', '+/-'];
    const row = (p) => { const s = p.st; return `<tr class="${p.user ? 'me' : ''}"><td>#${p.d.num} ${esc(nm(p))}</td><td>${Math.round((s.sec || 0) / 60 * 10) / 10}</td><td><b>${s.pts}</b></td><td>${s.oreb + s.dreb}</td><td>${s.ast}</td><td>${s.stl}</td><td>${s.blk}</td><td>${s.tov}</td><td>${s.fgm}/${s.fga}</td><td>${s.tpm}/${s.tpa}</td><td>${s.ftm}/${s.fta}</td><td>${s.pf}</td><td>${s.pm > 0 ? '+' : ''}${s.pm}</td></tr>`; };
    const table = (t) => `<table class="box"><tr><th>${esc(t.def.name)}</th>${cols.map((c) => `<th>${c}</th>`).join('')}</tr>${t.roster.filter((p) => p.st.sec > 0).map(row).join('')}</table>`;
    // teammates' impressions (trust changes) — this is what the story side will remember
    const ignored = m.events.filter((e) => e.kind === 'ignoredOpen').length, u = m.user;
    const imp = T[0].roster.filter((p) => !p.user && p.st.sec > 0).map((p) => {
      let d = (p.trustDelta || 0) + u.st.ast * 0.01 - u.st.tov * 0.01 + (win ? 0.03 : -0.02) - (m.events.some((e) => e.kind === 'benched' && e.why === 'lazy') ? 0.05 : 0);
      d = Math.round(d * 100) / 100;
      const L = d > 0.05 ? ({ hothead: 'Tch. …You actually passed. Not bad.', captain: 'Good game. That\'s how we play.', quiet: '…thanks for the passes.', giant: 'You made it easy for me!', rookie: 'You were amazing!!', cold: 'Hm. Fine.' })[p.d.lines] : d < -0.05 ? ({ hothead: 'Next time, pass the damn ball.', captain: 'We need to talk about shot selection.', quiet: '…', giant: 'I was open a lot… it\'s okay.', rookie: 'I-it\'s fine! Probably!', cold: 'Play alone then.' })[p.d.lines] : ({ hothead: 'Whatever.', captain: 'We\'ll get better.', quiet: '*nods*', giant: 'Good game.', rookie: 'Good game!', cold: '…' })[p.d.lines];
      const stored = GK.store.get('trust', {}); stored[p.id] = GK.clamp((stored[p.id] != null ? stored[p.id] : p.d.trust) + d, 0, 1); GK.store.set('trust', stored);
      return `<div class="ln"><b>${esc(nm(p))}</b> ${esc(L || '…')} <small class="${d >= 0 ? 'up' : 'down'}">trust ${d >= 0 ? '+' : ''}${d}</small></div>`;
    }).join('');
    const career = GK.store.get('career', []); career.push({ at: Date.now(), mode: m.teamSize, score: [T[0].score, T[1].score], you: u.st, ignored }); GK.store.set('career', career.slice(-50));
    const card = H.modal(`<h2 class="${win ? 'win' : 'loss'}">${win ? '勝利 — WIN' : '敗北 — LOSS'}</h2>
      <div class="sbmini big">${T[0].def.short} ${T[0].score} – ${T[1].score} ${T[1].def.short}</div>
      ${table(T[0])}${table(T[1])}
      ${m.teamSize > 1 ? `<h3>The team</h3><div class="chat">${imp}</div>` : ''}
      <div class="row end"><button class="btn ghost" id="fLog">Match log</button><button class="btn ghost" id="fMenu">Menu</button><button class="btn" id="fAgain">Rematch</button></div>`, 'wide');
    card.querySelector('#fLog').onclick = () => H.logView(m, () => H.final(m));
    card.querySelector('#fMenu').onclick = () => { H.close(); GK.match = null; H.title(); };
    card.querySelector('#fAgain').onclick = () => { H.close(); GK.start(m.settings); };
  };

  // ---- title / setup
  H.title = function () {
    const S = GK.settings;
    $('#hud').classList.add('hidden');
    const card = H.modal(`<div class="sL"><div class="title"><div class="logo">学生 <span>GAKUSEI</span></div><div class="muted">Basketball prototype · ${GK.TEAMS.home.jp} vs ${GK.TEAMS.away.jp}</div></div>
      <button class="btn big" id="tGo">Tip off ▶</button>
      <label class="tog"><input type="checkbox" id="tSnd" ${S.sound ? 'checked' : ''}> Sound</label>
      <label class="tog"><input type="checkbox" id="tEasy" ${S.easyPass ? 'checked' : ''}> Easy passing</label></div>
      <div class="sR"><h3>Mode</h3><div class="row wrap" id="tMode">${[1, 2, 3, 4, 5].map((n) => `<button class="chip2 ${S.mode === n ? 'sel' : ''}" data-v="${n}">${n}v${n}</button>`).join('')}</div>
      <h3>Game length</h3><div class="row wrap" id="tMin">${[1, 2, 3, 5].map((n) => `<button class="chip2 ${S.minutes === n ? 'sel' : ''}" data-v="${n}">${n} min</button>`).join('')}</div>
      <h3>Opponents</h3><div class="row wrap" id="tDiff">${['easy', 'normal', 'hard'].map((n) => `<button class="chip2 ${S.difficulty === n ? 'sel' : ''}" data-v="${n}">${n}</button>`).join('')}</div>
      <details><summary>Controls</summary><div class="help">
        <p><b>Joystick</b> (bottom-left): move. Push it all the way to <b>sprint</b> (drains stamina).</p>
        <p><b>SHOOT</b>: hold to pick up the ball (you pulse white, a ring times your release — top = perfect), release to shoot. Running at the rim = <b>layup</b> (or dunk). While holding: up to <b>2 steps</b>; a third is a <b>travel</b>. <b>Hold SHOOT + tap a teammate</b> (or a number chip) to <b>pass</b> — so every shot can be a fake.</p>
        <p><b>DRIBBLE</b>: hold = dribble in place (aim with the button), release = quick move with a moment where nobody can steal it.</p>
        <p><b>JUMP</b> / <b>STEAL</b>: hold and drag to aim the 90° cone, release to act. Jump to block, contest and rebound.</p>
        <p><b>RUSH</b>: a burst of speed. <b>DEFEND</b>: hold for a stance (arms out, contests passes); standing still = a set position (draw charges). On offense it's a <b>SCREEN</b> — move while screening and it's a foul.</p>
        <p><b>📣</b>: calls (Ball!, Screen me!, D up!…) — teammates may or may not listen. <b>Ⓐ</b>: team talk (the game freezes). <b>Timeout</b>: huddle, subs, tactics.</p>
        <p>Keyboard: WASD + Shift, J shoot/jump, K dribble/steal, L rush, Space defend, 1-4 pass (holding J), Q calls, T talk, P pause.</p></div></details></div>`, 'setup wide');
    const chips = (id, key, conv) => card.querySelectorAll(`#${id} .chip2`).forEach((b) => (b.onclick = () => { S[key] = conv(b.dataset.v); GK.saveSettings(); card.querySelectorAll(`#${id} .chip2`).forEach((x) => x.classList.toggle('sel', x === b)); }));
    chips('tMode', 'mode', Number); chips('tMin', 'minutes', Number); chips('tDiff', 'difficulty', String);
    card.querySelector('#tSnd').onchange = (e) => { S.sound = e.target.checked; GK.saveSettings(); };
    card.querySelector('#tEasy').onchange = (e) => { S.easyPass = e.target.checked; GK.saveSettings(); };
    card.querySelector('#tGo').onclick = () => { H.close(); GK.audio && GK.audio.unlock(); GK.start({ mode: S.mode, minutes: S.minutes, difficulty: S.difficulty }); };
  };
})(window.GK);
