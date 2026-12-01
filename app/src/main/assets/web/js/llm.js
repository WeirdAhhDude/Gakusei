// Gakusei — the AI layer (OpenRouter). Optional: with no key everything falls back to offline lines and rules.
// Kept cheap on purpose: short prompts, small JSON replies, only called when YOU talk to someone (duel chat, the coach,
// a student, team talk) or press Remember. Nothing calls the AI on its own in the background.
'use strict';
(function (GK) {
  const AI = (GK.llm = { busy: 0, lastError: null, stats: { calls: 0, tokens: 0 } });
  const URL = 'https://openrouter.ai/api/v1/chat/completions';
  AI.hasKey = () => !!(GK.settings.apiKey && GK.settings.apiKey.trim().length > 10);
  AI.on = (feature) => AI.hasKey() && GK.settings[feature] !== false;
  AI.cleanText = (t) => String(t || '').replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, '').replace(/^[\s\S]*?<\/think(?:ing)?>/i, '').trim();
  AI.request = async function (messages, opts = {}) {
    if (!AI.hasKey()) return { error: 'No API key' };
    const body = { model: (GK.settings.model || 'google/gemini-2.5-flash').trim(), messages, temperature: opts.temperature != null ? opts.temperature : GK.settings.temperature, max_tokens: opts.maxTokens || 450 };
    if (opts.json !== false) body.response_format = { type: 'json_object' };
    if ((GK.settings.thinking || 'off') === 'off') body.reasoning = { enabled: false, exclude: true }; else body.reasoning = { effort: 'low', exclude: true };
    body.provider = { sort: 'latency' };
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + GK.settings.apiKey.trim(), 'X-Title': 'Gakusei', 'HTTP-Referer': 'https://github.com/gakusei-game' };
    AI.busy++;
    try {
      let res = await GK.http('POST', URL, headers, JSON.stringify(body));
      for (const k of ['reasoning', 'response_format', 'provider']) if (res.status === 400 && body[k]) { delete body[k]; res = await GK.http('POST', URL, headers, JSON.stringify(body)); }
      let data = null; try { data = JSON.parse(res.text); } catch (e) { /* not json */ }
      if (res.status !== 200 || !data || data.error) {
        const msg = (data && data.error && (data.error.message || data.error.code)) || 'HTTP ' + res.status;
        AI.lastError = res.status === 401 ? 'Your OpenRouter key was rejected (401).' : res.status === 402 ? 'Out of OpenRouter credits (402).' : res.status === 429 ? 'Rate limited (429).' : res.status === 0 ? 'Could not reach OpenRouter — offline?' : msg;
        GK.emit('toast', '🤖 ' + AI.lastError); return { error: AI.lastError };
      }
      AI.stats.calls++; if (data.usage) AI.stats.tokens += data.usage.total_tokens || 0;
      const m = data.choices && data.choices[0] && data.choices[0].message;
      const text = AI.cleanText(m && typeof m.content === 'string' ? m.content : '');
      return text ? { text } : { error: 'empty reply' };
    } finally { AI.busy--; }
  };
  AI.json = async function (system, user, opts) {
    const r = await AI.request([{ role: 'system', content: system }, { role: 'user', content: user }], opts);
    if (r.error) return null;
    const t = r.text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    try { return JSON.parse(t); } catch (e) {
      const mm = t.match(/\{[\s\S]*\}/); try { if (mm) return JSON.parse(mm[0]); } catch (e2) { /* try to salvage below */ }
      // a reply cut short: keep the complete "say" lines we can read
      const lines = [...t.matchAll(/"who"\s*:\s*"([^"]+)"\s*,\s*"say"\s*:\s*"((?:[^"\\]|\\.)*)"/g)].map((x) => ({ who: x[1], say: x[2].replace(/\\"/g, '"') }));
      if (lines.length) return { lines };
      const one = t.match(/"say"\s*:\s*"((?:[^"\\]|\\.)*)"/); return one ? { say: one[1].replace(/\\"/g, '"') } : null;
    }
  };
  AI.listModels = async function () {
    const r = await GK.http('GET', 'https://openrouter.ai/api/v1/models', {}, '');
    try { return JSON.parse(r.text).data.map((m) => m.id).sort(); } catch (e) { return []; }
  };
  const WORLD = 'Gakusei: a grounded Japanese high-school slice-of-life (basketball club, classes, delinquents, rumors), with a little Kuroko-no-Basket flavour on the court. Characters are teenagers with their own goals; they are NOT there to please the player. Keep lines short, natural, in-character. *Actions* may go in asterisks, but mostly just what they say.';
  AI.STORY = 'The player is a gaijin — a foreigner who just moved to Japan and transferred into a Japanese high school (in the story: Seirin High, a young school whose basketball club was founded last year). Many students (and some teammates) are wary of outsiders, some openly xenophobic: whispers, cold shoulders, assumptions. Their reputation starts LOW and changes over time with what they do, on the court and off it. Not everyone is hostile — some are curious or kind.';
  // the world text every prompt starts with: the setting, the main story (if on), and the player's own rules on top
  AI.worldFor = function (scope) {
    const ST = GK.settings, rules = String(ST.customRules || '').trim();
    let w = WORLD;
    if (scope === 'town') w += '\nTHIS SCENE is out in the city, with people who are NOT from the player\'s school. They have never heard of the player: the school\'s rumours and the player\'s reputation mean nothing to them. They just see a foreign teenager — and most Tokyoites honestly don\'t care.';
    else {
      if (ST.story !== false) w += '\nMAIN STORY: ' + (String(ST.storyText || '').trim() || AI.STORY);
      if (GK.rep && ST.story !== false) w += '\n' + GK.rep.describe();
    }
    if (rules) w += '\nTHE PLAYER\'S OWN RULES (they override everything above; follow them strictly): ' + rules;
    return w;
  };
  Object.defineProperty(AI, 'world', { get() { return AI.worldFor('school'); } });
  AI.playerName = () => (GK.myLook ? GK.myLook().name : 'You');
  // what someone looks like, in words (so "the blue-haired guy" means something)
  AI.looks = (p) => {
    const L = p.look || {}, hs = (GK.sprites.HAIR_NAMES[L.hairStyle] || L.hairStyle || '').replace(/ \(.*\)/, '').toLowerCase();
    return `${GK.colorName(L.hair)} ${hs} hair, ${GK.colorName(L.eye)} eyes${L.glasses ? ', glasses' : ''}, ${(p.r ? p.r.height : L.h) || '?'}cm`;
  };
  // the game right now, for anyone talking mid-match: the score, who's who (and what they look like), and the last plays
  AI.matchContext = function (m) {
    if (!m || !m.teams) return '';
    const T = m.teams, pn = AI.playerName();
    const line = (p) => { const st = p.st; const ps = p.d.playstyle && GK.PLAYSTYLES[p.d.playstyle]; return `  - ${p.user ? pn + ' (THE PLAYER)' : p.name} #${p.d.num} ${p.d.pos}: ${AI.looks(p)}${ps ? ', plays like "' + ps.label + '"' : ''}. Tonight: ${st.pts} pts, ${st.oreb + st.dreb} reb, ${st.ast} ast, ${st.stl} stl, ${st.blk} blk, ${st.tov} TO, ${st.pf} fouls${p.zoneT > 0 ? '. IN THE ZONE right now' : ''}${p.benched ? ' (on the bench)' : ''}`; };
    const plays = m.log.slice(-14).map((l) => `  [${GK.fmtClock(l.t)}, ${l.score}] ${l.text}`).join('\n');
    return `THE GAME: ${T[0].def.name} ${T[0].score} – ${T[1].score} ${T[1].def.name}, ${GK.fmtClock(m.clock)} left${m.period > 1 ? ' (overtime)' : ''}.\n${T[0].def.name} (the player's team):\n${T[0].onCourt.map(line).join('\n')}\n  On ${T[0].def.short}'s bench: ${T[0].bench.map((p) => (p.user ? pn + ' (THE PLAYER)' : p.name.replace(/ #\d+$/, '')) + ' #' + p.d.num + ' ' + p.d.pos).join(', ') || 'nobody'}\n${T[1].def.name}:\n${T[1].onCourt.concat(T[1].bench.filter((p) => p.st.sec > 0)).map(line).join('\n')}\nLatest plays (newest last; "You" in this log = ${pn}, the player):\n${plays || '  (nothing yet)'}`;
  };
  // a whole group talking (or one person): not everyone has to answer. Returns { lines:[{who, say}], data } or null.
  AI.group = async function ({ members, setting, context, history, text, to, maxWords = 28, extra = '', keys = '', maxTokens = 520, scope }) {
    const ids = members.map((x) => x.id);
    const sys = `${AI.worldFor(scope)}\nA conversation. Characters present (use these exact ids in "who"):\n${members.map((x) => `- ${x.id}: ${x.name} — ${x.persona}`).join('\n')}\nSituation: ${setting}\n${context || ''}\nHow to answer: only the ones who would naturally react speak (often 1–2, sometimes nobody, never forced). React to what actually happened (the game, the plays, who did what). Each line at most ${maxWords} words, in character. ${extra}\nReply JSON {"lines":[{"who": id, "say": string}]${keys}}`;
    const hist = (history || []).slice(-14).map((x) => `${x.who}: ${x.text}`).join('\n');
    const now = text ? `${AI.playerName()} (the player)${to ? ' to ' + (members.find((x) => x.id === to) || {}).name : ''}: ${text}` : `(${AI.playerName()} stays quiet and lets them talk)`;
    const r = await AI.json(sys, (hist ? 'Earlier:\n' + hist + '\n\nNow:\n' : '') + now, { maxTokens });
    if (!r) return null;
    const lines = (Array.isArray(r.lines) ? r.lines : r.say ? [{ who: to || ids[0], say: r.say }] : []).filter((l) => l && ids.includes(l.who) && l.say).map((l) => ({ who: l.who, say: String(l.say).slice(0, 500) }));
    return { lines, data: r };
  };
  // one character speaking in a short exchange
  AI.say = async function ({ who, persona, situation, history, maxWords = 25, allowSilence = true }) {
    const sys = `${AI.world}\nYou voice ${who}. Personality: ${persona}.\nSituation: ${situation}\nReply with JSON {"say": string or null}. Max ${maxWords} words. ${allowSilence ? 'You may stay silent (say:null) if that fits them.' : ''}`;
    const r = await AI.json(sys, (history || []).map((h) => `${h.who}: ${h.text}`).join('\n') || '(start)', { maxTokens: 300 });
    return r ? (r.say == null || r.say === '' ? null : String(r.say).slice(0, 500)) : undefined; // undefined = failed
  };
})(window.GK);
