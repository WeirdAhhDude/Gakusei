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
    const body = { model: (GK.settings.model || 'google/gemini-2.5-flash').trim(), messages, temperature: opts.temperature != null ? opts.temperature : GK.settings.temperature, max_tokens: opts.maxTokens || 350 };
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
    try { return JSON.parse(t); } catch (e) { const mm = t.match(/\{[\s\S]*\}/); try { return mm ? JSON.parse(mm[0]) : null; } catch (e2) { return null; } }
  };
  AI.listModels = async function () {
    const r = await GK.http('GET', 'https://openrouter.ai/api/v1/models', {}, '');
    try { return JSON.parse(r.text).data.map((m) => m.id).sort(); } catch (e) { return []; }
  };
  const WORLD = 'Gakusei: a grounded Japanese high-school slice-of-life (basketball club, classes, delinquents, rumors). Characters are teenagers with their own goals; they are NOT there to please the player. Keep lines short, natural, in-character, PG-13. Never narrate actions in prose; just what they say.';
  AI.world = WORLD;
  // one character speaking in a short exchange
  AI.say = async function ({ who, persona, situation, history, maxWords = 25, allowSilence = true }) {
    const sys = `${WORLD}\nYou voice ${who}. Personality: ${persona}.\nSituation: ${situation}\nReply with JSON {"say": string or null}. Max ${maxWords} words. ${allowSilence ? 'You may stay silent (say:null) if that fits them.' : ''}`;
    const r = await AI.json(sys, (history || []).map((h) => `${h.who}: ${h.text}`).join('\n') || '(start)', { maxTokens: 160 });
    return r ? (r.say == null || r.say === '' ? null : String(r.say).slice(0, 220)) : undefined; // undefined = failed
  };
})(window.GK);
