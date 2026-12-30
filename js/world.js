/* El mapa como datos: relieve en grilla, ríos, caminos, obstáculos y botín. Sale entero de una semilla fija, así que
   todos los clientes tienen el mismo mapa sin mandarse nada. El dibujo por trozos vive en terreno.js. */
const HALF = 375, WATER = -1.2, SEA = 404;            // media isla, nivel del agua, tope del mar navegable
const CS = 62.5, NC = 13, W0 = -CS * NC / 2;           // trozos: 13 x 13 de 62,5 u
const HG = CS / 40, HN = NC * 40 + 1, HF = new Float32Array(HN * HN); // grilla de alturas cada 1,56 u
const CW = 13, CD = 4, CH = 3.6;                       // un contenedor
const h2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const vnoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, z) => vnoise(x, z) * .55 + vnoise(x * 2.1 + 9, z * 2.1) * .28 + vnoise(x * 4.3, z * 4.3 + 5) * .17;
function sdIsla(x, z) { const n = (vnoise(x * .011 + 40, z * .011) - .5) * 46; const a = Math.abs(x) - (HALF - 120), b = Math.abs(z) - (HALF - 120); return hyp(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 120 - n * (1 - quay(x, z)); }
/* Muelle: costa recta y a pique, en el noreste */
const quay = (x, z) => smooth(250, 300, x) * smooth(20, -30, z) * smooth(-345, -300, z);
/* Ríos: uno de oeste a este y otro que baja al sur pasando por la laguna */
const rioZ = x => -45 + 46 * Math.sin(x * .0125 + .4) + 12 * Math.sin(x * .037), rioX = z => 40 + 34 * Math.sin(z * .017) - 40 * smooth(120, 230, z);
const FORD = [-268, -95, 118, 300]; // vados del río grande
const LAG = { x: 10, z: 232, r: 58 };
const LAND = [ // sitios con nombre: x, z, radio, altura del piso, cuánto se aplana
  { n: 'Puerto', x: 235, z: -190, hx: 128, hz: 125, h: .5, ic: 1 }, { n: 'Cerro Bravo', x: -215, z: -215, r: 135 }, { n: 'Centro', x: -205, z: 175, hx: 112, hz: 104, h: .9, ic: 1 },
  { n: 'El Faro', x: 0, z: 40, hx: 40, hz: 38, h: 3.2, ic: 1 }, { n: 'Dunas', x: 245, z: 250, r: 120 }, { n: 'Laguna', x: 10, z: 232, r: 80 }, { n: 'Fundición', x: 0, z: -245, hx: 88, hz: 66, h: .8, ic: 1 },
  { n: 'El Bosque', x: -300, z: -10, r: 80 }, { n: 'Aeródromo', x: 262, z: 62, hx: 96, hz: 44, h: 1.4, ic: 1 }];
function rawH(x, z) {
  let h = 1.6 + (fbm(x * .0085, z * .0085) - .42) * 13 + (vnoise(x * .045, z * .045) - .5) * 1.7;
  let d = hyp(x + 215, (z + 215) * 1.08) / 140; d += ((vnoise(x * .016 + 3, z * .016) - .5) * .5 + (vnoise(x * .05, z * .05 + 8) - .5) * .1) * smooth(.06, .35, d); // el cerro, en terrazas
  if (d < 1) { const t = 46 * (1 - smooth(0, 1, d)) / 4.6, f = Math.floor(t); h = lerp(h, 1, smooth(1, .8, d)) + (f + smooth(.5, 1, t - f)) * 4.6; }
  d = hyp(x - 245, z - 250) / 125; if (d < 1) { const k = 1 - smooth(.6, 1, d); h = lerp(h, 2.4 + 2.9 * Math.sin(x * .105 + .6 + z * .03) * Math.cos(z * .085) + 1.1 * Math.sin((x + z) * .19), k); }
  for (const l of LAND) if (l.hx) { const q = Math.max(Math.abs(x - l.x) - l.hx, Math.abs(z - l.z) - l.hz); if (q < 26) h = lerp(l.h, h, smooth(0, 26, q)); }
  // Medialuna del centro
  d = hyp(x + 205, z - 172) / 21; if (d < 1.35) h = (d < 1 ? -1.9 + 5.2 * Math.pow(d, 2.6) : 3.3 * (1 - smooth(1, 1.35, d))) + .9;
  for (const b of BRID) { const q = hyp(x - b.x, z - b.z); if (q < 42) h = lerp(.7, h, smooth(24, 42, q)); }
  d = hyp(x - LAG.x, z - LAG.z); if (d < LAG.r + 40) { h = lerp(.2, h, smooth(LAG.r + 4, LAG.r + 40, d)); h = lerp(-4.4, h, smooth(14, LAG.r + 2, d)); }
  const rz = rioZ(x), c = Math.abs(z - rz), w = 9 + 3 * Math.sin(x * .031 + 1); let fd = 0; for (const f of FORD) fd = Math.max(fd, 1 - smooth(11, 24, Math.abs(x - f)));
  if (c < w + 14) h = lerp(lerp(-5.4, WATER - .5, fd), h, smooth(w * .55, w + 9 + Math.max(0, h) * .5, c));
  if (z > rz && z < 400) { const k = Math.abs(x - rioX(z)); if (k < 20) h = lerp(WATER - .75 - 2.2 * smooth(.2, .8, Math.sin(z * .05)), h, smooth(3.5, 14, k)); }
  const s = sdIsla(x, z), q = quay(x, z); if (s > -26) { const beach = lerp(Math.min(h, 1.3 + Math.max(0, -s - 8) * .4), -7.5, smooth(-6, 62, s)); h = lerp(lerp(h, beach, smooth(-26, -4, s)), lerp(h, -7.5, smooth(-1, 2.2, s)), q); }
  return h;
}
const BRID = [{ x: -205, d: 0 }, { x: -20, d: 0 }, { x: 205, d: 0 }].map(b => ({ ...b, z: rioZ(b.x) })).concat([{ x: 0, z: 118, d: 1 }].map(b => ({ ...b, x: rioX(118) })));
function terrainH(x, z) {
  let u = (x - W0) / HG, v = (z - W0) / HG; if (u < 0 || v < 0 || u >= HN - 1 || v >= HN - 1) return -7.5;
  const i = u | 0, j = v | 0, k = j * HN + i; u -= i; v -= j; const a = HF[k], b = HF[k + 1], c = HF[k + HN], d = HF[k + HN + 1];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); // mismos triángulos que la malla
}

/* ---- obstáculos: cajas y rampas alineadas a los ejes, en una grilla ---- */
const OB = [], GC = 14, GRID = new Map(), gk = (i, j) => (i + 60) * 200 + (j + 60);
function addOb(o) { o.id = OB.length; OB.push(o); return gridAdd(o); }
function gridDel(o) { for (const l of o.cells || []) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } o.cells = null; }
function gridAdd(o) {
  if (o.cells) return o; o.cells = [];
  for (let i = Math.floor((o.x - o.hw - 1.6) / GC); i <= Math.floor((o.x + o.hw + 1.6) / GC); i++)
    for (let j = Math.floor((o.z - o.hd - 1.6) / GC); j <= Math.floor((o.z + o.hd + 1.6) / GC); j++) { const k = gk(i, j), l = GRID.get(k) || GRID.set(k, []).get(k); l.push(o); o.cells.push(l); }
  return o;
}
const NONE = [], near = (x, z) => GRID.get(gk(Math.floor(x / GC), Math.floor(z / GC))) || NONE;
/* Una rampa sube en su dirección: 0 +z, 1 +x, 2 -z, 3 -x. */
function topAt(o, x, z) {
  if (o.dir === undefined) return o.y1;
  const u = o.dir === 0 ? (z - o.z) / o.hd : o.dir === 1 ? (x - o.x) / o.hw : o.dir === 2 ? (o.z - z) / o.hd : (o.x - x) / o.hw;
  return o.y0 + (o.y1 - o.y0) * clamp(u * .5 + .5, 0, 1);
}
/* Altura del piso firme bajo un punto, mirando desde la altura y. */
function groundAt(x, z, y) {
  let g = terrainH(x, z);
  for (const o of near(x, z)) if (Math.abs(x - o.x) <= o.hw && Math.abs(z - o.z) <= o.hd) { const t = topAt(o, x, z); if (t > g && t <= y + .65) g = t; }
  return g;
}
function solidAt(x, y, z, pad = 0) {
  if (y < terrainH(x, z) - .2) return true;
  for (const o of near(x, z)) if (Math.abs(x - o.x) <= o.hw + pad && Math.abs(z - o.z) <= o.hd + pad && y > o.y0 && y < topAt(o, x, z) - .05) return true;
  return false;
}
function losClear(ax, ay, az, bx, by, bz) {
  const d = hyp(bx - ax, by - ay, bz - az), n = Math.ceil(d / 1.8);
  for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(lerp(ax, bx, t), lerp(ay, by, t), lerp(az, bz, t))) return false; }
  return true;
}
/* Rayo contra el mundo: distancia al primer choque. */
function castWorld(x, y, z, dx, dy, dz, max, st = 1.2) { for (let q = st; q < max; q += st) if (solidAt(x + dx * q, y + dy * q, z + dz * q)) { let a = q - st, b = q; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (solidAt(x + dx * m, y + dy * m, z + dz * m)) b = m; else a = m; } return a; } return max; }
/* Saca un círculo de las cajas. Devuelve la normal del último choque o null. */
const NRM = { x: 0, z: 0, o: null };
function pushOut(p, R, y, tall = 1.5) {
  let hit = null;
  for (const o of near(p.x, p.z)) {
    if (o.y0 > y + tall) continue;
    const cx = clamp(p.x, o.x - o.hw, o.x + o.hw), cz = clamp(p.z, o.z - o.hd, o.z + o.hd);
    let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
    if (d2 >= R * R || topAt(o, cx, cz) <= y + .65) continue;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); dx /= d; dz /= d; p.x = cx + dx * R; p.z = cz + dz * R; }
    else { const a = o.x + o.hw - p.x, b = p.x - o.x + o.hw, c = o.z + o.hd - p.z, e = p.z - o.z + o.hd, m = Math.min(a, b, c, e); dx = m === a ? 1 : m === b ? -1 : 0; dz = dx ? 0 : m === c ? 1 : -1; if (dx) p.x = o.x + dx * (o.hw + R); else p.z = o.z + dz * (o.hd + R); }
    NRM.x = dx; NRM.z = dz; NRM.o = o; hit = NRM;
  }
  return hit;
}
/* Punto de tierra seca y despejada más cercano. */
function landNear(x, z) {
  for (let r = 0; r < 160; r += 4) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, h = terrainH(X, Z); if (h > WATER + .4 && !near(X, Z).some(o => Math.abs(X - o.x) < o.hw + 1.6 && Math.abs(Z - o.z) < o.hd + 1.6)) return [X, h, Z]; }
  return [0, terrainH(0, 80), 80];
}

/* ---- caminos ---- */
const ROADS = [ // puntos de control; se suavizan
  [[-205, 60], [-205, -10], [-205, -78], [-150, -110], [-80, -120], [-20, -118], [-20, -20], [-8, 6]],
  [[-20, -118], [40, -165], [110, -170], [205, -125], [205, -60], [205, 20], [170, 62], [100, 66], [52, 60], [26, 52]],
  [[-100, 172], [-60, 130], [-10, 118], [66, 118], [110, 110], [170, 62]],
  [[-100, 172], [-70, 210], [-62, 262], [-10, 312], [70, 312], [130, 262], [140, 190], [110, 110]],
  [[-205, 60], [-262, 30], [-300, 60], [-325, 130], [-300, 230], [-215, 300], [-120, 300], [-62, 262]],
  [[-205, -78], [-262, -70], [-318, -110], [-335, -215], [-280, -325], [-170, -340], [-90, -290], [-60, -245]],
  [[205, -125], [235, -190], [235, -300]], [[100, 66], [60, 10], [-8, 6]], [[-28, 60], [-60, 80], [-100, 100], [-205, 70]]];
const RPT = ROADS.map(r => { const c = new THREE.CatmullRomCurve3(r.map(p => new V3(p[0], 0, p[1])), false, 'centripetal'); return c.getSpacedPoints(Math.ceil(c.getLength() / 6)).map(p => [p.x, p.z]); });
/* Mapa de tipos de suelo, un texel cada 0,8 u: R distancia al asfalto, G pavimento, B arena, A verdor */
const MN = 1024, MK = new Uint8Array(MN * MN * 4), MS = CS * NC / MN;
const maskAt = (x, z, c) => { const i = clamp(((x - W0) / MS) | 0, 0, MN - 1), j = clamp(((z - W0) / MS) | 0, 0, MN - 1); return MK[(j * MN + i) * 4 + c]; };
const ROADW = 5, roadD = (x, z) => 5.4 - maskAt(x, z, 0) / 255 * 10.8; // <0: sobre el asfalto

/* ---- plano: qué va dónde. Cada cosa queda en la lista de su trozo ---- */
const CHUNKS = Array.from({ length: NC * NC }, (_, i) => ({ i: i % NC, j: Math.floor(i / NC), x: W0 + (i % NC + .5) * CS, z: W0 + (Math.floor(i / NC) + .5) * CS, it: [] }));
const chunkAt = (x, z) => { const i = Math.floor((x - W0) / CS), j = Math.floor((z - W0) / CS); return i < 0 || j < 0 || i >= NC || j >= NC ? null : CHUNKS[j * NC + i]; };
const put = (t, x, z, o) => { const c = chunkAt(x, z), q = { t, x, z, ...o }; if (c) c.it.push(q); return q; };
const PICKS = [], REEDS = [], TREES = [];
/* Lo que se puede romper, en un orden fijo: cada cosa es un bit que se comparte. hp: cuánto aguanta */
const DEST = [], DHP = { caja: 14, cerca: 12, barril: 8, puesto: 30, pirca: 52, puente: 145 };
const dst = (t, o, ex) => { const d = { i: DEST.length, t, o, x: o.x, z: o.z, y: o.y0, dm: 0, ...ex }; o.dst = d.i; DEST.push(d); return d; };
const CCOL = [0xc8452f, 0x1d8296, 0xe39a2c, 0xe6e0d2, 0x365fae, 0x5f9640, 0xb14a78];
function cont(x, z, rot, lv, c, y = null) { const g = y ?? Math.min(terrainH(x, z), terrainH(x + 4, z), terrainH(x - 4, z)); for (let i = 0; i < lv; i++) put('cont', x, z, { rot, y: g + i * CH, c: (c + i * 3) % CCOL.length, v: (c * 5 + i) % 4 }); addOb({ x, z, hw: (rot ? CD : CW) / 2, hd: (rot ? CW : CD) / 2, y0: g - 1, y1: g + lv * CH }); return g; }
function ramp(x, z, w, len, h, dir, y = null) { const a = dir % 2, s = [1, 1, -1, -1][dir], bx = a ? x - s * len / 2 : x, bz = a ? z : z - s * len / 2, y0 = y ?? terrainH(bx, bz); put('ramp', x, z, { w, len, h, dir, y: y0 }); return addOb({ x, z, hw: (a ? len : w) / 2, hd: (a ? w : len) / 2, y0, y1: y0 + h, dir }); }
function block(t, x, z, w, d, y0, y1, ex) { put(t, x, z, { w, d, y: y0, y1, ...ex }); return addOb({ x, z, hw: w / 2, hd: d / 2, y0: ex?.b0 ?? y0 - 2, y1 }); }
const clear = (x, z, hw, hd, pad = 2) => { for (let i = Math.floor((x - hw - pad) / GC); i <= Math.floor((x + hw + pad) / GC); i++) for (let j = Math.floor((z - hd - pad) / GC); j <= Math.floor((z + hd + pad) / GC); j++) for (const o of GRID.get(gk(i, j)) || NONE) if (Math.abs(o.x - x) < o.hw + hw + pad && Math.abs(o.z - z) < o.hd + hd + pad) return false; return true; };
/* ¿Cabe algo de este porte aquí? Seco, parejo, libre y fuera del camino. */
function fits(x, z, hw, hd, { pad = 2, slope = 1, road = 2, wet = .3 } = {}) {
  let a = 1e9, b = -1e9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const X = x + i * hw, Z = z + j * hd, h = terrainH(X, Z); a = Math.min(a, h); b = Math.max(b, h); if (roadD(X, Z) < road) return null; }
  return a > WATER + wet && b - a <= slope && clear(x, z, hw, hd, pad) ? a : null;
}
const inL = (l, x, z, p = 0) => l.hx ? Math.abs(x - l.x) < l.hx + p && Math.abs(z - l.z) < l.hz + p : hyp(x - l.x, z - l.z) < l.r + p;

function* planWorld() {
  // Alturas
  for (let j = 0; j < HN; j++) { for (let i = 0; i < HN; i++) HF[j * HN + i] = rawH(W0 + i * HG, W0 + j * HG); if (j % 12 === 0) yield .5 * j / HN; }
  // Suelos: el camino se marca como distancia para que el borde salga nítido
  for (let j = 0; j < MN; j++) { for (let i = 0; i < MN; i++) { const x = W0 + (i + .5) * MS, z = W0 + (j + .5) * MS, k = (j * MN + i) * 4, h = terrainH(x, z); let pv = -99; for (const l of LAND) if (l.hx) pv = Math.max(pv, -Math.max(Math.abs(x - l.x) - l.hx - 2, Math.abs(z - l.z) - l.hz - 2)); MK[k + 1] = clamp(128 + pv * 12, 0, 255); const du = 1 - smooth(.72, 1.02, hyp(x - 245, z - 250) / 125); MK[k + 2] = clamp(Math.max(du, smooth(1.5, .4, h) * smooth(-70, -16, sdIsla(x, z)), smooth(.5, -.4, h)), 0, 1) * 255; const fo = 1 - smooth(.5, 1.25, hyp(x + 300, z + 10) / 80); MK[k + 3] = clamp(fbm(x * .018 + 7, z * .018) * 1.7 - .45 + fo * .7 + smooth(3, .2, Math.abs(h - .4)) * .25 - smooth(16, 40, h) * .4, 0, 1) * 255; } if (j % 48 === 0) yield .5 + .25 * j / MN; }
  for (const pts of RPT) for (let s = 1; s < pts.length; s++) { const [ax, az] = pts[s - 1], [bx, bz] = pts[s], L = (bx - ax) ** 2 + (bz - az) ** 2 || 1, m = ROADW + 5.4; for (let j = Math.max(0, ((Math.min(az, bz) - m - W0) / MS) | 0); j <= Math.min(MN - 1, ((Math.max(az, bz) + m - W0) / MS) | 0); j++) for (let i = Math.max(0, ((Math.min(ax, bx) - m - W0) / MS) | 0); i <= Math.min(MN - 1, ((Math.max(ax, bx) + m - W0) / MS) | 0); i++) { const x = W0 + (i + .5) * MS, z = W0 + (j + .5) * MS, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L, 0, 1), d = hyp(x - ax - (bx - ax) * t, z - az - (bz - az) * t) - ROADW, k = (j * MN + i) * 4, v = clamp((5.4 - d) / 10.8, 0, 1) * 255; if (v > MK[k]) MK[k] = v; } }
  yield .78;
  const R = rng(4242), pick = a => a[Math.floor(R() * a.length)], RR = (a, b) => a + R() * (b - a);
  const puesto = (x, z, y0) => { const it = put('puesto', x, z, { y: terrainH(x, z), c: Math.floor(R() * 7) }); it.dst = dst('puesto', addOb({ x, z, hw: 2.2, hd: 2, y0, y1: terrainH(x, z) + 3 }), { it, y: it.y }).i; };
  // Puentes
  for (const b of BRID) { const L = 46; const it = put('puente', b.x, b.z, { w: b.d ? L : 13, d: b.d ? 13 : L, y: -.5, y1: .82, dir: b.d }), seg = (u, l) => addOb({ x: b.d ? b.x + u : b.x, z: b.d ? b.z : b.z + u, hw: b.d ? l / 2 : 6.5, hd: b.d ? 6.5 : l / 2, y0: -.6, y1: .82 }); seg(-17, 12); seg(17, 12); it.dst = dst('puente', seg(0, 22), { it }).i; }
  /* Puerto: patio de contenedores, galpones, barco y grúas */
  { const ox = 235, oz = -190; for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) { const x = ox - 62 + i * 17.5, z = oz - 92 + r * 17; if (r === 4 || (i === 3 && r % 3 === 1)) continue; if (roadD(x, z) < 4 || roadD(x + 6, z) < 4 || roadD(x - 6, z) < 4) continue; const l = R() < .16 ? 0 : R() < .3 ? 2 : R() < .12 ? 3 : 1; if (l) cont(x, z, 0, l, Math.floor(R() * 7)); }
    for (const [x, z, d] of [[162, -265, 1], [162, -231, 1], [162, -180, 1], [162, -146, 1], [337, -248, 3], [337, -163, 3], [337, -129, 3]]) if (clear(x, z, 4.6, 2.3, .2)) ramp(x, z, 4.6, 9, CH, d);
    block('galpon', 132, -262, 30, 46, .5, 9.5, { c: 0 }); ramp(132, -226, 8, 22, 9, 2, .5); block('galpon', 134, -110, 34, 26, .5, 8.5, { c: 1 }); ramp(105.5, -110, 7, 20, 8, 1, .5);
    block('barco', 392, -190, 26, 150, -4, 7, { b0: -8 }); ramp(361, -190, 9, 36, 6.5, 1, .5); for (let i = 0; i < 6; i++) if (i !== 3) cont(388, -240 + i * 17, 0, 1 + i % 2, i, 7); block('puenteB', 392, -132, 20, 12, 7, 18, { b0: 6 }); for (const z of [-285, -100]) put('grua', 352, z, { y: .5 }); }
  yield .8;
  /* Centro: manzanas con pasajes angostos, techos conectados y mercado */
  { const L = LAND[2]; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const cx = L.x + i * 31, cz = L.z + j * 29; if (hyp(cx + 205, cz - 172) < 34) continue; const lots = R() < .5 ? [[-6.2, 0, 10.5, 19], [6.2, -5.4, 10.5, 8.6], [6.2, 5.6, 10.5, 8.6]] : [[0, -5.6, 23, 8.6], [-6.2, 5.6, 10.5, 9], [6.2, 5.6, 10.5, 9]]; for (const [dx, dz, w, d] of lots) { const x = cx + dx, z = cz + dz; if (R() < .1) { puesto(x, z, -1); continue; } const g = fits(x, z, w / 2, d / 2, { pad: .8, road: .6 }); if (g === null) continue; const fl = 1 + Math.floor(R() * 2.7), h = fl * 3.5; block('edificio', x, z, w, d, g, g + h, { fl, c: Math.floor(R() * 8), s: Math.floor(R() * 99) }); if (fl === 1 && R() < .55) { const s = R() < .5 ? 1 : 3, rx = x + (s === 1 ? -1 : 1) * (w / 2 + 4.6); if (clear(rx, z, 4.5, 2.2, .1) && roadD(rx, z) > 1) ramp(rx, z, 4.2, 9, h, s, g); } } }
    ramp(-205, 208, 10, 10, 4, 2); ramp(-242, 172, 10, 10, 4, 1); }
  /* Cerro Bravo: casas de colores y mirador */
  { let n = 0; for (let t = 0; t < 5200 && n < 150; t++) { const a = R() * TAU, d = Math.sqrt(R()) * 128, x = -215 + Math.cos(a) * d, z = -215 + Math.sin(a) * d, w = RR(5.4, 8.6), dd = RR(5, 7.4); if (d < 13) continue; const g = fits(x, z, w / 2, dd / 2, { pad: 3.4, slope: .75, road: 1.5 }); if (g === null) continue; const h = 3.5 + (R() > .55 ? 3 : 0); block('casa', x, z, w, dd, g, g + h, { c: Math.floor(R() * 8), s: Math.floor(R() * 99) }); n++; } put('mirador', -215, -215, { y: terrainH(-215, -215) }); addOb({ x: -215, z: -215, hw: 3, hd: 3, y0: 30, y1: terrainH(-215, -215) + 6 }); }
  yield .84;
  /* El Faro */
  block('faro', 0, 40, 8, 8, 3.2, 30, { }); for (const [x, z, d] of [[0, 20, 0], [-21, 40, 1], [21, 40, 3], [0, 61, 2]]) ramp(x, z, 7, 8, 3, d); for (const [x, z] of [[-26, 18], [26, 20], [-26, 62], [27, 62]]) { puesto(x, z, 0); }
  /* Fundición: túneles para entrar por un lado y salir por otro */
  { const g = .8; for (const [x, z, w, d, a] of [[-48, -262, 18, 52, 0], [52, -258, 18, 56, 0], [2, -286, 60, 16, 1]]) { put('tunel', x, z, { w, d, y: g, a, h: 8 }); if (a) for (const s of [-1, 1]) addOb({ x, z: z + s * (d / 2 - .6), hw: w / 2, hd: .6, y0: g - 1, y1: g + 8 }); else for (const s of [-1, 1]) addOb({ x: x + s * (w / 2 - .6), z, hw: .6, hd: d / 2, y0: g - 1, y1: g + 8 }); addOb({ x, z, hw: w / 2, hd: d / 2, y0: g + 6.8, y1: g + 8 }); }
    ramp(-48, -224, 8, 20, 8, 2, g); ramp(52, -219, 8, 20, 8, 2, g); for (let i = 0; i < 4; i++) { const x = -18 + i * 13; block('silo', x, -246, 9.4, 9.4, g, g + 17, {}); } for (const [x, z] of [[-78, -215], [-74, -196], [24, -212], [80, -205]]) block('estanque', x, z, 10, 10, g, g + 6, {}); put('chimenea', 78, -285, { y: g }); addOb({ x: 78, z: -285, hw: 2.6, hd: 2.6, y0: 0, y1: 40 }); }
  /* Aeródromo */
  { const g = 1.4; put('pista', 262, 62, { y: g }); for (const x of [196, 236]) { put('tunel', x, 93, { w: 24, d: 22, y: g, a: 0, h: 8.5, hangar: 1 }); for (const s of [-1, 1]) addOb({ x: x + s * 11.4, z: 93, hw: .6, hd: 11, y0: 0, y1: g + 8.5 }); addOb({ x, z: 93, hw: 12, hd: 11, y0: g + 7.2, y1: g + 8.5 }); } for (const [x, z, r] of [[290, 88, .4], [325, 40, 2.2], [212, 36, 5]]) { put('avion', x, z, { y: g, r }); addOb({ x, z, hw: 2.2, hd: 2.2, y0: 0, y1: g + 2.4 }); } block('torre', 340, 92, 6, 6, g, g + 15, {}); ramp(262, 40, 10, 12, 4.2, 1); ramp(285, 78, 10, 12, 4.2, 3); }
  /* Dunas: el naufragio y rampas grandes */
  { const g = terrainH(262, 268); put('naufragio', 262, 268, { y: g }); addOb({ x: 262, z: 268, hw: 5, hd: 19, y0: g - 3, y1: g + 5.4 }); ramp(262, 240, 7, 18, 5.6, 0, terrainH(262, 231)); for (const [x, z, d] of [[210, 220, 1], [300, 215, 0], [215, 300, 3], [310, 300, 2], [250, 320, 1]]) ramp(x, z, 8, 12, 4.2, d); }
  yield .87;
  // Saltos junto al agua
  for (let x = -330; x < 340; x += 24) { const z = rioZ(x); for (const s of [-1, 1]) { const Z = z + s * 27; if (R() < .7 && fits(x + s * 4, Z, 3, 5, { slope: 2.2, road: 1 }) !== null) ramp(x + s * 4, Z, 6, 9, 3.2, s < 0 ? 0 : 2); } }
  // Bosque y árboles sueltos
  const tree = (x, z, k) => { const g = fits(x, z, .6, .6, { pad: 1.7, slope: 1.6, road: 1.8, wet: .5 }); if (g === null) return; const s = RR(.8, 1.35); TREES.push(put('arbol', x, z, { y: g, k, s, r: R() * 6 })); addOb({ x, z, hw: .42, hd: .42, y0: g - 1, y1: g + 7 * s, tree: 1 }); };
  for (let t = 0; t < 900; t++) { const a = R() * TAU, d = Math.sqrt(R()) * 88; tree(-300 + Math.cos(a) * d, -10 + Math.sin(a) * d, R() < .75 ? 0 : 1); } for (let t = 0; t < 620; t++) { const x = RR(-350, 350), z = RR(-350, 350); if (LAND.some(l => l.hx && inL(l, x, z, 3)) || inL(LAND[4], x, z)) continue; tree(x, z, sdIsla(x, z) > -55 ? 2 : R() < .6 ? 1 : 0); }
  for (const [x, z] of [[-30, 24], [30, 30], [-30, 52], [32, 54], [-180, 140], [-230, 140], [-180, 205], [-230, 205]]) tree(x, z, 2);
  yield .9;
  // Campo: rocas, pircas, saltos, contenedores y carteles
  for (let t = 0; t < 900; t++) { const x = RR(-355, 355), z = RR(-355, 355), k = R(); if (LAND.some(l => l.hx && inL(l, x, z, 4))) continue; const dune = inL(LAND[4], x, z);
    if (k < .4) { const s = RR(.9, 2.6), g = fits(x, z, s, s, { slope: 2, wet: -.6 }); if (g !== null) { put('roca', x, z, { y: g, s, r: R() * 6 }); addOb({ x, z, hw: s * .82, hd: s * .82, y0: g - 2, y1: g + s * 1.05 }); } }
    else if (k < .62 && !dune) { const a = R() < .5, L = RR(9, 20), g = fits(x, z, a ? L / 2 : .6, a ? .6 : L / 2, { slope: 1.1 }); if (g !== null) { const o = block('pirca', x, z, a ? L : 1.1, a ? 1.1 : L, g, g + 1.35, { a }), c = chunkAt(x, z).it, it = c[c.length - 1]; it.dst = dst('pirca', o, { it, y: g }).i; } }
    else if (k < .76) { const d = Math.floor(R() * 4), g = fits(x, z, 4.5, 5, { slope: 1.6, road: 1 }); if (g !== null) ramp(x, z, 6, 9, 3, d); }
    else if (k < .82 && !dune) { const a = R() < .5 ? 1 : 0; if (fits(x, z, a ? 2 : 6.5, a ? 6.5 : 2, { slope: .9 }) !== null) cont(x, z, a, 1, Math.floor(R() * 7)); }
    else if (k < .88) { const w = RR(5.4, 7.4), g = fits(x, z, w / 2, 3, { slope: .9, pad: 4 }); if (g !== null) block('casa', x, z, w, 6, g, g + 3.5, { c: Math.floor(R() * 8), s: Math.floor(R() * 99) }); } }
  // Cajas de madera, barriles y cercas: se rompen
  const solo = (t, x, z, hw, hd, h, ex) => { const g = fits(x, z, hw, hd, { pad: .5, slope: .8, road: t === 'cerca' ? 1.4 : .4 }); if (g === null) return false; dst(t, addOb({ x, z, hw, hd, y0: g - .4, y1: g + h }), { y: g, ...ex }); return true; };
  for (const l of LAND) { const n = l.hx ? 9 : 4; for (let i = 0, k = 0; i < 160 && k < n; i++) { const x = l.x + RR(-1, 1) * (l.hx || l.r * .8), z = l.z + RR(-1, 1) * (l.hz || l.r * .8), s = RR(.85, 1.05); if (solo('caja', x, z, s, s, s * 2, { s, r: RR(-.12, .12) })) { k++; if (R() < .6) solo('caja', x + s * 2 + .7, z + RR(-.4, .4), s * .8, s * .8, s * 1.6, { s: s * .8, r: RR(-.2, .2) }); } }
    for (let i = 0, k = 0; i < 160 && k < (l.hx ? 5 : 2); i++) { const x = l.x + RR(-1, 1) * (l.hx || l.r * .8), z = l.z + RR(-1, 1) * (l.hz || l.r * .8); if (solo('barril', x, z, .5, .5, 1.5, { r: R() * 6 })) { k++; for (let q = 0; q < 2; q++) solo('barril', x + (q ? 1.75 : RR(-.3, .3)), z + (q ? RR(-.3, .3) : 1.75), .5, .5, 1.5, { r: R() * 6 }); } } }
  for (let i = 0, k = 0; i < 900 && k < 46; i++) { const x = RR(-340, 340), z = RR(-340, 340), a = R() < .5; if (LAND.some(l => l.hx && inL(l, x, z, 2))) continue; if (solo('cerca', x, z, a ? 3 : .2, a ? .2 : 3, 1.3, { a })) { k++; for (let q = 1; q < 3; q++) if (!solo('cerca', x + (a ? q * 7.1 : 0), z + (a ? 0 : q * 7.1), a ? 3 : .2, a ? .2 : 3, 1.3, { a })) break; } }
  for (let i = 0, k = 0; i < 300 && k < 14; i++) { const x = RR(-340, 340), z = RR(-340, 340); if (solo('barril', x, z, .5, .5, 1.5, { r: R() * 6 })) { k++; solo('barril', x + 1.75, z + .2, .5, .5, 1.5, { r: 1 }); } }
  // Totora y pasto alto: tapan a quien se mete
  for (const [x, z, r] of [[-38, 200, 11], [-42, 244, 12], [-20, 284, 11], [30, 288, 10], [62, 250, 11], [60, 204, 11], [14, 178, 9]]) REEDS.push({ x, z, r }); for (let x = -340; x < 345; x += 46) { const s = (x / 46 | 0) % 2 ? 1 : -1, z = rioZ(x) + s * 17; if (BRID.every(b => hyp(b.x - x, b.z - z) > 26) && sdIsla(x, z) < -14) REEDS.push({ x, z, r: 8.5 }); }
  for (let z = 150; z < 175; z += 22) REEDS.push({ x: rioX(z) + 9, z, r: 7 });
  const mata = (x, z, r) => { let a = 1e9, b = -1e9; for (let i = 0; i < 8; i++) { const h = terrainH(x + Math.cos(i * .785) * r, z + Math.sin(i * .785) * r); a = Math.min(a, h); b = Math.max(b, h); } if (a < WATER + .3 || b - a > r * .75 || roadD(x, z) < r * .45 || maskAt(x, z, 1) > 110 || !clear(x, z, r * .3, r * .3, .2) || Math.max(Math.abs(x), Math.abs(z)) > 345 || REEDS.some(q => hyp(q.x - x, q.z - z) < q.r + r + 16)) return false; REEDS.push({ x, z, r }); if (R() < .55) { const t = R() * TAU, r2 = r * RR(.6, .85), X = x + Math.cos(t) * (r + r2 * .55), Z = z + Math.sin(t) * (r + r2 * .55); if (terrainH(X, Z) > WATER + .3 && maskAt(X, Z, 1) < 110 && roadD(X, Z) > r2 * .4 && clear(X, Z, r2 * .3, r2 * .3, .2)) REEDS.push({ x: X, z: Z, r: r2 }); } return true; };
  for (const p of RPT) for (let i = 5; i < p.length - 2; i += 9) { const [x, z] = p[i], [a, b] = p[i + 1], l = hyp(a - x, b - z) || 1, s = R() < .5 ? 1 : -1, r = RR(5.6, 8); mata(x + (b - z) / l * (ROADW + r * .95 + 1) * s, z - (a - x) / l * (ROADW + r * .95 + 1) * s, r); }
  for (let t = 0; t < 2600 && REEDS.length < 190; t++) mata(RR(-335, 335), RR(-335, 335), RR(5.4, 8.6));
  // Matas que se tocan son un solo escondite
  REEDS.forEach((r, i) => { r.g = i; }); for (let k = 0; k < 4; k++) for (const a of REEDS) for (const b of REEDS) if (a !== b && hyp(a.x - b.x, a.z - b.z) < a.r + b.r - .5) a.g = b.g = Math.min(a.g, b.g);
  // Luces y lanchas
  for (const p of RPT) for (let i = 4; i < p.length - 2; i += 7) { const [x, z] = p[i], [a, b] = p[i + 1], l = hyp(a - x, b - z) || 1, s = i % 2 ? 1 : -1, X = x + (b - z) / l * 7.4 * s, Z = z - (a - x) / l * 7.4 * s; if (terrainH(X, Z) > WATER + .5 && clear(X, Z, .3, .3, .4)) put('farol', X, Z, { y: terrainH(X, Z), r: Math.atan2(x - X, z - Z) }); }
  for (let t = 0, n = 0; t < 500 && n < 22; t++) { const a = R() * TAU, x = Math.cos(a) * RR(300, 398), z = Math.sin(a) * RR(300, 398), h = terrainH(x, z); if (h < WATER - 1.2 && h > -7 && quay(x, z) < .1 && clear(x, z, 3, 3)) { n++; put('bote', x, z, { y: WATER, r: R() * 6, c: Math.floor(R() * 7) }); addOb({ x, z, hw: 1.5, hd: 1.5, y0: -4, y1: WATER + 1 }); } }
  yield .94;
  /* Botín: más y mejor en los sitios con nombre */
  const loot = (x, z, k, y = 60) => { const g = groundAt(x, z, y); if (g < WATER + .25 || solidAt(x, g + 1, z, .8) || PICKS.some(p => hyp(p.x - x, p.z - z) < 7)) return false; PICKS.push({ x, z, k, y: g, at: 0 }); return true; };
  const GOOD = 'mmssejuahlcvcl', MIX = 'mseijhualevvct'; loot(-215, -207, 'c'); loot(-205, 172, 'c'); loot(262, 268, 'm'); loot(392, -215, 'c'); loot(2, -286, 'j'); loot(5, -258, 'm'); loot(0, 30, 'm'); loot(9, 44, 'v');
  for (const l of LAND) { let n = 0; for (let t = 0; t < 400 && n < 15; t++) { const rx = l.hx || l.r * .8, rz = l.hz || l.r * .8, x = l.x + RR(-rx, rx), z = l.z + RR(-rz, rz); if (loot(x, z, l.n === 'Laguna' && n < 4 ? 'h' : GOOD[Math.floor(R() * GOOD.length)], R() < .4 ? 60 : terrainH(x, z) + .5)) n++; } }
  for (const x of [-250, -120, -60, 60, 150, 260]) { const z = rioZ(x); loot(x, z + 24, 'h', terrainH(x, z + 24) + .5); }
  for (let t = 0, n = 0; t < 1500 && n < 78; t++) { const x = RR(-345, 345), z = RR(-345, 345); if (loot(x, z, MIX[Math.floor(R() * MIX.length)], terrainH(x, z) + .5)) n++; }
  Scn.init(); yield 1;
}
/* En qué mata está un punto; -1 si en ninguna o si ya se quemó */
const bushAt = (x, z) => { for (let i = 0; i < REEDS.length; i++) { const r = REEDS[i]; if ((x - r.x) ** 2 + (z - r.z) ** 2 < r.r * r.r && !Scn.burnt[i]) return i; } return -1; };
const placeName = (x, z) => { for (const l of LAND) if (inL(l, x, z)) return l.n; return ''; };
