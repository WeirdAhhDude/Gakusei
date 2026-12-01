// Gakusei — conversations, the Mirehollow way: big portraits standing at the bottom of the screen, each one's line in a
// speech bubble right above their head (the previous lines float up and fade), a chat bar where you can write anything,
// a row of quick buttons (GO, Remember, Listen, Log…), group talks where you tap a portrait to talk to one person, and a
// chat LOG of everything anyone ever said to you. Used by duels (1 vs 1 or a double team), the coach, team talk, students,
// the phone (a messaging screen) and fights.
'use strict';
(function (GK) {
  const CH = (GK.chat = { active: false, c: null, to: null, busy: false });
  const $ = (s) => document.querySelector(s);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = GK.esc;
  const cps = () => ({ slow: 26, normal: 70, fast: 140, instant: 1e6 }[GK.settings.textSpeed] || 70);
  const now = () => performance.now() / 1000;
  const fmt = (t) => esc(t).replace(/\*([^*]+)\*/g, '<i class="emote">*$1*</i>');
  let el = null;

  // ---------------------------------------------------------------- the chat log (everything anyone said to you, saved)
  const LOG = (GK.chatlog = { list: GK.store.get('chatlog', []) });
  let saveT = null;
  LOG.reload = () => { clearTimeout(saveT); LOG.list = GK.store.get('chatlog', []); }; // (a story slot has its own log)
  LOG.push = function (e) {
    e.t = Date.now(); LOG.list.push(e); if (LOG.list.length > 600) LOG.list.splice(0, LOG.list.length - 600);
    clearTimeout(saveT); saveT = setTimeout(() => GK.store.set('chatlog', LOG.list), 400);
    if (el && el.logPanel.classList.contains('open')) renderLog();
  };
  CH.openLog = function (on) {
    if (!el) init();
    const open = on == null ? !el.logPanel.classList.contains('open') : on;
    el.logPanel.classList.toggle('open', open);
    if (open) renderLog();
  };
  function renderLog() {
    const L = LOG.list.slice(-300);
    el.logList.innerHTML = L.length ? L.map((e) => e.k === 'sys' ? `<div class="lsys">— ${esc(e.text)} —${e.t ? ` <small>${new Date(e.t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small>` : ''}</div>`
      : e.k === 'narr' ? `<div class="lnarr">${fmt(e.text)}</div>`
      : `<div class="lline"><b style="color:${e.col || '#ffd84a'}">${esc(e.name || e.who)}</b> ${fmt(e.text)}</div>`).join('') : '<p class="muted">Nothing yet. Talk to someone!</p>';
    el.logList.scrollTop = el.logList.scrollHeight;
  }

  // ---------------------------------------------------------------- portraits: an imported picture (with its own size and
  // offset — transparent PNGs work), otherwise their pixel bust, big and crisp
  CH.portrait = function (mem) {
    if (mem.portrait) return { src: mem.portrait, art: true };
    if (!mem.look) return { src: '', art: false };
    if (mem.look.dog) return { src: dogBust(), art: false };
    return { src: GK.sprites.bust(mem.look, mem.outfit).toDataURL(), art: false };
  };

  // Nigō's portrait: a husky puppy with Kuroko's eyes
  let DOG = null;
  function dogBust() {
    if (DOG) return DOG;
    const c = document.createElement('canvas'); c.width = 40; c.height = 40; const x = c.getContext('2d');
    const R = (X, Y, w, hh, col) => { x.fillStyle = col; x.fillRect(X, Y, w, hh); };
    R(8, 22, 24, 16, '#2a2a32'); R(12, 26, 16, 12, '#f0f0f4');                         // body & chest
    R(9, 6, 22, 18, '#2a2a32'); R(13, 12, 14, 12, '#f0f0f4'); R(11, 2, 5, 6, '#2a2a32'); R(24, 2, 5, 6, '#2a2a32'); R(12, 4, 3, 3, '#f8c8d0'); R(25, 4, 3, 3, '#f8c8d0'); // head & ears
    R(14, 13, 4, 4, '#7ab8e8'); R(22, 13, 4, 4, '#7ab8e8'); R(15, 14, 2, 2, '#1a2a4a'); R(23, 14, 2, 2, '#1a2a4a'); R(15, 13, 1, 1, '#ffffff'); R(23, 13, 1, 1, '#ffffff'); // Kuroko's eyes
    R(18, 18, 4, 3, '#151515'); R(19, 21, 2, 2, '#c84a5a');                              // nose & tongue
    DOG = c.toDataURL(); return DOG;
  }

  function init() {
    if (el) return;
    const root = h(`<div id="chat" class="hidden">
      <div id="cast"></div><div id="castShelf"></div><div id="castTags"></div><div id="says"></div><div id="meBubble"></div>
      <div id="chatTop"><span id="chatTitle"></span><button id="chatLogTop">📜 Log</button></div>
      <div id="narr"></div><div id="phoneView"></div>
      <div id="chatbar"><div id="quick"></div><div id="toChip"></div>
        <form class="row" id="chForm"><button type="button" id="chLeave" class="cb" title="Leave">✕</button><input id="chIn" type="text" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" maxlength="300" placeholder="Say something…"><button type="submit" id="chSend" class="cb send">➤</button></form></div>
    </div>`);
    const lp = h('<div id="logPanel"><header><span>Chat log</span><button id="logClose" class="cb">✕</button></header><div id="logList"></div></div>');
    $('#game').appendChild(root); $('#game').appendChild(lp);
    el = { root, cast: root.querySelector('#cast'), tags: root.querySelector('#castTags'), says: root.querySelector('#says'), me: root.querySelector('#meBubble'), title: root.querySelector('#chatTitle'), narr: root.querySelector('#narr'), quick: root.querySelector('#quick'), toChip: root.querySelector('#toChip'), input: root.querySelector('#chIn'), send: root.querySelector('#chSend'), phone: root.querySelector('#phoneView'), logPanel: lp, logList: lp.querySelector('#logList') };
    root.querySelector('#chForm').onsubmit = (e) => { e.preventDefault(); if (ghostTap() && !el.input.value.trim()) return; submit(); };
    el.input.addEventListener('keydown', (e) => e.stopPropagation());
    root.querySelector('#chLeave').onclick = () => { if (!ghostTap()) leave(); };
    root.querySelector('#chatLogTop').onclick = () => CH.openLog(true);
    lp.querySelector('#logClose').onclick = () => CH.openLog(false);
    el.toChip.onclick = () => setTarget(null);
    // tap a portrait (in a group) = talk to that one person; tap a bubble = show all of it
    // groups are a carousel: swipe left/right to bring someone to the centre; tap the centre one to talk only to them,
    // tap someone at the side to bring them over
    let sw = null;
    el.cast.addEventListener('pointerdown', (e) => { const c = CH.c; if (!c || c.members.length < 2) return; sw = { x: e.clientX, y: e.clientY, t: now() }; });
    el.cast.addEventListener('pointerup', (e) => {
      const c = CH.c; if (!c || c.members.length < 2 || !sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
      if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) { CH.swipe(dx < 0 ? 1 : -1); return; }
      let card = null, bd = 1e9;
      el.cast.querySelectorAll('.cc:not(.leaving)').forEach((c2) => { const im = c2.querySelector('img'), r = (im || c2).getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right) return; const z = +c2.style.zIndex || 0; if (-z < bd) { bd = -z; card = c2; } });
      if (!card) return;
      if (card.dataset.id === selId()) setTarget(CH.to === card.dataset.id ? null : card.dataset.id);
      else { CH.sel = card.dataset.id; if (CH.to) setTarget(CH.sel); else layout(); }
    });
    el.says.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.nexta')) { e.preventDefault(); CH.skip = true; return; }
      const s = e.target.closest('.say'); if (!s) return;
      const entry = says.get(s.dataset.id);
      if (entry && entry.shown < entry.full.length) { entry.shown = entry.full.length; return; }
      s.classList.toggle('expand');
    });
    requestAnimationFrame(loop);
  }

  // ---------------------------------------------------------------- open a conversation
  // o = { members:[{id,name,look,outfit,portrait,pScale,pX,pY,sub,col}], title, kind, phone, freeze, placeholder,
  //       quick:[{label, cls, fn(ctl)}], opener:[{who,say}], onSend(text, to, ctl) → {lines:[{who,say}]} | null,
  //       listen: bool (adds "… Listen": they talk without you), onClose(), logTitle }
  CH.open = function (o) {
    init();
    if (CH.active) CH.close(true);
    closeTok++; CH.lingering = false; if (el) el.root.classList.remove('fading', 'out');
    const c = (CH.c = { o, members: (o.members || []).slice(), lines: [], id: GK.uid() });
    CH.active = true; CH.to = null; CH.sel = null; CH.popId = null; CH.busy = false; CH.skip = false; CH.openedAt = performance.now();
    if (o.freeze !== false) GK.freeze = true;
    el.root.classList.remove('hidden', 'phone', 'combat'); el.root.classList.toggle('phone', !!o.phone);
    document.body.classList.add('chatting');
    el.cast.innerHTML = ''; el.tags.innerHTML = ''; clearSays(); el.me.classList.remove('on'); el.narr.classList.remove('on'); el.phone.innerHTML = '';
    el.title.textContent = o.title || '';
    el.input.value = ''; el.input.placeholder = o.placeholder || (c.members.length > 1 ? 'Talk to everyone… (tap a portrait to pick one)' : 'Say something… *actions* in asterisks');
    LOG.push({ k: 'sys', text: o.logTitle || ((o.phone ? '📱 Texting ' : 'Talking with ') + c.members.map((m) => m.name).join(', ') + (o.where ? ' · ' + o.where : '')) });
    if (o.phone) phoneView(c);
    renderCast(); setQuick(o.quick || []);
    if (o.opener && o.opener.length) setTimeout(() => CH.c === c && play(c, o.opener), 350);
    return ctl;
  };
  // closing is never a hard cut: whatever is still being said finishes (fast), then the scene fades out. The game is
  // already running again underneath (the fading layer lets taps through).
  let closeTok = 0;
  const typingLeft = () => { let n = 0; for (const [, s] of says) if (s.full) n = Math.max(n, s.full.length - Math.floor(s.shown || 0)); return n; };
  CH.close = function (silent) {
    const c = CH.c; if (!c) return;
    CH.active = false; CH.c = null; CH.busy = false; CH.to = null;
    el.root.classList.remove('combat', 'waiting');
    document.body.classList.remove('chatting');
    el.input.blur();
    const tok = ++closeTok;
    const done = () => { if (tok !== closeTok) return; CH.lingering = false; el.root.classList.add('hidden'); el.root.classList.remove('phone', 'fading', 'out'); clearSays(); };
    if (silent) done();
    else {
      CH.lingering = true; el.root.classList.add('fading');
      const left = typingLeft(), hold = Math.min(2200, (left ? left / (cps() * 2.2) * 1000 + 650 : 180));
      setTimeout(() => { if (tok !== closeTok) return; el.root.classList.add('out'); setTimeout(done, 380); }, hold);
    }
    if (c.o.freeze !== false) GK.freeze = false;
    GK.fight && GK.fight.hide && GK.fight.hide();
    if (!silent && c.o.onClose) c.o.onClose(c);
    else if (silent && c.o.onClose) c.o.onClose(c, true);
  };
  // the tap that OPENED the chat (Ⓐ, TALK) must not land on a button that appears under the finger (Leave…)
  const ghostTap = () => performance.now() - (CH.openedAt || 0) < 450;
  function leave() {
    const c = CH.c; if (!c) return;
    if (GK.fight && GK.fight.inFight(c)) { GK.fight.tryFlee(c); return; }
    if (c.o.onLeave && c.o.onLeave(ctl) === false) return;
    CH.close();
  }
  // members joining / leaving mid-conversation (a second defender in a duel, a friend walking over…)
  CH.addMember = function (m, how) {
    const c = CH.c; if (!c || c.members.some((x) => x.id === m.id)) return;
    c.members.push(m); renderCast(); setTarget(CH.to);
    narrate(`${m.name} ${how || 'joins in'}.`); LOG.push({ k: 'sys', text: `${m.name} ${how || 'joins in'}` });
  };
  CH.removeMember = function (id, how) {
    const c = CH.c; if (!c) return;
    const m = c.members.find((x) => x.id === id); if (!m) return;
    c.members = c.members.filter((x) => x.id !== id);
    const s = says.get(id); if (s) { s.d.remove(); (s.ghosts || []).forEach((g) => g.d.remove()); says.delete(id); }
    if (CH.to === id) setTarget(null);
    renderCast(); if (how) { narrate(`${m.name} ${how}.`); LOG.push({ k: 'sys', text: `${m.name} ${how}` }); }
  };

  // ---------------------------------------------------------------- the controller handed to callers
  const ctl = {
    get c() { return CH.c; },
    say: (who, text) => {
      const c = CH.c; if (!c || text == null) return Promise.resolve();
      if (who === 'you' || who === 'player') { meBubble(text); c.lines.push({ who: 'player', text }); LOG.push({ k: 'line', who: 'player', name: (GK.myLook && GK.myLook().name) || 'You', col: '#7ac8ff', text }); return Promise.resolve(); }
      if (who === 'them') who = c.members[0] && c.members[0].id;
      return play(c, [{ who, say: text }]);
    },
    play: (lines) => { const c = CH.c; return c ? play(c, lines) : Promise.resolve(); },
    narrate: (t) => narrate(t),
    thinking: (ids, on) => thinking(ids, on),
    typing: (on) => { const c = CH.c; if (c) thinking([CH.to || (c.members[0] && c.members[0].id)].filter(Boolean), on); },
    setQuick: (q) => setQuick(q),
    buttons: (q) => setQuick(q),
    close: () => CH.close(),
    closeSoon: (ms) => CH.closeSoon(ms),
    send: (text) => { if (!CH.c) return; el.input.value = text; submit(); },
    addMember: (m, how) => CH.addMember(m, how),
    removeMember: (id, how) => CH.removeMember(id, how),
    combat: (on) => { if (el) el.root.classList.toggle('combat', !!on); },
    get busy() { return CH.busy; },
    set busy(v) { CH.busy = v; el.root.classList.toggle('waiting', v); },
    get to() { return CH.to; },
  };
  CH.ctl = ctl;

  function setQuick(list) {
    el.quick.innerHTML = '';
    const c = CH.c;
    (list || []).forEach((q) => { const b = h(`<button class="qb ${q.cls || ''}">${esc(q.label)}</button>`); b.onclick = () => { if (!ghostTap()) q.fn(ctl, b); }; el.quick.appendChild(b); });
    if (c && c.o.listen) { const b = h('<button class="qb">… Listen</button>'); b.onclick = () => { if (!CH.busy) turn('', true); }; el.quick.appendChild(b); }
    const lb = h('<button class="qb">📜 Log</button>'); lb.onclick = () => CH.openLog(true); el.quick.appendChild(lb);
  }

  // ---------------------------------------------------------------- your turn → their turn
  function submit() {
    const c = CH.c; if (!c) return;
    const text = el.input.value.trim(); if (!text) return;
    if (CH.busy) { CH.skip = true; return; }
    el.input.value = '';
    turn(text, false);
  }
  async function turn(text, listening) {
    const c = CH.c; if (!c) return;
    const to = c.members.length > 1 ? CH.to : null;
    if (text) {
      c.lines.push({ who: 'player', text, to });
      const meName = (GK.myLook && GK.myLook().name) || 'You';
      LOG.push({ k: 'line', who: 'player', name: meName, col: '#7ac8ff', text: (to ? '(to ' + nameOf(c, to) + ') ' : '') + text });
      if (c.o.phone) phoneBubble('me', text); else meBubble((to ? '→ ' + nameOf(c, to) + ': ' : '') + text);
    }
    if (!c.o.onSend) return;
    ctl.busy = true;
    const who = [to || (c.members[0] && c.members[0].id)].filter(Boolean);
    const tt = setTimeout(() => CH.c === c && thinking(who, true), 200);
    let res = null;
    try { res = await c.o.onSend(text, to, ctl, listening); } catch (e) { console.warn(e); res = null; }
    clearTimeout(tt); if (CH.c !== c) return;
    thinking(who, false);
    if (res && res.lines && res.lines.length) await play(c, res.lines);
    if (CH.c !== c) return;
    ctl.busy = false;
    if (res && res.after) res.after(ctl);
  }
  CH.turn = (text) => turn(text, !text);
  // close once everyone has finished talking and you've had a moment to read the last line (goodbyes, walk-offs)
  CH.closeSoon = function (minMs = 700) {
    const c = CH.c; if (!c) return; const t0 = performance.now();
    const tick = () => { if (CH.c !== c) return; if ((typingLeft() > 0 || CH.busy) && performance.now() - t0 < 9000) return setTimeout(tick, 120); const last = c.lines[c.lines.length - 1]; setTimeout(() => CH.c === c && CH.close(), Math.max(minMs, Math.min(2600, ((last && last.text) || '').length * 40))); };
    setTimeout(tick, 150);
  };
  const nameOf = (c, id) => { const m = c.members.find((x) => x.id === id); return m ? m.name : id; };
  const wait = (secs) => new Promise((res) => { const end = now() + secs; const tick = () => (now() >= end || CH.skip ? ((CH.skip = false), res()) : setTimeout(tick, 40)); tick(); });

  // the lines land one after another, each over its speaker's head
  async function play(c, lines) {
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]; if (CH.c !== c) return;
      const text = l.say == null ? null : String(l.say).trim();
      if (l.who === 'narrator' || l.who === 'sys') { if (!text) continue; narrate(text); LOG.push({ k: 'narr', text }); await wait(0.9 + text.length * 0.02); continue; }
      const m = c.members.find((x) => x.id === l.who); if (!m) continue;
      const say = text || '…';
      c.lines.push({ who: m.id, text: say });
      LOG.push({ k: 'line', who: m.id, name: m.name, col: m.col, text: say });
      if (c.o.phone) { phoneBubble('them', say); await wait(0.5 + say.length * 0.012); continue; }
      speaking(m.id);
      const s = cardSay(m.id, say);
      while (s.shown < s.full.length && CH.c === c && !CH.skip) await wait(0.04);
      if (CH.skip) { s.shown = s.full.length; CH.skip = false; }
      const more = lines.slice(i + 1).some((x) => x.who === 'narrator' || c.members.some((mm) => mm.id === x.who));
      if (more) { arrow(m.id); await wait(GK.clamp(0.8 + say.length * 0.018, 1.0, 3.2)); clearArrows(); }
    }
  }

  // ---------------------------------------------------------------- the cast (big portraits, overlapping in groups)
  function renderCast() {
    const c = CH.c; if (!c) return;
    const have = new Set();
    el.cast.querySelectorAll('.cc').forEach((card) => { if (!c.members.some((m) => m.id === card.dataset.id)) { card.classList.add('leaving'); setTimeout(() => card.remove(), 380); } else have.add(card.dataset.id); });
    el.tags.querySelectorAll('.tag').forEach((t) => { if (!c.members.some((m) => m.id === t.dataset.id)) t.remove(); });
    c.members.forEach((m) => {
      if (have.has(m.id)) return;
      const pr = CH.portrait(m);
      const card = h(`<div class="cc entering ${pr.art ? 'art' : 'pixel'}" data-id="${esc(m.id)}"><img alt="" draggable="false" src="${pr.src}"><div class="delta"></div></div>`);
      card.style.setProperty('--sway', (0.4 + Math.random() * 0.2).toFixed(2) + 's');
      card.style.setProperty('--ps', m.pScale || 1); card.style.setProperty('--px', (m.pX || 0) + '%'); card.style.setProperty('--py', (m.pY || 0) + '%');
      el.cast.appendChild(card);
      const tag = h(`<div class="tag" data-id="${esc(m.id)}" style="--bond:${m.col || '#b8232f'}"><b>${esc(m.name)}</b><span class="mood">${esc(m.sub || '')}</span></div>`);
      tag.onclick = () => { if (m.onTag) m.onTag(m); };
      el.tags.appendChild(tag);
      requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('entering')));
    });
    el.cast.dataset.n = Math.min(10, c.members.length);
    applyLayers();
  }
  CH.renderCast = renderCast;
  CH.setName = function (id, name) { const t = el && el.tags.querySelector(`.tag[data-id="${id}"] b`); if (t) t.textContent = name; const c = CH.c, m = c && c.members.find((x) => x.id === id); if (m) m.name = name; };
  CH.setSub = function (id, sub) { const t = el && el.tags.querySelector(`.tag[data-id="${id}"] .mood`); if (t) t.textContent = sub; };
  function setTarget(id) {
    const c = CH.c; CH.to = id && c && c.members.some((m) => m.id === id) ? id : null;
    if (CH.to) { CH.front = CH.to; CH.sel = CH.to; }
    el.cast.querySelectorAll('.cc').forEach((x) => x.classList.toggle('target', x.dataset.id === CH.to));
    el.tags.querySelectorAll('.tag').forEach((t) => t.classList.toggle('target', t.dataset.id === CH.to));
    el.toChip.classList.toggle('on', !!CH.to); el.toChip.innerHTML = CH.to ? `To: <b>${esc(nameOf(c, CH.to))}</b> ✕` : '';
    if (c && !c.o.placeholder) el.input.placeholder = CH.to ? `Say something to ${nameOf(c, CH.to)}…` : c.members.length > 1 ? 'Talk to everyone… (tap a portrait to pick one)' : 'Say something… *actions* in asterisks';
    applyLayers();
  }
  CH.setTarget = setTarget;
  function order() { const c = CH.c; if (!c) return []; const o = c.members.map((m) => m.id); const lift = (id) => { if (id && o.includes(id)) { o.splice(o.indexOf(id), 1); o.unshift(id); } }; lift(CH.to); lift(CH.front); return o; }
  function applyLayers() { const c = CH.c; if (c && c.members.length > 1) return layout(); const o = order(); el.cast.querySelectorAll('.cc').forEach((card) => { const i = o.indexOf(card.dataset.id); card.style.zIndex = i === 0 ? 30 : i < 0 ? 10 : Math.max(10, 19 - i); }); }
  // ---- the carousel
  const selId = () => { const c = CH.c; if (!c || !c.members.length) return null; if (!c.members.some((m) => m.id === CH.sel)) CH.sel = (CH.to && c.members.some((m) => m.id === CH.to)) ? CH.to : c.members[0].id; return CH.sel; };
  CH.swipe = function (dir) {
    const c = CH.c; if (!c || c.members.length < 2) return; const ids = c.members.map((m) => m.id), i = ids.indexOf(selId());
    CH.sel = ids[(i + dir + ids.length) % ids.length]; CH.popId = null;
    if (CH.to) setTarget(CH.sel); else layout();
  };
  function layout() {
    const c = CH.c; if (!c || !el) return;
    const multi = c.members.length > 1; el.cast.classList.toggle('carousel', multi); if (!multi) { el.tags.querySelectorAll('.tag.hid').forEach((t) => t.classList.remove('hid')); return; }
    const ids = c.members.map((m) => m.id), n = ids.length, si = ids.indexOf(selId()), half = Math.floor(n / 2);
    el.cast.querySelectorAll('.cc').forEach((card) => {
      const i = ids.indexOf(card.dataset.id); if (i < 0) return;
      let k = ((i - si) % n + n) % n; if (n > 2 && k > half) k -= n; // circular: some on the left, some on the right
      const pop = CH.popId === card.dataset.id && k !== 0, a = Math.abs(k), sgn = Math.sign(k) || 1;
      const x = k === 0 ? 0 : pop ? sgn * 17 : sgn * (a === 1 ? 33 : a === 2 ? 44 : 60), sc = k === 0 ? 1 : pop ? 0.84 : a === 1 ? 0.6 : a === 2 ? 0.46 : 0.36;
      card.style.setProperty('--cx', x + 'vw'); card.style.setProperty('--cs', sc);
      card.style.zIndex = pop ? 40 : k === 0 ? 30 : 20 - a;
      card.classList.toggle('side', k !== 0 && !pop); card.classList.toggle('far', a >= 3 && !pop); card.classList.toggle('popped', pop); card.classList.toggle('center', k === 0);
      const tg = el.tags.querySelector(`.tag[data-id="${card.dataset.id}"]`); if (tg) tg.classList.toggle('hid', a >= 2 && !pop);
    });
  }
  CH.layout = layout;
  function speaking(id) {
    CH.front = id;
    { const c = CH.c; if (c && c.members.length > 1) { CH.popId = id !== selId() ? id : null; CH.popUntil = now() + 3.2; } }
    applyLayers();
    el.cast.querySelectorAll('.cc').forEach((card) => { const on = card.dataset.id === id; card.classList.toggle('speaking', on); if (on) card.dataset.last = now(); card.classList.toggle('quiet', !on && now() - (+card.dataset.last || 0) > 25); });
  }
  CH.popup = function (id, text, cls) {
    const card = el && el.cast.querySelector(`.cc[data-id="${id}"]`); if (!card) return;
    const d = h(`<div class="dmgpop ${cls || ''}">${esc(text)}</div>`); card.appendChild(d); setTimeout(() => d.remove(), 1400);
    if (cls === 'hit') { card.classList.remove('struck'); void card.offsetWidth; card.classList.add('struck'); }
  };

  // ---------------------------------------------------------------- bubbles
  const says = new Map();
  function sayFor(id) {
    let s = says.get(id);
    if (!s) {
      const c = CH.c, m = c && c.members.find((x) => x.id === id);
      const d = h(`<div class="say" data-id="${esc(id)}"><span class="who" style="color:${m && m.col ? GK.shade(m.col, 0.7) : '#8a2a2a'}">${esc(m ? m.name : id)}</span><span class="txt"></span></div>`);
      el.says.appendChild(d);
      s = { d, txt: d.querySelector('.txt'), full: '', shown: 0, born: 0 };
      says.set(id, s);
    }
    return s;
  }
  function cardSay(id, text) {
    clearArrows();
    const s = sayFor(id);
    ghostOf(s);
    s.full = text; s.shown = 0; s.born = now(); s.thinking = false; s.rendered = null;
    s.d.classList.remove('thinking', 'expand'); s.d.classList.add('on');
    s.d.classList.toggle('long', text.length > 150);
    const card = el.cast.querySelector(`.cc[data-id="${id}"]`); if (card) card.classList.add('talking');
    return s;
  }
  function ghostOf(s) {
    if (!s.full || !s.d.classList.contains('on')) return;
    const g = s.d.cloneNode(true);
    g.classList.remove('latest', 'thinking', 'expand', 'on'); g.classList.add('ghost');
    g.querySelectorAll('.nexta').forEach((a) => a.remove());
    g.querySelector('.txt').innerHTML = fmt(s.full);
    el.says.appendChild(g);
    s.ghosts = s.ghosts || []; s.ghosts.unshift({ d: g, born: now() });
    while (s.ghosts.length > 2) s.ghosts.pop().d.remove();
  }
  function thinking(ids, on) {
    const c = CH.c; if (!c) return;
    if (c.o.phone) { phoneTyping(on); return; }
    ids.forEach((id) => {
      if (!c.members.some((m) => m.id === id)) return;
      const s = sayFor(id);
      if (on) { s.thinking = true; s.prevBorn = s.born; s.born = now() + 100; s.txt.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; s.d.classList.add('on', 'thinking'); }
      else if (s.thinking) { s.thinking = false; s.born = s.prevBorn || 0; s.d.classList.remove('thinking'); if (s.full) s.txt.innerHTML = fmt(s.full); else s.d.classList.remove('on'); }
    });
  }
  function arrow(id) { const s = says.get(id); if (s && !s.txt.querySelector('.nexta')) s.txt.insertAdjacentHTML('beforeend', '<span class="nexta" title="Next">➤</span>'); }
  function clearArrows() { el.says.querySelectorAll('.nexta').forEach((a) => a.remove()); }
  function clearSays() { for (const [, s] of says) { s.d.remove(); (s.ghosts || []).forEach((g) => g.d.remove()); } says.clear(); if (el) el.says.querySelectorAll('.ghost').forEach((g) => g.remove()); }
  let meB = null;
  function meBubble(text) { meB = { full: text, shown: 0 }; el.me.innerHTML = ''; el.me.classList.add('on'); }
  let narrT = null;
  function narrate(t) { el.narr.innerHTML = fmt(t); el.narr.classList.add('on'); clearTimeout(narrT); narrT = setTimeout(() => el.narr.classList.remove('on'), 2600 + t.length * 40); }
  CH.narrate = (t) => { init(); narrate(t); };

  // ---------------------------------------------------------------- the phone: a real messaging screen
  function phoneView(c) {
    const m = c.members[0], pr = CH.portrait(m);
    el.phone.innerHTML = `<div class="pvhead"><img src="${pr.src}" class="${pr.art ? 'art' : 'pixel'}"><div><b>${esc(m.name)}</b><small class="pvstat">online</small></div></div><div class="pvlist"></div>`;
    const list = el.phone.querySelector('.pvlist');
    (c.o.history || []).forEach((x) => phoneBubble(x.from === 'me' ? 'me' : 'them', x.text, true, x.day));
    list.scrollTop = list.scrollHeight;
  }
  // in texts, *actions* are things sent through the phone: photos, stickers, voice messages…
  function phoneFmt(text) {
    return esc(String(text)).replace(/\*([^*]{1,160})\*/g, (all, a) => {
      const t = a.trim(), low = t.toLowerCase();
      const ic = /photo|pic|selfie|picture|image|screenshot/.test(low) ? '📷' : /video|clip/.test(low) ? '🎬' : /voice|audio|recording/.test(low) ? '🎤' : /sticker|emoji|gif/.test(low) ? '🧸' : /location|map|pin/.test(low) ? '📍' : /link|url/.test(low) ? '🔗' : /song|music/.test(low) ? '🎵' : null;
      return ic ? `<span class="patt"><i>${ic}</i>${t.replace(/^sends?\s+(an?\s+)?/i, '')}</span>` : `<em class="pact">${t}</em>`;
    });
  }
  function phoneBubble(who, text, old, day) {
    const list = el.phone.querySelector('.pvlist'); if (!list) return;
    if (day) list.insertAdjacentHTML('beforeend', `<div class="pvday">${esc(day)}</div>`);
    list.querySelectorAll('.pmsg.typing').forEach((t) => t.remove());
    list.appendChild(h(`<div class="pmsg ${who === 'me' ? 'me' : 'them'}${old ? ' old' : ''}">${phoneFmt(text)}</div>`));
    list.scrollTop = list.scrollHeight;
  }
  function phoneTyping(on) {
    const list = el.phone.querySelector('.pvlist'); if (!list) return;
    list.querySelectorAll('.pmsg.typing').forEach((t) => t.remove());
    const st = el.phone.querySelector('.pvstat'); if (st) st.textContent = on ? 'typing…' : 'online';
    if (on) { list.insertAdjacentHTML('beforeend', '<div class="pmsg them typing"><span class="dots"><i></i><i></i><i></i></span></div>'); list.scrollTop = list.scrollHeight; }
  }

  // ---------------------------------------------------------------- layout: every frame, bubbles sit over their speakers
  let last = now();
  function loop() {
    requestAnimationFrame(loop);
    const t = now(), dt = Math.min(0.1, t - last); last = t;
    if ((!CH.active && !CH.lingering) || !el) return;
    // typing
    for (const [id, s] of says) {
      if (s.thinking || !s.full) continue;
      if (s.shown < s.full.length || s.rendered !== s.full) {
        s.shown = Math.min(s.full.length, s.shown + cps() * dt * (CH.lingering ? 2.2 : 1));
        s.txt.innerHTML = fmt(s.full.slice(0, Math.floor(s.shown)));
        if (s.shown >= s.full.length) { s.rendered = s.full; const card = el.cast.querySelector(`.cc[data-id="${id}"]`); if (card) card.classList.remove('talking'); }
      }
    }
    if (meB && meB.shown < meB.full.length) { meB.shown = Math.min(meB.full.length, meB.shown + cps() * 2 * dt); el.me.innerHTML = fmt(meB.full.slice(0, Math.floor(meB.shown))); }
    if (CH.popId && now() > (CH.popUntil || 0) && !(says.get(CH.popId) && says.get(CH.popId).shown < (says.get(CH.popId).full || '').length)) { CH.popId = null; layout(); }
    // tags under each portrait
    const W = window.innerWidth, rootR = el.root.getBoundingClientRect(), o = order();
    const ccs = [...el.cast.querySelectorAll('.cc:not(.leaving)')].map((c) => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; }).sort((a, b) => a - b);
    const step = ccs.length > 1 ? (ccs[ccs.length - 1] - ccs[0]) / (ccs.length - 1) : W; // portraits overlap: a name gets the room between two heads
    el.tags.querySelectorAll('.tag').forEach((tg) => {
      const card = el.cast.querySelector(`.cc[data-id="${tg.dataset.id}"]`); if (!card) return;
      const r = card.getBoundingClientRect(), mw = Math.round(Math.max(64, step - 3));
      if (tg._mw !== mw) { tg._mw = mw; tg.style.maxWidth = Math.min(mw, W * 0.46) + 'px'; tg.classList.toggle('narrow', mw < 110); } // (no overlapping name tags with a crowded cast)
      const w = tg.offsetWidth;
      tg.style.transform = `translateX(${Math.round(GK.clamp(r.left - rootR.left + r.width / 2 - w / 2, 4, Math.max(4, W - w - 4)))}px)`;
      tg.style.zIndex = 20 - Math.max(0, o.indexOf(tg.dataset.id));
    });
    // bubbles above heads
    const items = [];
    for (const [id, s] of says) {
      if (!s.d.classList.contains('on')) continue;
      const card = el.cast.querySelector(`.cc[data-id="${id}"]`), img = card && card.querySelector('img');
      if (!card || !img) { s.d.classList.remove('on'); continue; }
      const ir = img.getBoundingClientRect();
      // the picture is fitted inside its box (bottom-aligned): find where it really starts
      const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1, dh = Math.min(ir.height, ir.width * nh / nw), itop = ir.top + (ir.height - dh);
      const head = itop - rootR.top + dh * (card.classList.contains('art') ? 0.04 : 0.05), cx = ir.left - rootR.left + ir.width / 2;
      const k = s.anchor ? 0.25 : 1;
      s.anchor = s.anchor ? { cx: s.anchor.cx + (cx - s.anchor.cx) * k, head: s.anchor.head + (head - s.anchor.head) * k } : { cx, head };
      items.push({ s, id, cx: s.anchor.cx, head: s.anchor.head });
    }
    const n = CH.c ? CH.c.members.length : 1;
    const newest = items.reduce((mm, it) => (it.s.born > (mm ? mm.s.born : -1) ? it : mm), null);
    items.sort((a, b) => o.indexOf(a.id) - o.indexOf(b.id));
    const placed = [], topMin = el.root.classList.contains('combat') ? 112 : 50;
    items.forEach((it, i) => {
      const d = it.s.d, front = it.id === o[0];
      d.classList.toggle('old', i >= 2 && it !== newest && !it.s.thinking);
      d.classList.toggle('latest', it === newest && n > 1);
      d.classList.toggle('named', n > 1);
      d.style.zIndex = front ? 36 : Math.max(21, 29 - i);
      const w = d.offsetWidth, hh = d.offsetHeight;
      const x = GK.clamp(it.cx - w / 2, 8, Math.max(8, W - w - 8));
      let y = it.head - hh - 10;
      for (let k = 0; k < 10; k++) { const hit = placed.find((q) => x < q.x + q.w + 4 && x + w + 4 > q.x && y < q.y + q.h + 4 && y + hh + 4 > q.y); if (!hit) break; y = hit.y - hh - 6; }
      y = Math.max(topMin, y);
      placed.push({ x, y, w, h: hh });
      d.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      d.style.setProperty('--tx', Math.round(GK.clamp(it.cx - x, 16, w - 16)) + 'px');
      d.classList.toggle('stacked', y < it.head - hh - 16);
      // that speaker's previous lines drift up above and fade
      let gy = y;
      (it.s.ghosts || []).slice().forEach((g) => {
        const age = now() - g.born, op = age < 2.2 ? 0.9 : 0.9 * (1 - (age - 2.2) / 4.5);
        if (op <= 0) { g.d.remove(); it.s.ghosts.splice(it.s.ghosts.indexOf(g), 1); return; }
        const gw = g.d.offsetWidth, gh = g.d.offsetHeight;
        gy = gy - gh * 0.94 - 4 - Math.min(10, age * 2);
        const gx = GK.clamp(x + w / 2 - gw / 2, 8, Math.max(8, W - gw - 8));
        g.d.style.transform = `translate(${Math.round(gx)}px, ${Math.round(Math.max(44, gy))}px) scale(0.94)`;
        g.d.style.opacity = op.toFixed(3); g.d.style.zIndex = '20';
      });
    });
  }

  // ---------------------------------------------------------------- the old single-person dialog API, on the new screen
  // show({ name, sub, look, d, lines:[{who:'them'|'you', text}], onSend(text, ctl) → string|null|undefined, buttons, … })
  GK.talk = {
    get open() { return CH.active; },
    portraitURL: (look, d) => (d && d.portrait) || CH.portrait({ look }).src,
    show(o) {
      const id = (o.d && o.d.id) || 'them';
      const mem = { id, name: o.name, look: o.look, outfit: o.outfit, portrait: o.d && o.d.portrait, pScale: o.d && o.d.pScale, pX: o.d && o.d.pX, pY: o.d && o.d.pY, sub: o.sub, col: o.col };
      const opener = (o.lines || []).filter((l) => l.who === 'them').map((l) => ({ who: id, say: l.text }));
      return CH.open({ members: [mem], freeze: o.freeze, placeholder: o.placeholder, quick: o.buttons, opener, onClose: o.onClose, logTitle: o.logTitle,
        onSend: o.onSend ? async (text, to, c) => { const r = await o.onSend(text, c); return r === undefined ? null : { lines: [{ who: id, say: r == null ? '…' : r }] }; } : null });
    },
  };
})(window.GK);
