// Gakusei — sound, synthesised on the fly (no audio files): dribbles, swish, rim, whistle, buzzer,
// sneaker squeaks and the crowd.
'use strict';
(function (GK) {
  const A = (GK.audio = {});
  let ctx = null, master = null, noiseBuf = null;
  A.unlock = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  };
  const on = () => ctx && GK.settings.sound;
  function tone(type, f0, f1, dur, vol, delay = 0) {
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
    return o;
  }
  function noise(dur, vol, filt, freq, q = 1, delay = 0, attack = 0.005) {
    const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = filt; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
  }
  const SFX = {
    dribble: () => { tone('sine', 140, 55, 0.09, 0.32); noise(0.04, 0.12, 'lowpass', 600); },
    bounce: () => { tone('sine', 120, 50, 0.08, 0.22); },
    pass: () => noise(0.08, 0.08, 'bandpass', 900, 0.8),
    catch: () => { noise(0.05, 0.18, 'lowpass', 900); tone('sine', 180, 90, 0.05, 0.12); },
    swish: () => noise(0.32, 0.22, 'bandpass', 3200, 0.7, 0, 0.03),
    rim: () => { tone('triangle', 620, 560, 0.35, 0.16); tone('triangle', 930, 900, 0.25, 0.1); },
    block: () => { tone('square', 140, 70, 0.12, 0.18); noise(0.1, 0.2, 'lowpass', 1200); },
    dunk: () => { tone('square', 110, 60, 0.25, 0.22); noise(0.3, 0.25, 'lowpass', 1600); },
    steal: () => tone('triangle', 500, 900, 0.12, 0.12),
    squeak: () => tone('sine', 1900, 2500, 0.07, 0.07),
    land: () => tone('sine', 90, 50, 0.06, 0.12),
    whistle: () => { const o = tone('sine', 2900, 2700, 0.45, 0.16); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 38; lg.gain.value = 90; lfo.connect(lg); lg.connect(o.frequency); lfo.start(); lfo.stop(ctx.currentTime + 0.5); },
    buzzer: () => { tone('square', 175, 170, 0.9, 0.16); tone('square', 352, 350, 0.9, 0.07); },
    zone: () => { tone('sine', 220, 880, 0.6, 0.16); noise(0.6, 0.1, 'highpass', 3000); },
    bump: () => { tone('sine', 85, 45, 0.09, 0.2); noise(0.05, 0.12, 'lowpass', 500); },
    tick: () => tone('triangle', 1200, 1500, 0.04, 0.06),
  };
  GK.on('sfx', (k) => { if (!on() || !SFX[k]) return; try { SFX[k](); } catch (e) { /* ignore */ } });
  GK.on('crowd', (k) => {
    if (!on()) return;
    if (k === 'cheer') { noise(1.4, 0.18, 'bandpass', 1100, 0.6, 0, 0.12); noise(1.0, 0.1, 'bandpass', 2400, 0.8, 0.05, 0.1); }
    else noise(0.9, 0.12, 'bandpass', 500, 1.2, 0, 0.15); // ooh
  });
})(window.GK);
