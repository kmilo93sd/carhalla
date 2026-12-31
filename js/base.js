/* Constantes, personajes y utilidades. Todo son scripts clásicos que comparten ámbito global. */
/* El nombre del juego vive solo aquí. id: para lo guardado y los códigos de sala */
/* ?sin3d: corre el juego sin dibujar, para probar la conexión de una sala */
if (/[?&]sin3d/.test(location.search)) window.NOREN = 1;
const GAME = { n: 'Carhalla', id: 'fierrazo' }; // id: clave interna de salas y ajustes guardados; se queda con el nombre antiguo para no cortar nada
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
  dano: { n: 'Daño', d: 'Sus armas pegan 16% más.' },
  apoyo: { n: 'Apoyo', d: 'Repara de a poco a los compañeros que tiene cerca y los levanta más rápido.' },
  explora: { n: 'Explorador', d: 'Recarga antes el turbo cohete y el especial, y ve rivales cercanos en el mapa.' },
};
/* vel: velocidad máxima, acc: aceleración, giro: rad/s, masa: pesa en los choques, vida */
const CHARS = [
  { id: 'polvora', rol: 'dano', name: 'Doña Pólvora', who: 'Pirotécnica jubilada. Se aburrió en la casa.', col: 0xd4213d, css: '#d4213d', tipo: 'moto', veh: 'Moto con sidecar', vel: 34, acc: 25, giro: 2.5, masa: 1.15, vida: 130, sp: 'Castillo', spd: 'Ocho cohetes que caen sobre los rivales cercanos y prenden el pasto.', dur: 0, cb: 'Con Tita Imán: ella los junta, tú los revientas.' },
  { id: 'soplete', rol: 'dano', name: 'Soplete', who: 'Soldador de astillero con chopper propia.', col: 0xf2661f, css: '#f2661f', tipo: 'moto', veh: 'Chopper soldada a mano', vel: 35, acc: 25, giro: 2.35, masa: 1.1, vida: 130, sp: 'Llamarada', spd: 'Lanzallamas por casi tres segundos. Quema el pasto y prende el aceite.', dur: 2.7, cb: 'Con El Sereno: llegas invisible hasta tenerlos encima.' },
  { id: 'cata', rol: 'dano', name: 'Cata Tronadura', who: 'Minera del norte. Todo lo arregla con un tiro.', col: 0xb8892b, css: '#b8892b', tipo: 'pesado', veh: 'Camioneta minera', vel: 33.5, acc: 23, giro: 2.2, masa: 2.0, vida: 186, sp: 'Tiro de mina', spd: 'Una carga enorme que cae donde apuntas. Bota muros y puentes.', dur: 0, cb: 'Con Tita Imán: ella los junta, tú los revientas.' },
  { id: 'congrio', rol: 'apoyo', name: 'El Congrio', who: 'Buzo de escafandra. Habla poco, empuja mucho.', col: 0x0f8f8c, css: '#0f8f8c', tipo: 'medio', veh: 'Anfibio de buzo', vel: 33.5, acc: 24.5, giro: 2.45, masa: 1.5, vida: 138, sp: 'Marejada', spd: 'Una ola que lanza y moja a los rivales, apaga incendios y le da 30 de vida a su equipo.', dur: 0, cb: 'Con Tía Voltio: al que mojas, la corriente le pega mucho más.' },
  { id: 'voltio', rol: 'apoyo', name: 'Tía Voltio', who: 'Electricista. Nunca corta la luz antes.', col: 0xffc62b, css: '#ffc62b', tipo: 'medio', veh: 'Triciclo eléctrico', vel: 35.5, acc: 27.5, giro: 2.6, masa: 1.2, vida: 129, sp: 'Cortocircuito', spd: 'Un rayo apaga tres motores y electrifica el agua. Su equipo gana 22 de escudo.', dur: 0, cb: 'Con El Congrio: mojados, el rayo les pega mucho más.' },
  { id: 'parche', rol: 'apoyo', name: 'Doña Parche', who: 'Enfermera de posta rural. No pierde pacientes.', col: 0xe8eef0, css: '#dfe9ec', tipo: 'pesado', veh: 'Ambulancia rural', vel: 34, acc: 24, giro: 2.3, masa: 1.8, vida: 176, sp: 'Posta', spd: 'Deja un círculo que cura a su equipo y levanta solo a los caídos.', dur: 0, cb: 'Con Maestro Adobe: su muro tapa tu posta.' },
  { id: 'kilo', rol: 'tanque', name: 'Don Kilo', who: 'Carnicero del mercado. Pesa lo que promete.', col: 0x2f62d9, css: '#2f62d9', tipo: 'pesado', veh: 'Camioncito de reparto', vel: 32, acc: 20.5, giro: 2.05, masa: 2.6, vida: 214, sp: 'Aplanadora', spd: 'Tres segundos a fondo: choca al doble, recibe la mitad y atraviesa muros.', dur: 3, cb: 'Con Doña Parche: entra primero, ella te mantiene vivo.' },
  { id: 'iman', rol: 'tanque', name: 'Tita Imán', who: 'Operadora de grúa. Lo que quiere, lo atrae.', col: 0x7a3fb0, css: '#7a3fb0', tipo: 'pesado', veh: 'Camión grúa', vel: 32, acc: 20.5, giro: 2.05, masa: 2.4, vida: 203, sp: 'Electroimán', spd: 'Atrae a los rivales cercanos y no los deja arrancar.', dur: 1.3, cb: 'Con Cata o Doña Pólvora: los juntas y ellas revientan.' },
  { id: 'adobe', rol: 'tanque', name: 'Maestro Adobe', who: 'Albañil de los de antes. Levanta un muro de un tirón.', col: 0xa8573a, css: '#a8573a', tipo: 'pesado', veh: 'Betonera de obra', vel: 32, acc: 21, giro: 2.05, masa: 2.4, vida: 196, sp: 'Muro', spd: 'Un muro que tapa tiros por nueve segundos, y escudo para su equipo.', dur: 0, cb: 'Con Doña Parche: tu muro tapa su posta.' },
  { id: 'zorzal', rol: 'explora', name: 'Zorzal', who: 'Mensajero de techos. Ya entregó, ya se fue.', col: 0x8ccf2e, css: '#8ccf2e', tipo: 'moto', veh: 'Moto de mensajero', vel: 38, acc: 30, giro: 2.9, masa: 0.8, vida: 126, sp: 'Estela', spd: 'Turbo que deja una pared de fuego. Prende el pasto y el aceite.', dur: 3, cb: 'Con quien lleve aceite: lo que derrama, tú lo prendes.' },
  { id: 'volantin', rol: 'explora', name: 'El Volantín', who: 'Campeón de volantines. Ve todo desde arriba.', col: 0x35a7e0, css: '#35a7e0', tipo: 'medio', veh: 'Buggy de tubos', vel: 37.5, acc: 30, giro: 2.8, masa: 1.05, vida: 143, sp: 'Vista aérea', spd: 'Tu equipo ve a los rivales aunque se escondan, y les pega 20% más.', dur: 0, cb: 'Con cualquiera de daño: marcas y ellos pegan más.' },
  { id: 'sereno', rol: 'explora', name: 'El Sereno', who: 'Cuidador nocturno. Nadie lo ve llegar.', col: 0x39406b, css: '#39406b', tipo: 'medio', veh: 'Auto antiguo', vel: 36.5, acc: 27.5, giro: 2.6, masa: 1.4, vida: 148, sp: 'Ronda nocturna', spd: 'Tú y los tuyos se vuelven invisibles. El primer ataque pega más.', dur: 0, cb: 'Con Soplete: lo dejas encima sin que lo vean.' },
];
/* cad: segundos entre balas, bala1: daño de cada una. Lo pesado dispara más lento y pega más por bala */
/* Tamaño y manejo por tipo de vehículo. r: radio, o: a cuánto del centro van los dos círculos que chocan, sal: salto, agar: agarre, drf: cuánto resbala al derrapar */
const TIPOS = {
  moto: { n: 'Moto', r: .85, o: 0, rc: .875, bala: 1.05, by: .95, sal: 1, agar: 1, drf: 1.7, cam: 0, up: 0, sd: 0, cola: 1.25, alto: 2.8, vr: .95, vt: 0, bl: [1.15, 2], gira: 7.4, mata: 0, cad: .1, bala1: 7, punta: 1 },
  medio: { n: 'Mediano', r: 1.05, o: .8, rc: 1.05, bala: 1.15, by: 1, sal: .96, agar: .86, drf: 1.2, cam: .9, up: .25, sd: -.15, cola: 1.9, alto: 3.2, vr: 1.3, vt: .85, bl: [1.7, 2.5], gira: 6.6, mata: .5, cad: .115, bala1: 8.5, punta: 1 },
  pesado: { n: 'Pesado', r: 1.2, o: 1.1, rc: 1.2, bala: 1.3, by: 1.25, sal: .84, agar: .92, drf: 1.45, cam: 2.1, up: .75, sd: -.45, cola: 2.3, alto: 3.9, vr: 1.4, vt: .9, bl: [1.9, 3.2], gira: 5.6, mata: 1.2, cad: .16, bala1: 11.2, punta: 1 },
};
for (const c of CHARS) c.T = TIPOS[c.tipo];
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
  a: { name: 'Aceite', n: 2, css: '#8b6fd0', col: 0x8b6fd0, d: 'El que te sigue patina. Con fuego, se prende' },
  r: { name: 'Taller', n: 1, css: '#7df0a8', col: 0x7df0a8, d: 'Te repara 55 de vida, y 40 a los tuyos que estén cerca' },
  g: { name: 'Gancho', n: 2, css: '#d8c7a0', col: 0xd8c7a0, d: 'Se clava donde apuntas y te arrastra, también a los techos' },
  b: { name: 'Barro', n: 2, css: '#c08a4e', col: 0xc08a4e, d: 'Les tapa la vista a los que tengas al frente' },
  f: { name: 'Disfraz', n: 1, css: '#e6b566', col: 0xe6b566, d: 'Pareces una caja de vida. Quieto y sin disparar, nadie te nota' },
  k: { name: 'Rebobinar', n: 1, css: '#7fe8e0', col: 0x7fe8e0, d: 'Vuelves 4 segundos atrás, con la vida que tenías' },
  o: { name: 'Torreta', n: 1, css: '#ff9d4a', col: 0xff9d4a, d: 'La dejas en el suelo y dispara sola 10 segundos' },
  l: { name: 'Clon', n: 1, css: '#c9a6ff', col: 0xc9a6ff, d: 'Sale igual a ti hacia la mira y anda solo. Pega poco' },
};
/* Clon: qué parte del daño del jugador hace y cuánto vive */
const CLONE_DMG = .25, CLONE_T = 12;
const HIDRO_T = 15, RUN_T = 6;
/* Cajas: cuántas hay a la vez, cuánto demoran en volver y desde qué distancia se toman */
const LOOT_N = 180, LOOT_T = 22, TOMA = 4.6, LOOT_K = { v: 27, c: 25, t: 8, m: 19, s: 16, i: 12, e: 16, l: 4, j: 6, u: 5, a: 5, h: 4, r: 9, g: 6, b: 5, f: 5, k: 5, o: 6 };
/* Lo que puede traer una caja al volver: armas o poderes. La hidromoto, solo a la orilla */
const CAJA_A = 'mmssiee', CAJA_P = 'juarrgbfko', CAJA_W = 'hhhjurgfko';
const ITEMS = {
  ...WEAPS, j: POWS.j, h: POWS.h, u: POWS.u, a: POWS.a, l: POWS.l, r: POWS.r, g: POWS.g, b: POWS.b, f: POWS.f, k: POWS.k, o: POWS.o,
  v: { name: 'Vida', col: 0x58d68d, css: '#58d68d' },
  c: { name: 'Escudo', col: 0x4fb7ff, css: '#4fb7ff' },
  t: { name: 'Turbo lleno', col: 0xffffff, css: '#ffffff' },
};
/* Texto del registro de caídas según con qué cayó. */
const VERB = { g: 'acribilló a', m: 'le mandó un misil a', s: 'rebanó a', i: 'minó a', e: 'escopeteó a', r: 'chocó a', p: 'le cayó encima a', k: 'pateó a', c: 'reventó a', o: 'revolcó a', f: 'asó a', z: 'electrocutó a', t: 'quemó a', d: 'lanzó lejos a', n: 'quedó en la camanchaca', x: 'se reventó solo', q: 'se desconectó', b: 'no alcanzó a ser revivido', G: 'atrajo a su final a', B: 'reventó con un barril a', F: 'quemó en el pasto a', Q: 'prendió en el aceite a', K: 'dinamitó a', T: 'baleó con su torreta a', L: 'tapó de barro a', w: 'se estrelló', y: 'voló con su propio barril' };
const SOLO = 'nxqbwy';
/* Modos: tamaño de cada equipo. */
const MODES = { 1: 'Todos contra todos', 2: 'Duplas', 3: 'Tríos' };
const TEAMC = ['#4fb7ff', '#ff6b4a', '#ffd24a', '#7ddc6a', '#e07bd0', '#9a8bff', '#ff9f45', '#48d6c0'], TEAMN = ['Azul', 'Rojo', 'Amarillo', 'Verde', 'Rosado', 'Morado', 'Naranjo', 'Turquesa'];
/* Estar herido y revivir */
/* Metralleta: cuántos segundos aguanta sin parar antes de recalentarse */
const RAFAGA = 3.4;
const DOWN_HP = 100, BLEED = 100 / 60, REV_T = 2.8, REV_R = 5.5;

/* La zona: etapas de [espera, cierre, radio final, daño por segundo]. */
const ZR0 = 940, ZST = [[36, 46, 300, 2], [30, 34, 170, 4], [22, 26, 85, 7], [16, 20, 36, 11], [10, 16, 0, 18]];
function zoneCenters(seed) {
  const r = rng(seed), out = [[0, 0]]; let R = 560, x = 0, z = 0;
  for (const s of ZST) { const a = r() * TAU, d = Math.sqrt(r()) * Math.max(0, R - s[2]) * (out.length === 1 ? 1.5 : .8); x = clamp(x + Math.cos(a) * d, -440, 440); z = clamp(z + Math.sin(a) * d, -440, 440); out.push([x, z]); R = s[2]; }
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
