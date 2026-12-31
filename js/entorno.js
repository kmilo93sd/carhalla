/* Escenario vivo: pasto alto que tapa y se quema, cosas que se rompen, barriles que explotan.
   Cada cosa es un bit que solo puede pasar de sana a rota durante la ronda. Cada página comparte los bits que ella causó
   y el anfitrión comparte la suma de todos, así el que llega tarde ve lo mismo y nada depende de que un aviso no se pierda. */
const FIRE_T = 5.2, B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', LIGHT = { caja: 1, cerca: 1, barril: 1 };
const Scn = { nb: 0, burnt: [], brk: [], own: [], bT: [], bBy: [], fire: [], q: [], ds: true, str: '', wasHost: false, pd: true, M: {}, gb: Array.from({ length: 8 }, () => new THREE.Vector4()), rT: 0 };
Scn.init = () => { const n = Scn.nb = REEDS.length; Scn.burnt = new Uint8Array(n); Scn.bT = new Float32Array(n).fill(-1); Scn.bBy = Array(n).fill(''); Scn.spr = new Uint8Array(n); Scn.brk = new Uint8Array(DEST.length); Scn.own = new Uint8Array(n + DEST.length); };
/* Ronda nueva: todo vuelve a estar sano */
Scn.reset = () => { DEST.forEach((d, j) => { d.dm = 0; if (Scn.brk[j]) { gridAdd(d.o); if (d.it) Stream.redo(d.x, d.z); } }); for (const a of [Scn.burnt, Scn.brk, Scn.own, Scn.spr]) a.fill(0); Scn.bT.fill(-1); Scn.bBy.fill(''); Scn.fire = []; Scn.q = []; Scn.ds = Scn.pd = true; Scn.tex(); for (const p of Net.P.values()) p.sc = p.scOk = null; };
Scn.pack = () => {
  if (Scn.ds || Scn.wasHost !== G.host) { Scn.ds = false; Scn.wasHost = G.host; const n = Scn.nb, N = Scn.own.length, on = i => G.host ? (i < n ? Scn.burnt[i] : Scn.brk[i - n]) : Scn.own[i]; let s = ''; for (let i = 0; i < N; i += 6) { let v = 0; for (let k = 0; k < 6 && i + k < N; k++) if (on(i + k)) v |= 1 << k; s += B64[v]; } Scn.str = G.seed.toString(36) + '.' + s.replace(/A+$/, ''); } return Scn.str;
};
Scn.merge = (p, s) => {
  if (typeof s !== 'string' || s === p.sc || s.length > 400) return; const [k, b = ''] = s.split('.'); if (k !== G.seed.toString(36)) return; const quiet = p.scOk !== k; p.scOk = k; p.sc = s;
  for (let c = 0; c < b.length; c++) { const v = B64.indexOf(b[c]); if (v > 0) for (let q = 0; q < 6; q++) if (v >> q & 1) { const i = c * 6 + q; if (i < Scn.nb) { if (!Scn.burnt[i]) Scn.ignite(i, '', false, quiet); } else if (i < Scn.own.length && !Scn.brk[i - Scn.nb]) Scn.smash(i - Scn.nb, '', false, quiet); } }
};

/* ---- pasto y fuego ---- */
Scn.ignite = (i, by, own, quiet) => {
  if (Scn.burnt[i]) { if (by && !Scn.bBy[i]) Scn.bBy[i] = by; return; } by = root(by || ''); Scn.burnt[i] = 1; Scn.bBy[i] = by; Scn.ds = true; if (own) { Scn.own[i] = 1; if (by) Net.push('F', i, by); }
  if (quiet) { Scn.tex(); return; } Scn.bT[i] = 0; Scn.fire.push(i); const r = REEDS[i], y = terrainH(r.x, r.z); Snd.fire(dCam({ x: r.x, y, z: r.z })); if (!FX.far(r.x, y, r.z, 150)) FX.light(r.x, y + 3, r.z, 0xff8030, 260, .8);
};
/* Prender todo lo que arde cerca de un punto */
Scn.burnAt = (x, z, R, by) => { for (let i = 0; i < Scn.nb; i++) { const r = REEDS[i]; if (!Scn.burnt[i] && hyp(r.x - x, r.z - z) < r.r + R) Scn.ignite(i, by, true); } for (const o of G.oils.values()) if (!o.fire && hyp(o.x - x, o.z - z) < 3.6 + R) Scn.oil(o.id, by, true); };
Scn.oil = (id, by, own) => { const o = G.oils.get(id); if (!o || o.fire) return; o.fire = 5; o.fby = root(by || ''); if (own) { Net.push('Q', id, o.fby); for (let i = 0; i < Scn.nb; i++) if (!Scn.burnt[i] && hyp(REEDS[i].x - o.x, REEDS[i].z - o.z) < REEDS[i].r + 3.4) Scn.ignite(i, by, true); } Snd.fire(dCam(o)); FX.light(o.x, o.y + 2, o.z, 0xff8030, 240, .6); };
/* La ola apaga: el pasto queda quemado, pero ya no arde */
Scn.douse = (x, z, R) => { Scn.fire = Scn.fire.filter(i => { const r = REEDS[i]; if (hyp(r.x - x, r.z - z) > R + r.r) return true; Scn.bT[i] = -1; Scn.spr[i] = 1; FX.smoke(r.x, terrainH(r.x, r.z) + 1, r.z, 6, 0xd8dcdc, 2.2); return false; }); for (const o of G.oils.values()) if (o.fire > 0 && hyp(o.x - x, o.z - z) < R) { o.fire = 0; o.t = 99; } for (const t of G.trails.values()) for (const n of t) if (hyp(n.x - x, n.z - z) < R) n.l = 0; Scn.tex(); };
const flames = (x, y, z, R, n) => { for (let i = 0; i < n; i++) { const a = rnd(TAU), d = Math.sqrt(Math.random()) * R; FX.part(x + Math.cos(a) * d, y + rnd(.1, 1), z + Math.sin(a) * d, rnd(-.6, .6), rnd(2, 5), rnd(-.6, .6), rnd(.35, .7), rnd(.6, 1.1), .3, i % 3 ? 0xff7a24 : 0xffc060, .85, -2, 1, 2, .9, 4); } if (Math.random() < .3) { const a = rnd(TAU), d = Math.random() * R; FX.part(x + Math.cos(a) * d, y + 2.4, z + Math.sin(a) * d, rnd(-.5, .5), rnd(2, 4), rnd(-.5, .5), rnd(1, 2), .8, 3.2, 0x3a3230, .5, -1, .8, 1, 0); } };
/* Quema a los de esta página que estén adentro. El que lo prendió y su equipo no se queman */
const scorchIn = (x, y, z, R, by, kind, dm, cd) => { const a = bike(by); for (const b of G.bikes.values()) if (b.local && b.hp > 0 && !b.hide && b.inv <= 0 && !(b.fcd > G.simT) && hyp(b.x - x, b.z - z) < R && Math.abs(b.y - y) < 3.2 && root(b.id) !== by && !(a && mate(a, b))) { b.fcd = G.simT + cd; Game.applyHit(b, dm * (a?.bot ? Bot.D().dm : 1), by, kind); if (a?.local) a.meter = Math.min(100, a.meter + dm * .6); } };

/* ---- romper ---- */
Scn.at = (x, y, z, pad = .35) => near(x, z).find(o => o.dst !== undefined && Math.abs(x - o.x) < o.hw + pad && Math.abs(z - o.z) < o.hd + pad && y > o.y0 - pad && y < o.y1 + pad);
Scn.dmg = (j, n, by) => { if (Scn.brk[j]) return; const d = DEST[j]; d.dm += n; if (d.dm >= DHP[d.t]) Scn.smash(j, by, true); };
Scn.smash = (j, by, own, quiet) => {
  if (Scn.brk[j]) return; const d = DEST[j], o = d.o; Scn.brk[j] = 1; if (own) Scn.own[Scn.nb + j] = 1; Scn.ds = Scn.pd = true; gridDel(o); if (d.it) Stream.redo(d.x, d.z); if (quiet) return;
  const y = d.y, D = dCam({ x: d.x, y, z: d.z }); if (!window.NOREN && D < 120) Scn.pedazos(d); if (d.t === 'barril') { FX.boom(d.x, y + .5, d.z, 1.35, 0xff6a2c); if (own) Scn.q.push({ t: .13, x: d.x, y: y + .7, z: d.z, by: root(by || '') }); return; }
  Snd.crack(D, d.t === 'puente' ? 2 : d.t === 'pirca' ? 1.3 : 1); if (D > 150) return; const wood = d.t !== 'pirca', n = { caja: 14, cerca: 12, puesto: 26, pirca: 22, puente: 60 }[d.t]; for (let i = 0; i < n * FX.amt + 4; i++) FX.part(d.x + rnd(-1, 1) * o.hw, y + rnd(.2, Math.min(2.4, o.y1 - y)), d.z + rnd(-1, 1) * o.hd, rnd(-6, 6), rnd(3, 11), rnd(-6, 6), rnd(.7, 1.5), wood ? .2 : .26, .12, wood ? (i % 2 ? 0x9a6d42 : 0x6d4a2c) : (i % 2 ? 0x8a7462 : 0x6d5a4c), 1, 22, .3, 3, 0, 1); for (let i = 0; i < n / 4; i++) FX.dust(d.x + rnd(-1, 1) * o.hw, y + .4, d.z + rnd(-1, 1) * o.hd, 0xb99a80, 2.4);
};
/* Los pedazos de verdad salen volando, si ya llegó su modelo */
Scn.pedazos = d => { const b = [...G.bikes.values()].find(b => hyp(b.x - d.x, b.z - d.z) < 6), f = b ? [b.vx * .35, 0, b.vz * .35] : undefined; if (d.t === 'caja') Mdl.burst('caja_madera_roto', MXF(d.x, d.y, d.z, d.r, 2 * d.s, 2 * d.s, 2 * d.s), f, 5); if (d.t === 'barril') Mdl.burst('barril_roto', MXF(d.x, d.y, d.z, d.r, 1.66, 1.66, 1.66), f, 10); if (d.t === 'cerca') Mdl.burst('cerca_roto', MXF(d.x, d.y, d.z, d.a ? 0 : PI / 2, 2, 1.12, 1.6), f, 4); if (d.t === 'puesto') Mdl.burst('puesto_mercado_roto', MXF(d.x, d.y, d.z, 0, 1.45, 1.2, 1.7), f, 6); if (d.t === 'pirca') Mdl.burst('pirca_roto', MXF(d.x, d.y, d.z, d.it.a ? 0 : PI / 2, (d.it.a ? d.it.w : d.it.d) / 5, 1.35, 1.45), f, 5); if (d.t === 'puente') Mdl.burst('puente_roto', MXF(d.x, .82, d.z, d.it.dir ? PI / 2 : 0), undefined, 5, 9, p => Math.abs(p.t[2]) < 15.5); };
/* Explosión de alguien de esta página: rompe, prende y hace saltar barriles en cadena */
Scn.blast = (x, y, z, R, pw, by, fire = true) => { for (let j = 0; j < DEST.length; j++) { if (Scn.brk[j]) continue; const o = DEST[j].o, d = hyp(Math.max(Math.abs(x - o.x) - o.hw, 0), Math.max(Math.abs(z - o.z) - o.hd, 0)); if (d < R && y > o.y0 - R * .7 && y < o.y1 + R * .7) Scn.dmg(j, pw * (1 - .5 * d / R), by); } for (const w of G.walls.values()) if (hyp(Math.max(Math.abs(x - w.o.x) - w.o.hw, 0), Math.max(Math.abs(z - w.o.z) - w.o.hd, 0)) < R) Game.wallDmg(w, pw * .7); if (fire) Scn.burnAt(x, z, R * .35, by); };
/* Pasar por encima: una moto rápida bota cajas y cercas; Don Kilo, también muros */
Scn.ram = (b, kilo, dash) => { const T = b.C.T, X = b.x + b.vx * .02 + Math.sin(b.h) * T.o, Z = b.z + b.vz * .02 + Math.cos(b.h) * T.o, A = T.r + .2; for (const o of near(X, Z)) { if (o.dst === undefined && !(o.wall && kilo) || Math.abs(X - o.x) > o.hw + A || Math.abs(Z - o.z) > o.hd + A || o.y1 < b.y + .25 || o.y0 > b.y + 1.5) continue; if (o.wall) { const w = G.walls.get(o.wall); if (w) Game.wallDmg(w, 200); return; } const t = DEST[o.dst].t; if (t === 'puente') continue; if (kilo || LIGHT[t] && (dash || b.spd > (T.o > 1 ? 13 : 19))) { Scn.smash(o.dst, b.id, true); if (!kilo && !dash) { const f = T.o > 1 ? .88 : .74; b.vx *= f; b.vz *= f; if (b === G.me) FX.shake = Math.max(FX.shake, .25); } if (t === 'barril' && !b.cl) Game.applyHit(b, kilo ? 5 : 13, '', 'x'); if (b === G.me) Snd.crash(0, 18); return; } } };
Scn.barrelBy = (x, z, R) => { for (const o of near(x, z)) if (o.dst !== undefined && DEST[o.dst].t === 'barril' && hyp(o.x - x, o.z - z) < R) return o; return null; };

/* ---- paso ---- */
Scn.step = dt => {
  for (const q of Scn.q) if ((q.t -= dt) <= 0) { Game.splash({ auth: true, by: q.by, x: q.x, y: q.y, z: q.z }, 7, 34, 'B'); Scn.blast(q.x, q.y, q.z, 6.5, 60, q.by); } if (Scn.q.length) Scn.q = Scn.q.filter(q => q.t > 0);
  if (Scn.fire.length) { let ch = false; for (const i of Scn.fire) { const r = REEDS[i], t = Scn.bT[i] += dt, y = terrainH(r.x, r.z); if (!FX.far(r.x, y, r.z, 150) && Math.random() < dt * 60 * FX.amt) flames(r.x, y, r.z, r.r * .9, t < FIRE_T - 1 ? 3 : 1); if (Scn.own[i] && !Scn.spr[i] && t > 1.1) { Scn.spr[i] = 1; for (let j = 0; j < Scn.nb; j++) if (!Scn.burnt[j] && hyp(REEDS[j].x - r.x, REEDS[j].z - r.z) < REEDS[j].r + r.r + 2) Scn.ignite(j, Scn.bBy[i], true); for (const o of [...near(r.x, r.z)]) if (o.dst !== undefined && DEST[o.dst].t === 'barril' && hyp(o.x - r.x, o.z - r.z) < r.r + 1.5) Scn.dmg(o.dst, 99, Scn.bBy[i]); for (const o of G.oils.values()) if (!o.fire && hyp(o.x - r.x, o.z - r.z) < r.r + 3) Scn.oil(o.id, Scn.bBy[i], true); } if (t > .25) scorchIn(r.x, y, r.z, r.r, Scn.bBy[i], 'F', 7, .55); if (t > FIRE_T) { Scn.bT[i] = -1; ch = true; } } if (ch) Scn.fire = Scn.fire.filter(i => Scn.bT[i] >= 0); Scn.txT = (Scn.txT || 0) - dt; if (Scn.txT <= 0 || ch) { Scn.txT = .08; Scn.tex(); } }
};

/* ---- dibujo ---- */
/* Una textura chica dice qué matas están quemadas y cuáles arden */
Scn.tex = () => { const D = Scn.td; if (!D) return; for (let i = 0; i < Scn.nb; i++) { const t = Scn.bT[i]; D[i * 4] = Scn.burnt[i] ? (t < 0 ? 255 : clamp(t / 2.4, 0, 1) * 255) : 0; D[i * 4 + 1] = t >= 0 ? 255 : 0; } Scn.tt.needsUpdate = true; };
Scn.uni = () => { Scn.td = new Uint8Array(16 * 16 * 4); Scn.tt = new THREE.DataTexture(Scn.td, 16, 16, THREE.RGBAFormat); Scn.tt.needsUpdate = true; return { uB: { value: Scn.tt }, gb: { value: Scn.gb } }; };
Scn.build = scene => {
  const G3 = {}; let b = new Build(); b.mt(.85, 0, 0, 2).box(1.84, 1.84, 1.84, 0x9a6d42, 0, 1, 0); b.mt(.8); for (const s of [-1, 1]) for (const t of [-1, 1]) { b.box(2, .22, .22, 0x6d4a2c, 0, 1 + s * .89, t * .89); b.box(.22, 2, .22, 0x6d4a2c, s * .89, 1, t * .89); b.box(.22, .22, 2, 0x6d4a2c, s * .89, 1 + t * .89, 0); } for (const s of [-1, 1]) { b.box(.16, 2.3, .06, 0x7d5836, 0, 1, s * .95, 0, 0, .78); b.box(.06, 2.3, .16, 0x7d5836, s * .95, 1, 0, .78); } G3.caja = b.geo();
  b = new Build(); b.mt(.42, .35).cyl(.5, 1.5, 0xc4321f, 0, .75, 0, 0, 0, 0, 18); for (const y of [.06, .52, .98, 1.46]) b.mt(.4, .5).tor(.505, .035, 0x8d2416, 0, y, 0, PI / 2, 0, 0, 20); b.mt(.5).cyl(.507, .3, 0xffc62b, 0, .75, 0, 0, 0, 0, 18); b.mt(.4, .6).cyl(.09, .08, 0xb4bcbd, .25, 1.53, 0, 0, 0, 0, 8); G3.barril = b.geo();
  b = new Build(); b.mt(.9, 0, 0, 2); for (let i = 0; i < 4; i++) b.box(.2, 1.7, .2, 0x6d5238, -2.85 + i * 1.9, .55, 0); b.mt(.9); for (const y of [.45, .85, 1.2]) b.box(6, .2, .09, 0x8a6a4c, 0, y, .12, 0, 0, y === .85 ? .012 : -.01); G3.cerca = b.geo();
  for (const t in G3) { const L = DEST.filter(d => d.t === t), m = new THREE.InstancedMesh(G3[t], MPBR, Math.max(L.length, 1)); m.castShadow = !LITE; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); Scn.M[t] = { m, L }; }
};
const SV2 = (k, s) => k ? SS.set(k[0] * s, k[1] * s, k[2] * s) : SS.set(s, s, s);
const SM = new THREE.Matrix4(), SQ = new THREE.Quaternion(), SE = new THREE.Euler(), SV = new V3(), SS = new V3();
Scn.frame = dt => {
  if (Scn.pd || (Scn.fr = (Scn.fr || 0) + 1) % 20 === 0) { Scn.pd = false; const c = cam.position, R = LITE ? 95 : 165; for (const t in Scn.M) { const { m, L } = Scn.M[t]; let n = 0; for (const d of L) { if (Scn.brk[d.i] || Math.abs(d.x - c.x) > R || Math.abs(d.z - c.z) > R) continue; const s = t === 'caja' ? d.s : 1; SM.compose(SV.set(d.x, d.y, d.z), SQ.setFromEuler(SE.set(0, t === 'cerca' ? (d.a ? 0 : PI / 2) : d.r, 0)), SV2(Scn.M[t].k, s)); m.setMatrixAt(n++, SM); } m.count = n; m.instanceMatrix.needsUpdate = true; } }
  // Qué motos están moviendo el pasto ahora: más rápido, más se agita; quieto, nada. Cuenta también a los escondidos y a los clones
  const L = []; Scn.rT -= dt; for (const b of G.bikes.values()) { if (b.hp <= 0 || b.hide) continue; b.grA = damp(b.grA || 0, b.bush >= 0 ? clamp((b.spd - .6) / 13, 0, 1) : 0, b.spd > 2 ? 9 : 3.5, dt); if (b.grA < .02) continue; const d = dCam(b); if (d > 150) continue; L.push([d, b]); if (b.bush >= 0 && Math.random() < b.grA * dt * 16 * FX.amt) FX.part(b.x + rnd(-1, 1), b.y + rnd(.8, 2.6), b.z + rnd(-1, 1), rnd(-2, 2), rnd(1, 4), rnd(-2, 2), rnd(.6, 1.2), .12, .08, Math.random() < .5 ? 0x6d7a34 : 0x8f8a3c, 1, 7, 1.5, 3, 0, 1); if (d < 55 && Scn.rT <= 0 && b.grA > .15) { Scn.rT = .16; Snd.rustle(d, b.grA); } }
  L.sort((a, b) => a[0] - b[0]); for (let i = 0; i < 8; i++) { const e = L[i]; if (e) Scn.gb[i].set(e[1].x, e[1].z, e[1].grA, 3.1); else Scn.gb[i].z = 0; }
};
