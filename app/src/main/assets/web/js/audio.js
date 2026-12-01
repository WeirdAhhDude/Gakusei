// Gakusei — SOUND, all synthesised on the fly (no audio files): the hardwood (dribbles, sneaker squeaks, footsteps),
// the hoop (swish, rim clanks, backboard, dunks), hands (passes, catches, steals, blocks), the referee (pea whistle,
// buzzer), the CROWD (a living murmur that swells with the game, cheers with claps and whoops, "ooh"s), the special
// moves (a cinematic hit), and the story's world (the school chime, footsteps on wood / tile / grass / asphalt, city
// traffic, birds by day, crickets at night, rain). Music and sound effects have their own volume (Music & sound).
'use strict';
(function (GK) {
  const A = (GK.audio = {});
  let ctx = null, master = null, amb = null, white = null, pink = null, brown = null;
  const vol = () => (GK.settings.sfxVol == null ? 0.8 : GK.settings.sfxVol);
  A.setVolume = () => { if (master) master.gain.value = 0.62 * vol(); if (amb) amb.gain.value = 0.55 * vol(); };
  A.unlock = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.connect(ctx.destination);
    amb = ctx.createGain(); amb.connect(ctx.destination); A.setVolume();
    const mk = (fill) => { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); fill(d); return b; };
    white = mk((d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    pink = mk((d) => { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + w * 0.5362) * 0.11; } });
    brown = mk((d) => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } });
  };
  const on = () => ctx && GK.settings.sound && vol() > 0.001;
  const now = () => ctx.currentTime;
  // ---------------------------------------------------------------- building blocks
  function tone(type, f0, f1, dur, v, delay = 0, dest = master, attack = 0.004) {
    const t = now() + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03); return o;
  }
  function noise(dur, v, filt, freq, q = 1, delay = 0, attack = 0.004, buf = white, dest = master, f1 = null) {
    const t = now() + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; s.loop = dur > 1.9; f.type = filt; f.frequency.setValueAtTime(freq, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return g;
  }
  // a struck metal / bell: inharmonic partials with their own decays
  function metal(base, parts, dur, v, delay = 0) { parts.forEach(([r, a, d], i) => tone(i % 2 ? 'sine' : 'triangle', base * r, base * r * 0.995, dur * d, v * a, delay, master, 0.002)); }
  const R = (a, b) => a + Math.random() * (b - a);
  // ---------------------------------------------------------------- the sounds
  const SFX = {
    dribble: () => { const p = R(0.9, 1.1); tone('sine', 120 * p, 52, 0.13, 0.42); tone('triangle', 235 * p, 180, 0.05, 0.1); noise(0.025, 0.16, 'lowpass', 2600); },
    bounce: () => { tone('sine', 110, 50, 0.1, 0.25); noise(0.02, 0.08, 'lowpass', 2000); },
    pass: () => { noise(0.16, 0.1, 'bandpass', 500, 1.2, 0, 0.02, pink, master, 1900); },
    catch: () => { noise(0.035, 0.32, 'highpass', 1400); tone('sine', 170, 90, 0.06, 0.16); },
    swish: () => { const g = noise(0.34, 0.26, 'bandpass', 4200, 0.9, 0, 0.012, white, master, 2600); noise(0.22, 0.12, 'highpass', 6500, 0.7, 0.03, 0.01); },
    rim: () => { metal(R(480, 540), [[1, 1, 1], [2.51, 0.6, 0.7], [4.1, 0.35, 0.5], [5.9, 0.2, 0.35]], 0.6, 0.11); tone('sine', 170, 120, 0.09, 0.2); },
    board: () => { noise(0.12, 0.3, 'lowpass', 700); tone('sine', 150, 90, 0.14, 0.25); },
    block: () => { noise(0.05, 0.4, 'highpass', 1200); tone('sine', 140, 70, 0.12, 0.22); noise(0.12, 0.2, 'lowpass', 900, 1, 0.02); },
    dunk: () => { tone('sine', 75, 38, 0.4, 0.5); noise(0.3, 0.3, 'lowpass', 1300); for (let i = 0; i < 4; i++) metal(R(470, 520), [[1, 1, 1], [2.51, 0.5, 0.6], [4.1, 0.3, 0.4]], 0.28, 0.07 - i * 0.012, 0.05 + i * 0.07); },
    steal: () => { noise(0.04, 0.3, 'highpass', 1600); noise(0.14, 0.12, 'bandpass', 700, 1, 0.01, 0.01, pink, master, 2200); },
    squeak: () => { const f = R(1700, 3100), d = R(0.06, 0.16), o = tone('sawtooth', f, f * R(1.05, 1.3), d, 0.035); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 1.5; bp.Q.value = 6; o.disconnect(); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now()); g.gain.exponentialRampToValueAtTime(0.14, now() + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, now() + d); o.connect(bp); bp.connect(g); g.connect(master); tone('sine', f, f * 1.2, d, 0.05); },
    land: () => { tone('sine', 95, 45, 0.09, 0.25); noise(0.04, 0.1, 'lowpass', 600); },
    bump: () => { tone('sine', 85, 42, 0.12, 0.3); noise(0.06, 0.18, 'lowpass', 500); },
    tick: () => tone('triangle', 1200, 1500, 0.04, 0.06),
    whistle: () => { const t = now(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), am = ctx.createOscillator(), amg = ctx.createGain(); o.type = 'sine'; o.frequency.value = R(2900, 3150); o2.type = 'sine'; o2.frequency.value = o.frequency.value * 2.01; am.frequency.value = R(28, 40); amg.gain.value = 0.45; am.connect(amg); const vca = ctx.createGain(); vca.gain.value = 0.55; amg.connect(vca.gain); o.connect(vca); o2.connect(vca); vca.connect(g); g.connect(master); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.02); g.gain.setValueAtTime(0.13, t + 0.38); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.55); [o, o2, am].forEach((x) => { x.start(t); x.stop(t + 0.6); }); noise(0.5, 0.03, 'bandpass', 3000, 2); },
    buzzer: () => { [180, 360, 540, 720].forEach((f, i) => tone('square', f, f, 1.1, 0.09 / (i + 1), 0, master, 0.01)); },
    zone: () => { tone('sine', 55, 40, 0.35, 0.45); tone('sine', 55, 40, 0.35, 0.35, 0.28); noise(0.9, 0.08, 'bandpass', 1500, 1, 0, 0.6, white, master, 7000); tone('sine', 880, 1760, 0.9, 0.04, 0.2); },
    sp: () => { noise(0.45, 0.16, 'bandpass', 300, 0.8, 0, 0.42, pink, master, 3500); tone('sine', 70, 28, 0.9, 0.6, 0.42); noise(0.5, 0.35, 'lowpass', 1800, 1, 0.42, 0.004); metal(660, [[1, 1, 1], [2.76, 0.5, 0.7], [5.4, 0.25, 0.5]], 1.2, 0.06, 0.44); },
    cash: () => { metal(1400, [[1, 1, 1], [1.5, 0.6, 0.8]], 0.5, 0.06); metal(2100, [[1, 1, 1]], 0.4, 0.04, 0.09); noise(0.06, 0.08, 'highpass', 3000); },
    door: () => { tone('sine', 988, 988, 0.7, 0.08); tone('sine', 784, 784, 0.9, 0.08, 0.35); },
    // the school chime ("kin-kon-kan-kon"): a soft bell, four notes, twice
    chime: () => { const N = [659, 523, 587, 392, 392, 587, 659, 523]; N.forEach((f, i) => { tone('sine', f, f, 1.6, 0.07, i * 0.55, master, 0.01); tone('sine', f * 2.01, f * 2.01, 0.8, 0.018, i * 0.55, master, 0.005); }); },
    train: () => { noise(3.5, 0.2, 'lowpass', 300, 1, 0, 0.6, brown); for (let i = 0; i < 10; i++) noise(0.08, 0.08, 'bandpass', 900, 2, 0.2 + i * 0.32); },
  };
  // footsteps by surface (the story) — and on the hardwood (matches)
  const STEP = {
    wood: () => { tone('sine', R(90, 120), 60, 0.06, 0.11); noise(0.03, 0.06, 'lowpass', 1800); },
    tile: () => { noise(0.03, 0.09, 'highpass', 1800); tone('sine', R(160, 200), 120, 0.04, 0.06); },
    grass: () => noise(0.09, 0.07, 'bandpass', R(1800, 2600), 0.6, 0, 0.02),
    asphalt: () => { noise(0.05, 0.08, 'bandpass', R(900, 1400), 1); tone('sine', 110, 70, 0.04, 0.05); },
  };
  A.step = (surface, v = 1) => { if (!on() || !STEP[surface]) return; try { const g0 = master.gain.value; STEP[surface](); } catch (e) { /* */ } };
  GK.on('sfx', (k) => { if (!on() || !SFX[k]) return; try { SFX[k](); } catch (e) { /* ignore */ } });
  A.play = (k) => GK.emit('sfx', k);
  // ---------------------------------------------------------------- the crowd
  function clap(delay, v) { noise(0.025, v, 'bandpass', R(1100, 2400), 1.4, delay, 0.002); }
  function woo(delay) { const f = R(450, 700); tone('sine', f, f * R(1.4, 1.9), R(0.3, 0.6), 0.02, delay, amb, 0.05); }
  GK.on('crowd', (k) => {
    if (!on()) return;
    const big = A.crowdSize || 1;
    if (k === 'cheer') {
      noise(1.8, 0.2 * big, 'bandpass', 900, 0.5, 0, 0.12, pink, amb); noise(1.2, 0.1 * big, 'bandpass', 2300, 0.8, 0.05, 0.08, pink, amb);
      for (let i = 0; i < 30 * big; i++) clap(R(0.05, 1.6), R(0.04, 0.09));
      for (let i = 0; i < 4 * big; i++) woo(R(0, 0.8));
      A.excite = Math.min(1, (A.excite || 0) + 0.35);
    } else if (k === 'ooh') { // a chorus of "ooooh"
      for (let i = 0; i < 6; i++) { const f = R(130, 240), o = tone('sawtooth', f, f * 0.85, 1.1, 0.012 * big, R(0, 0.06), amb, 0.2); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; o.disconnect(); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now()); g.gain.exponentialRampToValueAtTime(0.03 * big, now() + 0.25); g.gain.exponentialRampToValueAtTime(0.0005, now() + 1.2); o.connect(lp); lp.connect(g); g.connect(amb); }
      noise(1.1, 0.06 * big, 'bandpass', 500, 1.2, 0, 0.25, pink, amb);
      A.excite = Math.min(1, (A.excite || 0) + 0.2);
    }
  });
  // ---------------------------------------------------------------- ambience beds: crowd murmur, city, school, night, rain
  let bed = {}, ambKind = null, babbleT = 0, eventT = 0;
  function loopNoise(buf, filt, freq, q, v) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; f.type = filt; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0.0001; s.connect(f); f.connect(g); g.connect(amb); s.start(0, Math.random()); g.gain.setTargetAtTime(v, now(), 0.6); return { s, g, f }; }
  function stopBed() { for (const k in bed) { const b = bed[k]; try { b.g.gain.setTargetAtTime(0.0001, now(), 0.4); b.s.stop(now() + 2); } catch (e) { /* */ } } bed = {}; }
  // kind: 'crowd' (size 0..1.5), 'city', 'school', 'night', 'rain' — or null
  A.ambience = function (kind, size = 1, rain = false) {
    if (!ctx || !GK.settings.sound) { if (ambKind) { stopBed(); ambKind = null; } return; }
    const key = kind + '|' + rain;
    A.crowdSize = kind === 'crowd' ? size : 0.5;
    if (key === ambKind) return;
    stopBed(); ambKind = key; if (!kind) return;
    if (kind === 'crowd') { bed.m = loopNoise(pink, 'bandpass', 520, 0.5, 0.05 * size); bed.h = loopNoise(pink, 'bandpass', 1500, 0.7, 0.018 * size); }
    if (kind === 'city') { bed.m = loopNoise(brown, 'lowpass', 260, 0.7, 0.16); bed.h = loopNoise(pink, 'bandpass', 900, 0.4, 0.012); }
    if (kind === 'school') bed.m = loopNoise(pink, 'bandpass', 700, 0.4, 0.008);
    if (kind === 'night') bed.m = loopNoise(brown, 'lowpass', 200, 0.7, 0.05);
    if (rain) { bed.r = loopNoise(white, 'bandpass', 2600, 0.35, 0.07); bed.r2 = loopNoise(pink, 'lowpass', 900, 0.5, 0.05); }
  };
  // little things inside the beds: voices in the crowd, cars, birds, crickets, drops
  A.ambTick = function (dt) {
    if (!on() || !ambKind) return;
    const [kind, rainS] = ambKind.split('|'), rain = rainS === 'true';
    A.excite = Math.max(0, (A.excite || 0) - dt * 0.12);
    if (kind === 'crowd' && bed.m) { bed.m.g.gain.setTargetAtTime((0.045 + A.excite * 0.07) * A.crowdSize, now(), 0.4); babbleT -= dt; if (babbleT <= 0) { babbleT = R(0.06, 0.2) / Math.max(0.4, A.crowdSize); const f = R(130, 280), o = tone('sawtooth', f, f * R(0.85, 1.15), R(0.08, 0.2), 0.004 * A.crowdSize, 0, amb, 0.02); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = R(500, 1300); bp.Q.value = 5; o.disconnect(); o.connect(bp); bp.connect(amb); if (Math.random() < 0.04 * A.crowdSize) woo(0); } }
    eventT -= dt; if (eventT > 0) return;
    if (kind === 'city') { eventT = R(2.5, 7); noise(R(1.2, 2.2), R(0.05, 0.1), 'bandpass', R(400, 800), 0.8, 0, 0.6, pink, amb, R(200, 350)); if (Math.random() < 0.12) tone('square', 440, 440, 0.25, 0.012, 0.2, amb); }
    else if (kind === 'school') { eventT = R(1.5, 5); if (!rain) for (let i = 0; i < GK.randi(2, 5); i++) { const f = R(2800, 4200); tone('sine', f, f * R(1.1, 1.4), 0.07, 0.015, i * 0.11, amb); } }
    else if (kind === 'night') { eventT = R(0.6, 1.6); for (let i = 0; i < 6; i++) tone('sine', 4300, 4300, 0.03, 0.007, i * 0.05, amb, 0.004); }
    else if (kind === 'crowd') eventT = 1;
    if (rain && Math.random() < 0.5) for (let i = 0; i < 4; i++) noise(0.02, 0.03, 'highpass', 3000, 1, R(0, 0.5), 0.002, white, amb);
  };
})(window.GK);
// the browser only lets sound start after a touch: the first tap anywhere wakes the audio up
window.addEventListener('pointerdown', () => { try { GK.audio.unlock(); } catch (e) { /* */ } }, { passive: true });
