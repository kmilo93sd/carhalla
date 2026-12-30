/* Sonido sintetizado: nada de archivos. */
const Snd = { on: true, ctx: null, eng: null };
Snd.start = () => {
  if (Snd.ctx) { Snd.ctx.resume?.().catch(() => { }); return; }
  try {
    const c = Snd.ctx = new (window.AudioContext || window.webkitAudioContext)(); Snd.out = c.createGain(); Snd.out.gain.value = Snd.on ? .5 : 0; const cp = c.createDynamicsCompressor(); Snd.out.connect(cp).connect(c.destination);
    const n = c.sampleRate, b = Snd.noise = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(Snd.out); o.start(); o2.start(); Snd.eng = { o, o2, f, g };
  } catch { Snd.ctx = null; }
};
Snd.set = on => { Snd.on = on; if (Snd.ctx) Snd.out.gain.setTargetAtTime(on ? .5 : 0, Snd.ctx.currentTime, .03); };
Snd.engine = (sp, turbo, live) => { const e = Snd.eng; if (!e) return; const t = Snd.ctx.currentTime, k = 42 + (sp % 13) * 5 + sp * 1.7 + (turbo ? 26 : 0); e.o.frequency.setTargetAtTime(k, t, .05); e.o2.frequency.setTargetAtTime(k * .503, t, .05); e.f.frequency.setTargetAtTime(260 + sp * 26 + (turbo ? 700 : 0), t, .06); e.g.gain.setTargetAtTime(live ? .10 + sp * .0016 : 0, t, .08); };
const sndOk = () => Snd.ctx && Snd.on;
Snd.nz = (f, q, dur, v, type = 'bandpass', f2) => { if (!sndOk() || v < .004) return; const c = Snd.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = Snd.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(b).connect(g).connect(Snd.out); s.start(t, Math.random() * .8); s.stop(t + dur); };
Snd.tone = (f, f2, dur, v, type = 'square', at = 0) => { if (!sndOk() || v < .004) return; const c = Snd.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(f2, 1), t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(Snd.out); o.start(t); o.stop(t + dur); };
const vol = d => clamp(1 - d / 130, 0, 1) ** 2;
Snd.boom = (d, s) => { Snd.nz(900, .6, .7 * s + .2, .9 * vol(d), 'lowpass', 60); Snd.tone(120, 30, .45, .6 * vol(d), 'sine'); };
Snd.gun = d => Snd.nz(1700, .8, .07, .34 * vol(d), 'bandpass', 500);
Snd.shot = d => { Snd.nz(1100, .5, .28, .8 * vol(d), 'lowpass', 200); };
Snd.hit = () => Snd.nz(2600, 2, .06, .35, 'bandpass', 900);
Snd.hurt = () => Snd.tone(210, 70, .16, .3, 'sawtooth');
Snd.crash = (d, v) => { Snd.nz(700, .8, .24, clamp(v / 26, .15, 1) * vol(d), 'bandpass', 180); Snd.tone(300, 90, .12, .2 * vol(d), 'triangle'); };
Snd.pick = () => { Snd.tone(520, 520, .08, .22); Snd.tone(780, 780, .12, .22, 'square', .08); };
Snd.jump = () => Snd.tone(150, 330, .14, .16, 'triangle');
Snd.kick = d => { Snd.nz(400, 1, .13, .6 * vol(d), 'lowpass', 90); };
Snd.whoosh = d => Snd.nz(500, .7, .5, .4 * vol(d), 'bandpass', 2200);
Snd.zap = d => { Snd.nz(3800, 3, .4, .6 * vol(d), 'bandpass', 900); Snd.tone(1200, 90, .35, .25 * vol(d), 'sawtooth'); };
Snd.water = d => Snd.nz(1300, .4, .8, .6 * vol(d), 'lowpass', 220);
Snd.beep = hi => Snd.tone(hi ? 880 : 440, hi ? 880 : 440, hi ? .5 : .16, .25, 'square');
Snd.horn = (d, c) => { const f = 300 + c * 38; Snd.tone(f, f, .34, .2 * vol(d), 'sawtooth'); Snd.tone(f * 1.26, f * 1.26, .34, .2 * vol(d), 'sawtooth'); };
Snd.win = () => [523, 659, 784, 1046].forEach((f, i) => Snd.tone(f, f, .3, .24, 'square', i * .13));
Snd.lose = () => [392, 330, 262].forEach((f, i) => Snd.tone(f, f * .96, .34, .2, 'triangle', i * .18));

Snd.dash = d => { Snd.nz(300, .5, .7, 1 * vol(d), 'lowpass', 2600); Snd.nz(900, .6, .25, .8 * vol(d), 'lowpass', 90); Snd.tone(90, 380, .4, .3 * vol(d), 'sawtooth'); };
Snd.fire = d => { Snd.nz(600, .4, .9, .5 * vol(d), 'bandpass', 1500); };
Snd.crack = (d, k = 1) => { Snd.nz(1500, .7, .16 * k, .7 * vol(d), 'bandpass', 400); Snd.nz(500, .6, .35 * k, .5 * vol(d), 'lowpass', 90); };
Snd.rustle = (d, a) => Snd.nz(4200, .5, .14, .2 * a * vol(d * 2), 'bandpass', 2600);
Snd.clone = d => { Snd.tone(420, 1250, .22, .16 * vol(d), 'triangle'); Snd.tone(630, 1700, .22, .1 * vol(d), 'triangle', .05); };
Snd.puff = d => Snd.nz(2200, .4, .9, .5 * vol(d), 'lowpass', 300);
Snd.blop = d => { Snd.tone(180, 60, .3, .3 * vol(d), 'sine'); Snd.nz(500, 1, .25, .25 * vol(d), 'lowpass', 120); };
Snd.down = () => [330, 247, 165].forEach((f, i) => Snd.tone(f, f * .9, .22, .26, 'sawtooth', i * .13));
Snd.revive = () => [392, 523, 659, 784].forEach((f, i) => Snd.tone(f, f, .16, .22, 'triangle', i * .09));
Snd.tick = () => Snd.tone(660, 660, .05, .12, 'triangle');
Snd.empty = () => Snd.tone(140, 110, .07, .16, 'square');
Snd.ping = () => { Snd.tone(980, 980, .1, .18, 'triangle'); Snd.tone(1310, 1310, .14, .16, 'triangle', .09); };
