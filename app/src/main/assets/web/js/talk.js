// Gakusei — the dialog screen (Mirehollow-style): a big portrait of who you're facing, their lines as bubbles, a text
// bar where you can write anything, and action buttons (GO, Leave, Remember…) between the portrait and the text bar.
// Used by duels, the coach and the students. The game freezes underneath while it's open.
'use strict';
(function (GK) {
  const T = (GK.talk = { open: false });
  const $ = (s) => document.querySelector(s);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = GK.esc;
  // a portrait: an imported picture if the character has one, otherwise their pixel head, big
  T.portraitURL = function (look, d) {
    if (d && d.portrait) return d.portrait;
    const c = GK.sprites.headIcon(look); return c.toDataURL();
  };
  // opts: { name, sub, look, d, lines:[{who:'them'|'you', text}], onSend(text) → Promise<string|null|undefined>,
  //         buttons:[{label, cls, fn}], placeholder, freeze, onClose }
  T.show = function (o) {
    T.open = true; if (o.freeze !== false) GK.freeze = true;
    const el = $('#talk'); el.innerHTML = '';
    const box = h(`<div class="tk"><div class="tkPortrait"><img src="${T.portraitURL(o.look, o.d)}"><div class="tkName"><b>${esc(o.name)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div></div>
      <div class="tkLog"></div><div class="tkBtns"></div>
      <form class="tkBar"><input type="text" maxlength="160" placeholder="${esc(o.placeholder || 'Say something… (or don\'t)')}" autocomplete="off"><button type="submit">➤</button></form></div>`);
    el.appendChild(box); el.classList.add('on');
    const log = box.querySelector('.tkLog'), input = box.querySelector('input'), btns = box.querySelector('.tkBtns');
    const ctl = {
      say(who, text) {
        if (text == null) return;
        const b = h(`<div class="tkSay ${who === 'you' ? 'you' : 'them'}"><span></span></div>`); log.appendChild(b);
        const sp = b.querySelector('span'); let k = 0;
        const type = () => { if (k <= text.length) { sp.textContent = text.slice(0, k); k += 2; log.scrollTop = log.scrollHeight; setTimeout(type, 16); } };
        type();
      },
      typing(on) { let d = log.querySelector('.tkDots'); if (on && !d) { d = h('<div class="tkSay them tkDots"><span>•••</span></div>'); log.appendChild(d); log.scrollTop = log.scrollHeight; } if (!on && d) d.remove(); },
      close() { el.classList.remove('on'); el.innerHTML = ''; T.open = false; if (o.freeze !== false) GK.freeze = false; o.onClose && o.onClose(); },
      buttons(list) { btns.innerHTML = ''; (list || []).forEach((bt) => { const b = h(`<button class="tkBtn ${bt.cls || ''}">${esc(bt.label)}</button>`); b.onclick = () => bt.fn(ctl); btns.appendChild(b); }); },
      busy: false,
    };
    (o.lines || []).forEach((l) => ctl.say(l.who, l.text));
    ctl.buttons(o.buttons);
    box.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      const text = input.value.trim(); if (!text || ctl.busy) return;
      input.value = ''; ctl.say('you', text);
      if (!o.onSend) return;
      ctl.busy = true; ctl.typing(true);
      let r; try { r = await o.onSend(text, ctl); } catch (err) { r = undefined; }
      ctl.typing(false); ctl.busy = false;
      if (r === null) ctl.say('them', '…'); else if (r) ctl.say('them', r);
    };
    return ctl;
  };
})(window.GK);
