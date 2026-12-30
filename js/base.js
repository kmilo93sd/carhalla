/* Constantes, personajes y utilidades. Todo son scripts clásicos que comparten ámbito global. */
/* El nombre del juego vive solo aquí. id: para lo guardado y los códigos de sala */
/* ?sin3d: corre el juego sin dibujar, para probar la conexión de una sala */
if (/[?&]sin3d/.test(location.search)) window.NOREN = 1;
const GAME = { n: 'Fierrazo', id: 'fierrazo' };
/* Celular o tablet: algunos teléfonos con lápiz dicen tener mouse, por eso también se mira el sistema. LITE: versión liviana del dibujo. */
const QS = location.search, MOVIL = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || navigator.userAgentData?.mobile === true, COARSE = matchMedia('(pointer:coarse)').matches, FINE = matchMedia('(any-pointer:fine)').matches;
let TOUCH = /[?&]tactil/.test(QS) || COARSE && !FINE || MOVIL && navigator.maxTouchPoints > 0;
const LITE = TOUCH || /[?&]liviano/.test(QS);
/* Pantalla lógica: si el celular no gira, el juego se dibuja de lado (rot) */
const VP = { w: innerWidth, h: innerHeight, rot: false, force: false };
VP.read = () => { const w = Math.max(innerWidth, 1), h = Math.max(innerHeight, 1); VP.rot = VP.force && TOUCH && h > w; VP.w = VP.rot ? h : w; VP.h = VP.rot ? w : h; };
const evX = e => VP.rot ? e.clientY : e.clientX, evY = e => VP.rot ? innerWidth - e.clientX : e.clientY;
const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapA = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const hyp = Math.hypot;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const r2 = v => Math.round(v * 100) / 100;
const fin = (v, d = 0) => (typeof v === 'number' && isFinite(v)) ? v : d;
const sst = (v, a, b) => smooth(a, b, v);
const $ = id => document.getElementById(id);
/* Azar con semilla: todos los clientes sacan los mismos números para una misma ronda. */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* Roles: qué aporta cada piloto a su equipo */
const ROLES = {
  tanque: { n: 'Tanque', d: 'Recibe 15% menos de daño.' },
  dano: { n: 'Daño', d: 'Sus armas pegan 12% más.' },
  apoyo: { n: 'Apoyo', d: 'Levanta compañeros en casi la mitad del tiempo.' },
  explora: { n: 'Explorador', d: 'Recarga antes el turbo cohete y ve rivales cercanos en el mapa.' },
};
/* vel: velocidad máxima, acc: aceleración, giro: rad/s, masa: pesa en los choques, vida */
const CHARS = [
  { id: 'polvora', rol: 'dano', name: 'Doña Pólvora', who: 'Pirotécnica jubilada. Se aburrió en la casa.', col: 0xd4213d, css: '#d4213d', vel: 34, acc: 25, giro: 2.5, masa: 1.15, vida: 150, sp: 'Castillo', spd: 'Ocho cohetes que caen sobre los rivales cercanos.', dur: 0 },
  { id: 'congrio', rol: 'apoyo', name: 'El Congrio', who: 'Buzo de escafandra. Habla poco, empuja mucho.', col: 0x0f8f8c, css: '#0f8f8c', vel: 33, acc: 24, giro: 2.5, masa: 1.25, vida: 160, sp: 'Marejada', spd: 'Una ola en redondo que lanza a los rivales y le da 30 de vida a su equipo. Además anda rápido en el agua.', dur: 0 },
  { id: 'soplete', rol: 'dano', name: 'Soplete', who: 'Soldador de astillero con chopper propia.', col: 0xf2661f, css: '#f2661f', vel: 35, acc: 25, giro: 2.35, masa: 1.1, vida: 145, sp: 'Llamarada', spd: 'Lanzallamas hacia adelante por casi tres segundos.', dur: 2.7 },
  { id: 'voltio', rol: 'apoyo', name: 'Tía Voltio', who: 'Electricista. Nunca corta la luz antes.', col: 0xffc62b, css: '#ffc62b', vel: 36, acc: 28, giro: 2.7, masa: 0.95, vida: 132, sp: 'Cortocircuito', spd: 'Un rayo le apaga el motor a tres rivales y le da 30 de escudo a su equipo.', dur: 0 },
  { id: 'kilo', rol: 'tanque', name: 'Don Kilo', who: 'Carnicero del mercado. Pesa lo que promete.', col: 0x2f62d9, css: '#2f62d9', vel: 31.5, acc: 21, giro: 2.2, masa: 1.6, vida: 185, sp: 'Aplanadora', spd: 'Tres segundos a fondo: choca al doble y recibe la mitad.', dur: 3 },
  { id: 'zorzal', rol: 'explora', name: 'Zorzal', who: 'Mensajero de techos. Ya entregó, ya se fue.', col: 0x8ccf2e, css: '#8ccf2e', vel: 38, acc: 30, giro: 2.9, masa: 0.8, vida: 120, sp: 'Estela', spd: 'Turbo que deja una pared de fuego por donde pasa.', dur: 3 },
];
const BOTN = ['Chispa', 'Tuerca', 'Perno', 'Bujía', 'Embrague', 'Piñón', 'Cadena', 'Carburo', 'Bencina', 'Tapabarro', 'Bocina', 'Pistón', 'Culata', 'Biela', 'Radiador', 'Corneta'];
/* Armas que se recogen del suelo. n: cuántos tiros trae. */
const WEAPS = {
  m: { name: 'Misil', n: 3, css: '#ff5a3c', col: 0xff5a3c, d: 'Persigue al que tengas en la mira' },
  s: { name: 'Sierra', n: 4, css: '#dfe9ee', col: 0xdfe9ee, d: 'Disco que rebota en las paredes' },
  i: { name: 'Mina', n: 3, css: '#ffc62b', col: 0xffc62b, d: 'La dejas atrás y revienta al pisarla' },
  e: { name: 'Escopeta', n: 5, css: '#f08cc0', col: 0xf08cc0, d: 'Muy fuerte, pero solo de cerca' },
};
/* Poderes para escapar. El turbo cohete lo tienen todos y se recarga solo; los demás se recogen y van primero. */
const DASH_CD = 11, POWS = {
  d: { name: 'Turbo cohete', n: 1, css: '#ff8a3c', col: 0xff8a3c, d: 'Sales disparado hacia la mira y botas al que va atrás' },
  j: { name: 'Salto explosivo', n: 2, css: '#ff4f8b', col: 0xff4f8b, d: 'Vuelas por encima de techos y contenedores' },
  h: { name: 'Hidromoto', n: 1, css: '#35c4c9', col: 0x35c4c9, d: '15 segundos a toda velocidad sobre el agua' },
  u: { name: 'Humo', n: 2, css: '#b9c2c9', col: 0xb9c2c9, d: 'Una nube que te tapa: nadie te ve ni te apunta' },
  a: { name: 'Aceite', n: 2, css: '#8b6fd0', col: 0x8b6fd0, d: 'El que te sigue patina y pierde el control' },
};
const HIDRO_T = 15, RUN_T = 6;
const ITEMS = {
  ...WEAPS, j: POWS.j, h: POWS.h, u: POWS.u, a: POWS.a,
  v: { name: 'Vida', col: 0x58d68d, css: '#58d68d' },
  c: { name: 'Escudo', col: 0x4fb7ff, css: '#4fb7ff' },
  t: { name: 'Turbo lleno', col: 0xffffff, css: '#ffffff' },
};
/* Texto del registro de caídas según con qué cayó. */
const VERB = { g: 'acribilló a', m: 'le mandó un misil a', s: 'rebanó a', i: 'minó a', e: 'escopeteó a', r: 'chocó a', p: 'le cayó encima a', k: 'pateó a', c: 'reventó a', o: 'revolcó a', f: 'asó a', z: 'electrocutó a', t: 'quemó a', d: 'lanzó lejos a', n: 'quedó en la camanchaca', x: 'se reventó solo', q: 'se desconectó', b: 'no alcanzó a ser revivido' };
const SOLO = 'nxqb';
/* Modos: tamaño de cada equipo. */
const MODES = { 1: 'Todos contra todos', 2: 'Duplas', 3: 'Tríos' };
const TEAMC = ['#4fb7ff', '#ff6b4a', '#ffd24a', '#7ddc6a', '#e07bd0', '#9a8bff', '#ff9f45', '#48d6c0'], TEAMN = ['Azul', 'Rojo', 'Amarillo', 'Verde', 'Rosado', 'Morado', 'Naranjo', 'Turquesa'];
/* Estar herido y revivir */
const DOWN_HP = 100, BLEED = 100 / 60, REV_T = 2.8, REV_R = 5.5;

/* La zona: etapas de [espera, cierre, radio final, daño por segundo]. */
const ZR0 = 560, ZST = [[34, 40, 215, 2], [26, 28, 118, 4], [20, 24, 58, 7], [15, 18, 24, 11], [10, 14, 0, 18]];
function zoneCenters(seed) {
  const r = rng(seed), out = [[0, 0]]; let R = 330, x = 0, z = 0;
  for (const s of ZST) { const a = r() * TAU, d = Math.sqrt(r()) * Math.max(0, R - s[2]) * (out.length === 1 ? 1.5 : .8); x = clamp(x + Math.cos(a) * d, -270, 270); z = clamp(z + Math.sin(a) * d, -270, 270); out.push([x, z]); R = s[2]; }
  return out;
}
/* Estado de la zona a los t segundos de pelea. */
function zoneAt(cs, t) {
  let r = ZR0, k = 0;
  for (const [w, c, nr, dm] of ZST) {
    const a = cs[k], b = cs[k + 1];
    if (t < w) return { x: a[0], z: a[1], r, nx: b[0], nz: b[1], nr, dmg: dm, left: w - t, mov: false, k };
    t -= w;
    if (t < c) { const q = t / c; return { x: lerp(a[0], b[0], q), z: lerp(a[1], b[1], q), r: lerp(r, nr, q), nx: b[0], nz: b[1], nr, dmg: dm, left: c - t, mov: true, k }; }
    t -= c; r = nr; k++;
  }
  const e = cs[cs.length - 1]; return { x: e[0], z: e[1], r: 0, nx: e[0], nz: e[1], nr: 0, dmg: 22, left: 0, mov: false, k };
}
