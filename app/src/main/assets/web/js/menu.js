// Gakusei — menus: the title, your character (looks + radar), music, AI settings, matchups, and asking the coach.
'use strict';
(function (GK) {
  const H = GK.hud, S = GK.sprites;
  const $ = (s) => document.querySelector(s);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = GK.esc;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));

  // ---------------------------------------------------------------- your look (saved on this device)
  GK.defaultLook = () => ({ name: 'You', gender: 'm', skin: '#e8b48a', hair: '#1c1a1e', hairStyle: 'spiky', eye: '#d84a3a', glasses: false, band: '#b8232f' });
  GK.myLook = () => Object.assign(GK.defaultLook(), GK.settings.look || {});
  const SKINS = ['#f8dcc0', '#f4d2b2', '#f0c8a0', '#e8b48a', '#e0a878', '#d0966a', '#b87a52', '#8a5a3a', '#6a4028'];
  const HAIRS = ['#151215', '#2a1e18', '#4a3020', '#6a4228', '#8a5a30', '#c89a50', '#e8c860', '#f08a30', '#d81f2a', '#b83a6a', '#2a3048', '#2a6ae8', '#3aa86a', '#e8e8ec', '#f4f4f8', '#8a8a90'];
  const EYES = ['#2a1c14', '#4a3a2a', '#5a8ad8', '#4ab8ff', '#6a9a5a', '#e8a030', '#d84a3a', '#9a5ad8', '#e8e8f0'];
  const BANDS = [null, '#b8232f', '#f4f4f4', '#1a1a22', '#e8b830', '#2a6ae8'];
  function preview(L, outfit, view, scale = 4) {
    const look = Object.assign({ jersey: GK.TEAMS.home.jersey, trim: GK.TEAMS.home.trim, shorts: GK.TEAMS.home.shorts, num: GK.TEAMS.home.num, n: 7, h: L.gender === 'f' ? 166 : 182, shoe: '#26262e', sock: '#f4f4f0' }, L, { outfit });
    S.lookKey(look);
    const c = S.mk(S.CW, S.CH)[0]; S.compose(c, look, { view: view || 'front', pose: 'idle', t: 1, phase: 0, stride: 0 });
    const out = document.createElement('canvas'); out.width = 34 * scale; out.height = 46 * scale; out.className = 'pv';
    const x = out.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 11, 18, 34, 46, 0, 0, 34 * scale, 46 * scale);
    return out;
  }
  H.customize = function (back) {
    const L = GK.myLook();
    const card = H.modal(`<h2>Your character</h2><div class="cprev"></div>
      <label class="crow"><span>Name</span><input id="cName" maxlength="16" value="${esc(L.name)}"></label>
      <div class="crow"><span>Uniform</span><div class="row" id="cGen"><button class="chip2" data-v="m">Boy — gakuran</button><button class="chip2" data-v="f">Girl — sailor</button></div></div>
      <div class="crow"><span>Skin</span><div class="sw" id="cSkin"></div></div>
      <div class="crow"><span>Hair</span><div class="sw" id="cHair"></div></div>
      <div class="crow"><span>Style</span><div class="row wrap" id="cStyle"></div></div>
      <div class="crow"><span>Eyes</span><div class="sw" id="cEye"></div></div>
      <div class="crow"><span>Headband</span><div class="sw" id="cBand"></div></div>
      <label class="crow"><span>Glasses</span><input type="checkbox" id="cGl" ${L.glasses ? 'checked' : ''}></label>
      <h3>Your radar <small class="muted">(no limit — go wild)</small></h3><div id="cRadar"></div>
      <div class="row end"><button class="btn" data-back id="cOk">Done</button></div>`, 'wide custom');
    const draw = () => {
      const pv = card.querySelector('.cprev'); pv.innerHTML = '';
      [['jersey', 'front', 'Match jersey'], [L.gender === 'f' ? 'sailor' : 'gakuran', 'front', 'School uniform'], [L.gender === 'f' ? 'sailor' : 'gakuran', 'back', 'Back']].forEach(([o, v, lab]) => { const w = h(`<div class="pvw"><small>${lab}</small></div>`); w.insertBefore(preview(L, o, v), w.firstChild); pv.appendChild(w); });
      card.querySelectorAll('#cGen .chip2').forEach((b) => b.classList.toggle('sel', b.dataset.v === L.gender));
      card.querySelectorAll('.swb').forEach((b) => b.classList.toggle('sel', L[b.dataset.k] === (b.dataset.v === 'null' ? null : b.dataset.v)));
      card.querySelectorAll('#cStyle .chip2').forEach((b) => b.classList.toggle('sel', b.dataset.v === L.hairStyle));
      GK.settings.look = L; GK.saveSettings();
    };
    const swatches = (id, key, list) => { const box = card.querySelector(id); list.forEach((c) => { const b = h(`<button class="swb" data-k="${key}" data-v="${c}" style="--c:${c || 'transparent'}">${c ? '' : '✕'}</button>`); b.onclick = () => { L[key] = c; draw(); }; box.appendChild(b); }); };
    swatches('#cSkin', 'skin', SKINS); swatches('#cHair', 'hair', HAIRS); swatches('#cEye', 'eye', EYES); swatches('#cBand', 'band', BANDS);
    const hc = h(`<input type="color" class="swpick" value="${L.hair}">`); hc.oninput = () => { L.hair = hc.value; draw(); }; card.querySelector('#cHair').appendChild(hc);
    S.HAIR.forEach((k) => { const b = h(`<button class="chip2" data-v="${k}">${esc(S.HAIR_NAMES[k] || k)}</button>`); b.onclick = () => { L.hairStyle = k; draw(); }; card.querySelector('#cStyle').appendChild(b); });
    card.querySelectorAll('#cGen .chip2').forEach((b) => (b.onclick = () => { L.gender = b.dataset.v; draw(); }));
    card.querySelector('#cGl').onchange = (e) => { L.glasses = e.target.checked; draw(); };
    card.querySelector('#cName').oninput = (e) => { L.name = e.target.value || 'You'; GK.settings.look = L; GK.saveSettings(); };
    H.radarEditor(card.querySelector('#cRadar'));
    card.querySelector('#cOk').onclick = back;
    draw();
  };

  // ---------------------------------------------------------------- the radar, no budget, no ceiling
  H.radarEditor = function (box) {
    const ST = GK.settings; ST.radar = ST.radar || { shoot: 72, speed: 72, defence: 74, handle: 72 };
    const c = document.createElement('canvas'); c.width = 280; c.height = 280; c.style.width = '140px'; c.style.height = '140px';
    const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); const fake = { getContext: () => x, width: 140, height: 140 };
    box.innerHTML = '<div class="redit"><div class="rleft"></div><div class="rrows"></div></div><div class="muted small">60 is normal, 100 is elite, past that it gets ridiculous (on purpose). Shoot: shot & pass accuracy · Speed: feet, rush, jump · Defence: steal / defend / block windows, steal cooldown · Handle: crossovers, rush with the ball, pass speed & catching. Each also makes its moves cheaper on your breath.</div>';
    box.querySelector('.rleft').appendChild(c);
    const rows = box.querySelector('.rrows');
    const draw = () => {
      const R = ST.radar; H.drawRadar(fake, { shoot: Math.min(100, R.shoot), speed: Math.min(100, R.speed), defence: Math.min(100, R.defence), handle: Math.min(100, R.handle), _show: R }, '#b8232f');
      rows.innerHTML = '';
      [['shoot', 'SHOOT'], ['speed', 'SPEED'], ['defence', 'DEFENCE'], ['handle', 'HANDLE']].forEach(([k, l]) => {
        const r = h(`<div class="rrow"><span>${l}</span><button class="rb">−</button><b>${R[k]}</b><button class="rb">+</button></div>`);
        const [minus, plus] = r.querySelectorAll('.rb');
        const step = (d) => { R[k] = GK.clamp(R[k] + d, 10, 300); GK.saveSettings(); draw(); };
        minus.onclick = () => step(-5); plus.onclick = () => step(5);
        rows.appendChild(r);
      });
    };
    draw();
  };

  // ---------------------------------------------------------------- music: pick your Zone song
  H.music = function (back) {
    const songs = GK.music.allSongs(), cur = GK.music.zoneSong();
    const card = H.modal(`<h2>Music</h2><p class="muted">Match songs play shuffled. Your <b>Zone song</b> fades in the moment you enter the Zone (the match music fades out at the same time), and back out when it ends.</p>
      <div class="slist">${songs.map((f) => `<div class="srow" data-f="${esc(f)}"><button class="sp">▶</button><span>${esc(GK.music.nameOf(f))}</span><label><input type="radio" name="zs" ${f === cur ? 'checked' : ''}> Zone song</label></div>`).join('') || '<p class="muted">No songs in web/music/ yet.</p>'}</div>
      <div class="row end"><button class="btn" data-back id="mOk">Done</button></div>`);
    card.querySelectorAll('.srow').forEach((r) => {
      const f = r.dataset.f;
      r.querySelector('.sp').onclick = (e) => { const on = GK.music.preview(f); card.querySelectorAll('.sp').forEach((b) => (b.textContent = '▶')); e.target.textContent = on ? '■' : '▶'; };
      r.querySelector('input').onchange = () => { GK.settings.zoneSong = f; GK.saveSettings(); };
    });
    card.querySelector('#mOk').onclick = () => { GK.music.stopPreview(); back(); };
  };

  // ---------------------------------------------------------------- AI settings (OpenRouter)
  H.aiSettings = function (back) {
    const ST = GK.settings;
    const card = H.modal(`<h2>AI (OpenRouter)</h2>
      <p class="muted">Optional. Without a key everything works offline with built-in lines. Your key stays on this device. The AI is only called when <b>you</b> talk to someone (duels, the coach, students, team talk) or press <b>Remember</b> — never in the background — so credits go far.</p>
      <label class="crow"><span>API key</span><input type="password" id="aKey" placeholder="sk-or-…" value="${esc(ST.apiKey || '')}"></label>
      <label class="crow"><span>Model</span><input id="aModel" list="aModels" value="${esc(ST.model || '')}"><datalist id="aModels"></datalist></label>
      <div class="row"><button class="btn ghost" id="aList">Load model list</button><span class="muted small" id="aMsg"></span></div>
      <label class="crow"><span>Creativity</span><input type="range" min="0" max="1.4" step="0.1" id="aTemp" value="${ST.temperature}"><b id="aTv">${ST.temperature}</b></label>
      <div class="crow"><span>Thinking</span><div class="row"><button class="chip2" data-v="off">Off (fast, cheap)</button><button class="chip2" data-v="low">Low</button></div></div>
      <h3>Use the AI for</h3>
      ${[['aiDuels', 'Duel trash talk'], ['aiCoach', 'Talking to the coach'], ['aiStudents', 'Talking to students'], ['aiRemember', 'Remember → writes their character sheet'], ['aiTalk', 'Ⓐ team talk']].map(([k, l]) => `<label class="tog"><input type="checkbox" data-k="${k}" ${ST[k] !== false ? 'checked' : ''}> ${l}</label>`).join('')}
      <p class="muted small">This session: ${GK.llm.stats.calls} calls · ${GK.llm.stats.tokens} tokens${GK.llm.lastError ? ' · last error: ' + esc(GK.llm.lastError) : ''}</p>
      <div class="row end"><button class="btn" data-back id="aOk">Done</button></div>`);
    card.querySelector('#aKey').oninput = (e) => { ST.apiKey = e.target.value.trim(); GK.saveSettings(); };
    card.querySelector('#aModel').oninput = (e) => { ST.model = e.target.value.trim(); GK.saveSettings(); };
    card.querySelector('#aTemp').oninput = (e) => { ST.temperature = +e.target.value; card.querySelector('#aTv').textContent = ST.temperature; GK.saveSettings(); };
    card.querySelectorAll('.chip2[data-v]').forEach((b) => { b.classList.toggle('sel', (ST.thinking || 'off') === b.dataset.v); b.onclick = () => { ST.thinking = b.dataset.v; GK.saveSettings(); card.querySelectorAll('.chip2[data-v]').forEach((x) => x.classList.toggle('sel', x === b)); }; });
    card.querySelectorAll('input[data-k]').forEach((i) => (i.onchange = () => { ST[i.dataset.k] = i.checked; GK.saveSettings(); }));
    card.querySelector('#aList').onclick = async () => { card.querySelector('#aMsg').textContent = 'Loading…'; const ids = await GK.llm.listModels(); card.querySelector('#aModels').innerHTML = ids.map((i) => `<option value="${esc(i)}">`).join(''); card.querySelector('#aMsg').textContent = ids.length ? ids.length + ' models' : 'Could not load the list'; };
    card.querySelector('#aOk').onclick = back;
  };

  // ---------------------------------------------------------------- matchups: who marks whom
  H.matchups = function (m, back, pre) {
    m.matchups = m.matchups || {};
    GK.ai.assign(m);
    const home = m.teams[0].onCourt.filter((p) => !p.benched), away = m.teams[1].onCourt.filter((p) => !p.benched);
    const card = H.modal(`<h2>${pre ? 'Before tip-off — ' : ''}Matchups</h2><p class="muted">Tap an opponent to change who marks him. Your team's marks stick until you change them (subs keep their spot's assignment).</p>
      <div class="mlist"></div><div class="row end"><button class="btn ghost" id="mAuto">Auto</button><button class="btn" data-back id="mOk">${pre ? 'Tip off ▶' : 'Done'}</button></div>`, 'wide');
    const list = card.querySelector('.mlist');
    const draw = () => {
      list.innerHTML = '';
      home.forEach((p) => {
        const o = p.man && away.includes(p.man) ? p.man : away[0];
        const r = h(`<div class="mrow"><div class="mme" style="--dot:${p.user ? '#ffd84a' : p.d.dot || '#fff'}"><em></em><b>#${p.d.num} ${esc(nm(p))}</b><small>${p.d.pos} · DEF ${p.radar.defence}</small></div><span class="marr">marks</span><button class="mopp"><b>#${o.d.num} ${esc(nm(o))}</b><small>${o.d.pos} · SPD ${o.radar.speed} · HND ${o.radar.handle} · SHT ${o.radar.shoot}</small></button></div>`);
        r.querySelector('.mopp').onclick = () => { const i = away.indexOf(o), next = away[(i + 1) % away.length]; m.matchups[p.id] = next.id; GK.ai.assign(m); draw(); };
        list.appendChild(r);
      });
    };
    card.querySelector('#mAuto').onclick = () => { m.matchups = {}; GK.ai.assign(m); draw(); };
    card.querySelector('#mOk').onclick = back;
    draw();
  };

  // ---------------------------------------------------------------- asking the coach for a rest (or to go back in)
  const COACH = { name: 'Coach Hayami', look: { skin: '#e0a878', hair: '#8a8a90', hairStyle: 'neat', eye: '#2a1c14', glasses: true, jersey: '#1d2b5a', trim: '#e8b830', shorts: '#1d2b5a', num: '#e8b830', n: '', h: 176 } };
  S.lookKey(COACH.look);
  H.coach = function () {
    const m = GK.match, u = m && m.user; if (!m || !u || m.phase === 'over' || m.autoplay) return;
    const wantsOut = !u.benched;
    const offline = () => wantsOut ? (u.b2 < 70 || u.b1 < 25 || u.injT > 0 || u.cramp || u.st.pf >= 4 || Math.random() < 0.2) : (u.b2 > 40 || Math.random() < 0.4);
    const apply = (yes, ctl) => {
      setTimeout(() => {
        ctl.close();
        if (!yes) return;
        if (wantsOut) m.benchUser('rest'); else { m.userBenchT = 0; m.unbenchUser(); }
      }, 1100);
    };
    const hist = [];
    const ask = async (text, ctl) => {
      hist.push({ who: 'Player', text });
      if (GK.llm.on('aiCoach')) {
        const sys = `${GK.llm.world}\nYou are Coach Hayami, the strict but fair head coach of Kōyō Gakuen's basketball team, mid-game. The player is ${wantsOut ? 'asking to be subbed out to rest' : 'asking to go back in'}. Facts: their 1st breath ${Math.round(u.b1)}%, 2nd breath ${Math.round(u.b2)}%, ${u.st.pts} pts, ${u.st.pf} fouls${u.injT > 0 ? ', a tweaked ankle' : ''}; score ${m.teams[0].score}-${m.teams[1].score}, ${GK.fmtClock(m.clock)} left. Decide like a real coach (you can refuse). Reply JSON {"say": short line, "decision": "yes"|"no"|"undecided"}.`;
        const r = await GK.llm.json(sys, hist.map((x) => `${x.who}: ${x.text}`).join('\n'), { maxTokens: 140 });
        if (r) { if (r.say) hist.push({ who: 'Coach', text: r.say }); if (r.decision === 'yes' || r.decision === 'no') apply(r.decision === 'yes', ctl); return r.say || null; }
      }
      const yes = /tired|rest|bench|sub|breath|ankle|hurt|cramp|break|back in|put me|ready|let me|play/i.test(text) ? offline() : null;
      if (yes == null) return GK.pick(['Spit it out.', 'Focus on the game.', '…what?']);
      apply(yes, ctl);
      return wantsOut ? (yes ? GK.pick(['Fine. Sit. Breathe.', 'Okay — get water, you\'re going back in soon.', 'Sit down. Watch from here.']) : GK.pick(['No. Toughen up, we need you out there.', 'Not now. Push through it.', 'You\'re fine. Get back out there.'])) : (yes ? GK.pick(['Alright. Go — show me something.', 'Okay, go check in.']) : GK.pick(['Not yet. You\'re still gassed.', 'Sit. I\'ll tell you when.']));
    };
    GK.talk.show({
      name: COACH.name, sub: 'Kōyō Gakuen · head coach', look: COACH.look,
      lines: [{ who: 'them', text: wantsOut ? 'What is it? You want out?' : 'You want back in already?' }],
      placeholder: wantsOut ? 'e.g. I need a breather, my legs are gone' : 'e.g. I\'m good, put me back in',
      onSend: ask,
      buttons: [{ label: wantsOut ? 'I need a rest' : 'Put me back in', cls: 'go', fn: async (ctl) => { const t = wantsOut ? 'Coach, I need a rest.' : 'Coach, put me back in.'; ctl.say('you', t); ctl.typing(true); const r = await ask(t, ctl); ctl.typing(false); ctl.say('them', r || '…'); } }, { label: 'Never mind', cls: 'alt', fn: (ctl) => ctl.close() }],
    });
  };

  // ---------------------------------------------------------------- Ⓐ team talk through the AI (falls back to patterns)
  GK.ai.teamTalkAI = async function (text) {
    const m = GK.match, u = m.user, team = u.team.onCourt.filter((p) => !p.user && !p.benched);
    if (!GK.llm.on('aiTalk')) return null;
    const sys = `${GK.llm.world}\nMid-game huddle moment. The player (on Kōyō Gakuen) said something to the team. Teammates: ${team.map((p) => `${p.id}: ${p.name} (${p.d.pos}, ${p.d.preset}, trust in player ${(p.d.trust + (p.trustDelta || 0)).toFixed(2)}, mood ${(p.d.mood || 0).toFixed(1)})`).join('; ')}. Score ${m.teams[0].score}-${m.teams[1].score}. Pick which tactic (if any) this maps to from: ${GK.ai.TALK_LABELS.map((l, i) => i + '=' + l).join(', ')}. Each teammate decides in character whether to listen. Reply JSON {"tactic": index or null, "replies": [{"id": id, "say": short line or null, "listens": true/false}]}.`;
    const r = await GK.llm.json(sys, text, { maxTokens: 260 });
    if (!r || !Array.isArray(r.replies)) return null;
    const lines = r.replies.map((x) => ({ p: team.find((p) => p.id === x.id), line: x.say })).filter((l) => l.p && l.line);
    const yes = r.replies.filter((x) => x.listens).length, ok = r.tactic != null && GK.ai.TALK_LABELS[r.tactic] && yes >= Math.ceil(team.length / 2);
    if (ok) GK.ai.applyTalk(r.tactic);
    return { lines, applied: ok ? GK.ai.TALK_LABELS[r.tactic] : null, ignored: r.tactic != null && !ok };
  };
})(window.GK);
// ---------------------------------------------------------------- the title
(function (GK) {
  const H = GK.hud, $ = (s) => document.querySelector(s), esc = GK.esc;
  H.title = function () {
    const ST = GK.settings;
    GK.mode = 'title';
    $('#hud').classList.add('hidden'); document.querySelector('#game').classList.remove('school');
    const card = H.modal(`<div class="ttl"><div class="logo">学生<span>GAKUSEI</span></div><div class="muted">光陽学園 · ${esc(GK.myLook().name)} · v${GK.VERSION}</div></div>
      <button class="btn big school" id="tSchool">🏫 School</button>
      <button class="btn big" id="tGo">🏀 Quick match ▶</button>
      <div class="qm"><div class="row wrap" id="tMode">${[1, 2, 3, 4, 5].map((n) => `<button class="chip2 ${ST.mode === n ? 'sel' : ''}" data-v="${n}">${n}v${n}</button>`).join('')}</div>
      <div class="row wrap" id="tMin">${[1, 2, 3, 5].map((n) => `<button class="chip2 ${ST.minutes === n ? 'sel' : ''}" data-v="${n}">${n} min</button>`).join('')}</div>
      <div class="row wrap" id="tDiff">${['easy', 'normal', 'hard'].map((n) => `<button class="chip2 ${ST.difficulty === n ? 'sel' : ''}" data-v="${n}">${n}</button>`).join('')}</div>
      <div class="muted small">1v1–3v3 are half court (FIBA 3x3 style: 12 s, clear the ball behind the arc).</div></div>
      <div class="tgrid"><button class="btn ghost" id="tChar">Your character</button><button class="btn ghost" id="tMus">Music</button><button class="btn ghost" id="tAI">AI ${GK.llm.hasKey() ? '●' : '○'}</button><button class="btn ghost" id="tHelp">Controls</button></div>
      <label class="tog"><input type="checkbox" id="tSnd" ${ST.sound ? 'checked' : ''}> Sound</label>`, 'title2');
    const chips = (id, key, conv) => card.querySelectorAll(`#${id} .chip2`).forEach((b) => (b.onclick = () => { ST[key] = conv(b.dataset.v); GK.saveSettings(); card.querySelectorAll(`#${id} .chip2`).forEach((x) => x.classList.toggle('sel', x === b)); }));
    chips('tMode', 'mode', Number); chips('tMin', 'minutes', Number); chips('tDiff', 'difficulty', String);
    card.querySelector('#tSnd').onchange = (e) => { ST.sound = e.target.checked; GK.saveSettings(); };
    card.querySelector('#tGo').onclick = () => { H.close(); GK.audio && GK.audio.unlock(); GK.mode = 'match'; GK.start({ mode: ST.mode, minutes: ST.minutes, difficulty: ST.difficulty }); };
    card.querySelector('#tSchool').onclick = () => { H.close(); GK.audio && GK.audio.unlock(); GK.school.start(); };
    card.querySelector('#tChar').onclick = () => H.customize(H.title);
    card.querySelector('#tMus').onclick = () => H.music(H.title);
    card.querySelector('#tAI').onclick = () => H.aiSettings(H.title);
    card.querySelector('#tHelp').onclick = () => H.help(H.title);
  };
  H.help = function (back) {
    const card = H.modal(`<h2>Controls</h2><div class="help">
      <p><b>Joystick</b>: move — all the way = sprint (eats your 1st breath). <b>Flick it twice</b> the same way = <b>DASH</b> (short, cheap cooldown, but chained dashes cost more and you're easy to strip).</p>
      <p><b>SHOOT</b>: hold, let go in the green. Hold past ½ s = pump fake (HOLD): press again to shoot, walk = steps, tap a name = pass. <b>Pass</b>: hold SHOOT and <b>slide toward a teammate's coloured marker</b>, release — hold longer = harder pass (weak hands can't catch a bullet).</p>
      <p><b>DRIBBLE</b>: hold = dribble in place, release = crossover you can bend. <b>STEAL</b>: tap = auto-aim at the ball, hold = longer reach + lunge. RUSH then STEAL = huge reach, but a miss leaves you stuck. Cooldown 5 s → 1 s with elite defence.</p>
      <p><b>JUMP</b>: where the stick points. RUSH then JUMP = higher with a bigger catch window (rebounds). <b>RUSH</b>: a steerable burst, 3 s cooldown. <b>DEFEND</b>: stance; on offense SCREEN (runners bounce off you); with the ball SHIELD (slow, back turned).</p>
      <p><b>BENCH</b> (top): ask the coach for a rest. <b>📣</b> calls, <b>Ⓐ</b> team talk, <b>Z</b> test Zone.</p></div>
      <div class="row end"><button class="btn" data-back id="hOk">Back</button></div>`);
    card.querySelector('#hOk').onclick = back;
  };
})(window.GK);
