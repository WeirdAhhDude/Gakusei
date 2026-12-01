// Gakusei — REPUTATION (the main story: you're a gaijin who just moved to Japan) and the PHONE (like Mirehollow's).
// Reputation: a school-wide score (−100 … 100) plus what you're known for. It starts low when the story is on, it's
// harder to gain than to lose, and it moves with what you do: games, ankle-breakers, the Zone, fights, how you treat
// people in conversations (the AI can nudge it), what people witness.
// Phone: teammates, the coach and everyone you've remembered (once you've swapped numbers) — text them any time, and
// they text you now and then.
'use strict';
(function (GK) {
  const toast = (t, s) => GK.emit('toast', t, s);
  // ================================================================ reputation
  const R = (GK.rep = {});
  R.state = function () {
    let s = GK.store.get('rep', null);
    if (!s) { s = { score: GK.settings.story !== false ? -35 : 0, known: {}, deeds: [] }; GK.store.set('rep', s); }
    return s;
  };
  R.score = () => R.state().score;
  R.tier = (v) => (v <= -60 ? 'despised' : v <= -30 ? 'an unwelcome outsider' : v <= -10 ? 'distrusted' : v < 15 ? 'an unknown quantity' : v < 40 ? 'respected' : v < 70 ? 'popular' : 'a school legend');
  // n > 0 is scaled down, n < 0 hits harder: a reputation is slow to build and quick to lose
  R.add = function (n, why, tag) {
    if (!n) return;
    const s = R.state(), d = n > 0 ? n * 0.7 : n * 1.2;
    s.score = GK.clamp(Math.round((s.score + d) * 10) / 10, -100, 100);
    if (tag) s.known[tag] = GK.clamp((s.known[tag] || 0) + Math.sign(n), -9, 9);
    if (why) { s.deeds.push({ t: Date.now(), why, n: Math.round(d * 10) / 10 }); if (s.deeds.length > 30) s.deeds.shift(); }
    GK.store.set('rep', s);
    if (Math.abs(d) >= 1) toast(`${d > 0 ? '⭐' : '💢'} Reputation ${d > 0 ? '+' : ''}${Math.round(d)}${why ? ' — ' + why : ''}`, 2.6);
  };
  R.knownFor = () => Object.entries(R.state().known).filter(([, v]) => Math.abs(v) >= 2).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4).map(([k, v]) => (v > 0 ? k : 'not ' + k));
  R.describe = function () {
    const s = R.state(), kf = R.knownFor(), recent = s.deeds.slice(-4).map((d) => d.why);
    return `The player's reputation at school right now: ${Math.round(s.score)}/100 — ${R.tier(s.score)}.${kf.length ? ' Known as: ' + kf.join(', ') + '.' : ''}${recent.length ? ' Recently: ' + recent.join('; ') + '.' : ''} People's first reaction to the player follows this (but each has their own view).`;
  };
  // the games feed it
  GK.on('final', (m) => {
    if (!m || m.autoplay || !m.user || GK.mode !== 'story-match') return; // quick matches don't touch your reputation
    const win = m.teams[0].score > m.teams[1].score, u = m.user.st;
    R.add(win ? 3 : -1, win ? 'the basketball club won' : 'the basketball club lost', 'basketball');
    if (u.pts >= 12) R.add(3, `scored ${u.pts} in a game`, 'a scorer');
    if ((m.memo || []).some((x) => x.c === 'ANK' && x.a === 'you')) R.add(2, 'broke someone\'s ankles on the court', 'a baller');
    if ((m.memo || []).some((x) => x.c === 'ZON' && x.a === 'you')) R.add(2, 'went into "the Zone" mid-game', 'a monster on the court');
    if (m.events.some((e) => e.kind === 'benched' && e.why === 'lazy')) R.add(-2, 'got benched for being lazy', 'lazy');
  });

  // ================================================================ the phone
  const PH = (GK.phone = {});
  const TEAM = () => GK.ROSTER_HOME.filter((d) => !d.user);
  PH.threads = () => GK.store.get('threads', {});
  PH.thread = (id) => PH.threads()[id] || [];
  PH.log = function (id, from, text) { const T = PH.threads(); const t = (T[id] = T[id] || []); t.push({ from, text: String(text).slice(0, 400), t: Date.now() }); if (t.length > 50) t.splice(0, t.length - 50); GK.store.set('threads', T); };
  PH.numbers = () => GK.store.get('numbers', {});
  PH.giveNumber = (id) => { const n = PH.numbers(); if (n[id]) return false; n[id] = true; GK.store.set('numbers', n); return true; };
  // who's in your contacts: the team and the coach from the start; students once you've swapped numbers
  PH.contacts = function () {
    if (GK.story && GK.story.on && GK.people) return GK.people.contacts(); // the story: only people who gave you their number
    const out = TEAM().map((d) => ({ id: d.id, name: d.name, look: lookOfRoster(d), outfit: null, sub: `${d.pos} · #${d.num}`, persona: `${d.pos} on the Kōyō Gakuen basketball team; ${d.preset}; plays like "${(GK.PLAYSTYLES[d.playstyle] || {}).label || '—'}"; trust in the player ${(GK.store.get('trust', {})[d.id] != null ? GK.store.get('trust', {})[d.id] : d.trust).toFixed(2)}`, col: d.dot }));
    out.push({ id: 'coach', name: 'Coach Hayami', look: GK.hud.COACH.look, sub: 'Head coach', persona: 'the strict but fair head coach of the basketball team; texts in short, dry sentences', col: '#e8b830' });
    const nums = PH.numbers();
    (GK.store.get('cast', [])).filter((c) => nums[c.id]).forEach((c) => out.push({ id: c.id, name: `${c.family} ${c.given}`, look: c.look, outfit: c.look && c.look.outfit, portrait: c.portrait, pScale: c.pScale, pX: c.pX, pY: c.pY, sub: `${c.cls} · ${c.club}`, persona: `${c.family} ${c.given}, ${c.gender === 'f' ? 'a girl' : 'a boy'} in ${c.cls} (${c.club} club), tone: ${c.tone}. ${c.bio || ''} Toward the player: ${c.toward || 'undecided'}`, col: '#7ac8ff' }));
    return out;
  };
  function lookOfRoster(d) {
    const L = { skin: d.skin, hair: d.hair, hairStyle: d.hairStyle, eye: d.eye, band: d.band, glasses: d.glasses, jersey: GK.TEAMS.home.jersey, trim: GK.TEAMS.home.trim, shorts: GK.TEAMS.home.shorts, num: GK.TEAMS.home.num, n: d.num, h: d.r.height, bulk: GK.bulkOf(d.r.strength, d.r.height) };
    GK.sprites.lookKey(L); return L;
  }
  PH.lookOfRoster = lookOfRoster;
  PH.unread = () => (GK.store.get('inbox', [])).filter((x) => !x.read).length;
  const OFF = { hi: ['hey', 'yo.', 'what\'s up', 'you around?', 'practice tomorrow, don\'t be late'], reply: ['lol', 'ok', 'hmm', 'for real?', 'haha okay', 'see you at practice', '…', 'nah', 'sure'] };
  PH.text = function (id, incoming) {
    const c = PH.contacts().find((x) => x.id === id); if (!c) return;
    if (GK.chat.active) { toast('Finish your conversation first.'); return; }
    GK.hud.close();
    const inbox = GK.store.get('inbox', []); inbox.forEach((x) => { if (x.from === id) x.read = true; }); GK.store.set('inbox', inbox); PH.updateBadge();
    const hist = PH.thread(id).slice(-14).map((m) => ({ from: m.from === 'me' ? 'me' : 'them', text: m.text }));
    GK.chat.open({
      members: [c], phone: true, history: hist, freeze: true, placeholder: `Text ${c.name}… (*sends a photo*)`, logTitle: '📱 Texting ' + c.name,
      onSend: async (text, to, ctl) => {
        PH.log(id, 'me', text);
        let lines = null, mem = null;
        if (GK.llm.on('aiPhone')) {
          const r = await GK.llm.group({ members: [{ id, name: c.name, persona: c.persona }], setting: `A TEXT-MESSAGE conversation on the phone — they are NOT together and can't see, hear or touch each other; ${c.name} knows they're texting. ${GK.story && GK.story.on ? 'It\'s ' + GK.story.when() + '.' : GK.school && GK.school.on ? 'It\'s ' + GK.school.clockText() + '.' : ''} Write like a real teenager texts: short, casual, maybe no capitals, sometimes two quick texts in a row. In texts, *asterisks* mean something sent through the phone (a photo, a selfie, a sticker, a voice message, a link, a location) — when the player sends one, react as if you saw/heard it as described; you can send them too ("*sends a photo of the ramen*"). Plans made here are real (they'll remember them).`, context: 'Earlier texts in this thread:\n' + PH.thread(id).slice(-12).map((m) => (m.from === 'me' ? GK.llm.playerName() : c.name) + ': ' + m.text).join('\n'), text, maxWords: 30, keys: `, "memory": {"${id}": "first-person note worth remembering from this texting, or empty"}`, scope: GK.minds && GK.story && GK.story.on && GK.people.get(id) && !GK.minds.schoolSide(GK.people.get(id)) ? 'town' : 'school' });
          if (r) { lines = r.lines.length ? r.lines : [{ who: id, say: '…' }]; mem = r.data && r.data.memory && r.data.memory[id]; }
        }
        if (!lines) lines = Math.random() < 0.15 ? [] : [{ who: id, say: /\*[^*]*(photo|pic|selfie|picture|image|video)[^*]*\*/i.test(text) ? GK.pick(['lol nice pic', 'wait what am I looking at 😂', 'ooh', 'haha okay that\'s good', 'send more']) : /\*[^*]*(sticker|emoji)[^*]*\*/i.test(text) ? GK.pick(['lmao', '😂', '*sends a sticker back*']) : GK.pick(OFF.reply) }];
        lines.forEach((l) => PH.log(id, 'them', l.say));
        if (GK.story && GK.story.on && GK.people && GK.people.textMemory) GK.people.textMemory(id, text, lines.map((l) => l.say).join(' / '), mem);
        return { lines };
      },
    });
    if (incoming) PH.log(id, 'them', incoming);
  };
  PH.receive = function (from, text) {
    const inbox = GK.store.get('inbox', []); inbox.push({ from, text, t: Date.now(), read: false }); if (inbox.length > 60) inbox.shift();
    GK.store.set('inbox', inbox); PH.log(from, 'them', text);
    const c = PH.contacts().find((x) => x.id === from);
    GK.chatlog && GK.chatlog.push({ k: 'sys', text: `📱 Text from ${c ? c.name : from}: “${text}”` });
    toast(`📱 ${c ? c.name : from}: ${String(text).slice(0, 60)}`, 4);
    PH.updateBadge();
  };
  PH.updateBadge = function () { document.querySelectorAll('.phBadge').forEach((b) => { const n = PH.unread(); b.textContent = n || ''; b.classList.toggle('on', n > 0); }); };
  // now and then (while you're at school) someone texts you
  let busy = false, nextAt = Date.now() + 90 * 1000;
  PH.tick = async function () {
    if (busy || Date.now() < nextAt || GK.chat.active) return;
    nextAt = Date.now() + GK.rand(3, 7) * 60 * 1000;
    const cs = PH.contacts(); if (!cs.length) return;
    const c = GK.pick(cs); busy = true;
    let text = null;
    try {
      if (GK.llm.on('aiPhone')) { const r = await GK.llm.group({ members: [{ id: c.id, name: c.name, persona: c.persona }], setting: 'They text the player out of the blue (something on their mind, practice, a rumor, a question). One short text message.', context: 'Earlier texts:\n' + PH.thread(c.id).slice(-6).map((m) => (m.from === 'me' ? GK.llm.playerName() : c.name) + ': ' + m.text).join('\n'), text: '', maxWords: 22 }); if (r && r.lines[0]) text = r.lines[0].say; }
    } catch (e) { text = null; }
    busy = false;
    PH.receive(c.id, text || GK.pick(OFF.hi));
  };
  // the phone screen: Messages and Contacts
  PH.open = function (back) {
    const done = back || (() => { GK.hud.close(); GK.paused = false; });
    GK.paused = true;
    const card = GK.hud.modal(`<h2>📱 Phone</h2><div class="row phTabs"><button class="chip2 sel" data-t="msgs">Messages</button><button class="chip2" data-t="contacts">Contacts</button></div><div class="phList"></div><div class="row end"><button class="btn" data-back id="phOk">Close</button></div>`, 'wide phone');
    const list = card.querySelector('.phList');
    const show = (t) => {
      card.querySelectorAll('.phTabs .chip2').forEach((b) => b.classList.toggle('sel', b.dataset.t === t));
      const cs = PH.contacts(), T = PH.threads(), inbox = GK.store.get('inbox', []);
      const img = (c) => { const pr = GK.chat.portrait(c); return `<img class="${pr.art ? 'art' : 'pixel'}" src="${pr.src}">`; };
      if (t === 'msgs') {
        const rows = cs.filter((c) => (T[c.id] || []).length).sort((a, b) => T[b.id][T[b.id].length - 1].t - T[a.id][T[a.id].length - 1].t);
        list.innerHTML = rows.map((c) => { const l = T[c.id][T[c.id].length - 1], un = inbox.filter((x) => x.from === c.id && !x.read).length; return `<button class="phRow ${un ? 'new' : ''}" data-id="${c.id}">${img(c)}<span><b>${GK.esc(c.name)}</b>${un ? ` <em>${un}</em>` : ''}<small>${l.from === 'me' ? 'You: ' : ''}${GK.esc(l.text.slice(0, 80))}</small></span></button>`; }).join('') || '<p class="muted">No messages yet. Text someone from Contacts.</p>';
      } else list.innerHTML = cs.map((c) => `<button class="phRow" data-id="${c.id}">${img(c)}<span><b>${GK.esc(c.name)}</b><small>${GK.esc(c.sub || '')}</small></span><i>💬</i></button>`).join('');
      list.querySelectorAll('.phRow').forEach((b) => (b.onclick = () => PH.text(b.dataset.id)));
    };
    card.querySelectorAll('.phTabs .chip2').forEach((b) => (b.onclick = () => show(b.dataset.t)));
    card.querySelector('#phOk').onclick = done;
    show(PH.unread() ? 'msgs' : 'contacts');
  };
})(window.GK);
