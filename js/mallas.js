/* Modelos de verdad: vehículos, escenario y objetos en archivos livianos propios (carpeta m/).
   Llegan de a poco. Mientras uno no llega, o si falla, se sigue viendo el dibujo antiguo hecho con código.
   Cada archivo: 'CRH1', cabecera JSON, geometría en gzip y texturas WebP. Hay dos juegos: .m (computador) y .l (celular); .h es el vehículo propio en detalle. */
const MDV = 5; // versión de los modelos: cambia la caché
const Mdl = { on: !window.NOREN && !/[?&]sinmodelos/.test(QS) && typeof DecompressionStream !== 'undefined' && typeof createImageBitmap !== 'undefined', E: new Map(), q: [], run: 0, got: 0, tot: 0, kb: 0, fresh: new Set(), fT: 0, deb: [], sets: [], err: 0, x: LITE ? '.l' : '.m', base: window.PB_M || 'm/' };
const TINT = () => ({ value: new THREE.Color(1, 1, 1) });

/* ---- bajar ---- */
Mdl.fetch = async url => {
  let C = null; try { C = await caches.open('carhalla-m' + MDV); const h = await C.match(url); if (h) return await h.arrayBuffer(); } catch { C = null; }
  for (let i = 0; ; i++) try { const r = await fetch(url, { cache: i ? 'reload' : 'default' }); if (!r.ok) throw Error(r.status); const c = r.clone(), b = await r.arrayBuffer(); Mdl.kb += b.byteLength / 1024; try { C?.put(url, c).catch(() => { }); } catch { } return b; } catch (e) { if (i > 1) throw e; await new Promise(r => setTimeout(r, 700 * (i + 1))); }
};
/* Pide un modelo. pr: menor número, antes sale */
Mdl.want = (n, pr = 5) => {
  let e = Mdl.E.get(n); if (e) { if (!e.st && pr < e.pr) { e.pr = pr; if (!pr) Mdl.pump(); } return e; } if (!Mdl.on) return { st: -1 };
  e = { n, st: 0, pr }; e.p = new Promise(r => { e.ok = r; }); Mdl.E.set(n, e); Mdl.q.push(e); Mdl.tot++; Mdl.pump(); return e;
};
Mdl.ready = n => { const e = Mdl.E.get(n); return e && e.st === 2 ? e : null; };
Mdl.pump = () => { while (Mdl.run < (LITE ? 6 : 10) + (Mdl.q.some(e => !e.pr) ? 3 : 0) && Mdl.q.length) { let k = 0; for (let i = 1; i < Mdl.q.length; i++) if (Mdl.q[i].pr < Mdl.q[k].pr) k = i; const e = Mdl.q.splice(k, 1)[0]; e.st = 1; Mdl.run++; Mdl.load(e).then(() => { e.st = 2; Mdl.fresh.add(e.n); }, x => { e.st = -1; Mdl.err++; console.warn('modelo', e.n, x?.message || x); }).finally(() => { Mdl.run--; Mdl.got++; e.ok(e); Mdl.pump(); }); } };
Mdl.load = async e => {
  const B = await Mdl.fetch(Mdl.base + e.n + '?v=' + MDV), dv = new DataView(B); if (dv.getUint32(0) !== 0x43524831) throw Error('formato'); const jl = dv.getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 8, jl))); let o = 8 + jl;
  const g = await new Response(new Blob([new Uint8Array(B, o, J.g)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); o += J.g; const T = [];
  for (const [i, n] of J.x.entries()) { if (!n) { T.push(null); continue; } const bm = await createImageBitmap(new Blob([new Uint8Array(B, o, n)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); o += n; T.push(Mdl.tex(bm, i === 0 || i === 3)); }
  e.J = J; e.T = T; e.L = J.l.map(l => l.map(p => ({ k: p.k, t: p.t, lo: p.lo, hi: p.hi, g: Mdl.geo(p, g) }))); e.mat = Mdl.mat(e);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of e.L[0]) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p.lo[k] + p.t[k]); hi[k] = Math.max(hi[k], p.hi[k] + p.t[k]); } e.lo = lo; e.hi = hi;
};
Mdl.tex = (img, srgb) => { const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = LITE ? 2 : 6; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
/* La geometría viene por canal y en diferencias, porque así comprime mejor */
Mdl.geo = (p, B) => {
  const n = p.nv, dl = (A, k) => { const O = new A.constructor(A.length); for (let c = 0; c < k; c++) { let v = 0; for (let i = 0; i < n; i++) { v += A[c * n + i]; O[i * k + c] = v; } } return O; };
  const q = dl(new Uint16Array(B, p.P, n * 3), 3), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = p.lo[k] + q[i * 3 + k] / 65535 * (p.hi[k] - p.lo[k]);
  const N3 = dl(new Int8Array(B, p.N, n * 3), 3), N = new Int8Array(n * 4); for (let i = 0; i < n; i++) { N[i * 4] = N3[i * 3]; N[i * 4 + 1] = N3[i * 3 + 1]; N[i * 4 + 2] = N3[i * 3 + 2]; } const U = dl(new Uint16Array(B, p.U, n * 2), 2), C = p.C >= 0 ? dl(new Uint8Array(B, p.C, n * 4), 4) : new Uint8Array(n * 4);
  const D = p.w === 2 ? new Uint16Array(B, p.I, p.ni) : new Uint32Array(B, p.I, p.ni), I = new D.constructor(p.ni); let v = 0; for (let i = 0; i < p.ni; i++) { v += D[i]; I[i] = v; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); G.setAttribute('ec', new THREE.BufferAttribute(C, 4, true)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.shared = true; return G;
};
/* Un material por modelo. ec: brillo propio en rgb; en a, si esa parte se tiñe */
Mdl.mat = (e, { tint = null, ghost = false, hoja = false } = {}) => {
  const [c, n, o] = e.T, mask = e.J.mask, M = LITE ? new THREE.MeshLambertMaterial({ map: c }) : new THREE.MeshStandardMaterial({ map: c, normalMap: n, roughnessMap: o, metalnessMap: o, aoMap: o, roughness: o ? 1 : .92, metalness: o ? 1 : 0, envMapIntensity: 1.15 }); if (mask) M.alphaTest = .42; if (ghost) Object.assign(M, { transparent: true, opacity: .3, depthWrite: false });
  const u = M.userData.tint = TINT(); if (tint !== null) u.value.set(tint); hoja ||= /arbol/.test(e.n); const auto = e.n[0] === 'v';
  M.onBeforeCompile = s => { s.uniforms.tint = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ec;varying vec4 vEc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEc=ec;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vEc;uniform vec3 tint;').replace('#include <map_fragment>', `#include <map_fragment>\n${hoja ? '{float vd=length(vViewPosition);if(vd<11.&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(5.5,11.,vd))discard;}' : ''}diffuseColor.rgb${LITE ? (auto ? '=pow(diffuseColor.rgb,vec3(.7))*1.35;' : '=pow(diffuseColor.rgb,vec3(.86))*1.12;') : auto ? '*=1.18;' : '*=1.;'}diffuseColor.rgb*=mix(vec3(1.),tint,step(.5,vEc.a));`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vEc.rgb*mix(vec3(1.),tint,step(.5,vEc.a))*7.;'); };
  M.customProgramCacheKey = () => 'mdl' + !!hoja + auto; return M;
};
/* Une las piezas de un nivel en una sola malla. f(pieza) puede dar otra matriz, o false para saltarla */
Mdl.join = (ps, f) => {
  const L = ps.map(p => [p, f ? f(p) : null]).filter(q => q[1] !== false); if (L.length === 1 && !L[0][1] && !L[0][0].t.some(v => v)) return L[0][0].g; let nv = 0, ni = 0; for (const [p] of L) { nv += p.g.attributes.position.count; ni += p.g.index.count; }
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Uint16Array(nv * 2), C = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, q = 0; const a = new V3(), nm = new THREE.Matrix3();
  for (const [p, m] of L) { const A = p.g.attributes, n = A.position.count, X = m || new THREE.Matrix4().makeTranslation(...p.t); nm.getNormalMatrix(X); for (let i = 0; i < n; i++) { a.fromArray(A.position.array, i * 3).applyMatrix4(X).toArray(P, (v + i) * 3); a.set(A.normal.array[i * 4], A.normal.array[i * 4 + 1], A.normal.array[i * 4 + 2]).applyMatrix3(nm).normalize(); N[(v + i) * 4] = a.x * 127; N[(v + i) * 4 + 1] = a.y * 127; N[(v + i) * 4 + 2] = a.z * 127; } U.set(A.uv.array, v * 2); C.set(A.ec.array, v * 4); const ix = p.g.index.array; for (let i = 0; i < ix.length; i++) I[q++] = ix[i] + v; v += n; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); G.setAttribute('ec', new THREE.BufferAttribute(C, 4, true)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.shared = true; return G;
};

/* ---- escenario: qué modelo reemplaza a cada cosa del plano, con las mismas medidas con que se choca ---- */
const MXF = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new V3(sx, sy, sz));
const CASA = [[1, 3.5, 8.4, 7.8], [2, 6.5, 9.2, 8.4], [3, 6.5, 7.2, 7.6], [4, 3.5, 10.2, 8.6]], EDIF = { 1: [17, 26, 7], 2: [18, 11, 10.5], 3: [40, 12, 7], 4: [17, 14, 3.5] }, HERE = o => Math.abs(o.x - 668) < 45 && Math.abs(o.z + 330) < 90;
/* Devuelve [[modelo, matriz], …] o null si esa cosa se sigue dibujando con código */
Mdl.plan = o => {
  const { x, y, z } = o; switch (o.t) {
    case 'cont': return [['contenedor_largo_' + ['rojo', 'verde_petroleo', 'mostaza', 'mostaza', 'verde_petroleo', 'verde_petroleo', 'rojo'][o.c], MXF(x, y, z, (o.rot ? 0 : PI / 2) + (o.v % 2 ? PI : 0), CD / 2.44, CH / 2.6, CW / 12.2)]];
    case 'ramp': { if (HERE(o)) return []; const [n, w, h, l] = hyp(x + 220, z - 60) < 110 ? ['rampa_salar', 11, 3.8, 12] : o.h > 4.6 ? ['rampa_rio', 10, 5.8, 13] : o.w < 6 ? ['rampa_techo', 5.2, 2.6, 7.2] : o.h > 3.1 ? ['rampa_media', 8, 3.6, 9] : ['rampa_baja', 8, 1.9, 9], D = [[0, 1], [1, 0], [0, -1], [-1, 0]][o.dir]; return [[n, MXF(x - D[0] * o.len / 2, y, z - D[1] * o.len / 2, [0, PI / 2, PI, -PI / 2][o.dir], o.w / w, o.h / h, o.len / l)]]; }
    case 'casa': { const h = o.y1 - y, two = h > 5, C = two ? (o.w < 8.3 ? CASA[2] : CASA[1]) : (o.w < 9.3 ? CASA[0] : CASA[3]); return [['casa_cerro_' + C[0], MXF(x, y, z, o.s % 2 ? PI : 0, o.w / C[2], h / C[1], o.d / C[3])]]; }
    case 'edificio': { const h = o.y1 - y, f = o.fl, big = o.w > 30, deep = o.d > 20, one = (k, cx, cz, w, d, ry = 0) => ['edificio_' + k, MXF(x + cx, y, z + cz, ry + (o.s % 2 ? PI : 0), w / EDIF[k][0], h / EDIF[k][2], d / EDIF[k][1])]; if (big) return f === 2 ? [one(3, 0, 0, o.w, o.d)] : [-1, 1].map(s => one(f === 1 ? 4 : 2, s * o.w / 4, 0, o.w / 2, o.d)); if (deep) return f === 2 ? [one(1, 0, 0, o.w, o.d)] : [-1, 1].map(s => one(f === 1 ? 4 : 2, 0, s * o.d / 4, o.w, o.d / 2)); return [one(f === 1 ? 4 : 2, 0, 0, o.w, o.d)]; }
    case 'galpon': return [['galpon', o.d > o.w ? MXF(x, y, z, 0, o.w / 34, (o.y1 - y) / 9, o.d / 50) : MXF(x, y, z, PI / 2, o.d / 34, (o.y1 - y) / 9, o.w / 50)]];
    case 'barco': return [['barco', MXF(x, .5, z)]]; case 'puenteB': return HERE(o) ? [] : null;
    case 'puente': { const r = o.dir ? PI / 2 : 0, P = v => o.dir ? [x + v, z] : [x, z + v], ro = o.dst !== undefined && Scn.brk[o.dst]; return [[ro ? 'puente_roto' : 'puente', MXF(x, .82, z, r)], ...[-19, 19].map(v => ['pilar_puente', MXF(P(v)[0], .25, P(v)[1], r)])]; }
    case 'tunel': return [o.hangar ? ['hangar', MXF(x, y, z, 0, o.w / 26, o.h / 8.5, o.d / 22)] : ['tunel', MXF(x, y, z, 0, o.w / 22, o.h / 8, o.d / 56)]];
    case 'silo': return [['silo', MXF(x, y, z)]]; case 'estanque': return [['estanque', MXF(x, y, z)]]; case 'chimenea': return [['chimenea', MXF(x, y, z)]]; case 'faro': return [['faro', MXF(x, y, z)]]; case 'grua': return [['grua_portico', MXF(x, y, z)]]; case 'mirador': return [['mirador', MXF(x, y, z)]];
    case 'avion': return [['avion_viejo', MXF(x, y, z, o.r)]]; case 'naufragio': return [['naufragio_proa', MXF(x, y - .3, z - 5.8, PI)], ['naufragio_popa', MXF(x, y - .3, z + 11, PI)]]; case 'bote': return [['bote', MXF(x, WATER - .4, z, o.r, 1.15, 1.15, 1.15)]];
    case 'arbol': return [[['arbol_2', 'arbol_3', 'arbol_1'][o.k], MXF(x, y, z, o.r, o.s * [1.02, 1.35, 1.1][o.k], o.s * [1.12, 1.35, 1.1][o.k], o.s * [1.02, 1.35, 1.1][o.k])]];
    case 'roca': return [o.s < 1.7 ? ['roca_chica', MXF(x, y, z, o.r, o.s * .98, o.s * .95, o.s * 1.1)] : ['roca_grande', MXF(x, y, z, o.r, o.s / 3, o.s / 3.05, o.s / 2.6)]];
    case 'pirca': { const L = o.a ? o.w : o.d, n = Math.max(1, Math.round(L / 5)), ro = Scn.brk[o.dst]; return Array.from({ length: n }, (_, i) => { const u = (i + .5) / n * L - L / 2; return [ro ? 'pirca_roto' : 'pirca', MXF(o.a ? x + u : x, y - .05, o.a ? z : z + u, (o.a ? 0 : PI / 2) + (i % 2 ? PI : 0), L / n / 5, 1.35, 1.45)]; }); }
    case 'puesto': return [[Scn.brk[o.dst] ? 'puesto_mercado_roto' : 'puesto_mercado', MXF(x, y, z, 0, 1.45, 1.2, 1.7)]];
    case 'farol': return [['poste_luz', MXF(x, y - .2, z, o.r, 1.3, 1.3, 1.3)]]; case 'dec': return [[o.n, MXF(x, y, z, o.r || 0, o.s || 1, o.s || 1, o.s || 1)]];
  } return null;
};
/* Orden de llegada: primero lo que más se ve */
const MESC = ['contenedor_largo_rojo', 'contenedor_largo_verde_petroleo', 'contenedor_largo_mostaza', 'edificio_1', 'edificio_2', 'edificio_3', 'edificio_4', 'casa_cerro_1', 'casa_cerro_4', 'casa_cerro_2', 'casa_cerro_3', 'arbol_2', 'arbol_3', 'arbol_1', 'roca_grande', 'roca_chica', 'rampa_media', 'rampa_baja', 'rampa_techo', 'rampa_salar', 'rampa_rio', 'caja_recogible', 'caja_madera', 'barril', 'cerca', 'pirca', 'puesto_mercado', 'poste_luz', 'puente', 'pilar_puente', 'faro', 'misil', 'sierra', 'mina', 'cohete_castillo', 'carga_tronadura', 'paracaidas', 'pasto_alto', 'galpon', 'barco', 'grua_portico', 'tunel', 'hangar', 'silo', 'estanque', 'chimenea', 'mirador', 'avion_viejo', 'naufragio_proa', 'naufragio_popa', 'bote', 'muro_adobe', 'posta', 'volantin', 'chatarra', 'pirca_roto', 'puesto_mercado_roto', 'puente_roto', 'muro_adobe_roto', 'caja_madera_roto', 'barril_roto', 'cerca_roto', 'pileta_plaza', 'letrero_camino_1', 'letrero_camino_2', 'letrero_camino_3', 'manga_viento', 'tronco_caido', 'excavadora_abandonada', 'monton_redes', 'bita'];
const eN = n => 'e/' + n + Mdl.x;
/* Lo que va dentro de un trozo. Se llama al armarlo: si falta un modelo, esa cosa va dibujada con código y el trozo se rehace cuando llega */
Mdl.near = o => { if (!Mdl.on) return null; const L = Mdl.plan(o); if (!L) return null; const R = []; let falta = false; for (const [n, m] of L) { const e = Mdl.ready(eN(n)); if (!e) { falta = true; Mdl.want(eN(n), 3.5); } else if (!falta) R.push(Mdl.rec(e, m)); } if (falta) return null; if (!L.length && !(Mdl.ready(eN('barco')))) return null; return R; };
Mdl.rec = (e, m) => { Mdl.set(e); const s = m.getMaxScaleOnAxis(), c = new V3((e.lo[0] + e.hi[0]) / 2, (e.lo[1] + e.hi[1]) / 2, (e.lo[2] + e.hi[2]) / 2).applyMatrix4(m), r = hyp(e.hi[0] - e.lo[0], e.hi[1] - e.lo[1], e.hi[2] - e.lo[2]) / 2 * s; return { e, m: m.elements, c, r }; };
/* Bajo casas y edificios va un zócalo, porque el suelo no siempre es parejo */
Mdl.base2 = (b, o) => { if (o.t === 'casa' || o.t === 'edificio') b.mt(.95, 0, 0, 3).box(o.w - .1, 3.2, o.d - .1, 0x6f655c, o.x, o.y - 1.55, o.z); else if (o.t === 'ramp') b.mt(.95).box(o.dir % 2 ? o.len - .1 : o.w - .2, 2.4, o.dir % 2 ? o.w - .2 : o.len - .1, 0x5a4c42, o.x, o.y - 1.24, o.z); };
/* Mallas repetidas: una cerca y una lejos por modelo */
Mdl.set = e => { if (e.I) return; const roto = /_roto/.test(e.n), mk = (g, mt = e.mat) => { const m = new THREE.InstancedMesh(g, mt, 48); m.castShadow = !LITE; m.receiveShadow = !LITE; m.frustumCulled = false; m.count = 0; m.matrixAutoUpdate = false; Stream.scene.add(m); return m; }; const g0 = roto ? Mdl.tirado(e) : Mdl.join(e.L[0]); e.I = [mk(g0), e.J.imp ? mk(Mdl.caja(e.J.imp), Mdl.mat({ n: e.n, J: {}, T: [e.T[3], null, null] })) : e.L[1] ? mk(Mdl.join(e.L[1])) : null]; const r = hyp(e.hi[0] - e.lo[0], e.hi[1] - e.lo[1], e.hi[2] - e.lo[2]) / 2; e.d1 = clamp(r * 7, 34, 150) * (LITE ? .5 : 1); Mdl.sets.push(e); };
/* De lejos, lo que es casi una caja se ve como una caja con sus cuatro lados y el techo pegados */
Mdl.caja = ({ x0, x1, z0, z1, h }) => { const P = [], N = [], U = [], I = [], C = (a, b, c, d, n, k) => { const v = P.length / 3, u = (k % 3) / 3, w = Math.floor(k / 3) / 2, e = .004; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) N.push(...n, 0); U.push(u + e, w + e, u + 1 / 3 - e, w + e, u + 1 / 3 - e, w + .5 - e, u + e, w + .5 - e); I.push(v, v + 3, v + 2, v, v + 2, v + 1); };
  C([x0, h, z1], [x1, h, z1], [x1, 0, z1], [x0, 0, z1], [0, 0, 1], 0); C([x1, h, z0], [x0, h, z0], [x0, 0, z0], [x1, 0, z0], [0, 0, -1], 1); C([x1, h, z1], [x1, h, z0], [x1, 0, z0], [x1, 0, z1], [1, 0, 0], 2); C([x0, h, z0], [x0, h, z1], [x0, 0, z1], [x0, 0, z0], [-1, 0, 0], 3); C([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, 1, 0], 4);
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N.map(v => v * 127)), 4, true)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setAttribute('ec', new THREE.BufferAttribute(new Uint8Array(80), 4, true)); G.setIndex(I); G.shared = true; return G; };
/* Escombros quietos: los mismos pedazos, botados por el suelo */
Mdl.tirado = e => { if (/puente_roto/.test(e.n)) return Mdl.join(e.L[0], p => { const z = p.t[2]; if (Math.abs(z) > 15.5) return null; const R = rng(Math.round(z * 10) + 99); return new THREE.Matrix4().compose(new V3(p.t[0] + (R() - .5) * 3, -1.6 - R() * 1.2, z * .82), new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - .5) * .7, (R() - .5) * .3, (R() - .5) * .8)), new V3(1, 1, 1)); }); const R = rng(e.n.length * 31), h = e.hi[1]; return Mdl.join(e.L[0], p => { const f = 1 + R() * .5, s = Math.min(p.hi[0] - p.lo[0], p.hi[1] - p.lo[1], p.hi[2] - p.lo[2]) / 2; return new THREE.Matrix4().compose(new V3(p.t[0] * f + (R() - .5) * h * .5, s + .03, p.t[2] * f + (R() - .5) * h), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.hi[1] - p.lo[1] > s * 3 ? PI / 2 * (R() < .5 ? 1 : -1) + (R() - .5) * .3 : (R() - .5) * .4, R() * 6, (R() - .5) * .4)), new V3(1, 1, 1)); }); };
const MFR = new THREE.Frustum(), MPM = new THREE.Matrix4(), MSP = new THREE.Sphere();
Mdl.push = (im, el) => { if (im.count >= im.instanceMatrix.count) { const o = im.instanceMatrix, a = new Float32Array(o.array.length * 2); a.set(o.array); im.instanceMatrix.dispose?.(); im.dispose(); im.instanceMatrix = new THREE.InstancedBufferAttribute(a, 16); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } im.instanceMatrix.array.set(el, im.count++ * 16); };
Mdl.frame = dt => {
  if (!Mdl.on) return; const c = cam.position;
  // Lo recién llegado: rehacer los trozos que lo usan
  if (Mdl.fresh.size && (Mdl.fT -= dt) <= 0) { Mdl.fT = G.in && G.phase === 'fight' ? 2.5 : .8; const F = Mdl.fresh; Mdl.fresh = new Set(); Mdl.swap(F); for (const ci of Stream.live.keys()) if (CHUNKS[ci].it.some(o => { const p = Mdl.plan(o); return p && (p.length ? p.some(q => F.has(eN(q[0]))) : F.has(eN('barco'))); })) Stream.dirty.add(ci); }
  cam.updateMatrixWorld(); MFR.setFromProjectionMatrix(MPM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const e of Mdl.sets) { e.I[0].count = 0; if (e.I[1]) e.I[1].count = 0; }
  const sh = LITE ? 0 : QL[Qual.lv].sr * .9, k = Qual.lv === 0 && !LITE ? .65 : 1, far = Stream.R + 60;
  for (const ci of Stream.live.keys()) { const L = CHUNKS[ci].inst; if (L) for (const p of L) { const d = hyp(p.c.x - c.x, p.c.y - c.y, p.c.z - c.z) - p.r; if (d > (p.r < 1.6 ? 105 : far)) continue; MSP.center = p.c; MSP.radius = p.r; if (!MFR.intersectsSphere(MSP) && d > sh) continue; const I = p.e.I; Mdl.push(I[1] && d > p.e.d1 * k ? I[1] : I[0], p.m); } }
  for (const e of Mdl.sets) for (const m of e.I) if (m) { m.visible = m.count > 0; if (m.count) { const a = m.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, m.count * 16); a.needsUpdate = true; } }
  if (Mdl.kites.length) Mdl.stepKites(dt);
  // Pedazos volando
  for (const d of Mdl.deb) { d.l -= dt; if (d.l <= 0) { Stream.scene.remove(d.m); continue; } if (d.q) { if (d.l < 1) d.m.position.y -= dt * .7; continue; } const p = d.m.position; d.v.y -= 21 * dt; p.addScaledVector(d.v, dt); d.m.rotateX(d.w.x * dt); d.m.rotateZ(d.w.z * dt); const g = Math.max(terrainH(p.x, p.z), WATER - 1.2) + d.r; if (p.y < g) { p.y = g; if (d.v.y < -4) { d.v.y *= -.34; d.v.x *= .6; d.v.z *= .6; d.w.multiplyScalar(.55); } else d.q = 1; } } if (Mdl.deb.length) Mdl.deb = Mdl.deb.filter(d => d.l > 0);
};
/* Suelta los pedazos de algo que se rompe. f: hacia dónde salen */
Mdl.burst = (n, m, f, pw, life, cual) => { const e = Mdl.on && Mdl.ready(eN(n)); if (e) Mdl.pieces(e, m, f, pw, life, cual, n === 'chatarra' ? .2 : 1); };
Mdl.pieces = (e, m, f = [0, 0, 0], pw = 6, life = 7, cual = null, jt = 1) => {
  const mx = LITE ? 12 : 46, P = new V3(), Q = new THREE.Quaternion(), S = new V3(); m.decompose(P, Q, S); if (FX.far(P.x, P.y, P.z, 120)) return;
  for (const p of e.L[0]) { if (cual && !cual(p)) continue; if (Mdl.deb.length >= mx) { const o = Mdl.deb.shift(); Stream.scene.remove(o.m); } const o = new THREE.Mesh(p.g, e.mat); o.castShadow = !LITE; o.receiveShadow = !LITE; o.position.fromArray(p.t).multiplyScalar(jt).applyMatrix4(m); o.quaternion.copy(Q); o.scale.copy(S); Stream.scene.add(o); const dx = o.position.x - P.x, dz = o.position.z - P.z, l = hyp(dx, dz) || 1; Mdl.deb.push({ m: o, l: life + rnd(2), r: Math.min(p.hi[0] - p.lo[0], p.hi[1] - p.lo[1], p.hi[2] - p.lo[2]) * S.x * .45, v: new V3(dx / l * rnd(pw) + f[0] + rnd(-2, 2), rnd(pw * .5, pw * 1.3), dz / l * rnd(pw) + f[2] + rnd(-2, 2)), w: new V3(rnd(-7, 7), 0, rnd(-7, 7)) }); }
};

/* ---- cosas sueltas que cambian de malla al llegar su modelo ---- */
Mdl.swap = F => {
  for (const [t, n, k] of [['caja', 'caja_madera', [2, 2, 2]], ['barril', 'barril', [1.66, 1.66, 1.66]], ['cerca', 'cerca', [2, 1.12, 1.6]]]) { const e = F.has(eN(n)) && Mdl.ready(eN(n)), M = Scn.M[t]; if (e && M) { M.m.geometry = Mdl.join(e.L[0]); M.m.material = e.mat; M.k = k; Scn.pd = true; } }
  if (F.has(eN('caja_recogible'))) Mdl.crates(); if (F.has(eN('pasto_alto')) && !LITE) Mdl.pasto();
};
Mdl.crates = () => { const e = Mdl.ready(eN('caja_recogible')); if (!e) return; const g = Mdl.join(e.L[0]).clone(); g.translate(0, -.6, 0); g.scale(1.2, 1.2, 1.2); g.shared = true;
  for (const k in crates) { const m = crates[k]; if (m.nu) continue; m.nu = 1; m.ic = new THREE.InstancedMesh(Mdl.quad(k), Mdl.icM ||= new THREE.MeshBasicMaterial({ map: AT.tex, transparent: true, alphaTest: .1, depthWrite: false, toneMapped: false, color: 0xdddddd }), m.cap); m.ic.frustumCulled = false; m.ic.count = 0; Stream.scene.add(m.ic); m.geometry.dispose(); m.geometry = g; m.material = Mdl.mat(e, { tint: ITEMS[k].col }); } };
Mdl.quad = k => { const [a0, b0, a1, b1] = AT.r['y' + k] || AT.r['x' + k], g = new THREE.PlaneGeometry(1.15, 1.15); g.attributes.uv.array.set([a0, b1, a1, b1, a0, b0, a1, b0]); return g; };
/* Pasto alto con hojas de verdad; usa el mismo movimiento de antes */
Mdl.pasto = () => { const e = Mdl.ready(eN('pasto_alto')); if (!e || World.gRn) return; const s = e.L[0][0].g, p = s.attributes.position, n = p.count, P = new Float32Array(n * 3), T = new Float32Array(n), N = new Float32Array(n * 3), H = e.hi[1]; for (let i = 0; i < n; i++) { P[i * 3] = p.getX(i) * 1.55; P[i * 3 + 1] = p.getY(i) / H * 3.05; P[i * 3 + 2] = p.getZ(i) * 1.55; T[i] = p.getY(i) / H; N[i * 3 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('tp', new THREE.BufferAttribute(T, 1)); g.setAttribute('uv', s.attributes.uv); g.setIndex(s.index); g.shared = true; World.gRn = g; World.mRn = World.vm('vec3(.26,.36,.17)', 'vec3(.92,1.18,.6)', true, e.T[0]); for (const ci of Stream.live.keys()) if (CHUNKS[ci].reed) Stream.dirty.add(ci); };
/* Proyectiles y especiales: [modelo, giro, escala] */
const MPR = { m: ['misil', 0, 1.55], s: ['sierra', PI / 2, 1.75], i: ['mina', 0, 2.25], c: ['cohete_castillo', 0, 1.35], k: ['carga_tronadura', 0, 2.2], o: 1 };
/* Lámina de manchas: sangre, aceite, quemado y huellas */
Mdl.calcos = async () => { if (!Mdl.on) return; try { const t = new THREE.Texture(await imgOf('ui/fx')); t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; FX.mesh.material.uniforms.h.value = t; FX.hoja = t; } catch { } try { const t = Mdl.tex(await imgOf('ui/calcos'), true), u = FX.marks.material.uniforms; u.m.value = t; u.on.value = 1; const g = new THREE.PlaneGeometry(2.7, 2.7).rotateX(-PI / 2); g.attributes.uv.array.set([.252, .252, .498, .252, .252, .498, .498, .498]); g.shared = true; Mdl.oil = [g, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .12, metalness: .2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })]; if (LITE) Mdl.oil[1] = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); } catch { } };
Mdl.proj = k => { if (k === 'o') return Mdl.oil; const [n, rz, s] = MPR[k], e = Mdl.ready(eN(n)); if (!e) return null; if (!e.pg) { const g = Mdl.join(e.L[0]).clone(); if (rz) g.rotateZ(rz); g.scale(s, s, s); g.shared = true; e.pg = g; } return [e.pg, e.mat]; };
Mdl.solo = (n, tint) => { const e = Mdl.ready(eN(n)); if (!e) return null; e.g1 ||= Mdl.join(e.L[0]); let mt = e.mat; if (tint !== undefined) { e.tm ||= {}; mt = e.tm[tint] ||= Mdl.mat(e, { tint }); } const m = new THREE.Mesh(e.g1, mt); m.castShadow = m.receiveShadow = !LITE; return m; };

/* Al reventar salen sus propias ruedas y armas, y chatarra */
Mdl.wreck = b => { if (!Mdl.on || !b.mdl || FX.far(b.x, b.y, b.z, 120)) return; const m = b.mdl, e = m.nu && Mdl.ready(vKey(b.ch, tonoDe(b)) + Mdl.x), M = MXF(b.x, b.y + .3, b.z, b.h, m.sc || 1, m.sc || 1, m.sc || 1); if (e) Mdl.pieces(e, M, [b.vx * .3, 0, b.vz * .3], 9, 8, p => p.k && p.k !== 'piloto'); Mdl.burst('chatarra', MXF(b.x, b.y + .6, b.z, b.h, .9, .9, .9), [b.vx * .3, 0, b.vz * .3], 9, 8, p => Math.random() < (LITE ? .3 : .6)); };

/* Vista aérea: un volantín sube sobre El Volantín y se queda mirando unos segundos */
Mdl.kites = []; Mdl.kite = b => { const e = Mdl.on && Mdl.ready(eN('volantin')); if (!e) return; const m = new THREE.Mesh(Mdl.join(e.L[0]), e.mat); m.scale.setScalar(1.9); Stream.scene.add(m); Mdl.kites.push({ b, m, t: 0 }); };
Mdl.stepKites = dt => { for (const k of Mdl.kites) { k.t += dt; const u = smooth(0, 1.2, k.t), w = World.t.value; k.m.position.set(k.b.x + Math.sin(w * 1.3) * 1.6, k.b.y + 3 + u * 9, k.b.z + Math.cos(w * .9) * 1.6); k.m.rotation.set(-.35 + Math.sin(w * 2.1) * .15, Math.atan2(cam.position.x - k.m.position.x, cam.position.z - k.m.position.z), Math.sin(w * 1.7) * .3); if (k.t > 6 || k.b.hp <= 0) { Stream.scene.remove(k.m); k.fin = 1; } } Mdl.kites = Mdl.kites.filter(k => !k.fin); };

/* ---- vehículos ---- */
/* Largo y ancho máximos por tipo, para que calcen con los círculos con que se choca */
const MTAM = { moto: [3.2, 2.05], medio: [4.35, 2.45], pesado: [5.1, 2.65] };
const TONOS = ['Brutal', 'Loca'], vKey = (ci, tn) => 'v/' + CHARS[ci].id + (tn ? '-l' : '-b');
const hashS = s => { let h = 7; for (const c of String(s)) h = h * 31 + c.charCodeAt(0) | 0; return h >>> 0; };
/* Tono de cada uno: el tuyo lo eliges, el de los demás llega con ellos, los bots salen de su nombre */
const tonoDe = b => { const r = root(b.id); return r === Net.uid ? G.tn || 0 : isBot(r) ? hashS(r + G.seed) % 2 : Net.P.get(r)?.tn || 0; };
Mdl.bike = (ci, tn, hi) => {
  const k = vKey(ci, tn), M = Mdl.ready(k + Mdl.x) || hi && Mdl.ready(k + '.l'); if (!M) return null; const Hq = hi && !LITE && Mdl.ready(k + '.h') || null, S = Hq || M, id = CHARS[ci].id, tp = CHARS[ci].tipo;
  if (!M.sc) { const L = M.hi[2] - M.lo[2], W = M.hi[0] - M.lo[0]; M.sc = clamp(Math.min(MTAM[tp][0] / L, MTAM[tp][1] / W), .62, 1.05); M.fg = Mdl.join(M.L[1]); }
  const rt = new THREE.Group(), tilt = new THREE.Group(), m = { root: rt, tilt, nu: 1, key: k + (Hq ? 'h' : M.n.endsWith(Mdl.x) ? 'm' : 'l'), spin: 0, col: CHARS[ci].col, sc: M.sc, st: [], w: [], near: [], own: null }; rt.add(tilt); rt.scale.setScalar(M.sc);
  const mesh = p => { const o = new THREE.Mesh(p.g, S.mat); o.castShadow = true; o.receiveShadow = !LITE; o.position.fromArray(p.t); return o; }, by = n => S.L[0].find(p => p.k === n), hq = by('horquilla');
  for (const p of S.L[0]) { if (p.k === 'horquilla') continue; const o = mesh(p); if (/^rueda_D/.test(p.k)) { const g = new THREE.Group(), pv = p.k === 'rueda_D' && hq ? hq.t : p.t; g.position.fromArray(pv); o.position.set(p.t[0] - pv[0], p.t[1] - pv[1], p.t[2] - pv[2]); if (p.k === 'rueda_D' && hq) { const q = mesh(hq); q.position.set(0, 0, 0); g.add(q); } g.add(o); m.st.push(g); m.w.push([o, p.hi[1]]); tilt.add(g); m.near.push(g); continue; } if (/^rueda/.test(p.k)) m.w.push([o, p.hi[1]]); else if (p.k === 'piloto') m.rider = o; else if (p.k === 'gun' || p.k === 'alt') { m[p.k] = o; o.rotation.order = 'YXZ'; } tilt.add(o); m.near.push(o); }
  if (m.w.length > 2) m.car = 1; m.rider ||= new THREE.Object3D(); m.gun ||= new THREE.Object3D(); m.alt ||= new THREE.Object3D(); const gp = by('gun'); m.boca = gp ? [gp.t[0] * M.sc, gp.t[1] * M.sc, gp.t[2] * M.sc] : null;
  m.legR = new THREE.Mesh(Mdl.guante(), MBIKE); m.legR.position.set(0, .95, 0); m.legR.visible = false; tilt.add(m.legR); m.far = new THREE.Mesh(M.fg, M.mat); m.far.castShadow = !LITE; m.far.visible = false; tilt.add(m.far); return m;
};
Mdl.guante = () => { if (Mdl.gg) return Mdl.gg; const l = new Build(); l.mt(.35, .8); for (let i = 0; i < 9; i++) l.tor(.12, .022, STEEL, 0, 0, .1 + i * .13, 0, 0, 0, 14, TAU, 1, 1, 1, 6); l.mt(.4, .1).ball(.34, 0xe2302f, 0, 0, 1.45, 1, .95, 1.1, 18); l.ball(.15, 0xe2302f, -.26, .1, 1.32, 1, 1, 1.2, 12); l.mt(.5).cyl(.23, .16, 0xf6e7c8, 0, 0, 1.12, PI / 2, 0, 0, 18); Mdl.gg = l.geo(); Mdl.gg.shared = true; return Mdl.gg; };
/* Deja puesto el modelo que corresponde, y lo pide si no ha llegado */
Mdl.sync = b => {
  if (!Mdl.on) return; const tn = tonoDe(b), k = vKey(b.ch, tn), me = b === G.me; if (b.mk0 !== k) { b.mk0 = k; Mdl.want(k + Mdl.x, me ? 0 : 2); if (me && !LITE) Mdl.want(k + '.h', 1); }
  const w = k + (me && !LITE && Mdl.ready(k + '.h') ? 'h' : 'm'); if (b.mdl.key === w || !Mdl.ready(k + Mdl.x)) return; const n = Mdl.bike(b.ch, tn, me); if (!n) return; const o = b.mdl; n.spin = o.spin; n.root.visible = o.root.visible; scene.remove(o.root); if (!o.nu) o.root.traverse(q => q.geometry && !q.geometry.shared && q.geometry.dispose()); if (b.cm) { b.cm = null; } b.mdl = n; scene.add(n.root);
};
/* Fantasma: el mismo material, pero translúcido */
Mdl.ghost = o => o.material.userData.gh ||= (() => { const s = [...Mdl.E.values()].find(e => e.mat === o.material); return s ? Mdl.mat(s, { ghost: true }) : GHOST; })();
/* Movimiento de las piezas de un vehículo nuevo */
Mdl.pose = (b, m, giro, k, dn) => {
  for (const o of m.st) o.rotation.y = giro; for (const [o, r] of m.w) o.rotation.x = m.spin * .476 / Math.max(r * m.sc, .15) % TAU; m.rider.rotation.z = -b.lean * (m.car ? .12 : .2) + Math.sin(World.t.value * 9 + b.x) * .008 * Math.min(b.spd, 20) / 20; m.rider.rotation.y = clamp(wrapA(b.ay - b.h), -.5, .5) * .3;
  m.legR.visible = k > .02; if (k > .02) { m.legR.scale.set(1.15, 1.15, Math.max(k, .05) * 1.6); m.legR.rotation.y = wrapA(b.ay - b.h); } const y = wrapA(b.ay - b.h), p = -b.ap + (b.pitch || 0); m.gun.rotation.set(p, y, 0); m.alt.rotation.set(p, y, 0);
};

/* ---- taller del menú ---- */
const SHOWY = 300; // el taller está muy arriba de la isla, donde nadie lo ve
Mdl.shop = () => { const e = Mdl.ready('e/taller_menu' + Mdl.x); if (!e || Mdl.taller) return; const g = new THREE.Group(); for (const p of e.L[0]) { const m = new THREE.Mesh(p.g, e.mat); m.position.fromArray(p.t); m.receiveShadow = !LITE; m.castShadow = false; if (p.k === 'plato') g.plato = m; g.add(m); } g.position.set(SHOW.x, SHOWY, SHOW.z); scene.add(g); Mdl.taller = g; Cam.snap = true; };
const showY = () => Mdl.taller ? SHOWY : terrainH(SHOW.x, SHOW.z);
/* Luces del taller: usa las mismas de las explosiones, para no recompilar nada al entrar a la isla */
Mdl.shopLight = () => { const T = Mdl.taller; if (!T) return; const on = !G.in; T.visible = on; if (on) Sel.luces(); else if (Mdl.wasOn) { for (const l of FX.lts) l.intensity = 0; Sel.apaga(); } Mdl.wasOn = on; };

/* ---- láminas de pantalla ---- */
const IC = { m: 0, s: 1, i: 2, e: 3, j: 4, h: 5, u: 6, a: 7, l: 8, v: 9, c: 10, t: 11, Spolvora: 12, Ssoplete: 13, Scata: 14, Scongrio: 15, Svoltio: 16, Sparche: 17, Skilo: 18, Siman: 19, Sadobe: 20, Szorzal: 21, Svolantin: 22, Ssereno: 23, Rtanque: 24, Rdano: 25, Rapoyo: 26, Rexplora: 27, Tmoto: 28, Tmedio: 29, Tpesado: 30, d: 31, patada: 32, levantar: 33, herido: 34, muerto: 35, gun: 36, marca: 37, zona: 38, bocina: 39 };
/* Las láminas pasan por el mismo guardado de los modelos: la segunda visita no las vuelve a pedir. En celular van a la mitad */
const UIV = 6, imgUrl = async n => URL.createObjectURL(new Blob([await Mdl.fetch(Mdl.base + n + (LITE ? '.l' : '') + '.webp?v=' + UIV)], { type: 'image/webp' }));
const imgOf = async n => { const u = await imgUrl(n), i = new Image(); await new Promise((r, x) => { i.onload = r; i.onerror = x; i.src = u; }); URL.revokeObjectURL(u); return i; };
Mdl.sheets = async () => { if (!Mdl.on) return; try { Mdl.ic = await imgOf('ui/ic'); Mdl.icS = Mdl.ic.width / 8; for (let i = 0; i < 8; i++) { const c = document.createElement('canvas'); c.width = c.height = 40; Mdl.icon(c.getContext('2d'), 40 + i, 40, TEAMC[i]); document.documentElement.style.setProperty('--eq' + (i + 1), `url(${c.toDataURL()})`); } } catch { Mdl.ic = null; } };
/* Pinta un símbolo de la lámina del color pedido. Devuelve false si no hay lámina */
Mdl.icon = (g, k, w, col) => { const i = typeof k === 'number' ? k : IC[k]; if (!Mdl.ic || i === undefined) return false; const c = Mdl.icC ||= document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); { const z = Mdl.icS; q.drawImage(Mdl.ic, (i % 8) * z, (i >> 3) * z, z, z, 0, 0, 128, 128); }; q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, 128, 128); q.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0, w, w); return true; };
Mdl.iconEl = (k, col, s = 22) => { const c = document.createElement('canvas'); c.width = c.height = s * 2; c.style.cssText = `width:${s}px;height:${s}px;vertical-align:-.28em;margin-right:6px`; if (!Mdl.icon(c.getContext('2d'), k, s * 2, col)) return null; return c; };

/* ---- carga por partes ---- */
Mdl.boot = async bar => { if (!Mdl.on) return; const L = [Mdl.want('e/taller_menu' + Mdl.x, 0), Mdl.want(vKey(G.ch, G.tn) + Mdl.x, 0)]; let n = 0; for (const e of L) e.p.then(() => bar(++n / L.length)); await Promise.race([Promise.all(L.map(e => e.p)), new Promise(r => setTimeout(r, 14000))]); Mdl.shop(); };
/* Lo chico que aparece en cualquier parte. En celular el resto se pide solo cuando está cerca, y con wifi se completa de a poco cuando ya no falta nada */
const MCHI = new Set('caja_recogible caja_madera barril cerca misil sierra mina cohete_castillo carga_tronadura paracaidas posta chatarra caja_madera_roto barril_roto cerca_roto muro_adobe muro_adobe_roto volantin'.split(' ')), CNX = navigator.connection || {};
Mdl.rest = () => {
  if (!Mdl.on) return; if (!LITE) { Mdl.calcos(); MESC.forEach((n, i) => Mdl.want(eN(n), 3 + i * .01)); Mdl.want(vKey(G.ch, G.tn) + '.h', 1); CHARS.forEach((_, i) => { for (const t of [0, 1]) Mdl.want(vKey(i, t) + Mdl.x, 6 + (t !== G.tn) * .5); }); return; }
  setTimeout(() => Mdl.calcos(), 600); MESC.forEach((n, i) => { if (MCHI.has(n)) Mdl.want(eN(n), 3 + i * .01); }); const id = setInterval(() => { if (CNX.type !== 'wifi' || CNX.saveData || Mdl.q.length || Mdl.run > 1) return; const n = [...MESC.map(eN), ...CHARS.flatMap((_, i) => [vKey(i, 0) + Mdl.x, vKey(i, 1) + Mdl.x])].find(k => !Mdl.E.has(k)); if (n) Mdl.want(n, 9); else clearInterval(id); }, 400);
};
Mdl.pct = () => Mdl.tot ? Math.floor(Mdl.got / Mdl.tot * 100) : 100;
