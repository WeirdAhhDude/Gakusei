// Gakusei — menus: the title, your character (looks + radar), music, AI settings, matchups, and asking the coach.
'use strict';
(function (GK) {
  const H = GK.hud, S = GK.sprites;
  const $ = (s) => document.querySelector(s);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = GK.esc;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));

  // ---------------------------------------------------------------- your look (saved on this device)
  GK.defaultLook = () => ({ name: 'You', gender: 'm', skin: '#e8b48a', hair: '#1c1a1e', hairStyle: 'spiky', eye: '#d84a3a', glasses: false, band: '#b8232f', h: 184, playstyle: 'offBall', triggers: ['defender', 'playmaker'] });
  GK.myLook = () => {
    const S0 = GK.settings.look || {}, L = Object.assign(GK.defaultLook(), S0);
    if (!S0.triggers && Array.isArray(S0.traits)) L.triggers = S0.traits.filter((k) => GK.TRIGGERS[k]); // (0.5 saves: the Zone keys were "traits")
    if (!Array.isArray(L.ptraits)) L.ptraits = [];
    delete L.traits; return L;
  };
  const SKINS = ['#f8dcc0', '#f4d2b2', '#f0c8a0', '#e8b48a', '#e0a878', '#d0966a', '#b87a52', '#8a5a3a', '#6a4028'];
  const HAIRS = ['#151215', '#2a1e18', '#4a3020', '#6a4228', '#8a5a30', '#c89a50', '#e8c860', '#f08a30', '#d81f2a', '#b83a6a', '#2a3048', '#2a6ae8', '#3aa86a', '#e8e8ec', '#f4f4f8', '#8a8a90'];
  const EYES = ['#2a1c14', '#4a3a2a', '#5a8ad8', '#4ab8ff', '#6a9a5a', '#e8a030', '#d84a3a', '#9a5ad8', '#e8e8f0'];
  const BANDS = [null, '#b8232f', '#f4f4f4', '#1a1a22', '#e8b830', '#2a6ae8'];
  function preview(L, outfit, view, scale = 4) {
    const look = Object.assign({ jersey: GK.TEAMS.home.jersey, trim: GK.TEAMS.home.trim, shorts: GK.TEAMS.home.shorts, num: GK.TEAMS.home.num, n: 7, shoe: '#26262e', sock: '#f4f4f0' }, L, { outfit, h: L.h || 184, bulk: GK.bulkOf(GK.fixRadar(GK.settings.radar).physical, L.h || 184) });
    S.lookKey(look);
    const c = S.mk(S.CW, S.CH)[0]; S.compose(c, look, { view: view || 'front', pose: 'idle', t: 1, phase: 0, stride: 0 });
    const out = document.createElement('canvas'); out.width = 40 * scale; out.height = 58 * scale; out.className = 'pv';
    const x = out.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 8, 6, 40, 58, 0, 0, 40 * scale, 58 * scale);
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
      <label class="crow"><span>Height</span><input type="range" id="cH" min="160" max="217" step="1" value="${L.h || 184}"><b id="cHv">${((L.h || 184) / 100).toFixed(2)} m</b></label>
      <h3>Your radar <small class="muted">(100 everywhere if you want)</small></h3><div id="cRadar"></div>
      <h3>Traits & playstyle</h3><button class="btn ghost" id="cInfo">Traits, playstyle, portrait, Zone song…</button>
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
    card.querySelector('#cH').oninput = (e) => { L.h = +e.target.value; card.querySelector('#cHv').textContent = (L.h / 100).toFixed(2) + ' m'; draw(); };
    card.querySelector('#cInfo').onclick = () => {
      const R = GK.fixRadar(GK.settings.radar);
      GK.info.open({ id: 'you', name: L.name, sub: `#7 · ${((L.h || 184) / 100).toFixed(2)} m`, look: Object.assign({}, L, { outfit: null, jersey: GK.TEAMS.home.jersey, trim: GK.TEAMS.home.trim, shorts: GK.TEAMS.home.shorts, num: GK.TEAMS.home.num, n: 7 }), triggers: L.triggers, traits: L.ptraits, playstyle: L.playstyle, sp: L.sp, radar: R, editable: true,
        onChange: (o) => { L.triggers = o.triggers; L.ptraits = o.traits; L.playstyle = o.playstyle; L.sp = o.sp || null; GK.settings.look = L; GK.saveSettings(); }, back: () => H.customize(back) });
    };
    H.radarEditor(card.querySelector('#cRadar'), draw);
    card.querySelector('#cOk').onclick = back;
    draw();
  };

  // ---------------------------------------------------------------- the radar: no budget — every stat can go to 100 (not past it)
  H.radarEditor = function (box, onChange) {
    const ST = GK.settings; ST.radar = GK.fixRadar(ST.radar);
    const c = document.createElement('canvas'); c.width = 300; c.height = 300; c.style.width = '150px'; c.style.height = '150px';
    const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); const fake = { getContext: () => x, width: 150, height: 150 };
    box.innerHTML = '<div class="redit"><div class="rleft"></div><div class="rrows"></div></div><div class="muted small">60 is normal. The higher you go, the more each point is worth — near 100 it gets ridiculous (on purpose), and 98 vs 100 is barely different. <b>Shoot</b>: shots & pass accuracy · <b>Speed</b>: feet, rush, jump · <b>Defence</b>: steal/defend/block windows, steal cooldown, the defensive magnet · <b>Handle</b>: crossovers, agility (no sliding), invulnerability cooldown, catching · <b>Physical</b>: screens, contact, rebounds, how bulky you look.</div>';
    box.querySelector('.rleft').appendChild(c);
    const rows = box.querySelector('.rrows');
    const draw = () => {
      const R = ST.radar; H.drawRadar(fake, R, '#b8232f');
      rows.innerHTML = '';
      GK.RADAR.forEach(([k, l]) => {
        const r = h(`<div class="rrow"><span>${l}</span><button class="rb">−</button><b>${R[k]}</b><button class="rb">+</button><button class="rb mx">MAX</button></div>`);
        const [minus, plus, mx] = r.querySelectorAll('.rb');
        const step = (d) => { R[k] = GK.clamp(R[k] + d, 10, 100); GK.saveSettings(); draw(); onChange && onChange(); };
        minus.onclick = () => step(-5); plus.onclick = () => step(5); mx.onclick = () => step(100);
        rows.appendChild(r);
      });
    };
    draw();
  };

  // ---------------------------------------------------------------- music: sections, your Zone song, imports
  const ST0 = () => GK.settings;
  H.music = function (back) {
    const M = GK.music;
    const vm = Math.round((ST0().musicVol == null ? 0.8 : ST0().musicVol) * 100), vs = Math.round((ST0().sfxVol == null ? 0.8 : ST0().sfxVol) * 100);
    const card = H.modal(`<h2>Music & sound</h2>
      <div class="vols"><label class="vsnd"><span>Sound</span><input type="checkbox" id="vOn" ${GK.settings.sound ? 'checked' : ''}><b>${GK.settings.sound ? 'on' : 'off'}</b></label><label>🎵 Music <input type="range" min="0" max="100" value="${vm}" id="vMus"><b id="vMusN">${vm}</b></label><label>🔊 Sound effects <input type="range" min="0" max="100" value="${vs}" id="vSfx"><b id="vSfxN">${vs}</b></label></div>
      <p class="muted small"><b>G</b> games · <b>Z</b> the Zone · <b>W</b> the world (story, menus) · <b>★</b> your own Zone song (or 🎲 random). Characters can have their own Zone song in their info. Songs play shuffled.</p>
      <div class="slist"></div>
      <div class="row"><label class="btn ghost">＋ Import a song<input type="file" accept="audio/*" id="mImp" hidden></label><span class="muted small" id="mMsg"></span></div>
      <div class="row end"><button class="btn" data-back id="mOk">Done</button></div>`, 'wide');
    const list = card.querySelector('.slist');
    card.querySelector('#vOn').onchange = (e) => { GK.settings.sound = e.target.checked; GK.saveSettings(); e.target.nextElementSibling.textContent = e.target.checked ? 'on' : 'off'; GK.music && GK.music.setMode(GK.settings.sound ? (GK.match && GK.mode !== 'title' ? 'game' : 'world') : 'off'); };
    card.querySelector('#vMus').oninput = (e) => { GK.settings.musicVol = +e.target.value / 100; card.querySelector('#vMusN').textContent = e.target.value; GK.saveSettings(); };
    card.querySelector('#vSfx').oninput = (e) => { GK.settings.sfxVol = +e.target.value / 100; card.querySelector('#vSfxN').textContent = e.target.value; GK.audio && GK.audio.setVolume && GK.audio.setVolume(); };
    card.querySelector('#vSfx').onchange = () => { GK.saveSettings(); GK.audio && GK.audio.unlock && GK.audio.unlock(); GK.emit('sfx', 'swish'); };
    const draw = () => {
      const cur = M.zoneMine();
      list.innerHTML = `<label class="zsr"><input type="radio" name="zs" ${cur === 'random' ? 'checked' : ''}> 🎲 My Zone song: a random one from the Z list every time</label>` + M.library().map((s) => `<div class="srow2" data-id="${esc(s.id)}"><button class="sp">${M.pvf === s.id ? '■' : '▶'}</button><span class="sn">${esc(s.name)}${s.builtin ? '' : ' <small class="muted">(imported)</small>'}</span>
        <span class="secs">${['game', 'zone', 'world'].map((k) => `<button class="sec ${s.sections.includes(k) ? 'on' : ''}" data-k="${k}">${k[0].toUpperCase()}</button>`).join('')}</span>
        <label class="zs" title="My Zone song"><input type="radio" name="zs" ${s.id === cur ? 'checked' : ''} ${s.sections.includes('zone') ? '' : 'disabled'}>★</label>${s.builtin ? '' : '<button class="sdel">✕</button>'}</div>`).join('');
      list.querySelector('.zsr input').onchange = () => { GK.settings.zoneSong = 'random'; GK.saveSettings(); };
      list.querySelectorAll('.srow2').forEach((r) => {
        const id = r.dataset.id, song = M.library().find((x) => x.id === id);
        r.querySelector('.sp').onclick = async () => { await M.preview(id); draw(); };
        r.querySelectorAll('.sec').forEach((b) => (b.onclick = () => { const k = b.dataset.k, sec = song.sections.includes(k) ? song.sections.filter((x) => x !== k) : song.sections.concat([k]); M.setSections(id, sec); draw(); }));
        r.querySelector('.zs input').onchange = () => { GK.settings.zoneSong = id; GK.saveSettings(); };
        const del = r.querySelector('.sdel'); if (del) del.onclick = async () => { await M.remove(id); draw(); };
      });
    };
    card.querySelector('#mImp').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      card.querySelector('#mMsg').textContent = 'Importing…';
      try { await M.importFile(f, ['game']); card.querySelector('#mMsg').textContent = '✔ ' + f.name; } catch (err) { card.querySelector('#mMsg').textContent = 'Could not import that file.'; }
      draw();
    };
    card.querySelector('#mOk').onclick = () => { M.stopPreview(); back(); };
    draw();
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
      ${[['aiDuels', 'Duel trash talk'], ['aiCoach', 'Talking to the coach'], ['aiStudents', 'Talking to students'], ['aiRemember', 'Remember → writes their character sheet'], ['aiTalk', 'Ⓐ team talk'], ['aiPhone', '📱 Texting']].map(([k, l]) => `<label class="tog"><input type="checkbox" data-k="${k}" ${ST[k] !== false ? 'checked' : ''}> ${l}</label>`).join('')}
      <h3>Main story</h3>
      <label class="tog"><input type="checkbox" id="aStory" ${ST.story !== false ? 'checked' : ''}> You're a gaijin who just moved to Japan (your reputation starts low)</label>
      <textarea id="aStoryT" rows="4" placeholder="${esc(GK.llm.STORY)}">${esc(ST.storyText || '')}</textarea>
      <p class="muted small">Leave it empty to use the default premise (shown faded). Reputation right now: <b>${Math.round(GK.rep.score())}</b> — ${esc(GK.rep.tier(GK.rep.score()))}. <button class="btn small ghost" id="aRepReset">Reset reputation</button></p>
      <h3>Context rules</h3>
      <textarea id="aRules" rows="4" placeholder="Your own rules for every character, e.g. 'Everyone speaks casually. Swearing is fine. Mori secretly hates RED.'">${esc(ST.customRules || '')}</textarea>
      <p class="muted small">Added to every conversation and they override the defaults (like Mirehollow's rules).</p>
      <div class="crow"><span>Text speed</span><div class="row" id="aSpd">${['slow', 'normal', 'fast', 'instant'].map((k) => `<button class="chip2 ${(ST.textSpeed || 'normal') === k ? 'sel' : ''}" data-s="${k}">${k}</button>`).join('')}</div></div>
      <p class="muted small">This session: ${GK.llm.stats.calls} calls · ${GK.llm.stats.tokens} tokens${GK.llm.lastError ? ' · last error: ' + esc(GK.llm.lastError) : ''}</p>
      <div class="row end"><button class="btn" data-back id="aOk">Done</button></div>`);
    card.querySelector('#aKey').oninput = (e) => { ST.apiKey = e.target.value.trim(); GK.saveSettings(); };
    card.querySelector('#aModel').oninput = (e) => { ST.model = e.target.value.trim(); GK.saveSettings(); };
    card.querySelector('#aTemp').oninput = (e) => { ST.temperature = +e.target.value; card.querySelector('#aTv').textContent = ST.temperature; GK.saveSettings(); };
    card.querySelectorAll('.chip2[data-v]').forEach((b) => { b.classList.toggle('sel', (ST.thinking || 'off') === b.dataset.v); b.onclick = () => { ST.thinking = b.dataset.v; GK.saveSettings(); card.querySelectorAll('.chip2[data-v]').forEach((x) => x.classList.toggle('sel', x === b)); }; });
    card.querySelectorAll('input[data-k]').forEach((i) => (i.onchange = () => { ST[i.dataset.k] = i.checked; GK.saveSettings(); }));
    card.querySelector('#aStory').onchange = (e) => { ST.story = e.target.checked; GK.saveSettings(); };
    card.querySelector('#aStoryT').oninput = (e) => { ST.storyText = e.target.value; GK.saveSettings(); };
    card.querySelector('#aRules').oninput = (e) => { ST.customRules = e.target.value; GK.saveSettings(); };
    card.querySelectorAll('#aStoryT, #aRules').forEach((t) => t.addEventListener('keydown', (e) => e.stopPropagation()));
    card.querySelector('#aRepReset').onclick = () => { GK.store.del('rep'); GK.rep.state(); H.toast('Reputation reset'); H.aiSettings(back); };
    card.querySelectorAll('#aSpd .chip2').forEach((b) => (b.onclick = () => { ST.textSpeed = b.dataset.s; GK.saveSettings(); card.querySelectorAll('#aSpd .chip2').forEach((x) => x.classList.toggle('sel', x === b)); }));
    card.querySelector('#aList').onclick = async () => { card.querySelector('#aMsg').textContent = 'Loading…'; const ids = await GK.llm.listModels(); card.querySelector('#aModels').innerHTML = ids.map((i) => `<option value="${esc(i)}">`).join(''); card.querySelector('#aMsg').textContent = ids.length ? ids.length + ' models' : 'Could not load the list'; };
    card.querySelector('#aOk').onclick = back;
  };

  // ---------------------------------------------------------------- saving & backups (like Mirehollow)
  H.saves = function (back) {
    const B = GK.backup, native = GK.isNative();
    const card = H.modal(`<h2>Save & backup</h2>
      ${native ? `<p class="small">Auto-backup file: <b id="abName">—</b> <span class="muted" id="abLast"></span></p>
      <div class="row wrap"><button class="btn small" id="abPick">Choose auto-backup file…</button><button class="btn small ghost" id="abNow">Back up now</button><button class="btn small ghost" id="abLoad">Load from it</button></div>
      <p class="muted small">The game rewrites this one file every few minutes and when you leave the app. In the file picker, choose <b>Google Drive</b> (or another cloud app) and that's your cloud save.</p>` : '<p class="muted small">Auto-backup files need the Android app; restore points and export/import work here too.</p>'}
      <div class="row wrap"><button class="btn small ghost" id="bPts">⏪ Restore points</button><button class="btn small ghost" id="bExp">Export backup</button><label class="btn small ghost">Import backup<input type="file" id="bImp" accept=".json,application/json,text/plain,*/*" hidden></label></div>
      <p class="muted small">A backup holds everything: your character, radar, settings (never your API key), career, trust, reputation, all five story slots (people, phones, relationships, stats), avatar edits, chats, texts, portraits. Imported songs aren't included (they're big) — keep the files.</p>
      <div class="row end"><button class="btn" data-back id="bOk">Done</button></div>`, 'wide');
    const refresh = () => { const n = card.querySelector('#abName'); if (!n) return; n.textContent = B.autoName() || 'none'; const l = GK.store.get('lastAutoBackup', null); card.querySelector('#abLast').textContent = l ? `${l.ok ? 'last saved' : 'FAILED'} ${new Date(l.t).toLocaleString()}` : ''; };
    if (native) { refresh(); GK.on('autobackup', refresh); card.querySelector('#abPick').onclick = () => B.chooseAuto(); card.querySelector('#abNow').onclick = () => { B._lastAuto = 0; B.autoSave(true); H.toast('💾 Backing up…'); }; card.querySelector('#abLoad').onclick = async () => { try { importText(await B.readAuto()); } catch (e) { H.toast('Could not read the auto-backup file.'); } }; }
    const importText = async (text) => {
      const warn = B.compare(text);
      if (!confirm((warn ? warn + '\n\n' : '') + 'Replace everything on this phone with this backup? (What you have now is saved as a restore point first.)')) return;
      try { await B.snapshot('before import'); await B.import(text); H.toast('✔ Backup loaded'); setTimeout(() => location.reload(), 600); } catch (e) { H.toast('That does not look like a Gakusei backup.'); }
    };
    card.querySelector('#bExp').onclick = async () => { const n = await B.export(); H.toast(native ? `Choose where to save it (${n} portrait${n === 1 ? '' : 's'} included)` : 'Backup downloaded', 3); };
    card.querySelector('#bImp').onchange = (e) => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => importText(String(rd.result)); rd.readAsText(f); };
    card.querySelector('#bPts').onclick = () => {
      const pts = B.points();
      const c2 = H.modal(`<h2>Restore points</h2><p class="muted small">Snapshots kept inside the app (the last 8): daily, and before every import.</p><div class="col">${pts.map((p) => `<button class="btn ghost" data-k="${p.key}">${new Date(p.t).toLocaleString()} · ${esc(p.reason)} · ${p.games} games · ${p.cast} people</button>`).join('') || '<p class="muted">None yet.</p>'}</div><div class="row end"><button class="btn ghost" id="rpNow">Make one now</button><button class="btn" data-back id="rpB">Back</button></div>`, 'wide');
      c2.querySelectorAll('[data-k]').forEach((b) => (b.onclick = async () => { if (!confirm('Go back to this restore point? (What you have now becomes a restore point too.)')) return; await B.snapshot('before restoring'); await B.restore(b.dataset.k); H.toast('✔ Restored'); setTimeout(() => location.reload(), 600); }));
      c2.querySelector('#rpNow').onclick = async () => { await B.snapshot('by hand'); H.toast('Restore point saved'); H.saves(back); };
      c2.querySelector('#rpB').onclick = () => H.saves(back);
    };
    card.querySelector('#bOk').onclick = back;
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
  const HAYAMI = { id: 'coach', name: 'Coach Hayami', persona: 'the strict but fair head coach of Kōyō Gakuen\'s basketball team; few words, demanding, notices effort; he has his own opinion of the player', look: { skin: '#e0a878', hair: '#8a8a90', hairStyle: 'neat', eye: '#2a1c14', glasses: true, jersey: '#1d2b5a', trim: '#e8b830', shorts: '#1d2b5a', num: '#e8b830', n: '', h: 176 } };
  S.lookKey(HAYAMI.look);
  // whoever coaches your side: Seirin has Riko, everyone else has Hayami
  const COACH = new Proxy({}, { get: (_, k) => { const m = GK.match, R = GK.SEIRIN_STAFF && GK.SEIRIN_STAFF.riko; const seirin = m && m.teams[0].def.school === 'seirin' && R; const c = seirin ? { id: 'riko', name: R.name, persona: R.persona, look: GK.lookWithEdits('riko', Object.assign({ jersey: '#f4f2ec', trim: '#1a1a1e', shorts: '#f0eee8', num: '#c8202c', n: '' }, R.look)) } : HAYAMI; if (!c.look.key) S.lookKey(c.look); return c[k]; } });
  H.coach = function () {
    const m = GK.match, u = m && m.user; if (!m || !u || m.phase === 'over' || m.autoplay || GK.chat.active) return;
    const wantsOut = !u.benched;
    const offline = () => wantsOut ? (u.b2 < 70 || u.b1 < 25 || u.injT > 0 || u.cramp || u.st.pf >= 4 || Math.random() < 0.2) : (u.b2 > 40 || Math.random() < 0.4);
    // the decision only lands once he's finished talking: then you get the button (nothing gets cut off)
    const decide = (yes) => GK.chat.ctl.setQuick([{ label: yes ? (wantsOut ? 'Sit down 🪑' : 'Check in ▶') : 'Okay…', cls: 'go', fn: (c) => { c.close(); if (!yes) return; if (wantsOut) m.benchUser('rest'); else { m.userBenchT = 0; m.unbenchUser(); } } }]);
    const facts = `The player (${GK.llm.playerName()}) is ${wantsOut ? 'asking to be subbed out to rest' : 'on the bench, asking to go back in'}. Their 1st breath ${Math.round(u.b1)}%, 2nd breath ${Math.round(u.b2)}%${u.injT > 0 ? ', a tweaked ankle' : ''}${u.cramp ? ', a cramp' : ''}.`;
    const coach = { id: 'coach', name: COACH.name, look: COACH.look, outfit: COACH.id === 'riko' ? 'sailor' : null, sub: `${m.teams[0].def.name} · head coach`, col: '#e8b830' };
    GK.chat.open({
      members: [coach].concat(m.teams[0].bench.filter((p) => !p.user).slice(0, 4).map((p) => GK.qte.member(p))), title: 'THE BENCH', logTitle: `${COACH.name} · ${m.teams[0].score}-${m.teams[1].score}, ${GK.fmtClock(m.clock)}`,
      opener: [{ who: 'coach', say: wantsOut ? 'What is it? You want out?' : 'You want back in already?' }],
      placeholder: wantsOut ? 'e.g. I need a breather, my legs are gone' : 'e.g. I\'m good, put me back in',
      quick: [{ label: wantsOut ? 'I need a rest' : 'Put me back in', cls: 'go', fn: (c) => c.send(wantsOut ? 'Coach, I need a rest.' : 'Coach, put me back in.') }, { label: 'Never mind', cls: 'alt', fn: (c) => c.close() }],
      onSend: async (text, to, ctl) => {
        // talking to someone on the bench (not the coach)
        const mate = to && to !== 'coach' && m.teams[0].bench.find((p) => p.id === to);
        if (mate) {
          if (GK.llm.on('aiCoach')) { const r = await GK.llm.group({ members: [{ id: mate.id, name: mate.name.replace(/ #\d+$/, ''), persona: GK.qte.persona(mate) + ' Right now: sitting on the bench during the game, watching.' }], setting: `On the bench mid-game (${m.teams[0].score}-${m.teams[1].score}). The player sits down next to them and talks.`, context: GK.llm.matchContext(m), history: ctl.c ? ctl.c.lines.slice(-8).map((l) => ({ who: l.who === 'player' ? GK.llm.playerName() : l.who, text: l.text })) : [], text, to: mate.id, maxWords: 24 }); if (r) return r; }
          return { lines: [{ who: mate.id, say: GK.pick(['Their defense is collapsing on the drive — kick it out.', 'Drink some water, you look dead.', 'I want to get back out there…', 'Watch their #' + (((m.teams[1].onCourt[0] || {}).d || {}).num || 4) + ', he keeps going left.', 'Hah. Nice game so far.']) }] };
        }
        // the coach knows the whole roster: who's on the floor, who's on the bench, who's tired, hurt or in foul trouble
        const T0 = m.teams[0], line = (p) => `${p.user ? GK.llm.playerName() + ' (the player)' : p.name.replace(/ #\d+$/, '')} [id ${p.id}] #${p.d.num} ${p.d.pos}, breath ${Math.round(p.b1)}%/${Math.round(p.b2)}%${p.st.pf ? ', ' + p.st.pf + ' fouls' : ''}${p.injT > 0 ? ', hurt' : ''}${p.fouledOut ? ', OUT of the game' : ''}, ${p.st.pts} pts`;
        const roster = `YOUR TEAM (${T0.def.name}) — on the floor: ${T0.onCourt.map(line).join('; ')}. On the bench: ${T0.bench.map(line).join('; ') || 'nobody'}.`;
        const subIn = (inn, out) => { if (!inn || !out || inn.fouledOut || out === inn) return false; if (inn.user) { m.userBenchT = 0; m.unbenchUser(); return true; } if (out.user) { m.benchUser('rest'); return true; } (GK.sideline ? GK.sideline.queue(m, out, inn, 'coach\'s call') : m.substitute(out, inn, 'coach\'s call')); return true; };
        const all = T0.onCourt.concat(T0.bench), byId = (id) => all.find((p) => p.id === id);
        if (GK.llm.on('aiCoach')) {
          const r = await GK.llm.group({ members: [{ id: 'coach', name: COACH.name, persona: COACH.persona + ' You are the head coach: you know every player on your roster by name, and you always answer the player.' }], setting: 'Mid-game, at the bench. ' + facts + ' ' + roster + ' Decide like a real coach: you can refuse, or not decide yet. The player may also ask about OTHER players (who should come in or go out) — you can make that substitution yourself with "sub".', context: GK.llm.matchContext(m), history: ctl.c.lines.map((l) => ({ who: l.who === 'player' ? GK.llm.playerName() : COACH.name, text: l.text })), text, maxWords: 34, extra: 'The coach ALWAYS replies with one or two lines.', keys: ', "decision": "yes"|"no"|"undecided" (about the player\'s own request), "sub": {"in": id or null, "out": id or null}' });
          if (r) {
            const d = r.data || {}; let done = null;
            if (d.sub && d.sub.in && d.sub.out) { const inn = byId(d.sub.in), out = byId(d.sub.out); if (inn && out && T0.bench.includes(inn) && T0.onCourt.includes(out) && subIn(inn, out)) done = `🔁 ${inn.user ? 'You' : inn.name.replace(/ #\d+$/, '')} in for ${out.user ? 'you' : out.name.replace(/ #\d+$/, '')}`; }
            const lines = r.lines.length ? r.lines : [{ who: 'coach', say: GK.pick(['Hm. Let me think.', 'Focus on the game.', 'We\'ll see.']) }];
            if (done) lines.push({ who: 'narrator', say: done });
            return { lines, after: d.decision === 'yes' || d.decision === 'no' ? () => decide(d.decision === 'yes') : null };
          }
        }
        // offline: asking about a teammate by name (put him in / take him out)
        const named = all.find((p) => !p.user && p.name.replace(/ #\d+$/, '').toLowerCase().split(' ').some((w) => w.length > 2 && text.toLowerCase().includes(w)));
        if (named) {
          const wantIn = T0.bench.includes(named), tired = T0.onCourt.filter((p) => !p.user).sort((a, b) => a.b2 + a.b1 - b.b2 - b.b1)[0];
          if (/in\b|enter|put|sub|play|bench|come/i.test(text)) {
            if (wantIn && tired && !named.fouledOut && named.b2 > 30) { subIn(named, tired); return { lines: [{ who: 'coach', say: `${named.name.replace(/ #\d+$/, '')}, go in for ${tired.name.replace(/ #\d+$/, '')}.` }, { who: 'narrator', say: '🔁 Substitution' }] }; }
            return { lines: [{ who: 'coach', say: wantIn ? `${named.name.replace(/ #\d+$/, '')} stays on the bench for now.` : `${named.name.replace(/ #\d+$/, '')} is already out there. Play with him.` }] };
          }
          return { lines: [{ who: 'coach', say: wantIn ? `${named.name.replace(/ #\d+$/, '')}? He's on the bench, resting.` : `${named.name.replace(/ #\d+$/, '')} is on the floor with you.` }] };
        }
        const yes = /tired|rest|bench|sub|breath|ankle|hurt|cramp|break|back in|put me|ready|let me|play/i.test(text) ? offline() : null;
        if (yes == null) return { lines: [{ who: 'coach', say: GK.pick(['Spit it out.', 'Focus on the game.', '…what?']) }] };
        const say = wantsOut ? (yes ? GK.pick(['Fine. Sit. Breathe.', 'Okay — get water, you\'re going back in soon.', 'Sit down. Watch from here.']) : GK.pick(['No. Toughen up, we need you out there.', 'Not now. Push through it.', 'You\'re fine. Get back out there.'])) : (yes ? GK.pick(['Alright. Go — show me something.', 'Okay, go check in.']) : GK.pick(['Not yet. You\'re still gassed.', 'Sit. I\'ll tell you when.']));
        return { lines: [{ who: 'coach', say }], after: () => decide(yes) };
      },
    });
  };
  H.COACH = COACH;

  // ---------------------------------------------------------------- Ⓐ team talk through the AI (falls back to patterns)
  GK.ai.teamTalkAI = async function (text, to, lines) {
    const m = GK.match, u = m.user, team = u.team.onCourt.filter((p) => !p.user && !p.benched);
    if (!GK.llm.on('aiTalk')) return null;
    const pn = GK.llm.playerName();
    const r = await GK.llm.group({
      members: team.map((p) => ({ id: p.id, name: p.name, persona: `${GK.qte.persona(p)}; trust in ${pn}: ${(p.d.trust + (p.trustDelta || 0)).toFixed(2)} (0 = none, 1 = total), mood ${(p.d.mood || 0).toFixed(1)}` })),
      setting: `A quick team talk mid-game — the game is frozen. ${pn} (the player, on ${m.teams[0].def.name}) talks to the teammates on the court.`,
      context: GK.llm.matchContext(m), history: (lines || []).map((l) => ({ who: l.who === 'player' ? pn : (team.find((p) => p.id === l.who) || {}).name || l.who, text: l.text })), text, to, maxWords: 24,
      extra: `If the player asks for a change of plan, map it to one of these tactics: ${GK.ai.TALK_LABELS.map((l, i) => i + '=' + l).join(', ')}. Each teammate decides in character whether to go along with it.`,
      keys: ', "tactic": index or null, "listens": {"id": true|false}',
    });
    if (!r) return null;
    const out = r.lines.map((x) => ({ p: team.find((p) => p.id === x.who), line: x.say })).filter((l) => l.p);
    const d = r.data || {}, L = d.listens || {}, yes = team.filter((p) => L[p.id] !== false).length;
    const ok = d.tactic != null && GK.ai.TALK_LABELS[d.tactic] && yes >= Math.ceil(team.length / 2);
    if (ok) GK.ai.applyTalk(d.tactic);
    return { lines: out, applied: ok ? GK.ai.TALK_LABELS[d.tactic] : null, ignored: d.tactic != null && !ok };
  };
})(window.GK);
// ---------------------------------------------------------------- the title
(function (GK) {
  const H = GK.hud, $ = (s) => document.querySelector(s), esc = GK.esc;
  H.title = function () {
    if (GK.story && GK.story.on) GK.story.stop();
    GK.mode = 'title';
    $('#hud').classList.add('hidden'); document.querySelector('#game').classList.remove('school');
    const tour = GK.tourney.state() && GK.tourney.state().champion == null;
    const icon = (id, ic, label, extra = '') => `<button class="tic" id="${id}"><i>${ic}</i><span>${label}</span>${extra}</button>`;
    const card = H.modal(`<div class="ttl"><div class="logo">学生<span>GAKUSEI</span></div><div class="tsub">${esc(GK.myLook().name)} · v${GK.VERSION}</div></div>
      <button class="btn big school" id="tSchool">📖 Story</button>
      <button class="btn big" id="tGo">🏀 Quick match</button>
      <div class="tpair"><button class="btn ghost" id="tTour">🏆 Tournament${tour ? ' ▸' : ''}</button><button class="btn ghost" id="tChars">📚 Characters</button></div>
      <div class="ticons">${icon('tChar', '👤', 'You')}${icon('tMus', GK.settings.sound ? '🔊' : '🔇', 'Sound')}${icon('tAI', '🤖', 'AI', `<em class="dot ${GK.llm.hasKey() ? 'on' : ''}"></em>`)}${icon('tTro', '🏅', 'Trophies')}${icon('tHelp', '🎮', 'Controls')}${icon('tPhone', '📱', 'Phone', '<em class="phBadge"></em>')}${icon('tLog', '📜', 'Chats')}${icon('tSave', '💾', 'Save')}${icon('tRep', '⭐', 'Rep ' + Math.round(GK.rep.score()))}</div>`, 'title2');
    card.querySelector('#tGo').onclick = () => { GK.audio && GK.audio.unlock(); H.quickSetup(); };
    card.querySelector('#tChars').onclick = () => GK.charList(() => H.title());
    card.querySelector('#tTro').onclick = () => GK.trophies.show(() => H.title());
    card.querySelector('#tTour').onclick = () => { GK.audio && GK.audio.unlock(); if (GK.tourney.state()) GK.tourney.show(); else GK.tourney.setup(() => H.title()); };
    card.querySelector('#tSchool').onclick = () => { H.close(); GK.audio && GK.audio.unlock(); (GK.story ? GK.story.slots() : GK.school.start()); };
    card.querySelector('#tChar').onclick = () => H.customize(H.title);
    card.querySelector('#tMus').onclick = () => H.music(H.title);
    card.querySelector('#tAI').onclick = () => H.aiSettings(H.title);
    card.querySelector('#tHelp').onclick = () => H.help(H.title);
    card.querySelector('#tPhone').onclick = () => GK.phone.open(H.title);
    card.querySelector('#tLog').onclick = () => GK.chat.openLog(true);
    card.querySelector('#tSave').onclick = () => H.saves(H.title);
    card.querySelector('#tRep').onclick = () => { const st = GK.rep.state(); const c2 = H.modal(`<h2>Reputation</h2><p><b>${Math.round(st.score)}</b> / 100 — ${esc(GK.rep.tier(st.score))}</p>${GK.settings.story !== false ? '<p class="muted small">You\'re the gaijin transfer student. People make up their minds about you from what you do — it\'s slow to earn and quick to lose.</p>' : ''}<p class="small">${GK.rep.knownFor().length ? 'Known as: ' + esc(GK.rep.knownFor().join(', ')) : 'Nobody knows much about you yet.'}</p><div class="log">${st.deeds.slice().reverse().map((d) => `<div><b>${d.n > 0 ? '+' : ''}${d.n}</b> ${esc(d.why)}</div>`).join('') || '<p class="muted">Nothing yet.</p>'}</div><div class="row end"><button class="btn" data-back id="rpOk">Back</button></div>`, 'wide'); c2.querySelector('#rpOk').onclick = H.title; };
    GK.phone.updateBadge();
    GK.music.setMode('world');
  };
  // ---------------------------------------------------------------- quick match: the setup on its own screen
  H.quickSetup = function () {
    const ST = GK.settings;
    const chips = (id, list, cur, fmt) => `<div class="qrow" id="${id}">${list.map((v) => `<button class="chip2 ${cur === v ? 'sel' : ''}" data-v="${v}">${fmt ? fmt(v) : v}</button>`).join('')}</div>`;
    const opts = (sel) => GK.TEAM_CHOICES.map(([l, k]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${esc(l)}</option>`).join('');
    const card = H.modal(`<h2>🏀 Quick match</h2>
      <div class="qfield"><span>Your team</span><select id="tHome">${opts(ST.homeTeam || 'home')}</select></div>
      <div class="qfield"><span>Against</span><select id="tAway">${opts(ST.awayTeam || 'away')}</select></div>
      <div class="qfield"><span>Players</span>${chips('tMode', [1, 2, 3, 4, 5], ST.mode, (n) => n + 'v' + n)}</div>
      <div class="qfield"><span>Length</span>${chips('tMin', [1, 2, 3, 5], ST.minutes, (n) => n + ' min')}</div>
      <div class="qfield"><span>Level</span>${chips('tDiff', ['easy', 'normal', 'hard'], ST.difficulty)}</div>
      <div class="qfield"><span>Court</span><select id="tCourt">${[['arena', 'Arena'], ['host', 'Your school\'s gym'], ['away', 'Their school\'s gym'], ['seirin', 'Seirin gym'], ['street', 'Street court']].map(([k, l]) => `<option value="${k}" ${(ST.court || 'arena') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <p class="muted small" id="qNote"></p>
      <div class="row end"><button class="btn ghost" data-back id="qBack">Back</button><button class="btn" id="qGo">Tip off ▶</button></div>`, 'qcard');
    const note = () => { card.querySelector('#qNote').textContent = ST.mode <= 3 ? 'Half court, FIBA 3x3 rules: 12-second clock, clear the ball behind the arc.' : 'Full court, FIBA rules.'; };
    const bind = (id, key, conv) => card.querySelectorAll(`#${id} .chip2`).forEach((b) => (b.onclick = () => { ST[key] = conv(b.dataset.v); GK.saveSettings(); card.querySelectorAll(`#${id} .chip2`).forEach((x) => x.classList.toggle('sel', x === b)); note(); }));
    bind('tMode', 'mode', Number); bind('tMin', 'minutes', Number); bind('tDiff', 'difficulty', String); note();
    ['tHome', 'tAway', 'tCourt'].forEach((id, i) => (card.querySelector('#' + id).onchange = (e) => { ST[['homeTeam', 'awayTeam', 'court'][i]] = e.target.value; GK.saveSettings(); }));
    card.querySelector('#qBack').onclick = () => H.title();
    card.querySelector('#qGo').onclick = () => { H.close(); GK.audio && GK.audio.unlock(); GK.mode = 'match'; GK.start({ mode: ST.mode, minutes: ST.minutes, difficulty: ST.difficulty, homeTeam: ST.homeTeam || 'home', awayTeam: ST.awayTeam || 'away', court: ST.court && ST.court !== 'arena' ? ST.court : null }); };
  };
  H.help = function (back, tab) {
    const K = (k, t) => `<div class="hk"><b>${k}</b><span>${t}</span></div>`;
    const TABS = {
      move: ['🕹|Move', K('Joystick', 'Move. All the way = sprint (uses 1st breath).') + K('Flick across', 'Swing the stick to the other side quickly = <b>dash</b> that way.') + K('RUSH', 'Steerable burst, 3 s cooldown.') + K('JUMP', 'Toward the stick. RUSH → JUMP = higher, for rebounds.') + K('Breath', 'Low 2nd breath = slower. 1st at zero = you gasp until 30 %. 2nd at zero = you faint.')],
      ball: ['🏀|Ball', K('SHOOT', 'Hold, let go in the green.') + K('Pump fake', 'Hold past ½ s, then press again to shoot.') + K('Pass', 'While holding SHOOT, push the button out toward a teammate (coloured dots). Hold longer = harder pass.') + K('Name chips', 'Tap a teammate\'s chip = perfect pass.') + K('Fadeaway', 'Dash while holding SHOOT.') + K('DRIBBLE', 'Hold = dribble in place, release = crossover. Its safe window has a cooldown (5 s → 1 s with elite handle).') + K('SP1 / SP2', 'Your SP bag: two special moves, each with its own cooldown (halved in the Zone). Pick a bag in your character\'s info.')],
      def: ['🛡|Defend', K('DEFEND', 'Stance. On offence = screen, with the ball = shield.') + K('STEAL', 'Tap = auto lunge, hold = longer reach. RUSH → STEAL = huge reach, but a miss leaves you stuck.') + K('Ring colours', '<b class="g">green</b> in reach · <b>white</b> too far · <b class="o">orange</b> cooling down · <b class="r">red ✕</b> untouchable.') + K('Feet', 'Your feet follow the handler on their own: barely at low DEFENCE, glued on at 100.') + K('Lost duel', 'You freeze for 2 s (blue).')],
      talk: ['💬|Talk', K('Ⓐ (red)', 'Talk to whoever\'s closest. Pick a portrait or switch To: team / them.') + K('📣', 'Quick calls (screen, iso, press…).') + K('Agreements', 'What players agree to really happens: feeding you, doubling, hard fouls… and a *punch* starts a fight.') + K('BENCH', 'Walk to your bench to talk to the coach and the subs, or ask for a rest.') + K('TIMEOUT', 'Subs, tactics and a team huddle.')],
      story: ['📖|Story', K('Move', 'Touch anywhere: the joystick appears under your finger.') + K('Ⓐ', 'Talk / use (beds, shops, vending machines, courts).') + K('Hold Ⓐ', 'Say something to everyone around you.') + K('School', 'Class 8:30 in 1-B. Practice 15:30 in the gym on weekdays.') + K('Games', 'Practice games on Sundays at 10:00. Sleep at home to skip the night.')],
    };
    let cur = tab && TABS[tab] ? tab : 'move';
    const card = H.modal(`<h2>🎮 Controls</h2><div class="htabs">${Object.entries(TABS).map(([k, [l]]) => `<button class="chip2 ${k === cur ? 'sel' : ''}" data-k="${k}"><i>${l.split('|')[0]}</i>${l.split('|')[1]}</button>`).join('')}</div><div class="hbody"></div>
      <div class="row end"><button class="btn" data-back id="hOk">Back</button></div>`, 'helpc');
    const body = card.querySelector('.hbody'), show = () => { body.innerHTML = TABS[cur][1]; card.querySelectorAll('.htabs .chip2').forEach((b) => b.classList.toggle('sel', b.dataset.k === cur)); };
    card.querySelectorAll('.htabs .chip2').forEach((b) => (b.onclick = () => { cur = b.dataset.k; show(); }));
    show();
    card.querySelector('#hOk').onclick = back;
  };
})(window.GK);
