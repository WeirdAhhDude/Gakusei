// Gakusei — the INFO screen for any character (you, teammates, opponents, students you remembered): their portrait
// (import a picture — transparent PNGs keep their transparency — then size and move it, like Mirehollow's editor),
// traits (what can put them in the Zone), playstyle (how they play), the radar, their own Zone song, and who they are.
'use strict';
(function (GK) {
  const H = GK.hud, esc = GK.esc;
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  // per-character edits (portrait size/offset, Zone song) — the pictures themselves live in IndexedDB
  GK.edits = GK.store.get('charEdits', {});
  GK.portraits = {};
  GK.loadPortraits = async function () { for (const k of await GK.idb.keys()) if (String(k).startsWith('portrait_')) GK.portraits[String(k).slice(9)] = await GK.idb.get(k); };
  GK.pinfo = (id) => { const e = GK.edits[id] || {}; return { portrait: GK.portraits[id] || null, pScale: e.pScale || 1, pX: e.pX || 0, pY: e.pY || 0, zoneSong: e.zoneSong || null }; };
  GK.setEdit = (id, data) => { GK.edits[id] = Object.assign({}, GK.edits[id] || {}, data); GK.store.set('charEdits', GK.edits); };
  GK.on('restored', () => { GK.edits = GK.store.get('charEdits', {}); GK.portraits = {}; GK.loadPortraits(); });
  // read a picture: keep PNG transparency, cap the size so it stays light
  GK.readPicture = (file) => new Promise((res, rej) => {
    const rd = new FileReader();
    rd.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const png = /png|webp|gif/i.test(file.type); res(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9)); }; img.onerror = rej; img.src = rd.result; };
    rd.onerror = rej; rd.readAsDataURL(file);
  });

  const I = (GK.info = {});
  // o = { id, name, sub, look, outfit, traits, playstyle, radar, bio, extra (html), editable: { traits, playstyle } , back }
  I.open = function (o) {
    const pi = GK.pinfo(o.id);
    const hasTraits = (o.traits || []).length > 0 || o.id === 'you';
    const songs = GK.music ? GK.music.library().filter((s) => s.sections.includes('zone')) : [];
    const ps = o.playstyle && GK.PLAYSTYLES[o.playstyle];
    const card = H.modal(`<div class="info">
      <div class="ipv"><div class="iframe"><img id="iImg"></div></div>
      <div class="ihead"><h2>${esc(o.name)}</h2><p class="muted">${esc(o.sub || '')}</p></div>
      <div class="iedit"><label class="btn small ghost">🖼 Import picture<input type="file" accept="image/*" id="iFile" hidden></label><button class="btn small ghost" id="iClear">Use the pixel art</button></div>
      <div class="isl"><label>Size <input type="range" id="iS" min="0.4" max="2.4" step="0.05" value="${pi.pScale}"></label><label>Left/right <input type="range" id="iX" min="-60" max="60" step="1" value="${pi.pX}"></label><label>Up/down <input type="range" id="iY" min="-60" max="60" step="1" value="${pi.pY}"></label></div>
      <h3>Traits <small class="muted">what can put them in the Zone</small></h3><div id="iTraits" class="itraits"></div>
      <h3>Playstyle <small class="muted">how they play</small></h3><div id="iPS"></div>
      ${o.radar ? '<h3>Radar</h3><div class="irad"></div>' : ''}
      ${hasTraits ? `<h3>Zone song</h3><select id="iZone"><option value="">${o.id === 'you' ? 'My Zone song (Music settings)' : '— none (default) —'}</option>${songs.map((s) => `<option value="${esc(s.id)}" ${pi.zoneSong === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>` : ''}
      ${o.bio ? `<h3>Info</h3><div class="ibio">${o.bio}</div>` : ''}
      ${o.extra || ''}
      <div class="row end"><button class="btn" data-back id="iOk">Back</button></div></div>`, 'wide infoCard');
    const img = card.querySelector('#iImg'), frame = card.querySelector('.iframe');
    const paint = () => {
      const p = GK.pinfo(o.id), src = p.portrait || GK.chat.portrait({ look: o.look, outfit: o.outfit }).src;
      img.src = src; img.className = p.portrait ? 'art' : 'pixel';
      img.style.scale = p.pScale; img.style.translate = `${p.pX}% ${p.pY}%`;
      frame.classList.toggle('custom', !!p.portrait);
    };
    card.querySelector('#iFile').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const url = await GK.readPicture(f); GK.portraits[o.id] = url; await GK.idb.set('portrait_' + o.id, url); GK.setEdit(o.id, { custom: true }); paint(); H.toast('Portrait saved'); } catch (err) { H.toast('Could not read that picture'); }
    };
    card.querySelector('#iClear').onclick = async () => { delete GK.portraits[o.id]; await GK.idb.del('portrait_' + o.id); GK.setEdit(o.id, { custom: false, pScale: 1, pX: 0, pY: 0 }); ['#iS', '#iX', '#iY'].forEach((k, i) => (card.querySelector(k).value = i ? 0 : 1)); paint(); };
    card.querySelector('#iS').oninput = (e) => { GK.setEdit(o.id, { pScale: +e.target.value }); paint(); };
    card.querySelector('#iX').oninput = (e) => { GK.setEdit(o.id, { pX: +e.target.value }); paint(); };
    card.querySelector('#iY').oninput = (e) => { GK.setEdit(o.id, { pY: +e.target.value }); paint(); };
    // traits & playstyle (editable for you)
    const tBox = card.querySelector('#iTraits');
    const drawTraits = () => {
      tBox.innerHTML = Object.entries(GK.TRAITS).filter(([k]) => o.editable || (o.traits || []).includes(k)).map(([k, t]) => `<button class="itr ${(o.traits || []).includes(k) ? 'on' : ''}" data-k="${k}"><b>${esc(t.label)}</b><small>${esc(t.how)}</small></button>`).join('') || '<p class="muted small">None — can\'t enter the Zone.</p>';
      if (o.editable) tBox.querySelectorAll('.itr').forEach((b) => (b.onclick = () => { const k = b.dataset.k, T = o.traits = o.traits || []; if (T.includes(k)) T.splice(T.indexOf(k), 1); else T.push(k); o.onChange && o.onChange(o); drawTraits(); }));
    };
    drawTraits();
    const psBox = card.querySelector('#iPS');
    const drawPS = () => {
      const cur = o.playstyle && GK.PLAYSTYLES[o.playstyle];
      if (!o.editable) { psBox.innerHTML = cur ? `<div class="ips"><b>${esc(cur.label)}</b> <small class="muted">${cur.tier === 'elite' ? '★ special' : 'role player'}</small><p class="small">${esc(cur.desc)}</p></div>` : '<p class="muted small">—</p>'; return; }
      psBox.innerHTML = `<select id="iPSs">${Object.entries(GK.PLAYSTYLES).map(([k, v]) => `<option value="${k}" ${o.playstyle === k ? 'selected' : ''}>${v.tier === 'elite' ? '★ ' : ''}${esc(v.label)}</option>`).join('')}</select><p class="small" id="iPSd">${esc(cur ? cur.desc : '')}</p>`;
      psBox.querySelector('#iPSs').onchange = (e) => { o.playstyle = e.target.value; o.onChange && o.onChange(o); drawPS(); };
    };
    drawPS();
    if (o.radar) { const c = document.createElement('canvas'); c.width = 300; c.height = 300; c.style.width = '150px'; c.style.height = '150px'; card.querySelector('.irad').appendChild(c); const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); H.drawRadar({ getContext: () => x, width: 150, height: 150 }, o.radar, o.col || '#b8232f'); }
    const z = card.querySelector('#iZone'); if (z) z.onchange = (e) => GK.setEdit(o.id, { zoneSong: e.target.value || null });
    card.querySelector('#iOk').onclick = () => { if (GK.chat && GK.chat.renderCast) { /* new portraits show next time */ } (o.back || (() => { H.close(); GK.paused = false; }))(); };
    paint();
  };
  // a player on the court → the info screen
  I.ofPlayer = function (p, back) {
    I.open({ id: p.id, name: p.user ? GK.myLook().name : p.name, sub: `#${p.d.num} · ${p.d.pos} · ${p.team.def.name} · ${(p.r.height / 100).toFixed(2)} m`, look: p.look, traits: p.d.traits, playstyle: p.d.playstyle, radar: p.radar, col: p.team.i === 0 ? '#b8232f' : '#1d2b5a', bio: `${p.d.preset ? `<p class="small"><b>Personality</b> ${esc(p.d.preset)} · ego ${p.brain.ego.toFixed(1)} · temper ${p.brain.temper.toFixed(1)} · composure ${p.brain.composure.toFixed(1)}</p>` : ''}`, back });
  };
  GK.loadPortraits();
})(window.GK);
