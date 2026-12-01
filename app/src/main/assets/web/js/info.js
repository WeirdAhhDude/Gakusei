// Gakusei — the INFO screen for any character (you, teammates, opponents, the Seirin club, people you met): their
// portrait (import a picture — transparent PNGs keep their transparency — then size and move it), their PIXEL AVATAR
// (hair, colours, face, glasses, height — editable for anyone), TRIGGERS (what can put them in the Zone), TRAITS
// (personality the game acts on), PLAYSTYLE (how they play), the radar, their own Zone song, and a description the AI
// reads. Everything here is saved (and goes into backups).
'use strict';
(function (GK) {
  const H = GK.hud, esc = GK.esc;
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  // per-character edits (portrait size/offset, Zone song, avatar look, traits, notes) — the pictures live in IndexedDB
  GK.edits = GK.store.get('charEdits', {});
  GK.portraits = {};
  GK.loadPortraits = async function () { for (const k of await GK.idb.keys()) if (String(k).startsWith('portrait_')) GK.portraits[String(k).slice(9)] = await GK.idb.get(k); };
  // a second portrait for games (in their jersey): 'id@game' — used on the court, on the bench, in duels and cut-ins
  // in a game: their jersey portrait, else their usual one, else the default "players" picture (boys / girls)
  // an SP bag, described: its name, then both moves
  const spBagHtml = (k) => { const b = GK.SP_BAGS && GK.SP_BAGS[k]; if (!b) return '<span class="muted">None.</span>'; const one = (x, n) => `<p class="spl"><b>SP${n} · ${esc(GK.SP[x].name)}</b> ${esc(GK.SP[x].jp)} · ${GK.SP[x].cd} s<br>${esc(GK.SP[x].desc)}</p>`; return `<p><b>${esc(b.name)}</b> <span class="muted">(cooldowns are halved in the Zone)</span></p>` + one(k, 1) + one(b.sp2, 2); };
  GK.pinfoGame = (id, fem) => {
    if (GK.portraits[id + '@game']) return GK.pinfo(id + '@game');
    if (GK.portraits[id]) return GK.pinfo(id);
    const p = GK.match && GK.match.players && GK.match.players.find((x) => x.id === id);
    if (p && p.user) return GK.pinfo(id);
    if (fem == null) fem = !!(p && p.d && p.d.fem);
    const g = fem ? '_players_f' : '_players_m';
    return GK.portraits[g] ? GK.pinfo(g) : GK.pinfo(id);
  };
  GK.pinfo = (id) => { const e = GK.edits[id] || {}; return { portrait: GK.portraits[id] || null, pScale: e.pScale || 1, pX: e.pX || 0, pY: e.pY || 0, zoneSong: e.zoneSong || null }; };
  GK.setEdit = (id, data) => { GK.edits[id] = Object.assign({}, GK.edits[id] || {}, data); GK.store.set('charEdits', GK.edits); };
  GK.on('restored', () => { GK.edits = GK.store.get('charEdits', {}); GK.portraits = {}; GK.loadPortraits(); });
  // read a picture: keep PNG transparency, cap the size so it stays light
  GK.readPicture = (file) => new Promise((res, rej) => {
    const rd = new FileReader();
    rd.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const png = /png|webp|gif/i.test(file.type); res(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9)); }; img.onerror = rej; img.src = rd.result; };
    rd.onerror = rej; rd.readAsDataURL(file);
  });

  const SKINS = ['#fbe6d2', '#f8dcc0', '#f4d2b2', '#f0c8a0', '#ecc29c', '#e8b48a', '#e0a878', '#d0966a', '#b87a52', '#a8724a', '#8a5a3a', '#6a4028'];
  const HAIRS = ['#151215', '#2a1e18', '#3a2a22', '#5a3a22', '#6a4228', '#8a5a30', '#c89a50', '#f0d040', '#e8c860', '#d8d4cc', '#f4f4f4', '#a8222a', '#c8202c', '#f08ab8', '#7a4ab8', '#2a6ae8', '#8cc8ee', '#1f2a5a', '#2a8a4a', '#e88a2a'];
  const EYES = ['#2a1c14', '#3a2a1a', '#5a3a22', '#2a2a3a', '#5a8ad8', '#7ab8e8', '#2a8a4a', '#6a9a5a', '#c8202c', '#e8b830', '#9a5ad8', '#e86a9a'];
  const sw = (list, cur, key) => `<div class="swatches" data-k="${key}">${list.map((c) => `<button class="avs ${c === cur ? 'on' : ''}" data-v="${c}" style="background:${c}"></button>`).join('')}<label class="avs pick" title="Any colour">🎨<input type="color" value="${/^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#888888'}" hidden></label></div>`;

  const I = (GK.info = {});
  // o = { id, name, sub, look, outfit, triggers, traits, playstyle, radar, bio, extra (html), editable (you), back, onChange }
  I.open = function (o) {
    const pi = GK.pinfo(o.id), ed = GK.edits[o.id] || {};
    const hasZone = (o.triggers || []).length > 0 || o.id === 'you';
    const songs = GK.music ? GK.music.library().filter((s) => s.sections.includes('zone')) : [];
    const traits = () => (o.editable ? o.traits || [] : Array.isArray((GK.edits[o.id] || {}).traits) ? GK.edits[o.id].traits : o.traits || []);
    const card = H.modal(`<div class="info">
      <div class="ipv"><div class="iframe"><img id="iImg"></div></div>
      <div class="ihead"><h2>${esc(o.name)}</h2><p class="muted">${esc(o.sub || '')}</p></div>
      <div class="islot"><button data-s="" class="on">👕 Outside games</button><button data-s="@game">🏀 In games (jersey)</button></div>
      <div class="iedit"><label class="btn small ghost">🖼 Import picture<input type="file" accept="image/*" id="iFile" hidden></label><button class="btn small ghost" id="iClear">Use the pixel art</button>${o.look && !o.look.dog ? '<button class="btn small" id="iAvatar">🎨 Edit avatar</button>' : ''}</div>
      <div class="isl"><label>Size <input type="range" id="iS" min="0.4" max="2.4" step="0.05" value="${pi.pScale}"></label><label>Left/right <input type="range" id="iX" min="-60" max="60" step="1" value="${pi.pX}"></label><label>Up/down <input type="range" id="iY" min="-60" max="60" step="1" value="${pi.pY}"></label></div>
      ${o.noBall ? '' : `<h3>Triggers <small class="muted">what can put them in the Zone</small></h3><div id="iTrig" class="itraits"></div>`}
      <h3>Traits <small class="muted">personality — the game acts on these${o.editable ? '' : ' (tap to change)'}</small></h3><div id="iTraits" class="itchips"></div>
      ${o.noBall ? '' : '<h3>Playstyle <small class="muted">how they play</small></h3><div id="iPS"></div>'}
      ${o.noBall ? '' : `<h3>SP bag <small class="muted">two special moves: SP1 and SP2</small></h3><div id="iSP">${o.editable ? `<select id="iSPs"><option value="">— none —</option>${Object.entries(GK.SP_BAGS || {}).map(([k, b]) => `<option value="${k}" ${o.sp === k ? 'selected' : ''}>${esc(b.name)} — ${esc(GK.SP[k].name)} / ${esc(GK.SP[b.sp2].name)}</option>`).join('')}</select>` : ''}<div class="small" id="iSPd">${spBagHtml(o.sp)}</div></div>`}
      ${o.radar ? '<h3>Radar</h3><div class="irad"></div>' : ''}
      ${hasZone ? `<h3>Zone song</h3><select id="iZone"><option value="">${o.id === 'you' ? 'My Zone song (Music settings)' : '— none (default) —'}</option>${songs.map((s) => `<option value="${esc(s.id)}" ${pi.zoneSong === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>` : ''}
      ${o.bio ? `<h3>Info</h3><div class="ibio">${o.bio}</div>` : ''}
      ${o.id !== 'you' ? `<h3>Description <small class="muted">the AI reads this when they talk</small></h3><textarea id="iDesc" rows="3" maxlength="600" placeholder="Anything about who they are, how they talk, what they want…">${esc(ed.desc || '')}</textarea><button class="btn small ghost" id="iFill">✨ Auto-fill with AI${GK.llm.hasKey() ? '' : ' (needs a key)'}</button>` : ''}
      ${o.extra || ''}
      <div class="row end"><button class="btn" data-back id="iOk">Back</button></div></div>`, 'wide infoCard');
    const img = card.querySelector('#iImg'), frame = card.querySelector('.iframe');
    const lookNow = () => (o.editable ? o.look : GK.lookWithEdits(o.id, o.look || {}));
    let slot = ''; const pid = () => o.id + slot;
    const paint = () => {
      const p = GK.pinfo(pid()), base = slot ? GK.pinfo(o.id) : null, src = p.portrait || (base && base.portrait) || GK.chat.portrait({ look: slot ? Object.assign({}, lookNow(), { outfit: null }) : lookNow(), outfit: slot ? null : o.outfit }).src;
      img.src = src; img.className = p.portrait ? 'art' : 'pixel';
      img.style.scale = p.pScale; img.style.translate = `${p.pX}% ${p.pY}%`;
      frame.classList.toggle('custom', !!p.portrait);
    };
    card.querySelector('#iFile').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const url = await GK.readPicture(f); GK.portraits[pid()] = url; await GK.idb.set('portrait_' + pid(), url); GK.setEdit(pid(), { custom: true }); paint(); H.toast(slot ? 'In-game portrait saved' : 'Portrait saved'); } catch (err) { H.toast('Could not read that picture'); }
    };
    card.querySelector('#iClear').onclick = async () => { delete GK.portraits[pid()]; await GK.idb.del('portrait_' + pid()); GK.setEdit(pid(), { custom: false, pScale: 1, pX: 0, pY: 0 }); ['#iS', '#iX', '#iY'].forEach((k, i) => (card.querySelector(k).value = i ? 0 : 1)); paint(); };
    card.querySelector('#iS').oninput = (e) => { GK.setEdit(pid(), { pScale: +e.target.value }); paint(); };
    card.querySelector('#iX').oninput = (e) => { GK.setEdit(pid(), { pX: +e.target.value }); paint(); };
    card.querySelector('#iY').oninput = (e) => { GK.setEdit(pid(), { pY: +e.target.value }); paint(); };
    card.querySelectorAll('.islot button').forEach((b) => (b.onclick = () => { slot = b.dataset.s; card.querySelectorAll('.islot button').forEach((x) => x.classList.toggle('on', x === b)); const p = GK.pinfo(pid()); card.querySelector('#iS').value = p.pScale; card.querySelector('#iX').value = p.pX; card.querySelector('#iY').value = p.pY; paint(); }));
    const av = card.querySelector('#iAvatar'); if (av) av.onclick = () => I.avatar(o, () => I.open(o));
    // triggers (the Zone) — editable for you
    const tBox = card.querySelector('#iTrig');
    const drawTrig = () => {
      if (!tBox) return;
      tBox.innerHTML = Object.entries(GK.TRIGGERS).filter(([k]) => o.editable || (o.triggers || []).includes(k)).map(([k, t]) => `<button class="itr ${(o.triggers || []).includes(k) ? 'on' : ''}" data-k="${k}"><b>${esc(t.label)}</b><small>${esc(t.how)}</small></button>`).join('') || '<p class="muted small">None — can\'t enter the Zone.</p>';
      if (o.editable) tBox.querySelectorAll('.itr').forEach((b) => (b.onclick = () => { const k = b.dataset.k, T = o.triggers = o.triggers || []; if (T.includes(k)) T.splice(T.indexOf(k), 1); else T.push(k); o.onChange && o.onChange(o); drawTrig(); }));
    };
    drawTrig();
    // traits (personality) — editable for everyone (saved per character)
    const trBox = card.querySelector('#iTraits'); let showAll = false;
    const drawTraits = () => {
      const T = traits();
      const list = Object.entries(GK.TRAITS).filter(([k]) => showAll || T.includes(k));
      trBox.innerHTML = list.map(([k, t]) => `<button class="itc ${T.includes(k) ? 'on' : ''}" data-k="${k}" title="${esc(t.sys)}">${t.icon} ${esc(t.label)}</button>`).join('') + `<button class="itc more">${showAll ? '− Done' : T.length ? '＋ Edit' : '＋ Add traits'}</button>` + (T.length ? `<p class="small muted itdesc">${T.map((k) => `${GK.TRAITS[k].icon} <b>${esc(GK.TRAITS[k].label)}</b> — ${esc(GK.TRAITS[k].sys)}`).join('<br>')}</p>` : '');
      trBox.querySelectorAll('.itc[data-k]').forEach((b) => (b.onclick = () => {
        if (!showAll) return;
        const k = b.dataset.k, cur = traits().slice(); if (cur.includes(k)) cur.splice(cur.indexOf(k), 1); else cur.push(k);
        if (o.editable) { o.traits = cur; o.onChange && o.onChange(o); } else GK.setEdit(o.id, { traits: cur });
        drawTraits();
      }));
      trBox.querySelector('.itc.more').onclick = () => { showAll = !showAll; drawTraits(); };
    };
    drawTraits();
    const psBox = card.querySelector('#iPS');
    const drawPS = () => {
      if (!psBox) return;
      const cur = o.playstyle && GK.PLAYSTYLES[o.playstyle];
      if (!o.editable) { psBox.innerHTML = cur ? `<div class="ips"><b>${esc(cur.label)}</b> <small class="muted">${cur.tier === 'elite' ? '★ special' : 'role player'}</small><p class="small">${esc(cur.desc)}</p></div>` : '<p class="muted small">—</p>'; return; }
      psBox.innerHTML = `<select id="iPSs">${Object.entries(GK.PLAYSTYLES).map(([k, v]) => `<option value="${k}" ${o.playstyle === k ? 'selected' : ''}>${v.tier === 'elite' ? '★ ' : ''}${esc(v.label)}</option>`).join('')}</select><p class="small" id="iPSd">${esc(cur ? cur.desc : '')}</p>`;
      psBox.querySelector('#iPSs').onchange = (e) => { o.playstyle = e.target.value; o.onChange && o.onChange(o); drawPS(); };
    };
    drawPS();
    const spS = card.querySelector('#iSPs'); if (spS) spS.onchange = (e) => { o.sp = e.target.value || null; o.onChange && o.onChange(o); card.querySelector('#iSPd').innerHTML = spBagHtml(o.sp); };
    if (o.radar) { const c = document.createElement('canvas'); c.width = 300; c.height = 300; c.style.width = '150px'; c.style.height = '150px'; card.querySelector('.irad').appendChild(c); const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); H.drawRadar({ getContext: () => x, width: 150, height: 150 }, o.radar, o.col || '#b8232f'); }
    const z = card.querySelector('#iZone'); if (z) z.onchange = (e) => GK.setEdit(o.id, { zoneSong: e.target.value || null });
    const ds = card.querySelector('#iDesc'); if (ds) ds.onchange = (e) => GK.setEdit(o.id, { desc: e.target.value.trim().slice(0, 600) });
    // ✨ like Mirehollow's editor: the AI writes the description (and picks traits) from what you already know about them
    const fill = card.querySelector('#iFill'); if (fill) fill.onclick = async () => {
      if (!GK.llm.hasKey()) { H.toast('Add an OpenRouter key in AI settings first'); return; }
      fill.disabled = true; fill.textContent = '✨ Writing…';
      const T = Object.keys(GK.TRAITS).join(', ');
      const r = await GK.llm.json(`${GK.llm.world}\nYou flesh out a character for the game. Keep everything already known; invent grounded details where there are gaps. Reply JSON {"desc": 3-4 sentences (personality, how they talk, what they want, one secret or habit), "traits": [2-4 keys from this list ONLY: ${T}]}.`, `Name: ${o.name}. ${o.sub || ''}. What we know: ${(o.bio || '').replace(/<[^>]+>/g, ' ').slice(0, 600)} ${ds.value ? 'Player\'s notes: ' + ds.value : ''}`, { maxTokens: 400 }).catch(() => null);
      fill.disabled = false; fill.textContent = '✨ Auto-fill with AI';
      if (!r) { H.toast('The AI didn\'t answer'); return; }
      if (r.desc) { ds.value = String(r.desc).slice(0, 600); GK.setEdit(o.id, { desc: ds.value }); }
      const tr = (Array.isArray(r.traits) ? r.traits : []).filter((k) => GK.TRAITS[k]).slice(0, 4);
      if (tr.length && !o.editable) { GK.setEdit(o.id, { traits: tr }); drawTraits(); }
      H.toast('✨ Filled in');
    };
    card.querySelector('#iOk').onclick = () => { if (ds) GK.setEdit(o.id, { desc: ds.value.trim().slice(0, 600) }); (o.back || (() => { H.close(); GK.paused = false; }))(); };
    paint();
  };

  // ---------------------------------------------------------------- the AVATAR editor (any character)
  I.avatar = function (o, back) {
    const base = Object.assign({}, o.look || {});
    const cur = o.editable ? Object.assign({}, o.look) : Object.assign({}, base, (GK.edits[o.id] || {}).look || {});
    const card = H.modal(`<h2>Avatar · ${esc(o.name)}</h2>
      <div class="avwrap"><canvas id="avC" width="120" height="150"></canvas><canvas id="avB" width="60" height="96"></canvas></div>
      <label class="small">Hair</label><select id="avStyle">${GK.sprites.HAIR.map((k) => `<option value="${k}" ${cur.hairStyle === k ? 'selected' : ''}>${esc(GK.sprites.HAIR_NAMES[k] || k)}</option>`).join('')}</select>
      <label class="small">Hair colour</label>${sw(HAIRS, cur.hair, 'hair')}
      <label class="small">Skin</label>${sw(SKINS, cur.skin, 'skin')}
      <label class="small">Eyes</label>${sw(EYES, cur.eye, 'eye')}
      <div class="row wrap"><label class="tog"><input type="checkbox" id="avFem" ${cur.fem ? 'checked' : ''}> Feminine face</label><label class="tog"><input type="checkbox" id="avGl" ${cur.glasses ? 'checked' : ''}> Glasses</label><label class="tog"><input type="checkbox" id="avBand" ${cur.band ? 'checked' : ''}> Headband / ribbon</label></div>
      ${cur.h ? `<label class="small">Height <b id="avHv">${(cur.h / 100).toFixed(2)} m</b></label><input type="range" id="avH" min="150" max="217" value="${cur.h}">` : ''}
      <div class="row end"><button class="btn ghost" id="avReset">Reset</button><button class="btn" id="avOk">Save</button></div>`, 'wide');
    const draw = () => {
      const L = Object.assign({}, cur); delete L.key; GK.sprites.lookKey(L);
      const c = card.querySelector('#avC'), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
      const im = GK.sprites.bust(L, o.outfit || L.outfit); if (im) x.drawImage(im, 0, 0, im.width, im.height, 0, 0, c.width, c.width * im.height / im.width);
      const b = card.querySelector('#avB'), y = b.getContext('2d'); y.imageSmoothingEnabled = false; y.clearRect(0, 0, b.width, b.height);
      const cv = GK.sprites.mk(GK.sprites.CW, GK.sprites.CH)[0]; GK.sprites.compose(cv, L, { view: 'front', pose: 'idle', t: 0, phase: 0, stride: 0 }); y.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, b.width, b.width * cv.height / cv.width);
    };
    card.querySelector('#avStyle').onchange = (e) => { cur.hairStyle = e.target.value; draw(); };
    card.querySelectorAll('.swatches').forEach((box) => {
      const k = box.dataset.k;
      box.querySelectorAll('.avs[data-v]').forEach((b) => (b.onclick = () => { cur[k] = b.dataset.v; box.querySelectorAll('.avs').forEach((q) => q.classList.toggle('on', q === b)); draw(); }));
      const ci = box.querySelector('input[type=color]'); ci.oninput = () => { cur[k] = ci.value; box.querySelectorAll('.avs').forEach((q) => q.classList.remove('on')); draw(); };
    });
    card.querySelector('#avFem').onchange = (e) => { cur.fem = e.target.checked; draw(); };
    card.querySelector('#avGl').onchange = (e) => { cur.glasses = e.target.checked; draw(); };
    card.querySelector('#avBand').onchange = (e) => { cur.band = e.target.checked ? (cur.band || '#b8232f') : null; draw(); };
    const hs = card.querySelector('#avH'); if (hs) hs.oninput = (e) => { cur.h = +e.target.value; card.querySelector('#avHv').textContent = (cur.h / 100).toFixed(2) + ' m'; draw(); };
    card.querySelector('#avReset').onclick = () => { if (o.editable) { Object.assign(cur, GK.defaultLook ? GK.defaultLook() : base); } else { Object.keys(cur).forEach((k) => delete cur[k]); Object.assign(cur, base); } draw(); };
    card.querySelector('#avOk').onclick = () => {
      const keep = {}; ['skin', 'hair', 'hairStyle', 'eye', 'glasses', 'band', 'fem', 'h'].forEach((k) => { if (cur[k] !== undefined) keep[k] = cur[k]; });
      if (o.editable) { Object.assign(o.look, keep); delete o.look.key; o.onChange && o.onChange(o); if (o.onLook) o.onLook(keep); }
      else GK.setEdit(o.id, { look: keep });
      o.look = Object.assign({}, o.look, keep); delete o.look.key; GK.sprites.lookKey(o.look);
      GK.emit('lookEdited', o.id); H.toast('Avatar saved'); back();
    };
    draw();
  };

  // a player on the court → the info screen
  I.ofPlayer = function (p, back) {
    I.open({ id: p.id, name: p.user ? GK.myLook().name : p.name, sub: `#${p.d.num} · ${p.d.pos} · ${p.team.def.name} · ${(p.r.height / 100).toFixed(2)} m`, look: Object.assign({}, p.look, { h: p.r.height }), triggers: p.d.triggers, traits: p.d.traits, playstyle: p.d.playstyle, sp: p.d.sp, radar: p.radar, col: p.team.i === 0 ? '#b8232f' : '#1d2b5a',
      bio: `${p.d.bio ? `<p>${esc(p.d.bio)}</p>` : ''}${p.d.preset ? `<p class="small"><b>Temperament</b> ${esc(p.d.preset)} · ego ${p.brain.ego.toFixed(1)} · temper ${p.brain.temper.toFixed(1)} · composure ${p.brain.composure.toFixed(1)}</p>` : ''}`, back });
  };
  GK.loadPortraits();
})(window.GK);
