/* Poderes que se recogen, aparte de los de escapar (salto, humo, aceite, hidromoto, clon): taller, gancho, barro, disfraz, rebobinar y torreta.
   Poder[k](b) lo usa quien lo tiene; si devuelve false no se gasta. A los demás les llega el suceso 'pw' y lo dibujan con Poder.llega */
const GAN_R = 75, DIS_T = 12, BARRO_T = 4.5, TORR_T = 10, TORR_R = 44, AURA_R = 13; G.torr = new Map();
const Poder = { nuevos: 'rgbfko' }, avisa = (b, t) => { if (b === G.me) { Snd.empty(); UI.toast(t); } return false; }, mira = b => b.bot ? [b.ai.dashH ?? b.h, .1] : [b.inp.ay, b.inp.ap];

/* Taller: te repara a ti y a los tuyos que estén cerca */
Poder.r = b => {
  const n = mates(b).filter(q => q.up && hyp(q.x - b.x, q.z - b.z) < 16); if (b.hp >= b.C.vida && !n.some(q => q.hp < q.C.vida)) return avisa(b, 'Nada que reparar: guárdalo');
  Net.push('pw', b.id, 'r'); Poder.fx.r(b); Game.gotAid(b, 55, 0, b.id); for (const q of n) if (q.local) Game.gotAid(q, 40, 0, b.id); else Net.push('H', q.id, 40, 0, b.id);
};
/* Gancho: se clava donde apuntas y te arrastra hasta allá, techos incluidos */
Poder.g = b => {
  const [h, a] = b === G.me && Fijo.q ? [b.inp.dh, b.inp.dp] : mira(b), p = muzzle(b), c = Math.cos(a), d = [Math.sin(h) * c, Math.sin(a), Math.cos(h) * c], t = castWorld(...p, ...d, GAN_R); if (t > GAN_R - 1.5) return avisa(b, `No alcanza: apunta a algo a menos de ${GAN_R} metros`); if (t < 9) return avisa(b, 'Muy cerca para el gancho');
  const x = r2(p[0] + d[0] * (t - 1)), y = r2(p[1] + d[1] * (t - 1) + .9), z = r2(p[2] + d[2] * (t - 1)); b.gan = { x, y, z, t: 1.9, q: 0, m: 1e9 }; b.chute = false; b.oil = 0; b.pull = null; b.run = RUN_T; Net.push('pw', b.id, 'g', x, y, z); Poder.fx.g(b, x, y, z);
};
/* El tirón manda sobre el motor. Si choca con el borde de un techo, sube */
Poder.tira = (b, dt) => {
  const g = b.gan, dx = g.x - b.x, dy = g.y - b.y, dz = g.z - b.z, d = hyp(dx, dy, dz) || 1; b.sinG = .5; if (d < g.m - .15) { g.m = d; g.q = 0; } else g.q += dt;
  if ((g.t -= dt) <= 0 || d < 3.4 || b.stun > 0 || g.q > .3) { b.vy = g.q > .3 ? 15 : Math.max(b.vy * .5, 8.5); b.vx *= .36; b.vz *= .36; b.gan = null; return; } /* llega y se posa, no sigue de largo */ const v = 50; b.vx = dx / d * v; b.vz = dz / d * v; b.vy = dy / d * v + GRAV * dt; b.gnd = false; b.y += .03;
};
/* Barro: les tapa la vista a los que tengas al frente */
Poder.b = b => {
  const h = b.bot ? b.ay : b.inp.ay, L = foes(b).filter(o => { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || 1; return d < 34 && Math.abs(o.y - b.y) < 8 && Math.abs(wrapA(Math.atan2(dx, dz) - h)) < .5 + 2.4 / d && losClear(b.x, b.y + 1.4, b.z, o.x, o.y + 1.2, o.z); });
  Game.expose(b); Net.push('pw', b.id, 'b', h, 0, 0, L.map(o => o.id)); Poder.fx.b(b, h, 0, 0, L); for (const o of L) Game.hit(o, 9, b.id, 'L'); if (b === G.me) UI.toast(L.length ? L.length === 1 ? 'Le tapaste la vista a ' + L[0].name : `Les tapaste la vista a ${L.length}` : 'El barro no le llegó a nadie');
};
Poder.embarra = (q, by) => { if (!q.local || q.cl || q.inv > 0) return; q.barro = BARRO_T; if (q === G.me) { UI.barro(); UI.toast(nameOf(by) + ' te tapó de barro'); } else { q.ai.f = null; for (const m of q.ai.mem?.values() || []) { m.vis = false; m.aw = 0; } } };
/* Disfraz: pareces una caja de vida. Se cae si disparas, si te pegan o si pasas de una vuelta de rueda */
Poder.f = b => { b.dis = DIS_T; b.expT = -9; b.cloak = 0; Net.push('pw', b.id, 'f'); Poder.fx.f(b); if (b === G.me) UI.toast('Disfrazado de caja: quédate quieto y sorpréndelos'); };
Poder.destapa = b => { if (b.dis > 0) { b.dis = 0; if (b === G.me) UI.toast('Se te cayó el disfraz'); } };
/* Rebobinar: vuelves a donde estabas hace cuatro segundos, con la vida que tenías */
Poder.k = b => {
  const H = b.his; if (H.length < 7) return avisa(b, 'Todavía no hay a dónde volver'); const o = H[0], a = [b.x, b.y, b.z], v = Math.max(b.hp, Math.min(o[4], b.C.vida)), n = Math.round(v - b.hp); Net.push('pw', b.id, 'k', a[0], a[1], a[2], [r2(o[0]), r2(o[1]), r2(o[2])]); Poder.fx.k(b, ...a, [o[0], o[1], o[2]], H);
  b.x = o[0]; b.y = o[1] + .1; b.z = o[2]; b.h = b.ay = o[3]; b.hp = v; b.sh = Math.max(b.sh, o[5]); b.vx = Math.sin(b.h) * 9; b.vz = Math.cos(b.h) * 9; b.vy = 0; b.lean = b.pitch = b.flip = 0; b.oil = b.stun = b.barro = 0; b.pull = b.gan = null; b.chute = false; b.inv = Math.max(b.inv, .5); b.run = RUN_T; b.his = []; b.q0 = undefined; b.q1 = null; b.bush = -1;
  if (b === G.me) { Cam.yaw = b.h; Cam.snap = true; UI.barro(0); if (n > 0) UI.mio(n, 1); UI.toast('Volviste cuatro segundos atrás'); }
};
/* Torreta: la dejas en el suelo y dispara sola */
Poder.o = b => { const s = b.C.T.r + 1.9, x = r2(b.x + Math.cos(b.h) * s), z = r2(b.z - Math.sin(b.h) * s), y = r2(Math.max(groundAt(x, z, b.y + 1.5), WATER)), id = newId(); Net.push('pw', b.id, 'o', x, y, z, id); Poder.planta(id, b, x, y, z); if (b === G.me) UI.toast(`Torreta puesta: dispara sola ${TORR_T} segundos`); };
Poder.planta = (id, b, x, y, z) => { if (G.torr.has(id) || G.torr.size > 15) return; const T = { id, by: b.id, tm: b.tm, x, y, z, t: 0, ay: b.ay, cd: .7, nT: 0, q: null }; if (!window.NOREN) { const g = T.mesh = new THREE.Group(), c = T.cab = new THREE.Group(), m = new THREE.Mesh(TURRET.g, MBIKE); m.scale.setScalar(2.1); c.position.y = 1.35; c.rotation.order = 'YXZ'; c.add(m); g.add(new THREE.Mesh(Poder.pie(), MPBR), c); g.traverse(o => { if (o.isMesh) o.castShadow = !LITE; }); g.position.set(x, y, z); scene.add(g); } G.torr.set(id, T); Snd.mina(dCam(T)); if (!FX.far(x, y, z, 120)) { FX.sparks(x, y + .4, z, 10); for (let i = 0; i < 5; i++) FX.fb(2, x, y + .3, z, rnd(-3, 3), rnd(.4, 1.4), rnd(-3, 3), rnd(.5, .9), .4, 1.6, TIERRA, .5, { dr: 2 }); } };
Poder.pie = () => Poder.pieG ||= (() => { const b = new Build(); b.mt(.5, .7); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; b.rod([Math.cos(a) * .85, 0, Math.sin(a) * .85], [0, 1.15, 0], .07, 0x3c4146, .05, 6); b.cyl(.16, .07, 0xffc62b, Math.cos(a) * .85, .04, Math.sin(a) * .85, 0, 0, 0, 10); } b.cyl(.24, .3, 0x4a4038, 0, 1.12, 0, 0, 0, 0, 12); b.mt(.4, .2).rb(.44, .3, .34, 0xc8502a, 0, 1.0, 0); const g = b.geo(); g.shared = true; return g; })();
Poder.quitaT = (T, fx) => { if (T.mesh) scene.remove(T.mesh); G.torr.delete(T.id); if (fx) FX.boom(T.x, T.y + .6, T.z, .55); };
Poder.limpia = () => { for (const T of [...G.torr.values()]) Poder.quitaT(T); UI.barro(0); };

/* Llega el poder de otra persona */
Poder.llega = (q, k, x, y, z, e) => {
  if (k === 'o') { Poder.planta(str(e, 9), q, x, y, z); return; } if (!Poder.fx[k]) return; if (k === 'b') { const L = (isArr(e) ? e : []).slice(0, 16).map(s => bike(str(s, 7))).filter(Boolean); Poder.fx.b(q, x, 0, 0, L); for (const o of L) Poder.embarra(o, q.id); return; }
  if (k === 'k') { const o = isArr(e) ? e.slice(0, 3).map(v => fin(v)) : [x, y, z]; Poder.fx.k(q, x, y, z, o); return; } Poder.fx[k](q, x, y, z);
};

/* ---- cómo se ven ---- */
Poder.fx = {
  r: b => { Snd.posta(dCam(b)); if (FX.far(b.x, b.y, b.z, 150)) return; FX.ring(b.x, b.y + .2, b.z, 16, .8, 0x7df0b0, 1); FX.light(b.x, b.y + 2, b.z, 0x6fe0a0, 200, .5); Poder.verde(b, 26); for (let i = 0; i < 8; i++) FX.sparks(b.x + rnd(-1, 1), b.y + rnd(.4, 1.6), b.z + rnd(-1, 1), 3, 0xffd890, 6); },
  g: (b, x, y, z) => { b.gv = { x, y, z, t: 1.9 }; const d = dCam(b); if (!Snd.play('sierra_salida', d, { v: .8, r: .8 })) Snd.nz(900, 1, .2, .5 * vol(d), 'bandpass', 2600); if (!Snd.play('impacto_metal', dCam({ x, y, z }), { v: .7, r: .7 })) Snd.crack(dCam({ x, y, z })); FX.sparks(x, y, z, 14); for (let i = 0; i < 4; i++) FX.dust(x, y, z, 0xb98a66, 1.4); },
  b: (b, h, _y, _z, L) => {
    const d = dCam(b); Snd.blop(d); Snd.water(d); if (FX.far(b.x, b.y, b.z, 150)) return; const o = [b.x + Math.sin(h) * 1.6, b.y + 1.3, b.z + Math.cos(h) * 1.6];
    for (let i = 0; i < 26 * Math.max(.45, FX.amt); i++) { const a = h + rnd(-.42, .42), v = rnd(16, 40), c = i % 2 ? 0x5a4128 : 0x3e2c1b; FX.fb(2, ...o, Math.sin(a) * v, rnd(1.5, 5), Math.cos(a) * v, rnd(.5, .85), .35, rnd(.9, 1.7), c, .95, { g: 9, dr: .8 }); FX.part(...o, Math.sin(a) * v, rnd(3, 9), Math.cos(a) * v, rnd(.6, 1.1), rnd(.12, .3), .1, c, 1, 20, .3, 3, 0, 1); }
    for (const q of L) for (let i = 0; i < 9; i++) { FX.fb(2, q.x + rnd(-.8, .8), q.y + rnd(.4, 1.8), q.z + rnd(-.8, .8), rnd(-3, 3), rnd(1, 4), rnd(-3, 3), rnd(.5, .9), .5, 1.4, 0x4a3420, .95, { g: 8 }); FX.part(q.x, q.y + 1.2, q.z, rnd(-7, 7), rnd(3, 9), rnd(-7, 7), rnd(.6, 1), rnd(.12, .28), .1, 0x3e2c1b, 1, 20, .3, 3, 0, 1); } },
  f: b => { const d = dCam(b); if (!Snd.play('madera_rompe', d, { v: .5, r: 1.35 })) Snd.crack(d); if (!FX.far(b.x, b.y, b.z, 120)) for (let i = 0; i < 9; i++) FX.fb(2, b.x + rnd(-1.4, 1.4), b.y + rnd(.2, 1.5), b.z + rnd(-1.4, 1.4), rnd(-2, 2), rnd(.3, 1.3), rnd(-2, 2), rnd(.5, .9), .6, 2, 0xa98d6c, .6, { dr: 2 }); },
  k: (b, x, y, z, o, H) => { const d = Math.min(dCam({ x, y, z }), dCam({ x: o[0], y: o[1], z: o[2] })); if (!Snd.play('clon', d, { v: .9, r: .62 })) Snd.tone(1200, 200, .5, .2 * vol(d), 'triangle'); Snd.play('turbo_cohete', d, { v: .4, r: 1.7, L: .7 }); const P = H ? H.map(q => [q[0], q[1] + .9, q[2]]) : [o.map((v, i) => i === 1 ? v + .9 : v)]; P.push([x, y + .9, z]); for (let i = 1; i < P.length; i += H ? 2 : 1) FX.arco(P[Math.max(0, i - 2)], P[i], 0x7fe8e0, .55, .06, .5); for (const p of [[x, y, z], o]) { FX.ring(p[0], p[1] + .2, p[2], 5, .6, 0x7fe8e0, 1); FX.light(p[0], p[1] + 1.5, p[2], 0x7fe8e0, 170, .4); for (let i = 0; i < 7; i++) FX.fb(2, p[0] + rnd(-1, 1), p[1] + rnd(.3, 1.5), p[2] + rnd(-1, 1), rnd(-2, 2), rnd(.5, 2), rnd(-2, 2), rnd(.5, .9), .5, 1.9, i % 2 ? 0x4aa8a4 : 0x203a3c, .6); } },
};
Poder.verde = (b, n) => { for (let i = 0; i < n; i++) FX.part(b.x + rnd(-1.4, 1.4), b.y + rnd(.1, .8), b.z + rnd(-1.4, 1.4), rnd(-.6, .6), rnd(1.6, 4), rnd(-.6, .6), rnd(.6, 1.1), .15, .05, 0x7df0b0, 1, 0, 1, 0, 1, 3); };

/* ---- en cada paso ---- */
Poder.paso = dt => {
  const T0 = G.simT; if ((Poder.hT = (Poder.hT || 0) - dt) <= 0) { Poder.hT = .25; for (const b of G.bikes.values()) if (b.local && !b.cl && b.up && !b.chute && !b.frozen) { b.his.push([b.x, b.y, b.z, b.h, b.hp, b.sh]); if (b.his.length > 17) b.his.shift(); } }
  for (const b of G.bikes.values()) { if (!b.local || b.cl || !b.up) continue; if (b.barro > 0) b.barro -= dt; if (b.dis > 0 && ((b.dis -= dt) <= 0 || b.spd > 9 && b.dis < DIS_T - 1.5)) { b.dis = .01; Poder.destapa(b); }
    // Los de apoyo reparan de a poco a los suyos que tengan cerca, si nadie les está pegando
    if (hot() && teams() && b.hp < b.C.vida && T0 - (b.hitT ?? -9) > 2.5) { const m = mates(b).find(q => q.up && q.C.rol === 'apoyo' && hyp(q.x - b.x, q.z - b.z) < AURA_R && Math.abs(q.y - b.y) < 6); if (m) { b.hp = Math.min(b.C.vida, b.hp + 4.5 * dt); b.auT = T0; b.auBy = m.name; } } }
  for (const T of [...G.torr.values()]) {
    const S = bike(T.by); if (!S || (T.t += dt) > TORR_T) { Poder.quitaT(T, true); continue; } if ((T.nT -= dt) <= 0) { T.nT = .28; let m = TORR_R; T.q = null; for (const o of foes(S)) { const d = hyp(o.x - T.x, o.z - T.z); if (d < m && !o.down && !(o.inv > 0) && !Game.hidFrom(o, S) && Math.abs(o.y - T.y) < 14 && !smokeCuts(T.x, T.z, o.x, o.z) && losClear(T.x, T.y + 1.4, T.z, o.x, o.y + 1, o.z)) { m = d; T.q = o; } } T.d = m; }
    T.cd -= dt; const o = T.q; if (!o || o.hp <= 0 || o.hide) { T.ay += dt * 1.3; T.ap = 0; continue; } const w = wrapA(Math.atan2(o.x - T.x, o.z - T.z) - T.ay); T.ay += clamp(w, -5.5 * dt, 5.5 * dt); T.ap = Math.atan2(o.y + .9 - T.y - 1.35, T.d);
    if (Math.abs(w) < .16 && T.cd <= 0) { T.cd = .2; T.rec = 1; const c = Math.cos(T.ap), D = [Math.sin(T.ay) * c, Math.sin(T.ap), Math.cos(T.ay) * c], p = [T.x + D[0] * 1.5, T.y + 1.4 + D[1] * 1.5, T.z + D[2] * 1.5], da = Math.random() < lerp(.95, .5, T.d / TORR_R), e = da ? [o.x, o.y + .9, o.z] : [o.x + rnd(-1.6, 1.6), o.y + rnd(0, 2.2), o.z + rnd(-1.6, 1.6)]; Snd.gun(dCam(T), 'moto'); if (!FX.far(...p, 170)) { FX.bala(p, e, .045, 320, () => FX.golpe(...e, 0)); FX.fb(5, ...p, 0, 0, 0, .05, .5, .8, 0xffffff, 1); } if (da && S.local) Game.hit(o, 4, S.id, 'T'); } }
};
/* Caso por caso para los bots: cuándo les conviene */
Poder.quiere = (b, f) => {
  const k = b.pw.k, l = b.hp / b.C.vida, v = f?.vis, d = f ? f.d : 999, A = b.ai;
  if (k === 'r') return l < .55 || mates(b).some(q => q.up && q.hp < q.C.vida * .45 && hyp(q.x - b.x, q.z - b.z) < 14); if (k === 'k') return l < .42 && b.his.length > 9 && b.his[0][4] > b.hp + 32; if (k === 'g') return A.flee && f && d < 42; if (k === 'b') return v && d < 25 && Math.abs(wrapA(Math.atan2(f.m.x - b.x, f.m.z - b.z) - b.ay)) < .35 && Math.random() < .03;
  if (k === 'o') return v && d < 34 && b.gnd && Math.random() < .03; return k === 'f' && l < .5 && b.gnd && (!f || !v && d > 16 || d > 42) && Math.random() < .05;
};

/* ---- en cada cuadro ---- */
Poder.cajas = []; Poder.frame = dt => {
  Poder.cajas.length = 0; const v = viewer(); for (const b of G.bikes.values()) {
    const on = b.hp > 0 && !b.hide && !!(b.flags & F.dis); if (b.disV && !on && b.hp > 0 && !b.hide) { const d = dCam(b); Snd.crack(d); if (!FX.far(b.x, b.y, b.z, 110)) for (let i = 0; i < 16; i++) FX.part(b.x + rnd(-1, 1), b.y + rnd(.3, 1.7), b.z + rnd(-1, 1), rnd(-7, 7), rnd(3, 10), rnd(-7, 7), rnd(.7, 1.3), .24, .14, i % 2 ? 0x9a6d42 : 0x6d4a2c, 1, 22, .3, 3, 0, 1); } b.disV = on; if (on && (b.hid || b === v || v && mate(v, b))) Poder.cajas.push({ k: 'v', x: b.x, y: b.y, z: b.z, at: 0 });
    if (b.gv) { const g = b.gv; if ((g.t -= dt) <= 0 || b.hp <= 0 || hyp(g.x - b.x, g.y - b.y, g.z - b.z) < 4) b.gv = null; else if (!b.hid) { raya(b.x, b.y + 1.1, b.z, g.x, g.y, g.z, 0xb9b2a6, 1, .05, 1.4); if (Math.random() < dt * 20) FX.sparks(b.x, b.y + .3, b.z, 2, 0xffb060, 5); } }
    if (G.simT - (b.auT ?? -9) < .3 && Math.random() < dt * 9 && !FX.far(b.x, b.y, b.z, 80)) Poder.verde(b, 1); }
  for (const T of G.torr.values()) if (T.cab) { T.rec = damp(T.rec || 0, 0, 16, dt); T.cab.rotation.set(-(T.ap || 0), T.ay, 0, 'YXZ'); T.cab.position.set(-Math.sin(T.ay) * T.rec * .16, 1.35, -Math.cos(T.ay) * T.rec * .16); if (T.t > TORR_T - 2 && Math.random() < dt * 12) FX.smoke(T.x, T.y + 1.2, T.z, 1, 0x2a2422, .8); }
  const e = UI.barroE; if (e && UI.barroT > 0) { UI.barroT -= dt; e.style.opacity = clamp(UI.barroT / 1.3, 0, 1); e.style.transform = `translateY(${(BARRO_T - UI.barroT) * 1.6}%)`; if (UI.barroT <= 0) e.hidden = true; }
};

/* ---- pantalla ---- */
/* Manchas de barro en el vidrio: tapan bastante, pero dejan huecos y se van corriendo */
UI.barro = (t = BARRO_T) => {
  UI.barroT = t; if (!t) { if (UI.barroE) UI.barroE.hidden = true; return; } if (window.NOREN) return; let e = UI.barroE; if (!e) { e = UI.barroE = document.createElement('canvas'); e.id = 'barro'; e.width = 512; e.height = 288; $('hud').before(e); } e.hidden = false; const g = e.getContext('2d'); g.clearRect(0, 0, 512, 288);
  // Gota redonda e irregular, con chorreo y salpicado
  const gota = (x, y, r) => { const n = 9, P = Array.from({ length: n }, (_, i) => { const w = i / n * TAU, q = r * rnd(.72, 1.18); return [x + Math.cos(w) * q, y + Math.sin(w) * q * .92]; }); g.beginPath(); for (let i = 0; i <= n; i++) { const a = P[i % n], b = P[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? g.quadraticCurveTo(a[0], a[1], m[0], m[1]) : g.moveTo(m[0], m[1]); } g.closePath(); g.fill(); };
  const mancha = (x, y, r) => { const q = g.createRadialGradient(x - r * .2, y - r * .3, r * .1, x, y, r * 1.2); q.addColorStop(0, '#5d432a'); q.addColorStop(.6, '#46311d'); q.addColorStop(1, '#2f2114'); g.fillStyle = q; gota(x, y, r); g.lineCap = 'round'; for (let k = 0; k < 4; k++) { const dx = rnd(-.7, .7) * r; g.strokeStyle = '#332518'; g.lineWidth = Math.max(1.5, r * rnd(.04, .1)); g.beginPath(); g.moveTo(x + dx, y + r * .3); g.lineTo(x + dx, y + r * rnd(1, 1.5)); g.stroke(); } for (let k = 0; k < 7; k++) { const w = rnd(TAU), d = r * rnd(1.15, 1.9); gota(x + Math.cos(w) * d, y + Math.sin(w) * d, rnd(1.5, r * .13 + 2)); } };
  for (let i = 0; i < 24; i++) mancha(rnd(512), rnd(288), i < 8 ? rnd(40, 66) : rnd(7, 26));
};
/* Lo que te quita un golpe que no viene de un arma, o lo que te devuelven */
UI.mio = (n, cura) => { const b = G.me; if (!b || n < 1) return; if (!cura && performance.now() > (UI.vT || 0)) { UI.vT = performance.now() + 160; vib(clamp(12 + n * 1.6, 15, 90)); } const id = cura ? '+' : '-'; let p = UI.pops.find(q => q.id === id && q.t < .5); if (!p) { p = { id, d: 0, t: 0, e: el('div', 'pop ' + (cura ? 'cura' : 'mio')) }; document.body.append(p.e); UI.pops.push(p); } p.d += n; p.t = 0; p.x = b.x; p.y = b.y + 2.6; p.z = b.z; p.e.textContent = (cura ? '+' : '−') + Math.round(p.d); p.e.style.fontSize = 28 + Math.min(p.d, 60) * .35 + 'px'; };
