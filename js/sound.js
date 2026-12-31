/* Sonido. Los efectos son grabaciones cortas (sonidos.pak) que se bajan después de entrar; encima va un golpe grave sintetizado.
   Mientras no lleguen, o si no están, suena una versión sintetizada. Lo lejano llega más tarde, más bajo y más opaco */
const Snd = { on: true, ctx: null, B: {}, laz: new Map(), voz: 0, ult: {}, base: window.PB_S || 'sonidos.pak?v=55', src: null };
/* Largo exacto de los que se repiten, para que calcen sin saltos */
const SBUC = { sp_soplete: 2.64, misil_vuelo: 1.64, sierra_vuelo: 1.64, fuego: 3.64, motor_moto: 2.64, motor_buggy: 2.64, motor_camion: 2.64, motor_electrico: 2.64 };
const SLIS = 'metralleta_liviana metralleta_mediana metralleta_pesada explosion_chica explosion_grande impacto_metal impacto_tierra motor_moto motor_buggy motor_camion motor_electrico escopeta misil_salida choque_fuerte choque_leve turbo_cohete recoger patada explosion_lejos misil_vuelo sierra_salida sierra_vuelo sierra_rebote mina_cae madera_rompe piedra_rompe puente_cae fuego sp_soplete sp_voltio sp_congrio sp_cata sp_polvora sp_parche sp_kilo sp_iman sp_adobe sp_zorzal sp_volantin sp_sereno humo aceite clon agua_entra caido revivir'.split(' ');
Snd.start = () => {
  if (Snd.ctx) { Snd.ctx.resume?.().catch(() => { }); return; }
  try {
    const c = Snd.ctx = new (window.AudioContext || window.webkitAudioContext)(); Snd.out = c.createGain(); Snd.out.gain.value = Snd.on ? .62 : 0; const cp = c.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; cp.attack.value = .002; cp.release.value = .18; Snd.out.connect(cp).connect(c.destination);
    const n = c.sampleRate, b = Snd.noise = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; Snd.baja();
  } catch { Snd.ctx = null; }
};
/* Todos los sonidos vienen juntos en un archivo: "CARH", largo del índice, índice y datos */
Snd.baja = async () => { try { const r = await fetch(Snd.base); if (!r.ok) return; const a = await r.arrayBuffer(), v = new DataView(a); if (a.byteLength < 9 || v.getUint32(0) !== 0x43415248) return; const n = v.getUint32(4, true), I = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 8, n))), L = SLIS.filter(k => I[k]), uno = async () => { while (L.length) { const k = L.shift(), [o, t] = I[k]; try { Snd.B[k] = await Snd.ctx.decodeAudioData(a.slice(8 + n + o, 8 + n + o + t)); } catch { } } }; await Promise.all([uno(), uno(), uno()]); } catch { } };
Snd.set = on => { Snd.on = on; if (Snd.ctx) Snd.out.gain.setTargetAtTime(on ? .62 : 0, Snd.ctx.currentTime, .03); };
const sndOk = () => Snd.ctx && Snd.on && !window.NOREN, vol = d => clamp(1 - d / 130, 0, 1) ** 2;
/* Hacia qué lado suena, según la cámara. dCam deja anotado de quién es el último sonido */
const lado = o => { if (!o) return 0; const dx = o.x - Cam.p.x, dz = o.z - Cam.p.z, d = hyp(dx, dz); return d < 3 ? 0 : clamp(-(dx * Math.cos(Cam.yaw) - dz * Math.sin(Cam.yaw)) / d, -1, 1) * .7 * smooth(3, 16, d); };
const salida = (d, o) => { const c = Snd.ctx, g = c.createGain(); let n = g; if (d > 14) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = clamp(19000 * Math.exp(-d / 38), 700, 19000); g.connect(f); n = f; } if (c.createStereoPanner && d > 3) { const p = c.createStereoPanner(); p.pan.value = lado(o); n.connect(p); n = p; } n.connect(Snd.out); return g; };
/* v volumen, r velocidad, j cuánto varía, L largo máximo, gap tiempo mínimo entre dos iguales. Devuelve falso si no hay grabación */
Snd.play = (k, d = 0, { v = .6, r = 1, j = .05, L = 9, gap = .03, at = 0, plano = 0 } = {}) => {
  if (!sndOk()) return true; const b = Snd.B[k]; if (!b) return false; const c = Snd.ctx, t = c.currentTime, q = v * (plano ? clamp(1 - d / 320, 0, 1) : vol(d)); if (q < .006 || Snd.voz > (LITE ? 16 : 30) && q < .3 || t - (Snd.ult[k] || -9) < gap) return true;
  Snd.ult[k] = t; const s = c.createBufferSource(), g = salida(d, Snd.src), w = t + at + Math.min(d / 343, .5); s.buffer = b; s.playbackRate.value = r * (1 + rnd(-j, j)); g.gain.setValueAtTime(q * (1 + rnd(-j, j) * 1.6), w); if (L < 9) { g.gain.setValueAtTime(q, w + L * .55); g.gain.exponentialRampToValueAtTime(.001, w + L); } s.connect(g); s.start(w); if (L < 9) s.stop(w + L + .02); Snd.voz++; s.onended = () => { Snd.voz--; g.disconnect(); }; return true;
};
/* Sonido que sigue mientras lo pidan en cada cuadro: motores, misiles, llamas */
Snd.lazo = (id, k, d, v, r = 1, o = null) => {
  if (!sndOk() || !Snd.B[k]) return; const c = Snd.ctx, t = c.currentTime; let e = Snd.laz.get(id); if (e && e.k !== k) { Snd.corta(e); e = null; }
  if (!e) { if (v * vol(d) < .004 || Snd.laz.size > (LITE ? 5 : 11)) return; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner?.(); s.buffer = Snd.B[k]; s.loop = true; s.loopStart = .06; s.loopEnd = .06 + SBUC[k]; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g); p ? g.connect(p).connect(Snd.out) : g.connect(Snd.out); s.start(t, .06 + Math.random() * SBUC[k]); e = { k, s, g, f, p }; Snd.laz.set(id, e); }
  e.t = performance.now(); e.g.gain.setTargetAtTime(v * vol(d), t, .05); e.s.playbackRate.setTargetAtTime(r, t, .06); e.f.frequency.setTargetAtTime(clamp(17000 * Math.exp(-d / 40), 600, 17000), t, .1); if (e.p) e.p.pan.setTargetAtTime(d > 3 ? lado(o) : 0, t, .05);
};
Snd.corta = e => { const t = Snd.ctx.currentTime; e.g.gain.setTargetAtTime(0, t, .06); e.s.stop(t + .4); };
Snd.paso = () => { if (!Snd.laz.size) return; const n = performance.now(); for (const [id, e] of Snd.laz) if (n - e.t > 140) { Snd.corta(e); Snd.laz.delete(id); } };
/* Motor: sube por marchas. El tuyo y los dos rivales más cercanos */
const MOT = b => 'motor_' + (b.C.id === 'voltio' ? 'electrico' : { moto: 'moto', medio: 'buggy', pesado: 'camion' }[b.C.tipo]), rev = (b, tb) => { const s = b.spd, g = [0, 11, 21, 32, 60], i = Math.max(0, g.findIndex((q, n) => s < g[n + 1])), k = clamp((s - g[i]) / (g[i + 1] - g[i]), 0, 1); return b.C.id === 'voltio' ? .7 + s * .024 + (tb ? .2 : 0) : .66 + i * .07 + k * .42 + (tb ? .16 : 0); };
Snd.engine = (sp, turbo, live) => {
  Snd.paso(); if (!sndOk()) return; const b = G.me; if (live && b) Snd.lazo('yo', MOT(b), 0, .17 + clamp(sp / 45, 0, 1) * .1 + (turbo ? .06 : 0) + (b.inp?.thr > 0 ? .04 : 0), rev(b, turbo));
  if (!G.in) return; if (Scn.fire?.length) { let m = 45, r = null; for (const i of Scn.fire) { const q = REEDS[i], d = hyp(q.x - Cam.p.x, q.z - Cam.p.z); if (d < m) { m = d; r = q; } } if (r) Snd.lazo('fuego', 'fuego', m, .6, 1, r); }
  const L = []; for (const q of G.bikes.values()) if (q !== b && q.hp > 0 && !q.hide && !q.hid && !q.down) { const d = dCam(q); if (d < 60) L.push([d, q]); } L.sort((a, c) => a[0] - c[0]); for (const [d, q] of L.slice(0, LITE ? 1 : 3)) Snd.lazo('m' + q.id, MOT(q), d, .3, rev(q, q.flags & F.turbo), q);
};
Snd.nz = (f, q, dur, v, type = 'bandpass', f2) => { if (!sndOk() || v < .004) return; const c = Snd.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = Snd.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(b).connect(g).connect(Snd.out); s.start(t, Math.random() * .8); s.stop(t + dur); };
Snd.tone = (f, f2, dur, v, type = 'square', at = 0) => { if (!sndOk() || v < .004) return; const c = Snd.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(f2, 1), t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(Snd.out); o.start(t); o.stop(t + dur); };
/* Golpe grave que da el peso */
const grave = (d, f, f2, dur, v) => { if (d < 70) Snd.tone(f, f2, dur, v * vol(d), 'sine', Math.min(d / 343, .3)); };

/* ---- armas ---- */
Snd.gun = (d, tipo) => { const k = { moto: 'liviana', medio: 'mediana', pesado: 'pesada' }[tipo] || 'mediana', p = tipo === 'pesado'; if (Snd.play('metralleta_' + k, d, { v: p ? .62 : .46, j: .07, L: p ? .32 : .22, gap: .035 })) { if (d < 30) grave(d, p ? 120 : 160, 45, p ? .1 : .06, p ? .5 : .3); } else Snd.nz(1700, .8, .07, .34 * vol(d), 'bandpass', 500); };
Snd.bala = (d, metal) => { if (d < 70) Snd.play(metal ? 'impacto_metal' : 'impacto_tierra', d, { v: metal ? .42 : .24, j: .16, L: .3, gap: metal ? .05 : .09 }); };
Snd.boom = (d, s) => { const ok = d > 85 ? Snd.play('explosion_lejos', d, { v: .8 * Math.min(s, 1.5), j: .12, gap: .1, plano: 1 }) : Snd.play(s > .85 ? 'explosion_grande' : 'explosion_chica', d, { v: s > .85 ? .95 : .7, r: 1.14 - clamp(s, .4, 2.2) * .13, j: .08, gap: .05 }); if (ok) grave(d, 95, 26, .35 + .25 * s, .9 * Math.min(s, 1.4)); else { Snd.nz(900, .6, .7 * s + .2, .9 * vol(d), 'lowpass', 60); Snd.tone(120, 30, .45, .6 * vol(d), 'sine'); } };
Snd.shot = d => { if (Snd.play('escopeta', d, { v: .9 })) grave(d, 130, 35, .18, .8); else Snd.nz(1100, .5, .28, .8 * vol(d), 'lowpass', 200); };
const samp = (k, v, r = 1, x = {}, alt = null) => d => { if (!Snd.play(k, d, { v, r, ...x }) && alt) alt(d); }, soplo = d => Snd.nz(500, .7, .5, .4 * vol(d), 'bandpass', 2200);
Snd.misil = samp('misil_salida', .75, 1, {}, soplo); Snd.cohete = samp('misil_salida', .5, 1.45, { j: .16, L: .8, gap: .06 }, soplo); Snd.sierra = samp('sierra_salida', .7, 1, {}, soplo); Snd.rebote = samp('sierra_rebote', .6, 1, { j: .12, gap: .06 }, d => Snd.crash(d, 8)); Snd.mina = samp('mina_cae', .7);
Snd.hit = () => { Snd.tone(1900, 900, .05, .16, 'triangle'); Snd.play('impacto_metal', 0, { v: .3, r: 1.3, L: .16, gap: .05 }); };
Snd.hurt = () => { Snd.play('impacto_metal', 0, { v: .5, r: .72, j: .12, L: .3, gap: .07 }); Snd.tone(130, 45, .14, .4, 'sine'); };
Snd.crash = (d, v) => { if (Snd.play(v > 15 ? 'choque_fuerte' : 'choque_leve', d, { v: v > 15 ? clamp(v / 32, .5, 1) : clamp(v / 16, .25, .7), j: .1, gap: .12 })) { if (v > 12) grave(d, 110, 35, .2, .6); } else Snd.nz(700, .8, .24, clamp(v / 26, .15, 1) * vol(d), 'bandpass', 180); };
Snd.kick = samp('patada', .75, 1, { j: .1 }, d => Snd.nz(400, 1, .13, .6 * vol(d), 'lowpass', 90));
Snd.jump = () => { Snd.nz(260, .8, .16, .3, 'lowpass', 900); Snd.tone(90, 150, .12, .2, 'sine'); };

/* ---- poderes y especiales ---- */
Snd.dash = d => { if (Snd.play('turbo_cohete', d, { v: .95 })) grave(d, 85, 30, .4, .8); else { Snd.nz(300, .5, .7, vol(d), 'lowpass', 2600); Snd.tone(90, 380, .4, .3 * vol(d), 'sawtooth'); } };
Snd.clone = samp('clon', .7, 1, {}, d => Snd.tone(420, 1250, .22, .16 * vol(d), 'triangle')); Snd.humo = Snd.puff = samp('humo', .75, 1, {}, d => Snd.nz(2200, .4, .9, .5 * vol(d), 'lowpass', 300)); Snd.blop = samp('aceite', .7, 1, {}, d => Snd.tone(180, 60, .3, .3 * vol(d), 'sine'));
Snd.water = (d, ola) => { if (ola) { grave(d, 70, 28, .6, .7); if (Snd.play('sp_congrio', d, { v: 1 })) return; } if (!Snd.play('agua_entra', d, { v: .6, j: .1, gap: .3 })) Snd.nz(1300, .4, .8, .6 * vol(d), 'lowpass', 220); };
Snd.zap = d => { if (!Snd.play('sp_voltio', d, { v: .95 })) Snd.nz(3800, 3, .4, .6 * vol(d), 'bandpass', 900); grave(d, 100, 40, .25, .5); };
Snd.mortero = d => { if (!Snd.play('sp_cata', d, { v: 1 })) soplo(d); grave(d, 90, 30, .3, .9); }; Snd.castillo = samp('sp_polvora', .9, 1, {}, soplo); Snd.iman = samp('sp_iman', .85, 1, {}, d => Snd.tone(70, 210, 1.1, .3 * vol(d), 'sawtooth')); Snd.muro = d => { if (!Snd.play('sp_adobe', d, { v: .95 })) Snd.crack(d, 1.5); grave(d, 80, 28, .35, .8); }; Snd.posta = samp('sp_parche', .8, 1, {}, () => Snd.revive()); Snd.volantin = samp('sp_volantin', .8, 1, {}, () => Snd.ping()); Snd.sereno = samp('sp_sereno', .75, 1, {}, d => Snd.puff(d));
Snd.parte = (c, d) => { if (c === 'kilo') { Snd.play('sp_kilo', d, { v: .95 }); grave(d, 60, 40, .8, .5); } else if (c === 'zorzal') Snd.play('sp_zorzal', d, { v: .9 }); };
Snd.fuego = (b, d) => Snd.lazo('f' + b.id, 'sp_soplete', d, .85, 1, b);

/* ---- mundo ---- */
Snd.fire = d => { if (!Snd.play('fuego', d, { v: .55, L: 2.2, gap: .4 })) Snd.nz(600, .4, .9, .5 * vol(d), 'bandpass', 1500); };
Snd.crack = (d, k = 1) => { if (!Snd.play(k > 1.4 ? 'piedra_rompe' : 'madera_rompe', d, { v: .8, j: .12, gap: .06 })) { Snd.nz(1500, .7, .16 * k, .7 * vol(d), 'bandpass', 400); Snd.nz(500, .6, .35 * k, .5 * vol(d), 'lowpass', 90); } }; Snd.puente = d => { if (!Snd.play('puente_cae', d, { v: 1 })) Snd.crack(d, 2); grave(d, 70, 26, .8, .8); };
Snd.rustle = (d, a) => Snd.nz(4200, .5, .14, .2 * a * vol(d * 2), 'bandpass', 2600);
Snd.horn = (d, c) => { const f = 300 + c * 38; Snd.tone(f, f, .34, .16 * vol(d), 'sawtooth'); Snd.tone(f * 1.26, f * 1.26, .34, .16 * vol(d), 'sawtooth'); };

/* ---- avisos ---- */
Snd.pick = () => { if (!Snd.play('recoger', 0, { v: .7 })) Snd.tone(520, 780, .14, .22); }; Snd.down = () => { if (!Snd.play('caido', 0, { v: .85 })) Snd.tone(330, 150, .4, .26, 'sawtooth'); }; Snd.revive = () => { if (!Snd.play('revivir', 0, { v: .8 })) [392, 523, 659, 784].forEach((f, i) => Snd.tone(f, f, .16, .22, 'triangle', i * .09)); };
Snd.beep = hi => Snd.tone(hi ? 880 : 440, hi ? 880 : 440, hi ? .5 : .16, .2, 'square');
Snd.win = () => [523, 659, 784, 1046].forEach((f, i) => Snd.tone(f, f, .3, .22, 'square', i * .13)); Snd.lose = () => [392, 330, 262].forEach((f, i) => Snd.tone(f, f * .96, .34, .2, 'triangle', i * .18));
Snd.tick = () => Snd.tone(660, 660, .05, .12, 'triangle'); Snd.empty = () => Snd.tone(140, 110, .07, .16, 'square'); Snd.ping = () => { Snd.tone(980, 980, .1, .18, 'triangle'); Snd.tone(1310, 1310, .14, .16, 'triangle', .09); };
