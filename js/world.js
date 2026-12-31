/* El mapa como datos: relieve en grilla, ríos, caminos, obstáculos y botín. Sale entero de una semilla fija, así que
   todos los clientes tienen el mismo mapa sin mandarse nada. El dibujo por trozos vive en terreno.js. */
const HALF = 650, WATER = -1.2, SEA = 688;            // media isla, nivel del agua, tope del mar navegable
const CS = 62.5, NC = 23, W0 = -CS * NC / 2;           // trozos: 23 x 23 de 62,5 u
const CQ = 32, HG = CS / CQ, HN = NC * CQ + 1, HF = new Float32Array(HN * HN); // grilla de alturas cada 1,95 u
const CW = 13, CD = 4, CH = 3.6;                       // un contenedor
const h2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const vnoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, z) => vnoise(x, z) * .55 + vnoise(x * 2.1 + 9, z * 2.1) * .28 + vnoise(x * 4.3, z * 4.3 + 5) * .17;
function sdIsla(x, z) { const n = (vnoise(x * .0065 + 40, z * .0065) - .5) * 74; const a = Math.abs(x) - (HALF - 200), b = Math.abs(z) - (HALF - 200); return hyp(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 200 - n * (1 - quay(x, z)); }
/* Muelle: costa recta y a pique, en el noreste */
const quay = (x, z) => smooth(470, 540, x) * smooth(-10, -70, z) * smooth(-600, -530, z);
/* Ríos: uno de oeste a este y otro que baja al sur pasando por la laguna */
const rioZ = x => -78 + 80 * Math.sin(x * .0072 + .4) + 18 * Math.sin(x * .021), rioX = z => 70 + 58 * Math.sin(z * .0098) - 70 * smooth(208, 400, z);
const FORD = [-464, -170, 150, 540]; // vados del río grande
const LAG = { x: 17, z: 410, r: 92 };
const PLZ = { x: -355, z: 300 }, CAN = { x: 205, z: 212, r: 96 }, CER = { x: -372, z: -372 }, DUN = { x: 425, z: 433, r: 200 }, FAR = { x: 0, z: 70 };
const LAND = [ // sitios con nombre: x, z, radio, altura del piso, cuánto se aplana
  { n: 'Puerto', x: 407, z: -330, hx: 215, hz: 190, h: .5, ic: 1 }, { n: 'Cerro Alto', ...CER, r: 215 }, { n: 'Centro', ...PLZ, hx: 170, hz: 150, h: .9, ic: 1 },
  { n: 'El Faro', ...FAR, hx: 72, hz: 70, h: 3.2, ic: 1 }, { n: 'Dunas', ...DUN }, { n: 'Laguna', x: 17, z: 410, r: 128 }, { n: 'Fundición', x: 0, z: -425, hx: 145, hz: 108, h: .8, ic: 1 },
  { n: 'El Bosque', x: -520, z: -20, r: 135 }, { n: 'Aeródromo', x: 440, z: 107, hx: 150, hz: 72, h: 1.4, ic: 1 }, { n: 'La Cantera', ...CAN }, { n: 'El Salar', x: -220, z: 60, r: 88 }];
/* Canchas: lugares abiertos para pelear en círculos. Acá no va ningún obstáculo suelto; la cobertura queda en el borde */
const CLR = [[0, 70, 62], [-355, 300, 62], [-262, 214, 36], [-452, 392, 36], [205, 212, 62], [-220, 60, 84], [300, -330, 52], [520, -420, 40], [470, -205, 40], [0, -372, 50], [0, -478, 40], [440, 100, 62], [350, 100, 44], [540, 100, 44], [425, 433, 60], [330, 520, 44], [520, 350, 44], [-520, -20, 46], [-372, -372, 34], [-180, 420, 46], [180, 540, 40], [-130, -300, 46], [170, -170, 40], [-560, 180, 42], [90, 280, 34]];
const cancha = (x, z, p = 0) => CLR.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < (c[2] + p) ** 2);
function rawH(x, z) {
  let h = 1.7 + (fbm(x * .0052, z * .0052) - .42) * 14 + (vnoise(x * .026, z * .026) - .5) * 1.1;
  let d = hyp(x - CER.x, (z - CER.z) * 1.08) / 220; if (d < 1.3) { d += ((vnoise(x * .0098 + 3, z * .0098) - .5) * .5 + (vnoise(x * .03, z * .03 + 8) - .5) * .08) * smooth(.06, .35, d); // el cerro, en terrazas
    if (d < 1) { const t = 46 * (1 - smooth(0, 1, d)) / 4.6, f = Math.floor(t); h = lerp(h, 1, smooth(1, .8, d)) + (f + smooth(.42, 1, t - f)) * 4.6; } }
  d = hyp(x - DUN.x, z - DUN.z) / 205; if (d < 1) { const k = 1 - smooth(.6, 1, d); h = lerp(h, 2.6 + 3 * Math.sin(x * .058 + .6 + z * .016) * Math.cos(z * .047) + .8 * Math.sin((x + z) * .1), k); }
  for (const l of LAND) if (l.hx) { const q = Math.max(Math.abs(x - l.x) - l.hx, Math.abs(z - l.z) - l.hz); if (q < 40) h = lerp(l.h, h, smooth(0, 40, q)); }
  // Medialuna del centro
  d = hyp(x - PLZ.x, z - PLZ.z) / 34; if (d < 1.35) h = (d < 1 ? -1.8 + 5.2 * Math.pow(d, 2.6) : 3.4 * (1 - smooth(1, 1.35, d))) + .9;
  // El Salar: parejo y abierto
  d = hyp(x + 220, z - 60); if (d < 125) h = lerp(.35, h, smooth(86, 125, d));
  // La Cantera: una cancha hundida con tres entradas anchas
  d = hyp(x - CAN.x, z - CAN.z); if (d < 150) { const a = Math.atan2(x - CAN.x, z - CAN.z); let op = 0; for (const e of [.55, 2.65, -1.7]) op = Math.max(op, 1 - smooth(.17, .3, Math.abs(wrapA(a - e)))); const R = lerp(9.5, 1.4, op); h = d < 100 ? .5 + (R - .5) * (.45 * smooth(62, 74, d) + .55 * smooth(82, 96, d)) : lerp(R, h, smooth(106, 150, d)); }
  for (const b of BRID) { const q = hyp(x - b.x, z - b.z); if (q < 62) h = lerp(.7, h, smooth(32, 62, q)); }
  d = hyp(x - LAG.x, z - LAG.z); if (d < LAG.r + 60) { h = lerp(.2, h, smooth(LAG.r + 4, LAG.r + 60, d)); h = lerp(-4.4, h, smooth(20, LAG.r + 2, d)); }
  const rz = rioZ(x), c = Math.abs(z - rz), w = 11 + 3 * Math.sin(x * .02 + 1); let fd = 0; for (const f of FORD) fd = Math.max(fd, 1 - smooth(20, 38, Math.abs(x - f)));
  if (c < w + 40) h = lerp(lerp(-5.4, WATER - .4, fd), h, smooth(w * .55, w + 10 + Math.max(0, h) * .9, c));
  if (z > rz && z < 690) { const k = Math.abs(x - rioX(z)); if (k < 24) h = lerp(WATER - .75 - 2.2 * smooth(.2, .8, Math.sin(z * .03)), h, smooth(4, 20, k)); }
  const s = sdIsla(x, z), q = quay(x, z); if (s > -36) { const beach = lerp(Math.min(h, 1.3 + Math.max(0, -s - 8) * .4), -7.5, smooth(-6, 74, s)); h = lerp(lerp(h, beach, smooth(-36, -4, s)), lerp(h, -7.5, smooth(-1, 2.2, s)), q); }
  return h;
}
const BRID = [{ x: -355, d: 0 }, { x: -35, d: 0 }, { x: 355, d: 0 }].map(b => ({ ...b, z: rioZ(b.x) })).concat([{ x: 0, z: 214, d: 1 }].map(b => ({ ...b, x: rioX(214) })));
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
  return [0, terrainH(0, 100), 100];
}

/* ---- caminos ---- */
const ROADS = [ // puntos de control; se suavizan. Circuitos grandes para andar de corrido
  [[-355, 128], [-355, 40], [-355, -60], [-355, -130], [-262, -196], [-140, -205], [-35, -190], [-35, -90], [-35, -30], [-14, 10]],
  [[-35, -190], [70, -270], [190, -262], [330, -238], [355, -150], [355, -60], [355, 20], [285, 60], [240, 96], [92, 112], [45, 92]],
  [[-184, 300], [-110, 232], [-10, 214], [64, 214], [112, 208]],
  [[-184, 300], [-130, 372], [-112, 456], [-20, 545], [120, 545], [226, 455], [262, 365], [324, 292], [326, 220], [306, 172]],
  [[-355, 128], [-450, 92], [-520, 120], [-580, 226], [-520, 420], [-372, 520], [-208, 520], [-112, 456]],
  [[-355, -130], [-454, -122], [-552, -190], [-580, -372], [-486, -562], [-300, -590], [-160, -500], [-104, -425], [-60, -372], [0, -372], [70, -372], [130, -330], [190, -262]],
  [[355, -150], [407, -300], [407, -470], [470, -500], [560, -440], [575, -300], [510, -205], [355, -150]], [[240, 96], [110, 20], [30, 40]], [[-46, 104], [-104, 139], [-180, 150], [-270, 150], [-355, 128]],
  [[355, 20], [440, 22], [600, 40], [596, 178], [520, 215], [425, 300], [324, 292]], [[425, 300], [480, 420], [425, 560], [300, 560], [226, 455]], [[-520, 120], [-560, 20], [-560, -90], [-454, -122]]];
const RPT = ROADS.map(r => { const c = new THREE.CatmullRomCurve3(r.map(p => new V3(p[0], 0, p[1])), false, 'centripetal'); return c.getSpacedPoints(Math.ceil(c.getLength() / 6)).map(p => [p.x, p.z]); });
/* Mapa de tipos de suelo, un texel cada 0,8 u: R distancia al asfalto, G pavimento, B arena, A verdor */
const MN = 1024, MK = new Uint8Array(MN * MN * 4), MS = CS * NC / MN;
const maskAt = (x, z, c) => { const i = clamp(((x - W0) / MS) | 0, 0, MN - 1), j = clamp(((z - W0) / MS) | 0, 0, MN - 1); return MK[(j * MN + i) * 4 + c]; };
const ROADW = 7.5, roadD = (x, z) => 5.4 - maskAt(x, z, 0) / 255 * 10.8; // <0: sobre el asfalto

/* ---- plano: qué va dónde. Cada cosa queda en la lista de su trozo ---- */
const CHUNKS = Array.from({ length: NC * NC }, (_, i) => ({ i: i % NC, j: Math.floor(i / NC), x: W0 + (i % NC + .5) * CS, z: W0 + (Math.floor(i / NC) + .5) * CS, it: [] }));
const chunkAt = (x, z) => { const i = Math.floor((x - W0) / CS), j = Math.floor((z - W0) / CS); return i < 0 || j < 0 || i >= NC || j >= NC ? null : CHUNKS[j * NC + i]; };
const put = (t, x, z, o) => { const c = chunkAt(x, z), q = { t, x, z, ...o }; if (c) c.it.push(q); return q; };
const PICKS = [], SPOTS = [], REEDS = [], TREES = [];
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
  for (let j = 0; j < MN; j++) { for (let i = 0; i < MN; i++) { const x = W0 + (i + .5) * MS, z = W0 + (j + .5) * MS, k = (j * MN + i) * 4, h = terrainH(x, z); if (h < -6) { MK[k + 1] = 0; MK[k + 2] = 255; MK[k + 3] = 0; continue; } let pv = -99; for (const l of LAND) if (l.hx) pv = Math.max(pv, -Math.max(Math.abs(x - l.x) - l.hx - 2, Math.abs(z - l.z) - l.hz - 2)); MK[k + 1] = clamp(128 + pv * 12, 0, 255); const du = Math.max(1 - smooth(.72, 1.02, hyp(x - DUN.x, z - DUN.z) / 205), 1 - smooth(74, 104, hyp(x + 220, z - 60)), .8 - smooth(60, 96, hyp(x - CAN.x, z - CAN.z))); MK[k + 2] = clamp(Math.max(du, smooth(1.5, .4, h) * smooth(-110, -26, sdIsla(x, z)), smooth(.5, -.4, h)), 0, 1) * 255; const fo = 1 - smooth(.5, 1.25, hyp(x + 520, z + 20) / 135); MK[k + 3] = clamp(fbm(x * .011 + 7, z * .011) * 1.7 - .45 + fo * .7 + smooth(3, .2, Math.abs(h - .4)) * .25 - smooth(16, 40, h) * .4, 0, 1) * 255; } if (j % 32 === 0) yield .5 + .25 * j / MN; }
  for (const pts of RPT) for (let s = 1; s < pts.length; s++) { const [ax, az] = pts[s - 1], [bx, bz] = pts[s], L = (bx - ax) ** 2 + (bz - az) ** 2 || 1, m = ROADW + 5.4; for (let j = Math.max(0, ((Math.min(az, bz) - m - W0) / MS) | 0); j <= Math.min(MN - 1, ((Math.max(az, bz) + m - W0) / MS) | 0); j++) for (let i = Math.max(0, ((Math.min(ax, bx) - m - W0) / MS) | 0); i <= Math.min(MN - 1, ((Math.max(ax, bx) + m - W0) / MS) | 0); i++) { const x = W0 + (i + .5) * MS, z = W0 + (j + .5) * MS, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L, 0, 1), d = hyp(x - ax - (bx - ax) * t, z - az - (bz - az) * t) - ROADW, k = (j * MN + i) * 4, v = clamp((5.4 - d) / 10.8, 0, 1) * 255; if (v > MK[k]) MK[k] = v; } }
  yield .78;
  const R = rng(4242), RR = (a, b) => a + R() * (b - a), C7 = () => Math.floor(R() * 7);
  const puesto = (x, z, y0) => { const it = put('puesto', x, z, { y: terrainH(x, z), c: C7() }); it.dst = dst('puesto', addOb({ x, z, hw: 2.2, hd: 2, y0, y1: terrainH(x, z) + 3 }), { it, y: it.y }).i; };
  // Puentes: anchos, para que quepan dos vehículos pesados
  for (const b of BRID) { const L = 60, W = 16, it = put('puente', b.x, b.z, { w: b.d ? L : W, d: b.d ? W : L, y: -.5, y1: .82, dir: b.d }), seg = (u, l) => addOb({ x: b.d ? b.x + u : b.x, z: b.d ? b.z : b.z + u, hw: b.d ? l / 2 : W / 2, hd: b.d ? W / 2 : l / 2, y0: -.6, y1: .82 }); seg(-22, 16); seg(22, 16); it.dst = dst('puente', seg(0, 28), { it }).i; }
  /* Puerto: islas de contenedores con calles anchas, tres patios abiertos, galpones, barco y grúas */
  { const ox = 407, oz = -330; ['SS.S.SS', '.S.S.S.', 'S...S.S', 'S.S.S.S', '.S.S..S', 'SS.S.S.'].forEach((r, j) => [...r].forEach((c, i) => { if (c !== 'S') return; let x = ox - 186 + i * 62, z = oz - 158 + j * 62; if (cancha(x, z, 2)) return; for (const [a, e] of [[0, 0], [0, 14], [0, -14], [16, 0], [-16, 0]]) if ([[-13, -5], [13, -5], [-13, 5], [13, 5], [0, 0]].every(p => roadD(x + a + p[0], z + e + p[1]) > 1.6)) { x += a; z += e; break; } const g = R() < .5 ? [[-6.6, -2.1], [6.6, -2.1], [-6.6, 2.1], [6.6, 2.1]] : [[-6.6, -2.1], [6.6, 2.1], [6.6, -2.1]]; if (![[-13, -5], [13, -5], [-13, 5], [13, 5], [0, 0]].every(p => roadD(x + p[0], z + p[1]) > 1.6)) return; g.forEach((p, q) => cont(x + p[0], z + p[1], 0, q === 0 ? 1 : 1 + Math.floor(R() * 2.6), C7())); if (clear(x - 17.8, z - 2.1, 4.5, 2.3, 0) && roadD(x - 18, z) > 2) ramp(x - 17.7, z - 2.1, 4.6, 9, CH, 1); }));
    block('galpon', 222, -478, 34, 50, .5, 9.5, { c: 0 }); ramp(222, -440, 9, 24, 9, 2, .5); block('galpon', 226, -182, 40, 30, .5, 8.5, { c: 1 }); ramp(195, -182, 8, 22, 8, 1, .5);
    block('barco', 668, -330, 26, 150, -4, 7, { b0: -8 }); ramp(637, -330, 10, 36, 6.5, 1, .5); for (let i = 0; i < 6; i++) if (i !== 3) cont(664, -380 + i * 17, 0, 1 + i % 2, i, 7); block('puenteB', 668, -272, 20, 12, 7, 18, { b0: 6 }); for (const z of [-470, -200]) put('grua', 628, z, { y: .5 }); }
  yield .8;
  /* Centro: manzanas grandes, avenidas de más de quince metros, la medialuna y dos plazas */
  { const L = LAND[2]; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const cx = L.x + i * 66, cz = L.z + j * 60; if (cancha(cx, cz, 14)) continue; const lots = R() < .5 ? [[-11.5, 0, 17, 26], [11, -7.5, 18, 11], [11, 7.5, 18, 11]] : [[0, -9.5, 40, 12], [-11.5, 8, 17, 14], [11.5, 8, 17, 14]]; for (const [dx, dz, w, d] of lots) { const x = cx + dx, z = cz + dz, g = fits(x, z, w / 2, d / 2, { pad: .5, road: 1.5, slope: 1.5 }); if (g === null) continue; const fl = 1 + Math.floor(R() * 2.8), h = fl * 3.5; block('edificio', x, z, w, d, g, g + h, { fl, c: Math.floor(R() * 8), s: Math.floor(R() * 99) }); if (fl === 1 && R() < .7) { const s = R() < .5 ? 1 : 3, rx = x + (s === 1 ? -1 : 1) * (w / 2 + 5.4); if (clear(rx, z, 5.4, 2.5, .1) && roadD(rx, z) > 1) ramp(rx, z, 4.8, 10.6, h, s, g); } } }
    ramp(-355, 354, 12, 11, 4, 2); ramp(-409, 300, 12, 11, 4, 1); for (const [x, z] of [[-238, 246], [-286, 246], [-430, 360], [-474, 360], [-482, 424]]) if (fits(x, z, 2.4, 2.2, { road: 1.5 }) !== null) puesto(x, z, -1); }
  /* Cerro Alto: casas de colores en las terrazas y mirador */
  { let n = 0; for (let t = 0; t < 6000 && n < 70; t++) { const a = R() * TAU, d = Math.sqrt(R()) * 205, x = CER.x + Math.cos(a) * d, z = CER.z + Math.sin(a) * d, w = RR(7, 10.5), dd = RR(6.5, 9); if (d < 34) continue; const g = fits(x, z, w / 2, dd / 2, { pad: 9, slope: .85, road: 4 }); if (g === null) continue; const h = 3.5 + (R() > .55 ? 3 : 0); block('casa', x, z, w, dd, g, g + h, { c: Math.floor(R() * 8), s: Math.floor(R() * 99) }); n++; } put('mirador', CER.x, CER.z, { y: terrainH(CER.x, CER.z) }); addOb({ x: CER.x, z: CER.z, hw: 3, hd: 3, y0: 30, y1: terrainH(CER.x, CER.z) + 6 }); }
  yield .84;
  /* El Faro */
  block('faro', FAR.x, FAR.z, 8, 8, 3.2, 30, {}); for (const [x, z, d] of [[0, 22, 0], [-48, 70, 1], [48, 70, 3], [0, 118, 2]]) ramp(x, z, 9, 10, 3, d); for (const [x, z] of [[-62, 14], [62, 18], [-62, 128], [62, 128]]) puesto(x, z, 0);
  /* Fundición: túneles anchos para entrar por un lado y salir por otro */
  { const g = .8; for (const [x, z, w, d, a] of [[-100, -440, 22, 56, 0], [100, -446, 22, 56, 0]]) { put('tunel', x, z, { w, d, y: g, a, h: 8 }); for (const s of [-1, 1]) addOb({ x: x + s * (w / 2 - .6), z, hw: .6, hd: d / 2, y0: g - 1, y1: g + 8 }); addOb({ x, z, hw: w / 2, hd: d / 2, y0: g + 6.8, y1: g + 8 }); ramp(x, z + d / 2 + 11, 9, 22, 8, 2, g); }
    for (const x of [-34, -11, 12, 35]) block('silo', x, -426, 9.4, 9.4, g, g + 17, {}); for (const [x, z] of [[-134, -352], [-132, -336], [132, -350], [66, -504]]) block('estanque', x, z, 10, 10, g, g + 6, {}); put('chimenea', 56, -470, { y: g }); addOb({ x: 56, z: -470, hw: 2.6, hd: 2.6, y0: 0, y1: 40 }); }
  /* Aeródromo: la pista es una cancha larga; lo demás va al borde */
  { const g = 1.4; put('pista', 440, 100, { y: g }); for (const x of [340, 392]) { put('tunel', x, 158, { w: 26, d: 22, y: g, a: 0, h: 8.5, hangar: 1 }); for (const s of [-1, 1]) addOb({ x: x + s * 12.4, z: 158, hw: .6, hd: 11, y0: 0, y1: g + 8.5 }); addOb({ x, z: 158, hw: 13, hd: 11, y0: g + 7.2, y1: g + 8.5 }); } for (const [x, z, r] of [[470, 156, .4], [562, 150, 2.2], [320, 48, 5]]) { put('avion', x, z, { y: g, r }); addOb({ x, z, hw: 2.2, hd: 2.2, y0: 0, y1: g + 2.4 }); } block('torre', 520, 166, 6, 6, g, g + 15, {}); ramp(440, 62, 12, 13, 4.2, 1); ramp(400, 138, 12, 13, 4.2, 3); }
  /* Dunas: el naufragio y rampas grandes */
  { const g = terrainH(500, 510); put('naufragio', 500, 510, { y: g }); addOb({ x: 500, z: 510, hw: 5, hd: 19, y0: g - 3, y1: g + 5.4 }); ramp(500, 481, 8, 18, 5.6, 0, terrainH(500, 472)); for (const [x, z, d] of [[360, 400, 1], [490, 440, 0], [425, 366, 0], [368, 492, 3], [440, 500, 1]]) ramp(x, z, 10, 13, 4.2, d); }
  /* La Cantera y El Salar: rampas en el borde y nada al medio */
  for (const [x, z, d] of [[205, 268, 2], [149, 212, 1], [261, 212, 3]]) ramp(x, z, 10, 12, 4, d); for (const [x, z, d] of [[-220, -8, 0], [-288, 60, 1], [-152, 60, 3], [-220, 128, 2]]) ramp(x, z, 11, 12, 3.8, d);
  yield .87;
  // Saltos junto al agua
  for (let x = -560; x < 580; x += 44) { const z = rioZ(x); for (const s of [-1, 1]) { const Z = z + s * 32; if (R() < .55 && !cancha(x, Z, 4) && fits(x + s * 6, Z, 4, 5.5, { slope: 2.2, road: 3 }) !== null) ramp(x + s * 6, Z, 8, 10, 3.4, s < 0 ? 0 : 2); } }
  // Árboles: en el bosque dejan pasar un camión entre medio; afuera van en grupos y lejos del camino
  const tree = (x, z, k, pad = 5.2, road = 5.2) => { const g = fits(x, z, .6, .6, { pad, slope: 1.8, road, wet: .5 }); if (g === null || cancha(x, z, 1)) return false; const s = RR(.95, 1.5); TREES.push(put('arbol', x, z, { y: g, k, s, r: R() * 6 })); addOb({ x, z, hw: .42, hd: .42, y0: g - 1, y1: g + 7 * s, tree: 1 }); return true; };
  for (let t = 0, n = 0; t < 1500 && n < 190; t++) { const a = R() * TAU, d = Math.sqrt(R()) * 150; if (tree(LAND[7].x + Math.cos(a) * d, LAND[7].z + Math.sin(a) * d, R() < .75 ? 0 : 1, 6.4)) n++; }
  for (const [x, z] of [[-64, 40], [64, 42], [-64, 100], [64, 100], [-312, 262], [-398, 262], [-312, 342], [-398, 342]]) tree(x, z, 2, 2);
  yield .9;
  /* Campo: en vez de sembrar obstáculos por todos lados, conjuntos separados por más de cincuenta metros. Entre uno y otro se anda de corrido */
  const roca = (x, z, s) => { const g = fits(x, z, s, s, { slope: 3, wet: -.6, pad: .2, road: 5 }); if (g === null) return false; put('roca', x, z, { y: g, s, r: R() * 6 }); addOb({ x, z, hw: s * .82, hd: s * .82, y0: g - 2, y1: g + s * 1.05 }); return true; }, SP = [];
  for (let t = 0; t < 4000 && SP.length < 165; t++) { const x = RR(-610, 610), z = RR(-610, 610); if (terrainH(x, z) < WATER + .6 || sdIsla(x, z) > -14 || LAND.some(l => l.hx && inL(l, x, z, 14)) || cancha(x, z, 12) || hyp(x - CAN.x, z - CAN.z) < 112 || inL(LAND[7], x, z) || roadD(x, z) < 5.3 || SP.some(p => hyp(p[0] - x, p[1] - z) < 54)) continue; SP.push([x, z]); const k = R(), dune = inL(LAND[4], x, z), cer = inL(LAND[1], x, z);
    if (k < .3) { const s = RR(2.2, 3.6), a = R() * TAU; if (roca(x, z, s)) { roca(x + Math.cos(a) * s * 1.9, z + Math.sin(a) * s * 1.9, s * .7); if (R() < .6) roca(x - Math.sin(a) * s * 1.75, z + Math.cos(a) * s * 1.75, s * .6); } }
    else if (k < .46 && !dune) { const a = R() < .5, L = RR(14, 22), g = fits(x, z, a ? L / 2 : .6, a ? .6 : L / 2, { slope: 1.3 }); if (g !== null) { const o = block('pirca', x, z, a ? L : 1.1, a ? 1.1 : L, g, g + 1.35, { a }), c = chunkAt(x, z).it, it = c[c.length - 1]; it.dst = dst('pirca', o, { it, y: g }).i; } }
    else if (k < .62) { const d = Math.floor(R() * 4), g = fits(x, z, 5.5, 6, { slope: 2.2, road: 4 }); if (g !== null) ramp(x, z, 9, 11, 3.6, d); }
    else if (k < .8 && !dune) { const n = 3 + Math.floor(R() * 4), kd = sdIsla(x, z) > -90 ? 2 : R() < .6 ? 1 : 0; for (let i = 0, a = R() * TAU; i < n; i++, a += 1.3) tree(x + Math.cos(a) * RR(3, 13), z + Math.sin(a) * RR(3, 13), kd, 5.6); }
    else if (k < .9 && !dune && !cer) { const a = R() < .5 ? 1 : 0; if (fits(x, z, a ? 2 : 6.5, a ? 6.5 : 2, { slope: 1.2 }) !== null) { const g = cont(x, z, a, 1, C7()); if (!a && clear(x - 11.2, z, 4.5, 2.3, 0)) ramp(x - 11, z, 4.6, 9, CH, 1, g); } }
    else { const w = RR(7, 9.5), g = fits(x, z, w / 2, 4, { slope: 1.2, pad: 4 }); if (g !== null) block('casa', x, z, w, 8, g, g + 3.5, { c: Math.floor(R() * 8), s: Math.floor(R() * 99) }); } }
  // Cajas de madera, barriles y cercas: se rompen al pasarles por encima
  const solo = (t, x, z, hw, hd, h, ex) => { const g = fits(x, z, hw, hd, { pad: .5, slope: .8, road: t === 'cerca' ? 2 : 1 }); if (g === null || cancha(x, z, -8)) return false; dst(t, addOb({ x, z, hw, hd, y0: g - .4, y1: g + h }), { y: g, ...ex }); return true; };
  for (const l of LAND) { const n = l.hx ? 8 : 4; for (let i = 0, k = 0; i < 200 && k < n; i++) { const x = l.x + RR(-1, 1) * (l.hx || l.r * .8), z = l.z + RR(-1, 1) * (l.hz || l.r * .8), s = RR(.85, 1.05); if (solo('caja', x, z, s, s, s * 2, { s, r: RR(-.12, .12) })) { k++; if (R() < .6) solo('caja', x + s * 2 + .7, z + RR(-.4, .4), s * .8, s * .8, s * 1.6, { s: s * .8, r: RR(-.2, .2) }); } }
    for (let i = 0, k = 0; i < 200 && k < (l.hx ? 6 : 3); i++) { const x = l.x + RR(-1, 1) * (l.hx || l.r * .8), z = l.z + RR(-1, 1) * (l.hz || l.r * .8); if (solo('barril', x, z, .5, .5, 1.5, { r: R() * 6 })) { k++; for (let q = 0; q < 2; q++) solo('barril', x + (q ? 1.75 : RR(-.3, .3)), z + (q ? RR(-.3, .3) : 1.75), .5, .5, 1.5, { r: R() * 6 }); } } }
  for (let i = 0, k = 0; i < 900 && k < 30; i++) { const x = RR(-590, 590), z = RR(-590, 590), a = R() < .5; if (LAND.some(l => l.hx && inL(l, x, z, 2))) continue; if (solo('cerca', x, z, a ? 3 : .2, a ? .2 : 3, 1.3, { a })) { k++; for (let q = 1; q < 3; q++) if (!solo('cerca', x + (a ? q * 7.1 : 0), z + (a ? 0 : q * 7.1), a ? 3 : .2, a ? .2 : 3, 1.3, { a })) break; } }
  for (let i = 0, k = 0; i < 300 && k < 18; i++) { const x = RR(-590, 590), z = RR(-590, 590); if (solo('barril', x, z, .5, .5, 1.5, { r: R() * 6 })) { k++; solo('barril', x + 1.75, z + .2, .5, .5, 1.5, { r: 1 }); } }
  // Totora y pasto alto: tapan a quien se mete. Un vehículo grande necesita una mata grande
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, r = LAG.r - 8, x = LAG.x + Math.cos(a) * r, z = LAG.z + Math.sin(a) * r; if (Math.abs(x - rioX(z)) > 26) REEDS.push({ x, z, r: RR(12, 15) }); } for (let x = -560; x < 580; x += 72) { const s = (x / 72 | 0) % 2 ? 1 : -1, z = rioZ(x) + s * 21; if (BRID.every(b => hyp(b.x - x, b.z - z) > 38) && FORD.every(f => Math.abs(f - x) > 26) && sdIsla(x, z) < -20) REEDS.push({ x, z, r: 11 }); }
  const mata = (x, z, r) => { let a = 1e9, b = -1e9; for (let i = 0; i < 8; i++) { const h = terrainH(x + Math.cos(i * .785) * r, z + Math.sin(i * .785) * r); a = Math.min(a, h); b = Math.max(b, h); } if (REEDS.length > 388 || a < WATER + .3 || b - a > r * .75 || roadD(x, z) < 5 && r > 9 || maskAt(x, z, 1) > 110 || !clear(x, z, r * .3, r * .3, .2) || Math.max(Math.abs(x), Math.abs(z)) > 600 || cancha(x, z, r - 4) || REEDS.some(q => hyp(q.x - x, q.z - z) < q.r + r + 11)) return false; REEDS.push({ x, z, r }); if (R() < .6) { const t = R() * TAU, r2 = r * RR(.65, .9), X = x + Math.cos(t) * (r + r2 * .5), Z = z + Math.sin(t) * (r + r2 * .5); if (terrainH(X, Z) > WATER + .3 && maskAt(X, Z, 1) < 110 && roadD(X, Z) > 3 && clear(X, Z, r2 * .3, r2 * .3, .2) && !cancha(X, Z, r2 - 4)) REEDS.push({ x: X, z: Z, r: r2 }); } return true; };
  for (const p of RPT) for (let i = 6; i < p.length - 2; i += 13) { const [x, z] = p[i], [a, b] = p[i + 1], l = hyp(a - x, b - z) || 1, s = R() < .5 ? 1 : -1, r = RR(9.2, 14); mata(x + (b - z) / l * (ROADW + r * .95 + 2) * s, z - (a - x) / l * (ROADW + r * .95 + 2) * s, r); }
  for (let t = 0; t < 9000 && REEDS.length < 386; t++) mata(RR(-590, 590), RR(-590, 590), R() < .4 ? RR(13, 18) : RR(8.5, 13));
  // Matas que se tocan son un solo escondite
  REEDS.forEach((r, i) => { r.g = i; }); for (let k = 0; k < 4; k++) for (const a of REEDS) for (const b of REEDS) if (a !== b && hyp(a.x - b.x, a.z - b.z) < a.r + b.r - .5) a.g = b.g = Math.min(a.g, b.g);
  // Luces y lanchas
  for (const p of RPT) for (let i = 4; i < p.length - 2; i += 8) { const [x, z] = p[i], [a, b] = p[i + 1], l = hyp(a - x, b - z) || 1, s = i % 2 ? 1 : -1, e = ROADW + 2.6, X = x + (b - z) / l * e * s, Z = z - (a - x) / l * e * s; if (terrainH(X, Z) > WATER + .5 && roadD(X, Z) > 1 && clear(X, Z, .3, .3, .4)) put('farol', X, Z, { y: terrainH(X, Z), r: Math.atan2(x - X, z - Z) }); }
  for (let t = 0, n = 0; t < 700 && n < 26; t++) { const a = R() * TAU, x = Math.cos(a) * RR(540, 684), z = Math.sin(a) * RR(540, 684), h = terrainH(x, z); if (h < WATER - 1.2 && h > -7 && quay(x, z) < .1 && clear(x, z, 3, 3)) { n++; put('bote', x, z, { y: WATER, r: R() * 6, c: C7() }); addOb({ x, z, hw: 1.5, hd: 1.5, y0: -4, y1: WATER + 1 }); } }
  yield .94;
  /* Botín: más y mejor en los sitios con nombre; el resto, a la orilla de los caminos, para recogerlo sin frenar */
  // Aquí solo se marcan los lugares posibles: qué cae en cada uno lo decide la semilla de la ronda (Game.loot)
  const loot = (x, z, w, y = 60) => { const g = groundAt(x, z, y); if (g < WATER + .25 || solidAt(x, g + 1, z, 1.3) || SPOTS.some(p => hyp(p.x - x, p.z - z) < 9)) return false; SPOTS.push({ x, z, w: w === 'h' ? 1 : 0, y: g }); return true; };
  const GOOD = 'mmssejuahlcvcl', MIX = 'mseijhualevvct'; loot(CER.x, CER.z + 12, 'c'); loot(PLZ.x, PLZ.z, 'c'); loot(500, 510, 'm'); loot(668, -355, 'c'); loot(CAN.x, CAN.z, 'c'); loot(-220, 60, 'm'); loot(0, -452, 'm'); loot(0, 58, 'm'); loot(11, 74, 'v');
  for (const l of LAND) { let n = 0; for (let t = 0; t < 500 && n < 17; t++) { const rx = l.hx || l.r * .8, rz = l.hz || l.r * .8, x = l.x + RR(-rx, rx), z = l.z + RR(-rz, rz); if (loot(x, z, l.n === 'Laguna' && n < 4 ? 'h' : GOOD[Math.floor(R() * GOOD.length)], R() < .4 ? 60 : terrainH(x, z) + .5)) n++; } }
  for (const x of [-520, -470, -420, -310, -200, -100, 100, 180, 250, 340, 450, 520]) for (const q of [30, -30]) { const z = rioZ(x) + q; loot(x, z, 'h', terrainH(x, z) + .5); }
  for (const p of RPT) for (let i = 7; i < p.length - 3; i += 14) { const [x, z] = p[i], [a, b] = p[i + 1], l = hyp(a - x, b - z) || 1, s = RR(-5, 5); loot(x + (b - z) / l * s, z - (a - x) / l * s, MIX[Math.floor(R() * MIX.length)], terrainH(x, z) + .5); }
  for (let t = 0, n = 0; t < 4000 && n < 190; t++) { const x = RR(-600, 600), z = RR(-600, 600); if (loot(x, z, MIX[Math.floor(R() * MIX.length)], terrainH(x, z) + .5)) n++; }
  adornos(R); Scn.init(); Nav.init(); yield 1;
}
/* Adornos sueltos por zona. Cada uno busca un lugar libre cerca del punto pedido; si no cabe, no va */
function adornos(R) {
  const dec = (n, x, z, r, hw, hd, h, sp = 26, op = {}) => { for (let t = 0; t < 90; t++) { const a = R() * TAU, d = sp * t / 90, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, g = fits(X, Z, hw, hd, { pad: 2.4, slope: 1, road: 2.2, ...op }); if (g === null || cancha(X, Z, 3) || SPOTS.some(p => hyp(p.x - X, p.z - Z) < Math.max(hw, hd) + 3.5) || REEDS.some(q => hyp(q.x - X, q.z - Z) < q.r + 2)) continue; put('dec', X, Z, { n, y: g, r }); addOb({ x: X, z: Z, hw, hd, y0: g - 1, y1: g + h }); return; } };
  dec('pileta_plaza', PLZ.x + 34, PLZ.z + 30, 0, 4, 4, 1.2, 50); dec('excavadora_abandonada', CAN.x + 100, CAN.z - 40, .0, 1.6, 4.6, 4, 60, { slope: 2.2 }); dec('manga_viento', 500, 64, .6, .5, .5, 6, 40);
  for (const [x, z] of [[600, -300], [600, -420], [560, -200], [300, -480]]) dec('monton_redes', x, z, 0, 1.7, 1.4, 1.1, 40); for (let i = 0; i < 5; i++) dec('bita', 612, -400 + i * 34, 0, .7, .5, 1.1, 14, { wet: 0 });
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, h = i % 2; dec('tronco_caido', LAND[7].x + Math.cos(a) * 80, LAND[7].z + Math.sin(a) * 80, h ? PI / 2 : 0, h ? 1 : 3.3, h ? 3.3 : 1, 1.6, 40, { slope: 1.4 }); }
  RPT.forEach((p, k) => { for (let i = 12 + k; i < p.length - 6; i += 42) { const [x, z] = p[i], [a, b] = p[i + 1], l = hyp(a - x, b - z) || 1, X = x + (b - z) / l * 11.5, Z = z - (a - x) / l * 11.5; dec('letrero_camino_' + (1 + (i + k) % 3), X, Z, Math.atan2(x - a, z - b), .5, .5, 2.8, 5, { road: 1.2, pad: .8 }); } });
}
/* En qué mata está un punto; -1 si en ninguna o si ya se quemó */
const bushAt = (x, z, m = 0) => { for (let i = 0; i < REEDS.length; i++) { const r = REEDS[i]; if ((x - r.x) ** 2 + (z - r.z) ** 2 < (r.r - m) ** 2 && r.r > m * 4 && !Scn.burnt[i]) return i; } return -1; };
const placeName = (x, z) => { for (const l of LAND) if (inL(l, x, z)) return l.n; return ''; };
