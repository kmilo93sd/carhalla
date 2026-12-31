/* Bots con límites de persona: ven con un cono y demoran en darse cuenta, recuerdan el último lugar donde te vieron y buscan
   ahí un rato, apuntan con error y a una velocidad máxima, y se reparten: a una misma persona la presionan uno o dos.
   No saben nada de lo que no han visto. Cada decisión compite por puntaje (Bot.plan); el manejo va aparte (Bot.drive). */
const Bot = { mul: 1, cola: 0, dif: [
  { n: 'Fácil', dm: .4, err: .06, react: .55, giro: 2.3, mem: 3, fov: 1.05, ver: 70, slots: 1, caza: 3.5, vel: .92, pausa: 1.5 },
  { n: 'Normal', dm: .62, err: .033, react: .34, giro: 3.2, mem: 4.5, fov: 1.2, ver: 85, slots: 2, caza: 5, vel: .955, pausa: 1 },
  { n: 'Difícil', dm: .88, err: .021, react: .25, giro: 4.6, mem: 7, fov: 1.45, ver: 105, slots: 3, caza: 9, vel: 1, pausa: .7 }] };
Bot.D = () => Bot.dif[G.dif] || Bot.dif[1];

/* ================= por dónde se puede andar ================= */
/* Grilla gruesa del mapa con lo que cuesta pasar por cada cuadro. Sirve para las rutas largas; lo de cerca lo ve cada bot */
const Nav = { S: 8, n: 0, c: null, g: null, f: null, st: 0 };
Nav.init = () => {
  const S = Nav.S, n = Nav.n = Math.ceil(HALF * 2 / S) + 6, c = Nav.c = new Uint8Array(n * n), o0 = Nav.o0 = -n * S / 2; Nav.g = new Float32Array(n * n); Nav.k = new Int32Array(n * n); Nav.p = new Int32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const X = o0 + (i + .5) * S, Z = o0 + (j + .5) * S, h0 = terrainH(X, Z); let bad = 0, wet = 0, dry = false, lo = 1e9, hi = -1e9;
    for (const a of [-2.7, 0, 2.7]) for (const e of [-2.7, 0, 2.7]) { const x = X + a, z = Z + e, h = terrainH(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); let hit = false; for (const o of near(x, z)) if (Math.abs(x - o.x) < o.hw + 1.1 && Math.abs(z - o.z) < o.hd + 1.1) { if (o.y1 > WATER && o.y1 < h + 9 && o.dst !== undefined && DEST[o.dst].t === 'puente' || o.y1 < 1.2 && o.y0 > -1) dry = true; else if (o.dir === undefined && o.y1 > h + .9 && o.y0 < h + 1.6 && !(o.dst !== undefined && LIGHT[DEST[o.dst].t])) hit = true; } if (hit) bad++; if (h < WATER - .8) wet++; }
    const k = j * n + i; c[k] = dry ? 2 : h0 < -7 || sdIsla(X, Z) > 30 ? 0 : bad > 4 || hi - lo > 6 ? 0 : 3 + bad * 3 + (wet > 3 ? 11 : wet ? 4 : 0) + (hi - lo > 3 ? 5 : 0) - (roadD(X, Z) < 0 ? 1 : 0);
  }
};
Nav.cell = (x, z) => { const n = Nav.n, i = clamp(Math.floor((x - Nav.o0) / Nav.S), 1, n - 2), j = clamp(Math.floor((z - Nav.o0) / Nav.S), 1, n - 2), k = j * n + i; if (Nav.c[k]) return k; for (let r = 1; r < 5; r++) for (let a = -r; a <= r; a++) for (const q of [[i + a, j - r], [i + a, j + r], [i - r, j + a], [i + r, j + a]]) { const u = clamp(q[1], 1, n - 2) * n + clamp(q[0], 1, n - 2); if (Nav.c[u]) return u; } return k; };
/* Ruta con A*, un poco apurada: no busca la perfecta, busca una buena */
Nav.path = (ax, az, bx, bz) => {
  if (!Nav.c) Nav.init(); const n = Nav.n, C = Nav.c, s = Nav.cell(ax, az), e = Nav.cell(bx, bz), id = ++Nav.st, ei = e % n, ej = (e / n) | 0, H = [], F = [], W = 2.5; let N = 0;
  const h = k => { const a = Math.abs(k % n - ei), b = Math.abs(((k / n) | 0) - ej); return (a + b - .586 * Math.min(a, b)) * W; };
  const push = (k, f) => { let i = N++; while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; H[i] = H[p]; F[i] = F[p]; i = p; } H[i] = k; F[i] = f; };
  const pop = () => { const r = H[0], k = H[--N], f = F[N]; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= N) break; if (c + 1 < N && F[c + 1] < F[c]) c++; if (F[c] >= f) break; H[i] = H[c]; F[i] = F[c]; i = c; } H[i] = k; F[i] = f; return r; };
  Nav.g[s] = 0; Nav.k[s] = id; Nav.p[s] = -1; push(s, h(s)); let it = 0, best = s, bh = h(s);
  while (N && it++ < 5200) { const k = pop(); if (k === e) { best = e; break; } const i = k % n, j = (k / n) | 0, g0 = Nav.g[k]; if (i < 1 || j < 1 || i > n - 2 || j > n - 2) continue; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const q = k + b * n + a, c = C[q]; if (!c || a && b && (!C[k + a] || !C[k + b * n])) continue; const g = g0 + (c + C[k]) * .5 * (a && b ? 1.414 : 1); if (Nav.k[q] === id && Nav.g[q] <= g) continue; Nav.k[q] = id; Nav.g[q] = g; Nav.p[q] = k; const y = h(q); if (y < bh) { bh = y; best = q; } push(q, g + y); } }
  const P = []; for (let k = best; k >= 0 && P.length < 400; k = Nav.p[k]) P.push([Nav.o0 + (k % n + .5) * Nav.S, Nav.o0 + (((k / n) | 0) + .5) * Nav.S]); P.reverse(); if (best === e) P[P.length - 1] = [bx, bz]; return P;
};
/* 0 libre, 1 muro o subida imposible, 2 agua honda, 3 caída o agua baja */
const blockedAt = (b, x, z) => { if (Math.abs(x) > SEA - 22 || Math.abs(z) > SEA - 22) return 1; const t = terrainH(x, z), R = b.C.T.r + .15; if (t > b.y + 3.8) return 1; let dry = false; for (const o of near(x, z)) if (Math.abs(x - o.x) <= o.hw + R && Math.abs(z - o.z) <= o.hd + R) { const y = topAt(o, x, z); if (y > b.y + .9 && o.y0 < b.y + 1.5 && o.dir === undefined && !(o.dst !== undefined && LIGHT[DEST[o.dst].t] && DEST[o.dst].t !== 'barril' && b.spd > 14)) return 1; if (y > WATER && y <= b.y + .9) dry = true; } return t < WATER - 1 && !dry && b.y < 8 ? 2 : 0; };
const wayClear = (b, x, z) => { const d = hyp(x - b.x, z - b.z), n = Math.ceil(d / 5); let wet = 0; for (let i = 1; i <= n; i++) { const q = blockedAt(b, lerp(b.x, x, i / n), lerp(b.z, z, i / n)); if (q === 1) return false; if (q === 2 && ++wet > 1 && b.C.id !== 'congrio' && b.hyd <= 0) return false; } return true; };

/* ================= ver, oír y recordar ================= */
Bot.isBan = (A, id) => (A.ban?.[id] || 0) > G.simT;
Bot.dejar = (b, id, t = 11) => { const A = b.ai; (A.ban ||= {})[id] = G.simT + t; A.mem.delete(id); if (A.foe === id) { A.foe = A.press = undefined; A.f = null; } A.fase = A.bus = null; A.ch = 0; A.roam = null; A.lejos = G.simT + 5; };
Bot.sense = (b, dt) => {
  const A = b.ai, M = A.mem, D = Bot.D(), T = G.simT, look = A.f?.vis ? b.ay : b.h, L = []; A.nv = 0;
  for (const o of foes(b)) { const d = hyp(o.x - b.x, o.z - b.z); if (d < 125) L.push([d, o]); } L.sort((a, c) => a[0] - c[0]);
  for (let i = 0; i < L.length && i < 8; i++) {
    if (b.barro > 0 && L[i][0] > 11) { const m = M.get(L[i][1].id); if (m) m.vis = false; continue; } // con barro en el vidrio no ve
    const [d, o] = L[i], ban = Bot.isBan(A, o.id); let m = M.get(o.id); if (ban && d > 24 && !(b.lastBy === o.id && T - b.lastByT < .5)) continue;
    const off = Math.abs(wrapA(Math.atan2(o.x - b.x, o.z - b.z) - look)), mk = marked(o, b), eye = d < 11 || off < D.fov || m?.vis && off < (d < 48 ? 2.75 : 1.9), vis = (mk && d < 110) || d < D.ver * (m?.vis ? 1.12 : 1) && eye && Game.sees(b, o);
    if (vis) {
      if (!m) M.set(o.id, m = { x: o.x, z: o.z, vx: 0, vz: 0, t: T - 9, aw: 0, vis: false, s: null }); m.aw = Math.min(1.4, m.aw + dt / D.react * (d < 25 ? 1.7 : d < 50 ? 1 : .55) * (off > .8 ? .6 : 1) * (ban ? .3 : 1));
      if (m.aw >= 1) { if (ban) delete A.ban[o.id]; if (m.s && m.vis) { m.x = m.s[0]; m.z = m.s[1]; m.vx = m.s[2]; m.vz = m.s[3]; } else { m.x = o.x; m.z = o.z; m.vx = o.vx * .6; m.vz = o.vz * .6; m.t0 = T; } m.s = [o.x, o.z, o.vx, o.vz]; m.t = T; m.vis = true; if (d < 60) A.nv++; }
    } else if (m) { m.aw = Math.max(0, m.aw - dt * 1.7); if (m.vis && m.aw < .35) { m.vis = false; if (m.s) { m.x = m.s[0]; m.z = m.s[1]; m.vx = m.s[2]; m.vz = m.s[3]; } } }
    if (!m?.vis && o.flags & F.gun && d < 80 && Math.random() < .2) A.ruido = { x: o.x + rnd(-16, 16), z: o.z + rnd(-16, 16), t: T, id: o.id };
  }
  // Me pegaron desde donde no miro: me doy vuelta hacia allá, sin saber el lugar exacto
  if (b.lastBy && b.lastBy !== b.id && T - b.lastByT < .4 && 'gmsep'.includes(b.lastK)) { const o = bike(b.lastBy); if (o && o.hp > 0 && !mate(b, o)) { if (A.ban) delete A.ban[o.id]; const m = M.get(o.id); if (!m || !m.vis && T - m.t > 1) M.set(o.id, { x: o.x + rnd(-9, 9), z: o.z + rnd(-9, 9), vx: 0, vz: 0, t: T, aw: .55, vis: false, s: null }); } }
  // Los del equipo se avisan, con demora y más o menos
  if (!b.cl) for (const q of mates(b)) { if (!q.bot || q.cl || hyp(q.x - b.x, q.z - b.z) > 75) continue; for (const [id, m] of q.ai.mem) if (m.vis && T - (m.t0 || T) > .8 && !M.has(id) && !Bot.isBan(A, id)) M.set(id, { x: m.x + rnd(-5, 5), z: m.z + rnd(-5, 5), vx: 0, vz: 0, t: T - .5, aw: .3, vis: false, s: null }); }
  for (const [id, m] of M) { const o = bike(id); if (!o || o.hp <= 0 || o.hide || T - m.t > D.mem + 5) M.delete(id); }
};
/* Cuántos bots ya están encima de alguien. Los demás buscan otra cosa que hacer */
Bot.encima = (id, b) => { let n = 0; for (const q of G.bikes.values()) if (q !== b && q.bot && q.hp > 0 && !q.down && q.ai.press === id) n++; return n; };

/* ================= qué hacer ================= */
const HEAL = 'v', GUARD = 'c', TRAJE = { tanque: 'embiste', dano: 'gira', explora: 'pasa', apoyo: 'cubre' };
Bot.style = b => b.cl ? 'gira' : b.C.id === 'cata' ? 'embiste' : TRAJE[b.C.rol];
/* Un punto a tanta distancia que no se vea desde el rival, o el que quede más a mano */
Bot.cover = (b, m, h, spread, d0, d1, need) => { let best = null, bs = 1e9; for (let i = 0; i < 11; i++) { const a = h + (i - 5) / 5 * spread, d = rnd(d0, d1), x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d, y = terrainH(x, z); if (y < WATER - .6 && b.hyd <= 0 && b.C.id !== 'congrio' || Math.abs(x) > HALF - 30 || Math.abs(z) > HALF - 30 || blockedAt(b, x, z) === 1) continue; const hid = bushAt(x, z, b.C.T.mata) >= 0 || m && !losClear(m.x, terrainH(m.x, m.z) + 1.6, m.z, x, y + 1.2, z), s = Math.abs(a - h) * 14 + (hid ? 0 : need) + (wayClear(b, x, z) ? 0 : 22) + (m ? -Math.min(hyp(x - m.x, z - m.z), 70) * .35 : 0) + (G.zone && hyp(x - G.zone.x, z - G.zone.z) > G.zone.r - 6 ? 200 : 0); if (s < bs) { bs = s; best = [x, z]; } } return best; };
Bot.plan = b => {
  const A = b.ai, Z = hot() ? G.zone : null, M = A.mem, D = Bot.D(), T = G.simT, H = b.C.vida, life = b.hp / H, dtp = Math.min(T - (A.planT ?? T), .6); A.planT = T; A.rv = 0; A.dist = 0; A.still = false; A.vm = 1;
  // A quién mirar: el que veo, el más a mano, el más herido, el que me está pegando; con cupo libre
  let foe = null, fs = -1e9; for (const [id, m] of M) { const o = bike(id), d = hyp(m.x - b.x, m.z - b.z), full = !b.cl && Bot.encima(id, b) >= (o.down ? 1 : D.slots), s = (m.vis ? 60 : 24) - d * .55 + (id === A.foe ? 16 : 0) + (1 - o.hp / o.C.vida) * 14 + (b.lastBy === id && T - b.lastByT < 3 ? 14 : 0) - (o.down ? 45 : 0) - (T - m.t) * 6 - (full ? 70 : 0) - (o.cl ? 0 : 0); if (s > fs) { fs = s; foe = { o, m, d, vis: m.vis, full }; } } if (fs < -34) foe = null;
  if (foe?.o.id !== A.foe) { A.ch = 0; A.hitT = T; A.fase = A.bus = null; } A.foe = foe?.o.id; A.f = foe;
  // Cansarse: si va detrás de alguien que se aleja y no le da, lo suelta de verdad
  if (foe && !foe.o.down) { const run = Math.abs(wrapA(Math.atan2(foe.m.vx, foe.m.vz) - Math.atan2(foe.m.x - b.x, foe.m.z - b.z))) < 1.25 && hyp(foe.m.vx, foe.m.vz) > 11 && foe.d > 12 && foe.d > (A.dA || 0) - .6; A.dA = foe.d; A.ch = run ? (A.ch || 0) + dtp * (foe.d > 40 ? 1.7 : 1) : Math.max(0, (A.ch || 0) - dtp * .5); if (run) A.vm = D.vel; if (!b.cl && A.ch > D.caza && T - (A.hitT || 0) > 1.6) { Bot.dejar(b, foe.o.id, D.pausa * 10); foe = null; } }
  const ms = b.cl ? [] : mates(b), low = life < .33 && b.sh < 14, out = Z && hyp(b.x - Z.nx, b.z - Z.nz) > Math.max(Z.nr * .86, 3), far = Z ? hyp(b.x - Z.nx, b.z - Z.nz) - Z.nr : 0, inz = Z ? Z.r - hyp(b.x - Z.x, b.z - Z.z) : 1e9, urgent = Z && (inz < 16 || out && (Z.mov || far / 24 > Z.left - 7)), close = foe?.vis && foe.d < 28 && !foe.o.down, O = [], opt = (s, k, f) => O.push([s + (A.modo === k ? 7 : 0), k, f]);
  if (b.dis > 0 && !(foe?.vis && foe.d < 14)) { A.goal = [b.x, b.z]; A.still = true; A.modo = 'disfraz'; return; }
  if (b.cl && A.cT > 0) { A.goal = [b.x + Math.sin(A.cH) * 45, b.z + Math.cos(A.cH) * 45]; A.modo = 'clon'; return; }
  const zp = () => { const a = Math.atan2(b.x - Z.nx, b.z - Z.nz), r = Z.nr * .62; return Z.nr > 20 ? [Z.nx + Math.sin(a) * r, Z.nz + Math.cos(a) * r] : [Z.nx, Z.nz]; };
  if (Z && (urgent || out)) opt(inz < 5 ? 130 : urgent ? close ? 74 : 92 : 26, 'zona', zp);
  const hurt = ms.filter(q => q.down).sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z))[0]; if (hurt) { const d = hyp(hurt.x - b.x, hurt.z - b.z), otro = ms.some(q => q.bot && q !== hurt && q.up && q.ai.modo === 'levantar' && hyp(q.x - hurt.x, q.z - hurt.z) < d); if (d < 190 && !otro) opt(86 - d * .16 - (close ? 26 : 0) + (b.C.rol === 'apoyo' ? 12 : 0) - (low ? 20 : 0), 'levantar', () => { if (d < 4.6) A.rv = 1; A.dist = 3; return [hurt.x, hurt.z]; }); }
  if (foe && !foe.o.down && low && foe.d < 85 && !(foe.o.hp < b.hp * .8 && foe.d < 25)) opt(84, 'huir', () => { A.flee = true; if (!A.hideP || T > A.hideT || hyp(A.hideP[0] - b.x, A.hideP[1] - b.z) < 9) { const a = Math.atan2(b.x - foe.m.x, b.z - foe.m.z); let k0 = null, kd = 90; for (const k of PICKS) if (k.k === HEAL && k.at <= T && k.y < b.y + 3) { const d = hyp(k.x - b.x, k.z - b.z); if (d < kd && Math.abs(wrapA(Math.atan2(k.x - b.x, k.z - b.z) - a)) < 1.4) { kd = d; k0 = k; } } A.hideP = k0 ? [k0.x, k0.z] : Bot.cover(b, foe.m, a, 1.5, 32, 68, 34) || [b.x + Math.sin(a) * 45, b.z + Math.cos(a) * 45]; A.hideT = T + 3.5; } A.dashH = Math.atan2(A.hideP[0] - b.x, A.hideP[1] - b.z); if (b.bush >= 0 && !foe.vis && foe.d > 9) A.still = true; return A.hideP; });
  if (foe && !foe.full && !(low && foe.d < 85 && !foe.o.down)) { if (foe.vis) opt((foe.o.down ? 34 : 56) + 18 * (1 - foe.d / 90) + (life - foe.o.hp / foe.o.C.vida) * 14, 'pelear', () => Bot.pelea(b, foe)); else if (T - foe.m.t < D.mem + 3) opt(46 - (T - foe.m.t) * 2, 'buscar', () => Bot.busca(b, foe)); }
  else if (foe?.full && foe.vis && !foe.o.down && life > .5) opt(27, 'esperar', () => { const a = Math.atan2(b.x - foe.m.x, b.z - foe.m.z) + (A.seed % 2 > 1 ? .8 : -.8), r = 52; return [foe.m.x + Math.sin(a) * r, foe.m.z + Math.cos(a) * r]; }); // ya lo presionan otros: se queda a la vuelta, sin meterse
  if (!b.cl) {
    const want = (life < .6 ? 'v' : '') + (b.sh < 20 ? 'c' : '') + (b.sup ? '' : (!b.wpn ? 'msie' : '') + (!b.pw ? 'juahl' + Poder.nuevos : '')); if (want && !close) { let best = null, bs = 1e9; for (const k of PICKS) { if (k.at > T || !want.includes(k.k) || k === A.skip || k.y > b.y + 6 || Z && hyp(k.x - Z.x, k.z - Z.z) > Z.r - 8) continue; const d = hyp(k.x - b.x, k.z - b.z); if (d > 210) continue; const s = d * ('msie'.includes(k.k) ? .75 : 1) * (k.k === 'v' && life < .6 ? .45 : 1) * (k === A.loot ? .7 : 1); if (s < bs) { bs = s; best = k; } } if (best) opt((best.k === 'v' && life < .6 ? 62 : 'msie'.includes(best.k) ? 46 : 38) - bs * .13 - (foe ? foe.vis ? 16 : 8 : 0), 'botin', () => { A.loot = best; return [best.x, best.z]; }); }
    const h = ms.find(q => !q.bot && q.up) || ms.find(q => q.up && q.id < b.id); const ap = b.C.rol === 'apoyo'; if (h) { const d = hyp(h.x - b.x, h.z - b.z); if (d > (ap ? 13 : 24)) opt(d > 60 ? 46 : 29, 'seguir', () => { A.dist = 6; return [h.x + h.vx * .7 + Math.sin(A.seed) * 11, h.z + h.vz * .7 + Math.cos(A.seed) * 11]; }); }
    // Los de apoyo van donde el que está mal, primero las personas
    if (ap) { const w = q => hyp(q.x - b.x, q.z - b.z) - (q.bot ? 0 : 60), q = ms.filter(q => q.up && q.hp < q.C.vida * .72 && hyp(q.x - b.x, q.z - b.z) < 130).sort((a, c) => w(a) - w(c))[0]; if (q) { const d = hyp(q.x - b.x, q.z - b.z); opt((q.bot ? 48 : 66) - d * .13 - (close ? 14 : 0) - (low ? 26 : 0), 'curar', () => { A.dist = 5; return [q.x + q.vx * .6, q.z + q.vz * .6]; }); } }
    if (A.ruido && T - A.ruido.t < 5 && !foe && life > .5 && !Bot.isBan(A, A.ruido.id) && !(A.lejos > T) && Bot.encima(A.ruido.id, b) < D.slots) opt(25, 'ruido', () => [A.ruido.x, A.ruido.z]);
    if (b.bush >= 0 && life < .55 && !close && T < (A.restT ||= T + 6)) opt(34, 'descansar', () => { A.still = true; return [b.x, b.z]; }); else if (b.bush < 0) A.restT = 0;
  }
  opt(12, 'vagar', () => { if (!A.roam || T > A.roamT || hyp(A.roam[0] - b.x, A.roam[1] - b.z) < 14 || Z && hyp(A.roam[0] - Z.nx, A.roam[1] - Z.nz) > Math.max(Z.nr, 6)) { let best = null, bs = 1e9; for (let i = 0; i < 6; i++) { const l = LAND[Math.floor(Math.random() * LAND.length)], r = (l.r || l.hx) * .7, a = rnd(TAU), q = Math.sqrt(Math.random()) * r; let x = l.x + Math.cos(a) * q, z = l.z + Math.sin(a) * q; if (Z) { const d = hyp(x - Z.nx, z - Z.nz), m = Math.max(Z.nr * .8, 4); if (d > m) { x = Z.nx + (x - Z.nx) / d * m; z = Z.nz + (z - Z.nz) / d * m; } } const d = hyp(x - b.x, z - b.z), s = d + (d < 60 ? 160 : 0) + rnd(120); if (s < bs) { bs = s; best = [x, z]; } } const p = landNear(best[0], best[1]); A.roam = [p[0], p[2]]; A.roamT = T + 40; } return A.roam; });
  O.sort((a, c) => c[0] - a[0]); A.flee = false; const [, k, f] = O[0]; if (A.modo !== k) { A.modo = k; if (k !== 'pelear') A.fase = null; } A.press = foe && (k === 'pelear' || k === 'buscar') ? foe.o.id : undefined; A.goal = f() || [b.x + Math.sin(b.h) * 20, b.z + Math.cos(b.h) * 20]; if (!A.flee) A.hideP = null;
};
/* Buscar: primero donde lo vio por última vez, después dos lugares hacia donde iba. Si no aparece, lo suelta */
Bot.busca = (b, foe) => {
  const A = b.ai, m = foe.m, D = Bot.D(), T = G.simT; let S = A.bus; if (!S || S.id !== foe.o.id || S.mt !== m.t) { const v = hyp(m.vx, m.vz), h = v > 5 ? Math.atan2(m.vx, m.vz) : rnd(TAU), p = [m.x + m.vx * .7, m.z + m.vz * .7], P = [p]; for (const a of Math.random() < .5 ? [.7, -.9] : [-.7, .9]) { const r = rnd(20, 34); P.push([p[0] + Math.sin(h + a) * r, p[1] + Math.cos(h + a) * r]); } S = A.bus = { id: foe.o.id, mt: m.t, P, i: 0, t: T }; }
  if (hyp(S.P[S.i][0] - b.x, S.P[S.i][1] - b.z) < 9) S.i++; if (S.i >= S.P.length || T - S.t > D.mem) { Bot.dejar(b, foe.o.id, D.pausa * 8); return null; } A.vm = D.vel; return S.P[S.i];
};
/* Pelear por fases: acercarse, la maniobra propia de cada piloto y salir a respirar antes de volver */
Bot.pelea = (b, foe) => {
  const A = b.ai, { m, d } = foe, T = G.simT, D = Bot.D(), est = Bot.style(b); let P = A.fase; const ux = (m.x - b.x) / (d || 1), uz = (m.z - b.z) / (d || 1);
  if (!P || T > P.t || P.k === 'embiste' && (d < 3.6 || P.d0 - d < -6) || P.k === 'pasa' && hyp(P.p[0] - b.x, P.p[1] - b.z) < 9 || P.k === 'sale' && P.p && hyp(P.p[0] - b.x, P.p[1] - b.z) < 9) {
    const s = P ? (Math.random() < .3 ? -P.s : P.s) : Math.random() < .5 ? 1 : -1, prev = P?.k;
    if (foe.o.down) P = { k: 'embiste', t: T + 2 }; else if (prev && prev !== 'sale' && prev !== 'acerca') { const hurt = b.hp < b.C.vida * .6 || b.hot || est === 'cubre'; P = { k: 'sale', t: T + rnd(1.3, 2.6) * D.pausa, p: Bot.cover(b, m, b.h, 1.2, 26, 48, hurt ? 26 : 6) }; }
    else if (d > 40) P = { k: 'acerca', t: T + 1.6 }; else if (est === 'embiste') P = Math.random() < .72 ? { k: 'embiste', t: T + 2.6, d0: d } : { k: 'gira', t: T + rnd(2, 3.5), r: rnd(14, 19) }; else if (est === 'pasa') P = { k: 'pasa', t: T + 3, p: [m.x + ux * 30 + uz * 9 * s + m.vx * .5, m.z + uz * 30 - ux * 9 * s + m.vz * .5] }; else P = { k: 'gira', t: T + rnd(2.6, 5), r: est === 'cubre' ? rnd(25, 33) : rnd(15, 22) }; P.s = s; A.fase = P;
  }
  if (P.k === 'embiste') { const l = clamp(d / 45, 0, .6); return [m.x + m.vx * l, m.z + m.vz * l]; } if (P.k === 'pasa' || P.k === 'sale' && P.p) return P.p; if (P.k === 'gira') { const a = Math.atan2(-ux, -uz) + P.s * .8; return [m.x + Math.sin(a) * P.r, m.z + Math.cos(a) * P.r]; }
  const k = (est === 'pasa' ? 24 : 12) * P.s; return [m.x + uz * k, m.z - ux * k];
};

/* ================= manejar ================= */
Bot.drive = b => {
  const A = b.ai, g = A.goal, gd = hyp(g[0] - b.x, g[1] - b.z), T = G.simT; let tx = g[0], tz = g[1];
  // Lejos: una ruta. Cerca y con el paso libre: derecho
  if (gd > 38 && !(gd < 70 && wayClear(b, tx, tz))) {
    const P = A.path; if (!P || hyp(P.g[0] - g[0], P.g[1] - g[1]) > 26 || T - P.t > 9 || A.perdido) { if (Bot.cola <= 0) { Bot.cola = 3; A.perdido = false; A.path = { p: Nav.path(b.x, b.z, g[0], g[1]), g: [g[0], g[1]], t: T, i: 0 }; } }
    if (A.path) { const p = A.path.p; let i = A.path.i; while (i < p.length - 1 && hyp(p[i][0] - b.x, p[i][1] - b.z) < 11) i++; A.path.i = i; let j = Math.min(i + 6, p.length - 1); while (j > i && !wayClear(b, p[j][0], p[j][1])) j -= 2; j = Math.max(i, j); if (p[j]) { tx = p[j][0]; tz = p[j][1]; } }
  } else A.path = null;
  // Rumbo libre más parecido al deseado, mirando más lejos mientras más rápido
  const wh = Math.atan2(tx - b.x, tz - b.z), dl = hyp(tx - b.x, tz - b.z), swim = b.C.id === 'congrio' || b.hyd > 0, k = b.C.T.o, look = [3.6 + k, 7.5 + k, 13, 19, 27 + b.spd * .25]; let best = wh, bs = 1e9, bp = 0; const cur = A.h ?? b.h;
  for (const o of [0, .22, -.22, .5, -.5, .9, -.9, 1.45, -1.45, 2.2, -2.2]) { const h = b.h + o; let pen = 0; for (const d of look) { const q = blockedAt(b, b.x + Math.sin(h) * d, b.z + Math.cos(h) * d); if (q === 1) { pen += 4.6 * (1.25 - d / 34); break; } if (q === 2 && !swim) pen += A.flee ? .4 : .28; } const s = Math.abs(wrapA(wh - h)) + pen + Math.abs(o) * .1 + Math.abs(wrapA(cur - h)) * .16; if (s < bs) { bs = s; best = h; bp = pen; } }
  if (Math.abs(wrapA(wh - b.h)) < .45) { let ok = true; for (const d of look) if (d < dl + 2 && blockedAt(b, b.x + Math.sin(wh) * d, b.z + Math.cos(wh) * d) === 1) { ok = false; break; } if (ok) { best = wh; bp = 0; } } A.h = best; A.pen = bp;
  A.j = 0; if (b.gnd && A.f?.vis && A.f.d < 9 && A.f.d > 5 && b.spd > 16 && Math.random() < .1) A.j = 1; for (const p of G.proj.values()) if (p.tgt === b.id && hyp(p.x - b.x, p.z - b.z) < 9 && Math.random() < .35) A.j = 1;
};
Bot.think = (b, dt) => {
  const I = b.inp, A = b.ai, D = Bot.D(), T = G.simT; I.jump = I.wp = I.sp = I.kick = I.pow = I.rev = 0; I.fat = .012; I.pad = 0; if (b.frozen) return; A.t -= dt; A.sw = (A.sw || 0) - dt; A.pwT = (A.pwT || 0) - dt; if (A.cT > 0) A.cT -= dt;
  if (b.chute) { const h0 = mates(b).find(q => !q.bot), l = h0 ? [h0.x + Math.sin(A.seed) * 14, h0.z + Math.cos(A.seed) * 14] : A.land || (A.land = (() => { const c = LAND.map(l => ({ l, d: hyp(l.x - b.x, l.z - b.z) + rnd(190) })).sort((a, c) => a.d - c.d)[0].l; return [c.x + rnd(-60, 60), c.z + rnd(-60, 60)]; })()), dh = wrapA(Math.atan2(l[0] - b.x, l[1] - b.z) - b.h), d = hyp(l[0] - b.x, l[1] - b.z); I.st = clamp(dh * 2, -1, 1); I.thr = d > 60 ? 1 : d > 25 ? 0 : -1; I.gun = I.turbo = 0; I.ay = b.h; I.ap = 0; return; }
  if (A.t <= 0) { const q = Math.min(T - (A.sT ?? T - .15), .4); A.sT = T; A.t = rnd(.11, .2); Bot.sense(b, q); if (!A.goal || T > (A.nT || 0) || A.f && !A.f.vis !== !A.mem.get(A.foe)?.vis) { A.nT = T + rnd(.2, .34); Bot.plan(b); } else if (A.f) { A.f.d = hyp(A.f.m.x - b.x, A.f.m.z - b.z); } Bot.drive(b); }
  const dh = wrapA((A.h ?? b.h) - b.h), f = A.f, foe = f && f.o.hp > 0 && !f.o.hide ? f.o : null, gd = A.goal ? hyp(A.goal[0] - b.x, A.goal[1] - b.z) : 99, ad = Math.abs(dh);
  // Manos de persona: el volante no salta de un lado a otro y se frena antes de una curva cerrada
  A.st = damp(A.st || 0, clamp(dh * 2.1, -1, 1), 9, dt); I.st = Math.abs(A.st) < .04 ? 0 : A.st; I.thr = ad > 1.6 && b.spd > 13 ? -1 : ad > .85 && b.spd > 19 ? .1 : A.pen > 3 && b.spd > 16 ? -.4 : 1; if (!b.gnd) I.thr = 1;
  if (A.dist && gd < A.dist + b.spd * .35) I.thr = b.spd > 4 ? -1 : 0; I.rev = A.rv; if (b.down) { const h = mates(b).filter(q => q.up).sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z))[0]; if (h) { I.st = clamp(wrapA(Math.atan2(h.x - b.x, h.z - b.z) - b.h) * 2, -1, 1); I.thr = hyp(h.x - b.x, h.z - b.z) > 4 ? 1 : 0; } I.gun = I.turbo = 0; return; }
  if (b.spd < 2.5 && b.stun <= 0 && I.thr > 0) A.stuck += dt; else A.stuck = Math.max(0, A.stuck - dt * 2); if (A.stuck > .7) { A.rev = rnd(.7, 1.2); A.stuck = 0; A.rs = Math.random() < .3 ? (dh > 0 ? 1 : -1) : (dh > 0 ? -1 : 1); A.fails = (A.fails || 0) + 1; A.perdido = true; if (A.fails > 2) { A.skip = A.loot; A.roam = null; A.fails = 0; A.nT = 0; if (A.foe) Bot.dejar(b, A.foe, 5); } } if (A.rev > 0) { A.rev -= dt; I.thr = -1; I.st = A.rs; } else if (b.spd > 12) A.fails = 0;
  if (A.still) { I.thr = b.spd > 2 ? -1 : 0; I.st = 0; A.stuck = 0; } if (A.j) { I.jump = 1; A.j = 0; }
  if (b.gnd && b.spd > 12 && Math.random() < .3) { const X = b.x + b.vx * .28, Z = b.z + b.vz * .28; for (const o of near(X, Z)) if (o.dir === undefined && Math.abs(X - o.x) < o.hw + .6 && Math.abs(Z - o.z) < o.hd + .6 && o.y1 > b.y + .7 && o.y1 < b.y + 1.9) { I.jump = 1; break; } }
  // Turbo: en recta y con motivo. Persiguiendo, de a pulsos, para que un quiebre o un turbo tuyo abra distancia
  const caza = f && A.modo === 'pelear' && A.ch > .5, tb = ad < .25 && b.turbo > (A.flee ? 4 : 38) && (b.fog || A.flee || A.modo === 'zona' && gd > 60 || A.modo === 'seguir' && gd > 70 || A.fase?.k === 'embiste' && f?.d > 12 || A.fase?.k === 'sale' || A.modo === 'pelear' && f?.d > 34); if (tb && !I.turbo && T > (A.tbT || 0)) { A.tbT = T + (caza ? 5 : 2.4); A.tbE = T + rnd(.7, 1.5) * (A.flee || b.fog ? 2 : 1); } I.turbo = A.cT > 0 && ad < .4 || ad < .4 && T < (A.tbE || 0) ? 1 : 0; I.gun = 0;
  const nc = [...G.bikes.values()].filter(q => q.cl && q.local && isBot(root(q.id))).length;
  if (b.pw?.k === 'l' && A.pwT <= 0 && f && nc < 4 && f.d < 44 && (A.flee || f.vis && Math.random() < .015)) { A.cloneH = A.flee ? b.h + (Math.random() < .5 ? 1 : -1) * rnd(.6, 1.1) : Math.atan2(f.m.x - b.x, f.m.z - b.z) + rnd(-.5, .5); I.pow = 1; A.pwT = 3; } else if (A.flee && A.pwT <= 0 && f && b.pw?.k !== 'l') { const back = Math.abs(wrapA(Math.atan2(f.m.x - b.x, f.m.z - b.z) - b.h)); if (b.pw ? (Poder.nuevos.includes(b.pw.k) ? false : b.pw.k === 'a' ? back > 2.2 && f.d < 24 : b.pw.k === 'h' ? b.wet > 0 : f.d < 34) : b.dashCd <= 0 && f.d < 30 && Math.abs(wrapA(A.dashH - b.h)) < .7) { I.pow = 1; A.pwT = rnd(2, 4); } }
  if (b.pw && Poder.nuevos.includes(b.pw.k) && !I.pow && A.pwT <= 0 && Poder.quiere(b, f)) { I.pow = 1; A.pwT = 3; }
  // Especiales que curan: se guardan para cuando alguien los necesita
  if (b.meter >= 100 && b.gnd && Math.random() < .1) { const c = b.C.id, mal = (R, v) => mates(b).some(q => hyp(q.x - b.x, q.z - b.z) < R && (q.down || q.hp < q.C.vida * v)), yo = b.hp / b.C.vida; if (c === 'parche' && (yo < .6 && (foe || Math.random() < .2) || mal(8, .72)) || c === 'congrio' && (yo < .5 || mal(30, .68)) || c === 'voltio' && foe && mal(34, .5) || c === 'adobe' && foe && mal(20, .4)) I.sp = 1; }
  Bot.aim(b, dt, foe, f); if (b.dis > 0 && !(f && f.d < 14)) I.gun = I.wp = I.sp = 0;
};
/* Apuntar: hacia donde cree que está, con error que baja mientras más rato lo sigue, y con un giro máximo */
Bot.aim = (b, dt, foe, f) => {
  const I = b.inp, A = b.ai, D = Bot.D(), T = G.simT; A.ay ??= b.h; const turn = (h, p) => { A.ay += clamp(wrapA(h - A.ay), -D.giro * dt, D.giro * dt); I.ay = A.ay = wrapA(A.ay); I.ap = damp(I.ap, p, 6, dt); }; if (!foe || !f.vis) { turn(b.h + (A.modo === 'buscar' ? Math.sin(T * 1.7 + A.seed) * .8 : 0), 0); return; }
  const m = f.m, s = m.s || [m.x, m.z, m.vx, m.vz], ox = s[0] + s[2] * (T - m.t + .02), oz = s[1] + s[3] * (T - m.t + .02), dx = ox - b.x, dz = oz - b.z, d = hyp(dx, dz) || 1, w0 = ((s[2] - b.vx) * dz - (s[3] - b.vz) * dx) / (d * d), w = Math.abs(w0), set = Math.exp(-(T - (m.t0 || T)) * 1.1), lejos = f.d > 9 && A.ch > .4, e = D.err * (1 + 2.6 * set + Math.min(w, 1.6) * 1.1) * (lejos ? 1.7 : 1); /* persiguiendo cuesta más apuntar */ A.en = damp(A.en || 0, A.et || 0, 5, dt); if (T > (A.eT || 0)) { A.eT = T + rnd(.18, .4); A.et = (Math.random() + Math.random() + Math.random() - 1.5) * 1.6 * e; }
  turn(Math.atan2(dx, dz) + A.en + clamp(w0, -2.5, 2.5) * .08, Math.atan2(foe.y + .9 - b.y - 1.2, d) + A.en * .3); const hd = Math.atan2(dx, dz), a = Math.abs(wrapA(hd - b.h)), aim = Math.abs(wrapA(hd - b.ay)); if (foe.inv > 0 || A.flee && b.run > 0) return;
  // Ráfagas, no un chorro sin fin; mirando hacia atrás dispara poco, porque también va manejando
  if (T > (A.bE || 0) && T > (A.bN || 0)) { const L = rnd(.8, 1.9); A.bE = T + L; A.bN = A.bE + rnd(.3, .75) * D.pausa * (a > 2 ? 2.4 : 1) * (A.fase?.k === 'sale' ? 2 : 1) * (lejos ? 1.8 : 1); } I.gun = d < 58 && T < A.bE && aim < .1 + 1.1 / d && b.heat < .92 && !A.rv && set < .75 && !(foe.down && d > 25) ? 1 : 0;
  if (d < 4 + b.C.T.o && Math.random() < .05) I.kick = 1; if (b.cl) { I.kick = 0; return; }
  if (d > 13 && d < 55 && Math.random() < .015) A.bar = Scn.barrelBy(foe.x, foe.z, 5); if (A.bar && (Scn.brk[A.bar.dst] || hyp(A.bar.x - b.x, A.bar.z - b.z) < 9 || Math.random() < .01)) A.bar = null; if (A.bar) { turn(Math.atan2(A.bar.x - b.x, A.bar.z - b.z), Math.atan2(A.bar.y0 + 1 - b.y - 1.2, hyp(A.bar.x - b.x, A.bar.z - b.z))); I.gun = 1; }
  if (b.wpn && A.sw <= 0 && aim < .2) { const k = b.wpn.k; if ((k === 'm' && d < 80 && d > 9) || (k === 's' && a < 1.2 && d < 40) || (k === 'e' && d < 12) || (k === 'i' && a > 2.2 && d < 18)) { I.wp = 1; A.sw = rnd(2.2, 4.6) * D.pausa; } }
  if (b.meter >= 100 && b.gnd && T - (m.t0 || T) > .8) { const c = b.C.id; if ((c === 'polvora' && d < 48) || (c === 'congrio' && d < 14 && foe.gnd) || (c === 'soplete' && d < 12) || (c === 'voltio' && d < 28) || (c === 'kilo' && a < .25 && d < 34) || (c === 'zorzal' && d < 16) || (c === 'cata' && d > 9 && d < 46) || (c === 'iman' && d < 24) || (c === 'adobe' && d < 34 && (b.hp < b.C.vida * .7 || mates(b).some(q => q.down && hyp(q.x - b.x, q.z - b.z) < 14))) || (c === 'volantin' && d < 60) || (c === 'sereno' && d < 45 && d > 12)) if (Math.random() < .05) I.sp = 1; }
};
