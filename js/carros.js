/* Vehículos de cuatro ruedas. Cada uno dice su asiento, dónde van las armas y arma su carrocería; el piloto y las armas salen de models.js.
   El frente es +z y la izquierda +x. st: ruedas que doblan, w: ruedas que giran. */
const CARRO = {}; // por piloto
function buildCarWheels() {
  for (const [k, r, w, cap] of [['c', .4, .24, 1], ['h', .46, .32, 0], ['b', .44, .36, 2]]) { // c: auto, h: camión, b: buggy
    const b = new Build(); b.mt(.94, 0).cyl(r * .93, w, RUB, 0, 0, 0, 0, 0, PI / 2, 28); for (const s of [-1, 1]) b.tor(r * .83, r * .13, RUB, s * w * .4, 0, 0, 0, PI / 2, 0, 28, TAU, 1, 1, 1, 8);
    const n = cap === 2 ? 16 : 20; b.mt(.97, 0); for (let i = 0; i < n; i++) { const a = i / n * TAU; for (const s of [-1, 1]) b.rb(w * .42, cap === 2 ? .09 : .05, cap === 2 ? .1 : .075, 0x0f0e11, s * w * .26, Math.cos(a + s * .08) * r * .95, Math.sin(a + s * .08) * r * .95, a, 0, 0, .2); }
    for (const s of [-1, 1]) { const x = s * w * .5; b.mt(.3, .85).tor(r * .6, .026, cap === 1 ? CHROME : 0xcfd3d4, x, 0, 0, 0, PI / 2, 0, 26); b.mt(.4, .5).cyl(r * .58, .02, cap === 2 ? 0xffc62b : 0x8d9294, x * .82, 0, 0, 0, 0, PI / 2, 24);
      if (cap === 1) { b.mt(.16, .95).ball(r * .34, CHROME, x * .86, 0, 0, .35, 1, 1, 16); } else for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.mt(.35, .8).cyl(.026, .05, 0xe6e4df, x * .98, Math.cos(a) * r * .3, Math.sin(a) * r * .3, 0, 0, PI / 2, 6); b.mt(.95).cyl(r * .1, .012, 0x1a1719, x * .86, Math.cos(a + .52) * r * .43, Math.sin(a + .52) * r * .43, 0, 0, PI / 2, 10); }
      b.mt(.35, .85).cyl(r * .15, .08, 0xb4bcbd, x, 0, 0, 0, 0, PI / 2, 12); }
    WHEEL[k] = b.geo(); WHEEL[k].shared = true;
  }
}
/* Pone las cuatro ruedas. F y B: [x, y, z, tipo] */
function carWheels(tilt, F, B) {
  const st = [], w = []; for (const [i, s] of [[0, 1], [1, -1]]) { const g = new THREE.Group(), solo = !F[0] && i; g.position.set(s * F[0], F[1], F[2]); g.name = 'st' + i; const m = solo ? new THREE.Group() : new THREE.Mesh(WHEEL[F[3]], MBIKE); m.castShadow = true; m.name = 'w' + i; g.add(m); tilt.add(g); st.push(g); w.push(m); }
  for (const [i, s] of [[2, 1], [3, -1]]) { const m = new THREE.Mesh(WHEEL[B[3]], MBIKE); m.position.set(s * B[0], B[1], B[2]); m.castShadow = true; m.name = 'w' + i; tilt.add(m); w.push(m); }
}
const arcFender = (b, col, x, y, z, r, w) => { for (let i = 0; i < 7; i++) { const a = -1.25 + i * .417; b.rb(w, .07, r * .46, col, x, y + Math.cos(a) * r, z + Math.sin(a) * r, a, 0, 0, .3); } };

/* Don Kilo: camioncito de reparto de la carnicería */
CARRO.kilo = {
  seat: [.4, 1.02, .78], hand: [.34, .42], ln: .06, gun: [-.66, 2.5, .95], alt: [.66, 2.5, .95], esc: 1.13,
  build(b, tilt, col) {
    const W = 1.84, WHT = 0xf4efe6, ROJO = 0xd9422f, paint = () => b.mt(.26, .3);
    // Bastidor, estribos y estanque
    b.mt(.6, .5); for (const s of [-1, 1]) { b.rb(.12, .16, 3.7, 0x2f2b2e, s * .42, .52, -.1); b.mt(.35, .8).rb(.3, .07, .62, 0xb4bcbd, s * .86, .5, .34); b.mt(.6, .5); } b.mt(.35, .75).cyl(.17, .7, 0xb4bcbd, -.72, .5, -.12, PI / 2, 0, 0, 16); b.mt(.5, .4).rb(.34, .3, .5, 0x3a3435, .74, .52, -.1);
    // Cabina: base, puertas, parabrisas abierto, techo con visera
    paint(); b.rb(W, .62, 1.02, col, 0, .98, .98, 0, 0, 0, .2); b.rb(W * .99, .5, .42, col, 0, .95, 1.42, -.1, 0, 0, .35); b.mt(.3, .2).rb(W + .02, .1, 1.24, WHT, 0, 1.24, 1.03, 0, 0, 0, .3); paint(); b.rb(W, 1.3, .1, col, 0, 1.75, .5, 0, 0, 0, .3);
    for (const s of [-1, 1]) { b.rod([s * .86, 1.26, 1.42], [s * .8, 2.2, 1.2], .05, col, .045, 10); b.rod([s * .88, 1.26, .55], [s * .84, 2.24, .55], .055, col, .05, 10); b.mt(.4, .5).rb(.03, .05, .2, 0x2b2526, s * .93, 1.12, .78); b.mt(.3, .85).rb(.07, .26, .16, 0x3a3435, s * 1.06, 1.62, 1.36); b.mt(.05, .9).rb(.02, .21, .12, 0xbfd4da, s * 1.06, 1.62, 1.275); b.mt(.4, .7).rod([s * .9, 1.5, 1.36], [s * 1.06, 1.58, 1.36], .018, 0x3a3435); paint(); }
    b.rb(W, .13, 1.06, col, 0, 2.26, .86, 0, 0, 0, .4); b.mt(.3, .2).rb(W * .9, .06, .3, WHT, 0, 2.2, 1.44, .3, 0, 0, .3); b.mt(.7).rb(1.5, .1, .5, 0x3a2a26, 0, .95, .72); b.mt(.75).rb(.6, .5, .1, 0x3a2a26, .4, 1.3, .56);
    // Cara: focos redondos, parrilla y barra de acero con dientes de sierra
    for (const s of [-1, 1]) { b.mt(.16, .95).cyl(.17, .1, CHROME, s * .62, 1.0, 1.62, PI / 2 - .1, 0, 0, 22); b.mt(.1, 0, 3.2).cyl(.135, .03, 0xfff0c8, s * .62, 1.0, 1.67, PI / 2 - .1, 0, 0, 20); b.mt(.3, 0, 2).ball(.05, 0xff9a2e, s * .84, 1.06, 1.56, 1, 1, .7, 10); }
    b.mt(.5, .4).rb(.72, .28, .06, 0x2b2526, 0, .98, 1.63, -.1); b.mt(.2, .95); for (let i = 0; i < 5; i++) b.rb(.68, .024, .03, CHROME, 0, .88 + i * .05, 1.665 - i * .005);
    b.mt(.28, .88).rb(2.06, .44, .1, 0xc9d1d2, 0, .56, 1.98, .16, 0, 0, .25); b.mt(.4, .25); for (let i = 0; i < 7; i++) b.box(.13, .44, .115, ROJO, -.9 + i * .3, .56, 1.98, .16, 0, .32); b.mt(.25, .92); for (let i = 0; i < 9; i++) b.cone(.09, .22, 0xdfe5e6, -.92 + i * .23, .86, 1.93, .1, 0, 0, 4); for (const s of [-1, 1]) { b.rod([s * .5, .54, 1.95], [s * .42, .5, 1.3], .05, CHROME); b.rod([s * .8, .7, 1.95], [s * .6, .62, 1.4], .04, CHROME); }
    // Caja frigorífica con franjas, toldo rayado y letrero
    b.mt(.32, .15).rb(W + .1, 1.42, 2.1, WHT, 0, 1.5, -.72, 0, 0, 0, .12); b.mt(.3, .25); for (const s of [-1, 1]) { b.rb(.03, .2, 2.0, col, s * .975, .98, -.72); b.rb(.03, .06, 2.0, ROJO, s * .975, 1.14, -.72); }
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.mt(.85).rb(.36, .045, .25, i % 2 ? WHT : ROJO, s * 1.1, 2.1, -1.6 + i * .252, 0, 0, -s * .5, .3);
    // Un jamón dibujado a cada lado
    for (const s of [-1, 1]) { b.mt(.5, 0).ball(.36, 0xe0705c, s * .97, 1.56, -.82, .1, .92, 1.25, 18); b.ball(.27, 0xf2a08c, s * .99, 1.54, -.86, .1, .9, 1.2, 16); b.mt(.5).rod([s * .99, 1.64, -.45], [s * .99, 1.78, -.18], .05, 0xfbf3e2, .05, 8); for (const d of [-.045, .045]) b.ball(.065, 0xfbf3e2, s * .99, 1.8 + d, -.16 - d, .6, 1, 1, 8); }
    // Puertas de atrás, focos rojos y parachoques
    b.mt(.4, .5); for (const s of [-1, 1]) { b.rb(.86, 1.24, .04, 0xe3ddd2, s * .46, 1.52, -1.785, 0, 0, 0, .3); b.mt(.3, .85).rod([s * .1, 1.0, -1.83], [s * .1, 2.02, -1.83], .022, 0xb4bcbd); b.mt(.3, 0, 3).rb(.14, .1, .04, 0xff2c1c, s * .78, .78, -1.8); b.mt(.4, .5); } b.mt(.35, .8).rb(1.8, .14, .1, 0xb4bcbd, 0, .56, -1.86); b.mt(.5, 0).cyl(.3, .03, col, 0, 1.56, -1.82, PI / 2, 0, 0, 24); b.mt(.5).cyl(.24, .035, WHT, 0, 1.56, -1.825, PI / 2, 0, 0, 24); b.mt(.5).ball(.15, 0xe0705c, .02, 1.55, -1.835, 1, .85, .2, 14); b.rod([-.08, 1.6, -1.84], [-.17, 1.67, -1.84], .025, 0xfbf3e2);
    // Techo: ristra de longanizas y extractor
    b.mt(.5, .5).rb(.7, .16, .6, 0xc9d1d2, 0, 2.28, -1.1); b.mt(.4, .7).cyl(.2, .03, 0x8d9294, 0, 2.38, -1.1, 0, 0, 0, 16); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.mt(.42, 0).cap([s * .82, 2.25 - Math.sin((i + .1) / 7 * PI) * .13 + .06, .1 - i * .26], [s * .82, 2.25 - Math.sin((i + .9) / 7 * PI) * .13 + .06, -.08 - i * .26], .065, 0xb5432f, .065, 8);
    // Escape vertical y guardabarros
    b.mt(.16, .97).cyl(.07, 1.9, CHROME, -.98, 1.55, .38, 0, 0, 0, 14); b.cyl(.075, .16, CHROME, -.98, 2.55, .34, -.5, 0, 0, 14); b.mt(.5, .6).cyl(.09, .7, 0x8d9294, -.98, 1.5, .38, 0, 0, 0, 14);
    for (const s of [-1, 1]) { arcFender(b, 0x2f2b2e, s * .8, .46, 1.2, .56, .36); arcFender(b, 0x2f2b2e, s * .8, .46, -1.15, .56, .36); b.mt(.9).rb(.32, .34, .03, 0x1d1a1e, s * .8, .42, -1.75); }
    b.mt(.45, .6); for (const s of [-1, 1]) b.cyl(.09, .22, 0x3a3435, s * .66, 2.4, .95, 0, 0, 0, 12);
    carWheels(tilt, [.8, .46, 1.2, 'h'], [.8, .46, -1.15, 'h']);
  },
  far(q, col) { q.mt(.4, .2).box(1.9, 1.4, 2.1, 0xf4efe6, 0, 1.5, -.7); q.box(1.84, .8, 1.1, col, 0, .95, 1.05); q.box(1.84, .14, 1.1, col, 0, 2.25, .86); q.box(1.84, 1.2, .1, col, 0, 1.7, .48); q.box(2.06, .44, .12, 0xc9d1d2, 0, .56, 1.95); for (const s of [-1, 1]) for (const z of [1.2, -1.15]) q.mt(.9).cyl(.46, .3, RUB, s * .8, .46, z, 0, 0, PI / 2, 10); }
};

/* El Volantín: buggy de tubos con velas de volantín */
CARRO.volantin = {
  seat: [0, .74, -.18], hand: [.34, .42], ln: .1, gun: [-.7, 1.16, .1], alt: [.7, 1.16, .1], esc: 1.18,
  build(b, tilt, col) {
    const CR = 0xf6e7c8, AM = 0xffc62b, RJ = 0xe2502f, tubo = () => b.mt(.3, .45), R = .042;
    // Tina y nariz
    b.mt(.24, .3).rb(.92, .3, 1.5, col, 0, .56, -.02, 0, 0, 0, .35); b.ball(.44, col, 0, .62, .92, .92, .5, 1.25, 20); b.mt(.3, .2).ball(.445, CR, 0, .625, .92, .3, .51, 1.255, 18); b.mt(.24, .3).rb(.12, .34, 1.1, col, .5, .74, -.05, 0, 0, .12, .4); b.rb(.12, .34, 1.1, col, -.5, .74, -.05, 0, 0, -.12, .4);
    b.mt(.7).rb(.62, .12, .5, 0x3a2420, 0, .66, -.2); b.rb(.62, .66, .13, 0x3a2420, 0, .98, -.52, -.18, 0, 0, .35); b.mt(.6).rb(.64, .07, .14, AM, 0, 1.12, -.54, -.18);
    // Jaula de tubos
    tubo(); for (const s of [-1, 1]) { b.tube([[s * .4, .62, 1.3], [s * .52, .8, .72], [s * .55, 1.02, .5], [s * .5, 1.98, .02], [s * .48, 2.06, -.3], [s * .5, 1.9, -.62], [s * .5, .85, -1.25], [s * .34, .6, -1.5]], R, AM, 40, 9); b.rod([s * .55, 1.02, .5], [s * .5, .85, -1.25], R, AM); b.rod([s * .5, 1.9, -.62], [s * .5, .7, -.62], R * .9, AM); b.rod([s * .54, 1.0, .42], [s * .5, .62, .3], R * .9, AM); }
    b.rod([-.5, 1.99, 0], [.5, 1.99, 0], R, AM); b.rod([-.5, 1.92, -.6], [.5, 1.92, -.6], R, AM); b.rod([-.55, 1.02, .5], [.55, 1.02, .5], R, AM); b.rod([-.5, 1.9, -.62], [.5, .85, -1.25], R * .8, AM); b.rod([.5, 1.9, -.62], [-.5, .85, -1.25], R * .8, AM);
    // Motor atrás, con turbina y escapes hacia arriba
    b.mt(.45, .75).rb(.5, .34, .5, 0x5b5f61, 0, .72, -1.02); b.mt(.35, .85); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.cyl(.12, .018, 0xa7adae, s * (.3 + i * .045), .78, -1.02, 0, 0, PI / 2, 16); b.mt(.16, .97).cyl(.19, .05, CHROME, 0, .98, -1.02, 0, 0, 0, 20); b.cyl(.09, .14, CHROME, 0, 1.06, -1.02, 0, 0, 0, 14); for (const s of [-1, 1]) { b.tube([[s * .28, .72, -1.16], [s * .3, .7, -1.42], [s * .26, .92, -1.62], [s * .24, 1.18, -1.72]], .05, CHROME, 18, 9); b.mt(.9, .2).cyl(.043, .02, 0x1d1719, s * .238, 1.19, -1.722, -.36, 0, 0, 12); b.mt(.16, .97); }
    // Brazos y resortes de la suspensión
    for (const [z, x] of [[1.08, .74], [-1.08, .74]]) for (const s of [-1, 1]) { b.mt(.4, .6); b.rod([s * .34, .56, z + .16], [s * x, .42, z], .032, 0x3a3435); b.rod([s * .34, .56, z - .2], [s * x, .42, z], .032, 0x3a3435); b.mt(.2, .9).rod([s * .4, 1.0, z * .86], [s * (x - .12), .46, z], .026, CHROME); b.mt(.4, .3); for (let i = 0; i < 7; i++) { const t = .15 + i * .1; b.tor(.062, .015, RJ, s * lerp(.4, x - .12, t), lerp(1.0, .46, t), lerp(z * .86, z, t), PI / 2, s * .45, 0, 12, TAU, 1, 1, 1, 5); } }
    // Velas: un volantín grande arriba, inclinado como alerón, con su cola de cintas
    { const y = 2.56, z = -.66;
      for (const [u, v, c] of [[-1, 1, col], [1, 1, RJ], [-1, -1, AM], [1, -1, CR]]) { const g = new THREE.BufferGeometry(); const P = [[0, 0], [u * .98, 0], [0, v * .82]], Y = q => y - q * .6, Z = q => z + q * .66, pts = []; const tri = v * u > 0 ? [0, 2, 1] : [0, 1, 2]; for (const s of [1, -1]) for (const i of s > 0 ? tri : [...tri].reverse()) pts.push(P[i][0], Y(P[i][1]) + s * .008, Z(P[i][1])); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); b.mt(.85, 0, .1).add(g, c); }
      b.mt(.6).rod([-1.0, y, z], [1.0, y, z], .022, 0xb98a52); b.rod([0, y - .51, z + .56], [0, y + .51, z - .56], .022, 0xb98a52); tubo(); for (const s of [-1, 1]) b.rod([s * .48, 1.95, -.4], [s * .3, y, z], .028, AM); b.rod([0, 1.92, -.6], [0, y, z], .028, AM);
      b.mt(.8).tube([[0, y + .5, z - .54], [0, y + .12, z - 1.2], [.03, y - .3, z - 1.7], [0, y - .8, z - 2.1]], .01, 0xf6e7c8, 16, 5); for (let i = 0; i < 9; i++) b.mt(.85, 0, .12).box(.2 - i * .008, .02, .13, [RJ, CR, AM, col][i % 4], Math.sin(i * 1.1) * .06, y + .44 - i * .1 - i * i * .004, z - .68 - i * .17, .55, Math.sin(i * 1.3) * .5, 0); }
    // Banderines en la antena, focos y defensa
    b.mt(.4, .6).rod([-.46, .7, -1.35], [-.6, 2.5, -1.6], .012, 0x3a3435); for (let i = 0; i < 3; i++) b.mt(.85, 0, .1).box(.02, .13, .26, [RJ, AM, col][i], -.6 + i * .02, 2.42 - i * .17, -1.74, 0, 0, 0);
    for (const s of [-1, 1]) { b.mt(.16, .95).cyl(.13, .12, CHROME, s * .3, .92, 1.18, PI / 2, 0, 0, 18); b.mt(.1, 0, 3.2).cyl(.108, .02, 0xfff0c8, s * .3, .92, 1.245, PI / 2, 0, 0, 18); b.mt(.3, 0, 3).ball(.05, 0xff2c1c, s * .4, .86, -1.36, 1, 1, .6, 8); }
    tubo(); b.tube([[-.5, .42, 1.12], [-.38, .5, 1.52], [0, .52, 1.6], [.38, .5, 1.52], [.5, .42, 1.12]], .045, AM, 24, 9); b.rod([-.3, .5, 1.55], [-.24, .72, 1.3], .035, AM); b.rod([.3, .5, 1.55], [.24, .72, 1.3], .035, AM);
    b.mt(.4, .6); for (const s of [-1, 1]) { b.rod([s * .54, 1.02, .1], [s * .7, 1.04, .1], .032, 0x55595c); b.cyl(.06, .09, 0x3a3435, s * .7, 1.04, .1, 0, 0, 0, 12); }
    carWheels(tilt, [.8, .4, 1.08, 'c'], [.84, .44, -1.08, 'b']);
  },
  far(q, col) { q.mt(.4, .2).box(1, .4, 2.6, col, 0, .62, 0); q.box(1.6, .04, 1.1, 0xffc62b, 0, 2.36, -.72); for (const s of [-1, 1]) { q.box(.07, 1.1, .07, 0xffc62b, s * .5, 1.5, 0); q.box(.07, 1.1, .07, 0xffc62b, s * .5, 1.4, -.8); for (const z of [1.08, -1.08]) q.mt(.9).cyl(.43, .3, RUB, s * .8, .43, z, 0, 0, PI / 2, 10); } }
};

/* Piezas que se repiten */
const FAROL = (b, x, y, z, r = .15, rx = PI / 2) => { b.mt(.16, .95).cyl(r, .1, CHROME, x, y, z, rx, 0, 0, 20); b.mt(.1, 0, 3.2).cyl(r * .8, .03, 0xfff0c8, x, y, z + .05, rx, 0, 0, 18); };
const ROJA = (b, x, y, z, w = .14, h = .1) => b.mt(.3, 0, 3).rb(w, h, .04, 0xff2c1c, x, y, z);
const BALIZA = (b, x, y, z, c = 0xff9a2e) => { b.mt(.4, .6).cyl(.12, .05, 0x3a3435, x, y, z, 0, 0, 0, 16); b.mt(.15, 0, 2.6).cyl(.09, .15, c, x, y + .1, z, 0, 0, 0, 14, .075); };
const ESPEJO = (b, s, x, y, z) => { b.mt(.4, .7).rod([s * (x - .14), y - .1, z], [s * x, y - .02, z], .016, 0x3a3435); b.mt(.3, .6).rb(.06, .22, .14, 0x2f2b2e, s * x, y + .06, z); b.mt(.05, .9).rb(.045, .17, .02, 0xbfd4da, s * x, y + .06, z - .075); };
const BASTIDOR = (b, L, z0, y = .52) => { b.mt(.6, .5); for (const s of [-1, 1]) b.rb(.12, .16, L, 0x2f2b2e, s * .42, y, z0); b.rb(1.3, .1, .1, 0x2f2b2e, 0, y - .08, 1.15); b.rb(1.3, .1, .1, 0x2f2b2e, 0, y - .08, -1.15); };
const SOPORTES = (b, V) => { b.mt(.45, .6); for (const p of [V.gun, V.alt]) b.cyl(.085, .22, 0x3a3435, p[0], p[1] - .12, p[2], 0, 0, 0, 12); };
/* Cabina alta con techo y sin vidrios. z: centro, w: ancho, y: piso, t: techo */
function CABINA(b, col, { W = 1.8, z = .8, y = .68, h = .6, t = 2.2, L = 1.1, cinta = 0xf4efe6, asiento = .38, nariz = .4 }) {
  const paint = () => b.mt(.26, .3), f = z + L / 2, k = z - L / 2; paint(); b.rb(W, h, L, col, 0, y + h / 2, z, 0, 0, 0, .2); if (nariz) b.rb(W * .98, h * .86, nariz, col, 0, y + h * .44, f, -.08, 0, 0, .35);
  b.mt(.3, .2).rb(W + .03, .09, L + .16, cinta, 0, y + h, z + .04, 0, 0, 0, .3); paint(); b.rb(W, t - y - h + .06, .1, col, 0, (t + y + h) / 2, k, 0, 0, 0, .3);
  for (const s of [-1, 1]) { b.rod([s * (W / 2 - .05), y + h, f + .02], [s * (W / 2 - .1), t, f - .22], .05, col, .045, 10); b.rod([s * (W / 2 - .05), y + h, k + .06], [s * (W / 2 - .07), t, k + .06], .055, col, .05, 10); b.mt(.4, .5).rb(.03, .05, .18, 0x2b2526, s * (W / 2 + .01), y + h * .78, z - .1); ESPEJO(b, s, W / 2 + .14, y + h + .34, f - .06); paint(); }
  b.rb(W, .12, L + .02, col, 0, t, z - .08, 0, 0, 0, .4); b.mt(.75).rb(.6, .5, .1, 0x3a2a26, asiento, y + h + .1, k + .14); b.mt(.7).rb(1.4, .1, .5, 0x3a2a26, 0, y + h * .5, z - .15);
}
const farRuedas = (q, x, r, zs) => { for (const s of [-1, 1]) for (const z of zs) q.mt(.9).cyl(r, .3, RUB, s * x, r, z, 0, 0, PI / 2, 10); };

/* Cata Tronadura: camioneta minera con pértiga y banderín */
CARRO.cata = {
  seat: [.38, 1.02, .28], hand: [.34, .42], ln: .06, gun: [-.92, 1.6, -.55], alt: [.92, 1.6, -.55], esc: 1.13,
  build(b, tilt, col) {
    const W = 1.8, NAR = 0xf2661f, CR = 0xf4efe6, paint = () => b.mt(.3, .25); BASTIDOR(b, 3.7, -.1);
    CABINA(b, col, { W, z: .38, L: 1.0, nariz: 0, cinta: 0x2b2526 }); paint(); b.rb(W * .97, .5, .92, col, 0, .97, 1.3, 0, 0, 0, .28); b.rb(W * .9, .12, .84, col, 0, 1.24, 1.26, .06, 0, 0, .4); b.mt(.6, .3).rb(.6, .1, .5, 0x2b2526, 0, 1.31, 1.22, .06, 0, 0, .3);
    b.mt(.5, .4).rb(1.0, .3, .06, 0x2b2526, 0, .98, 1.76); b.mt(.3, .8); for (let i = 0; i < 6; i++) b.rb(.05, .26, .04, 0xcfd3d4, -.4 + i * .16, .98, 1.79); for (const s of [-1, 1]) FAROL(b, s * .7, 1.0, 1.73, .15);
    // Batea con cajón de tiros
    paint(); for (const s of [-1, 1]) b.rb(.1, .5, 1.75, col, s * .86, 1.0, -.98, 0, 0, 0, .3); b.rb(W, .5, .09, col, 0, 1.0, -1.83, 0, 0, 0, .3); b.mt(.8, .2).rb(1.65, .08, 1.7, 0x3a3435, 0, .76, -.98); b.mt(.4, .7); for (const s of [-1, 1]) b.rod([s * .86, 1.27, -1.8], [s * .86, 1.27, -.2], .035, 0x2b2526);
    b.mt(.85, 0, 0, 2).rb(1.0, .42, .62, 0x8a5a34, 0, 1.03, -.72, 0, 0, 0, .1); b.mt(.5).box(1.02, .08, .64, 0x2b2526, 0, 1.1, -.72); for (let i = 0; i < 7; i++) { const x = -.36 + i * .12, z = -.72 + (i % 2) * .16 - .08; b.mt(.6).cyl(.055, .4, i % 2 ? 0xc4321f : 0xd9a441, x, 1.36, z, 0, 0, 0, 10); b.mt(.4).cyl(.012, .12, 0x2b2526, x, 1.61, z, .3, 0, 0, 5); }
    b.mt(.9).tor(.17, .055, 0xd9a441, .5, .86, -1.4, PI / 2, 0, 0, 18); b.tor(.15, .055, 0xd9a441, .5, .95, -1.4, PI / 2, 0, 0, 18); b.mt(.35, .8).cyl(.07, .9, 0xb4bcbd, -.45, .9, -1.35, PI / 2, .2, 0, 10);
    // Barra antivuelco, balizas, pértiga y banderín
    b.mt(.4, .6); b.tube([[-.8, 1.2, -.32], [-.78, 2.3, -.3], [-.6, 2.42, -.3], [.6, 2.42, -.3], [.78, 2.3, -.3], [.8, 1.2, -.32]], .05, 0x2b2526, 40, 9); for (const s of [-1, 1]) { b.rod([s * .78, 2.2, -.3], [s * .82, 1.28, -1.5], .042, 0x2b2526); BALIZA(b, s * .5, 2.48, -.3); }
    b.mt(.5, .3).rod([-.84, 1.1, -1.75], [-.84, 3.7, -1.85], .022, NAR); for (let i = 0; i < 4; i++) b.mt(.5).cyl(.026, .16, CR, -.84, 1.6 + i * .5, -1.77 - i * .02, 0, 0, 0, 8); b.mt(.85, 0, .5).box(.02, .32, .5, NAR, -.84, 3.5, -2.1, .06); b.box(.024, .07, .5, 0xfff36b, -.84, 3.5, -2.1, .06);
    // Franjas reflectantes y número
    for (const s of [-1, 1]) { b.mt(.35, 0, .35).rb(.02, .1, 1.6, 0xfff36b, s * .915, .92, -.98); b.rb(.02, .1, .9, 0xfff36b, s * .905, .92, .35); b.mt(.6).cyl(.2, .02, CR, s * .9, 1.08, .42, 0, 0, PI / 2, 20); }
    // Brocas adelante y winche
    b.mt(.35, .85).rb(1.9, .2, .14, 0x3a3435, 0, .6, 1.92); for (const s of [-1, 1]) { b.mt(.4, .7).cyl(.13, .34, 0xffb52b, s * .62, .62, 2.05, PI / 2, 0, 0, 14); b.mt(.25, .9).cone(.15, .5, 0xc9cfd0, s * .62, .62, 2.42, PI / 2, 0, 0, 12); for (let i = 0; i < 4; i++) b.tor(.125 - i * .03, .02, 0x8d9294, s * .62, .62, 2.26 + i * .09, 0, 0, 0, 14, TAU, 1, 1, 1, 5); } b.mt(.4, .7).cyl(.09, .4, 0x8d9294, 0, .62, 2.02, 0, 0, PI / 2, 14);
    for (const s of [-1, 1]) { arcFender(b, 0x2b2526, s * .84, .46, 1.22, .56, .34); arcFender(b, 0x2b2526, s * .84, .46, -1.18, .56, .34); ROJA(b, s * .74, .95, -1.885, .16, .2); } b.mt(.35, .8).rb(1.8, .13, .1, 0x3a3435, 0, .58, -1.92); SOPORTES(b, this);
    for (const s of [-1, 1]) { b.mt(.45, .6).rod([s * .8, 1.27, -.55], [s * .92, 1.42, -.55], .04, 0x3a3435); }
    carWheels(tilt, [.82, .46, 1.22, 'h'], [.82, .46, -1.18, 'h']);
  },
  far(q, col) { q.mt(.4, .2).box(1.8, .55, 3.7, col, 0, .97, -.05); q.box(1.8, .12, 1, col, 0, 2.2, .3); q.box(1.8, .9, .1, col, 0, 1.75, -.1); q.box(1, .5, .6, 0x8a5a34, 0, 1.3, -.72); q.box(.05, 2.5, .05, 0xf2661f, -.84, 2.4, -1.8); farRuedas(q, .82, .46, [1.22, -1.18]); }
};

/* Doña Parche: ambulancia rural */
CARRO.parche = {
  seat: [.38, 1.02, .82], hand: [.34, .42], ln: .06, gun: [-.6, 2.5, .8], alt: [.6, 2.5, .8], esc: 1.08,
  build(b, tilt, col) {
    const W = 1.78, BL = 0xf6fafa, VD = 0x2fbf86, paint = () => b.mt(.28, .15); BASTIDOR(b, 3.6, -.1); CABINA(b, BL, { W, z: .92, L: 1.0, cinta: VD, nariz: .42 });
    paint(); b.rb(W + .04, 1.55, 2.0, BL, 0, 1.52, -.66, 0, 0, 0, .3); b.mt(.3, .2); for (const s of [-1, 1]) { b.rb(.03, .16, 2.02, VD, s * .915, 1.02, -.66); b.rb(.03, .05, 2.02, 0xffb52b, s * .915, .9, -.66); b.mt(.4, 0, .4); b.rb(.04, .74, .24, VD, s * .915, 1.68, -.75); b.rb(.04, .24, .74, VD, s * .915, 1.68, -.75); b.mt(.05, .5).rb(.03, .34, .34, 0x31505a, s * .915, 1.8, .05, 0, 0, 0, .2); b.mt(.3, .2); }
    b.mt(.4, 0, .5).rb(.12, .4, .03, VD, 0, .98, 1.63, -.08); b.rb(.4, .12, .03, VD, 0, .98, 1.635, -.08); for (const s of [-1, 1]) FAROL(b, s * .64, .96, 1.58, .16, PI / 2 - .08);
    // Balizas, sirena, camilla en el techo
    b.mt(.4, .4).rb(1.0, .1, .26, 0x3a3435, 0, 2.31, 1.0); for (const s of [-1, 1]) BALIZA(b, s * .36, 2.38, 1.0, s > 0 ? 0xff3b2f : 0x36e08f); b.mt(.2, .9).cone(.12, .26, CHROME, 0, 2.42, 1.12, -PI / 2, 0, 0, 16);
    b.mt(.4, .7); for (const s of [-1, 1]) { b.rod([s * .28, 2.42, .2], [s * .28, 2.42, -1.6], .03, 0xb4bcbd); for (const z of [.05, -1.4]) b.rod([s * .28, 2.42, z], [s * .28, 2.29, z], .025, 0xb4bcbd); } b.mt(.8).rb(.5, .1, 1.5, 0x2fbf86, 0, 2.47, -.7); b.rb(.42, .1, .3, BL, 0, 2.54, -.12); b.mt(.7); for (const z of [-.5, -1.1]) b.rb(.54, .03, .09, 0xffb52b, 0, 2.53, z);
    // Puertas de atrás, escalón y balón de oxígeno
    for (const s of [-1, 1]) { b.mt(.35, .15).rb(.82, 1.36, .04, 0xe9f0f0, s * .43, 1.52, -1.67, 0, 0, 0, .3); b.mt(.05, .5).rb(.5, .34, .03, 0x31505a, s * .43, 1.88, -1.695, 0, 0, 0, .2); ROJA(b, s * .74, .82, -1.7); b.mt(.3, .8).rb(.04, .2, .05, 0x8d9294, s * .08, 1.4, -1.71); } b.mt(.4, 0, .5).rb(.1, .3, .03, VD, 0, 1.3, -1.705); b.rb(.3, .1, .03, VD, 0, 1.3, -1.706); b.mt(.4, .7).rb(1.6, .08, .24, 0x8d9294, 0, .56, -1.78);
    b.mt(.35, .5).cyl(.13, .8, VD, -.98, 1.2, .3, 0, 0, 0, 14); b.ball(.13, VD, -.98, 1.6, .3, 1, .8, 1, 12); b.mt(.3, .8).cyl(.04, .1, 0xb4bcbd, -.98, 1.72, .3, 0, 0, 0, 10);
    b.mt(.35, .8).tube([[-.86, .56, 1.5], [-.7, .62, 1.86], [0, .64, 1.94], [.7, .62, 1.86], [.86, .56, 1.5]], .06, 0xb4bcbd, 30, 9); b.tube([[-.5, .64, 1.9], [-.46, 1.12, 1.82], [.46, 1.12, 1.82], [.5, .64, 1.9]], .045, 0xb4bcbd, 30, 8);
    for (const s of [-1, 1]) { arcFender(b, VD, s * .8, .46, 1.18, .55, .34); arcFender(b, VD, s * .8, .46, -1.12, .55, .34); } SOPORTES(b, this); carWheels(tilt, [.8, .46, 1.18, 'h'], [.8, .46, -1.12, 'h']);
  },
  far(q, col) { q.mt(.4, .1).box(1.8, 1.55, 2, 0xf6fafa, 0, 1.52, -.66); q.box(1.78, .65, 1.2, 0xf6fafa, 0, 1, .95); q.box(1.78, .12, 1.1, 0xf6fafa, 0, 2.2, .85); q.box(1.84, .24, .7, 0x2fbf86, 0, 1.68, -.75); q.box(1.84, .16, 2, 0x2fbf86, 0, 1.02, -.66); q.box(.8, .12, .24, 0xff3b2f, 0, 2.42, 1); farRuedas(q, .8, .46, [1.18, -1.12]); }
};

/* Tita Imán: camión grúa con electroimán */
CARRO.iman = {
  seat: [.38, 1.02, .82], hand: [.34, .42], ln: .06, gun: [-.98, 1.5, .1], alt: [.98, 1.5, .1], esc: 1.12,
  build(b, tilt, col) {
    const W = 1.82, AM = 0xffb52b, NG = 0x2b2526; BASTIDOR(b, 3.7, -.12); CABINA(b, col, { W, z: .9, L: 1.02, cinta: AM }); b.mt(.5, .4).rb(.8, .26, .05, NG, 0, .96, 1.64, -.08); b.mt(.25, .9); for (let i = 0; i < 4; i++) b.rb(.76, .026, .03, CHROME, 0, .87 + i * .06, 1.67); for (const s of [-1, 1]) FAROL(b, s * .66, .98, 1.6, .15, PI / 2 - .08);
    // Plataforma con franjas de aviso
    b.mt(.6, .4).rb(W + .06, .16, 2.2, 0x4a4f55, 0, .78, -.78); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.mt(.5).box(.03, .17, .125, i % 2 ? NG : AM, s * .945, .78, -1.8 + i * .245, .5); for (let i = 0; i < 8; i++) b.mt(.5).box(.13, .17, .03, i % 2 ? NG : AM, -.8 + i * .23, .78, -1.89, 0, 0, .5);
    // Torreta, contrapeso y pluma por encima de la cabina
    b.mt(.4, .6).cyl(.52, .16, 0x3a3435, 0, .94, -.62, 0, 0, 0, 26); b.mt(.3, .3).rb(.94, .62, .9, AM, 0, 1.32, -.62, 0, 0, 0, .2); b.mt(.5, .4).rb(1.1, .5, .42, NG, 0, 1.3, -1.24, 0, 0, 0, .25); b.mt(.05, .4).rb(.3, .3, .03, 0x31505a, .3, 1.42, -.16);
    const A = [0, 1.55, -.72], B = [0, 3.15, 1.62]; for (const s of [-1, 1]) for (const v of [0, 1]) { b.mt(.35, .4).rod([s * .2, A[1] + v * .3, A[2] - v * .12], [s * .1, B[1] + v * .13, B[2]], .04, AM, .03); } for (let i = 0; i < 8; i++) { const t = i / 8, u = (i + 1) / 8, w = lerp(.2, .1, t), w2 = lerp(.2, .1, u), P = (k, v) => [0, lerp(A[1], B[1], k) + v * lerp(.3, .13, k), lerp(A[2], B[2], k) - v * lerp(.12, 0, k)]; for (const s of [-1, 1]) { const p = P(t, 0), q = P(u, 1); b.rod([s * w, p[1], p[2]], [s * w2, q[1], q[2]], .016, AM, .016, 5); } const p = P(t, 0), q = P(u, 0); b.rod([-w, p[1], p[2]], [w2, q[1], q[2]], .016, AM, .016, 5); }
    b.mt(.4, .7).cyl(.14, .24, 0x3a3435, 0, 3.2, 1.62, 0, 0, PI / 2, 16); b.rod([0, 1.75, -.9], [0, 2.75, -1.1], .05, AM); b.mt(.3, .8).rod([0, 2.75, -1.1], [0, 3.25, 1.6], .014, 0x8d9294); b.rod([0, 2.75, -1.1], [0, 1.5, -1.3], .014, 0x8d9294);
    // Electroimán de herradura colgando adelante
    b.mt(.3, .8).rod([0, 3.1, 1.74], [0, 2.42, 1.86], .02, 0x8d9294); b.mt(.4, .7).tor(.08, .025, 0xb4bcbd, 0, 2.38, 1.87, 0, 0, 0, 14); b.mt(.3, .35).tor(.27, .11, col, 0, 2.0, 1.87, 0, 0, 0, 24, PI, 1, 1, 1, 12); for (const s of [-1, 1]) { b.cyl(.11, .2, col, s * .27, 1.92, 1.87, 0, 0, 0, 16); b.mt(.2, .9).cyl(.112, .14, 0xe6e9ea, s * .27, 1.76, 1.87, 0, 0, 0, 16); for (let i = 0; i < 4; i++) b.mt(.35, .7).tor(.12, .016, 0xc8743a, s * .27, 1.86 + i * .035, 1.87, PI / 2, 0, 0, 16, TAU, 1, 1, 1, 5); } b.mt(.2, 0, 2.2).ball(.05, 0xc79bff, 0, 1.74, 1.87);
    // Patas de apoyo, chatarra pegada y bobinas
    for (const s of [-1, 1]) { b.mt(.4, .6).rb(.12, .5, .14, AM, s * .96, .7, -1.62); b.cyl(.13, .05, 0x3a3435, s * .96, .42, -1.62, 0, 0, 0, 14); BALIZA(b, s * .7, 2.28, .7, 0xb48cff); ROJA(b, s * .7, .6, -1.92); b.mt(.35, .75).cyl(.18, .24, 0xc8743a, s * .72, 1.02, -1.45, 0, 0, 0, 18); }
    b.mt(.35, .85); b.rb(.24, .1, .18, 0x8d9294, .5, .92, -.2, .3, .4); b.tor(.13, .04, 0x8d9294, -.55, .92, -.15, 1.2, .3, 0, 14); b.rod([-.7, .92, -.5], [-.62, .92, .1], .03, 0xb4bcbd); b.rb(2.0, .3, .1, 0xb4bcbd, 0, .58, 1.92, .1, 0, 0, .3); for (let i = 0; i < 6; i++) b.mt(.5).box(.13, .3, .11, i % 2 ? NG : AM, -.8 + i * .32, .58, 1.925, .1, 0, .4);
    for (const s of [-1, 1]) { arcFender(b, NG, s * .82, .46, 1.18, .56, .34); b.mt(.45, .6).rod([s * .86, 1.24, .42], [s * .98, 1.34, .1], .045, 0x3a3435); } SOPORTES(b, this); carWheels(tilt, [.82, .46, 1.18, 'h'], [.82, .46, -1.1, 'h']);
  },
  far(q, col) { q.mt(.4, .2).box(1.82, .7, 1.2, col, 0, 1, .95); q.box(1.82, .12, 1.1, col, 0, 2.2, .85); q.box(1.82, 1, .1, col, 0, 1.75, .4); q.box(1.88, .2, 2.2, 0x4a4f55, 0, .78, -.78); q.box(1, .7, 1.2, 0xffb52b, 0, 1.3, -.8); q.rod([0, 1.6, -.7], [0, 3.2, 1.6], .14, 0xffb52b); q.box(.7, .5, .22, col, 0, 1.95, 1.87); farRuedas(q, .82, .46, [1.18, -1.1]); }
};

/* Maestro Adobe: betonera de obra */
CARRO.adobe = {
  seat: [.38, 1.02, .86], hand: [.34, .42], ln: .06, gun: [-.98, 1.5, .16], alt: [.98, 1.5, .16], esc: 1.12,
  build(b, tilt, col) {
    const W = 1.82, CR = 0xf0e4cc, NG = 0x3a3435; BASTIDOR(b, 3.8, -.14); CABINA(b, col, { W, z: .94, L: 1.0, cinta: CR }); b.mt(.5, .4).rb(.86, .26, .05, 0x2b2526, 0, .96, 1.66, -.08); b.mt(.25, .9); for (let i = 0; i < 7; i++) b.rb(.03, .24, .03, CHROME, -.36 + i * .12, .96, 1.69, -.08); for (const s of [-1, 1]) FAROL(b, s * .66, .98, 1.62, .15, PI / 2 - .08);
    // Trompo: tambor inclinado con franjas en espiral
    const y = 1.66, z = -.62, a = -1.24, D = (dx, dy, dz) => { const c = Math.cos(a), s = Math.sin(a); return [dx, y + dy * c - dz * s, z + dy * s + dz * c]; };
    b.mt(.34, .25).lathe([[.02, -1.12], [.42, -1.1], [.66, -.78], [.84, -.2], [.84, .16], [.62, .74], [.4, 1.18], [.44, 1.24], [.36, 1.22], [.02, 1.1]], CR, 0, y, z, a, 0, 0, 30);
    for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 22; i++) { const t = i / 22, h = lerp(-1.0, 1.1, t), r = h < -.78 ? lerp(.42, .66, (h + 1.1) / .32) : h < -.2 ? lerp(.66, .84, (h + .78) / .58) : h < .16 ? .84 : h < .74 ? lerp(.84, .62, (h - .16) / .58) : lerp(.62, .4, (h - .74) / .44), w = t * 4.2 + k * TAU / 3; pts.push(D(Math.cos(w) * (r + .012), h, Math.sin(w) * (r + .012))); } b.mt(.4, .1).tube(pts, .06, col, 60, 6); }
    b.mt(.4, .7).tor(.85, .035, 0x8d9294, ...D(0, -.02, 0), a + PI / 2, 0, 0, 34); b.mt(.5, .5); for (const s of [-1, 1]) { b.rod([s * .5, .62, -1.55], [s * .56, 1.72, -1.4], .06, NG); b.rod([s * .6, .62, .05], [s * .6, 1.2, .05], .06, NG); b.rod([s * .5, .62, -1.1], [s * .56, 1.72, -1.4], .05, NG); }
    // Canaleta y tolva
    b.mt(.5, .5).cone(.42, .4, 0x8d9294, 0, 2.42, -1.78, PI, 0, 0, 18); b.mt(.4, .7).rb(.4, .05, .9, 0xb4bcbd, 0, 1.56, -2.06, .85); for (const s of [-1, 1]) b.rb(.05, .18, .9, 0xb4bcbd, s * .2, 1.62, -2.06, .85); b.mt(.95).ball(.14, 0xb9b0a2, 0, 1.24, -2.38, 1.2, .7, 1, 10); b.mt(.5, .5).rod([.5, .8, -1.86], [.5, 2.3, -1.6], .025, NG); b.rod([.72, .8, -1.86], [.72, 2.3, -1.6], .025, NG); for (let i = 0; i < 6; i++) b.rod([.5, .95 + i * .24, -1.83 + i * .04], [.72, .95 + i * .24, -1.83 + i * .04], .018, NG);
    // Ladrillos, pala y conos
    for (const s of [-1, 1]) { b.mt(.6, .4).rb(.3, .06, 1.1, NG, s * .82, .72, -.35); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) b.mt(.95, 0, 0, 0).rb(.24, .13, .3, [0xa8573a, 0xb5764f, 0x96492f][(r + i) % 3], s * .84, .82 + r * .14, -.68 + i * .33, 0, 0, 0, .15); }
    b.mt(.7).rod([-1.0, .9, -1.0], [-1.0, 1.7, -.2], .025, 0x8a5a34); b.mt(.35, .7).rb(.04, .3, .24, 0x8d9294, -1.0, 1.82, -.08, .8); b.mt(.5, 0, .3).cone(.15, .4, 0xf2661f, -.5, 2.48, .8, 0, 0, 0, 16); b.mt(.4, 0, .3).cyl(.1, .07, 0xffffff, -.5, 2.46, .8, 0, 0, 0, 14, .08); BALIZA(b, .4, 2.28, .9);
    b.mt(.35, .8).rb(2.0, .34, .12, 0xb4bcbd, 0, .58, 1.94, .08, 0, 0, .25); for (const s of [-1, 1]) b.mt(.6).rb(.5, .2, .06, 0xf2661f, s * .6, .6, 2.0, .08);
    for (const s of [-1, 1]) { arcFender(b, NG, s * .82, .46, 1.2, .56, .34); arcFender(b, NG, s * .82, .46, -1.18, .56, .34); ROJA(b, s * .74, .62, -1.98); b.mt(.45, .6).rod([s * .86, 1.24, .46], [s * .98, 1.34, .16], .045, NG); } SOPORTES(b, this); carWheels(tilt, [.82, .46, 1.2, 'h'], [.82, .46, -1.18, 'h']);
  },
  far(q, col) { q.mt(.4, .2).box(1.82, .7, 1.2, col, 0, 1, .98); q.box(1.82, .12, 1.1, col, 0, 2.2, .88); q.box(1.82, 1, .1, col, 0, 1.75, .44); q.cyl(.8, 1.5, 0xf0e4cc, 0, 1.66, -.75, -1.24, 0, 0, 12, .6); q.box(1.9, .4, 1.1, 0xa8573a, 0, .9, -.35); farRuedas(q, .82, .46, [1.2, -1.18]); }
};

/* El Congrio: anfibio de buzo */
CARRO.congrio = {
  seat: [0, .92, -.1], hand: [.36, .42], ln: .1, gun: [-.86, 1.42, .2], alt: [.86, 1.42, .2], esc: 1.14,
  build(b, tilt, col) {
    const CB = 0xd49a3a, CR = 0xf6e7c8, RJ = 0xe2502f, casco = () => b.mt(.3, .3);
    // Casco de bote: proa levantada
    casco(); b.ball(.82, col, 0, .84, .75, .98, .5, 1.5, 24); b.rb(1.6, .62, 2.1, col, 0, .8, -.55, 0, 0, 0, .35); b.mt(.4, .2).ball(.83, CR, 0, .83, .75, .985, .16, 1.51, 24); b.rb(1.63, .16, 2.12, CR, 0, .8, -.55, 0, 0, 0, .4); b.mt(.5).tube([[-.8, 1.1, -1.55], [-.82, 1.13, .2], [-.6, 1.2, 1.25], [0, 1.26, 1.86], [.6, 1.2, 1.25], [.82, 1.13, .2], [.8, 1.1, -1.55]], .06, 0x8a5a34, 50, 9);
    b.mt(.75).rb(1.1, .1, 1.3, 0x5a3a26, 0, 1.12, -.3); b.rb(.7, .6, .14, 0x5a3a26, 0, 1.3, -.52, -.12, 0, 0, .3);
    // Ojos de buey, parabrisas bajo de latón
    for (const s of [-1, 1]) for (const z of [.35, -.35, -1.0]) { b.mt(.25, .9).tor(.13, .03, CB, s * .815, .92, z, 0, PI / 2, 0, 20); b.mt(.05, .4).cyl(.12, .03, 0x31505a, s * .81, .92, z, 0, 0, PI / 2, 18); }
    b.mt(.2, .9).tube([[-.6, 1.2, .72], [-.5, 1.56, .6], [.5, 1.56, .6], [.6, 1.2, .72]], .035, CB, 30, 8); b.rod([0, 1.22, .74], [0, 1.56, .6], .02, CB);
    // Flotadores a los lados, salvavidas y ancla
    for (const s of [-1, 1]) { b.mt(.55).cap([s * .98, .98, .55], [s * .98, .98, -1.1], .17, 0xffb52b, .17, 16); for (const z of [.3, -.3, -.85]) b.mt(.5).tor(.175, .025, 0x2b2526, s * .98, .98, z, 0, 0, 0, 16); }
    b.mt(.6).tor(.3, .11, CR, 0, 1.42, -1.6, .15, 0, 0, 24); b.mt(.5); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + PI / 4; b.rb(.2, .25, .25, RJ, Math.cos(w) * .3, 1.42 + Math.sin(w) * .3, -1.6 - Math.sin(w) * .04, .15, 0, w); }
    b.mt(.35, .8); b.rod([-.36, 1.1, 1.62], [-.36, .66, 1.86], .035, 0x4a4e52); b.tor(.16, .035, 0x4a4e52, -.36, .74, 1.84, .5, 0, PI, 16, PI); b.tor(.06, .02, 0x4a4e52, -.36, 1.16, 1.6, 0, 0, 0, 12);
    // Hélice, chimenea con manguera y arpón
    b.mt(.3, .85).cyl(.07, .3, CB, 0, .66, -1.78, PI / 2, 0, 0, 14); for (let i = 0; i < 3; i++) { const w = i * TAU / 3; b.ball(.17, CB, Math.cos(w) * .18, .66 + Math.sin(w) * .18, -1.92, 1.1, .55, .16, 10); } b.mt(.4, .5).tor(.42, .03, 0x3a3435, 0, .66, -1.88, 0, 0, 0, 26);
    b.mt(.35, .6).cyl(.11, 1.0, CR, -.52, 1.6, -1.15, 0, 0, 0, 16); b.mt(.4).cyl(.115, .2, RJ, -.52, 1.86, -1.15, 0, 0, 0, 16); b.mt(.4, .6).cyl(.13, .06, 0x2b2526, -.52, 2.12, -1.15, 0, 0, 0, 16); b.mt(.6).tube([[.4, 1.1, -1.1], [.62, 1.6, -1.2], [.4, 1.9, -.9], [.18, 1.7, -.45]], .05, 0xb0683a, 26, 8);
    b.mt(.3, .8).rod([.5, 1.24, 1.2], [.42, 1.34, 2.15], .03, 0xb4bcbd); b.cone(.08, .3, 0xe6e9ea, .4, 1.36, 2.28, PI / 2 - .1, 0, 0, 8); b.mt(.4, .6).rod([.5, 1.2, 1.1], [.55, 1.1, .9], .05, 0x3a3435);
    for (const s of [-1, 1]) { FAROL(b, s * .3, 1.3, 1.5, .13, PI / 2 - .1); ROJA(b, s * .6, .98, -1.62); b.mt(.4, .6).rod([s * .5, .6, 1.02], [s * .8, .44, 1.02], .05, 0x3a3435); b.rod([s * .5, .6, -1.0], [s * .8, .44, -1.0], .05, 0x3a3435); b.rod([s * .78, 1.12, .2], [s * .86, 1.26, .2], .04, 0x3a3435); } SOPORTES(b, this); carWheels(tilt, [.88, .44, 1.02, 'b'], [.88, .44, -1.0, 'b']);
  },
  far(q, col) { q.mt(.4, .2).ball(.82, col, 0, .84, .75, .98, .5, 1.5, 10); q.box(1.6, .62, 2.1, col, 0, .8, -.55); for (const s of [-1, 1]) q.box(.32, .32, 1.9, 0xffb52b, s * .98, .98, -.28); q.cyl(.11, 1, 0xf6e7c8, -.52, 1.6, -1.15, 0, 0, 0, 6); farRuedas(q, .88, .44, [1.02, -1]); }
};

/* Tía Voltio: triciclo eléctrico con torre */
CARRO.voltio = {
  seat: [0, .92, -.02], hand: [.36, .42], ln: .1, gun: [-.74, 1.36, .12], alt: [.74, 1.36, .12], esc: 1.16,
  build(b, tilt, col) {
    const AZ = 0x2f5a8c, NG = 0x2b2526, CU = 0xc8743a, paint = () => b.mt(.26, .3);
    paint(); b.ball(.5, col, 0, .84, .78, .94, .72, 1.35, 22); b.rb(1.1, .4, 1.3, col, 0, .7, -.35, 0, 0, 0, .35); b.mt(.3, .2).rb(.16, .05, .9, AZ, 0, 1.2, .8, .2, 0, 0, .4); paint(); b.rb(1.5, .42, .95, col, 0, .78, -1.05, 0, 0, 0, .3); b.mt(.7).rb(.6, .1, .5, NG, 0, .92, -.05); b.rb(.6, .6, .13, NG, 0, 1.22, -.36, -.15, 0, 0, .35);
    // Baterías a los lados con bornes y cables
    for (const s of [-1, 1]) { b.mt(.5, .2).rb(.3, .36, .84, AZ, s * .68, .74, -.2, 0, 0, 0, .15); b.mt(.4, 0, .6).rb(.02, .2, .1, 0xffffff, s * .835, .76, -.05, 0, 0, 0, .3); b.mt(.3, .8); for (const z of [.08, -.45]) b.cyl(.04, .08, z > 0 ? 0xc4321f : 0xb4bcbd, s * .68, .96, z, 0, 0, 0, 10); b.mt(.6).tube([[s * .68, .98, -.45], [s * .74, 1.3, -.7], [s * .4, 1.4, -.95], [s * .14, 1.3, -1.05]], .032, s > 0 ? 0xc4321f : NG, 24, 7); }
    // Torre de bobina con esfera arriba
    b.mt(.5, .4).cyl(.36, .14, NG, 0, 1.06, -1.05, 0, 0, 0, 24); b.mt(.45, .2).cyl(.2, 1.1, 0x3b3f46, 0, 1.65, -1.05, 0, 0, 0, 20, .14); b.mt(.3, .85); for (let i = 0; i < 14; i++) b.tor(lerp(.215, .16, i / 13), .022, CU, 0, 1.2 + i * .07, -1.05, PI / 2, 0, 0, 22, TAU, 1, 1, 1, 6); b.mt(.15, .95).tor(.3, .1, 0xdfe5e6, 0, 2.28, -1.05, PI / 2, 0, 0, 28); b.ball(.16, 0xdfe5e6, 0, 2.36, -1.05, 1, .8, 1, 16); b.mt(.1, 0, 2.4).ball(.07, 0x9fe4ff, 0, 2.52, -1.05); for (const s of [-1, 1]) { b.mt(.4, .6).rod([s * .5, .95, -1.4], [s * .1, 1.9, -1.1], .028, NG); b.mt(.4, .1).cyl(.06, .16, 0xf6e7c8, s * .56, 1.06, -1.38, 0, 0, 0, 12); for (let i = 0; i < 3; i++) b.tor(.065, .018, 0xf6e7c8, s * .56, 1.02 + i * .05, -1.38, PI / 2, 0, 0, 14, TAU, 1, 1, 1, 5); }
    // Rayo en los costados, capota de lona y focos
    for (const s of [-1, 1]) { b.mt(.4, 0, .5); b.box(.02, .22, .09, AZ, s * .765, .86, -1.0, .5); b.box(.02, .22, .09, AZ, s * .765, .7, -1.1, .5); b.box(.02, .06, .22, AZ, s * .765, .78, -1.05, .2); ROJA(b, s * .58, .84, -1.545); FAROL(b, s * .34, 1.0, 1.28, .1); }
    FAROL(b, 0, 1.12, 1.36, .17); b.mt(.05, .3).tube([[-.42, 1.12, .62], [-.36, 1.5, .44], [.36, 1.5, .44], [.42, 1.12, .62]], .025, 0xbfd4da, 26, 7);
    // Horquilla y guardabarros de adelante
    b.mt(.2, .95); for (const s of [-1, 1]) b.rod([s * .22, .98, 1.0], [s * .2, .44, 1.24], .04, CHROME); paint(); arcFender(b, col, 0, .44, 1.24, .53, .34); for (const s of [-1, 1]) arcFender(b, col, s * .84, .44, -1.0, .54, .4); b.mt(.4, .7).rb(1.5, .1, .1, 0xb4bcbd, 0, .52, -1.62);
    b.mt(.45, .6); for (const s of [-1, 1]) b.rod([s * .5, 1.0, .12], [s * .74, 1.2, .12], .035, 0x55595c); SOPORTES(b, this); carWheels(tilt, [0, .44, 1.24, 'c'], [.84, .44, -1.0, 'c']);
  },
  far(q, col) { q.mt(.4, .2).ball(.5, col, 0, .84, .78, .94, .72, 1.35, 9); q.box(1.5, .45, 2, col, 0, .76, -.6); q.cyl(.2, 1.2, 0xc8743a, 0, 1.65, -1.05, 0, 0, 0, 8); q.ball(.34, 0xdfe5e6, 0, 2.3, -1.05, 1, .5, 1, 8); q.mt(.9).cyl(.44, .26, RUB, 0, .44, 1.24, 0, 0, PI / 2, 10); farRuedas(q, .84, .44, [-1]); }
};

/* El Sereno: auto antiguo y silencioso, con un farol */
CARRO.sereno = {
  seat: [.02, .92, -.38], hand: [.36, .42], ln: .06, gun: [-.84, 1.3, .1], alt: [.84, 1.3, .1], esc: 1.16,
  build(b, tilt, col) {
    const NG = 0x1b1e33, OR = 0xd8b45a, CU = 0x5a3426, paint = () => b.mt(.18, .4);
    // Capó largo, radiador de latón, cabina abierta
    paint(); b.rb(.86, .56, 1.3, col, 0, .92, .82, 0, 0, 0, .3); b.ball(.43, col, 0, 1.1, .82, 1, .42, 1.5, 20); b.rb(1.3, .56, 1.2, col, 0, .92, -.42, 0, 0, 0, .3); b.ball(.65, col, 0, .92, -1.0, 1, .5, .95, 22); b.mt(.2, .9).rb(.8, .74, .12, OR, 0, .98, 1.5, 0, 0, 0, .35); b.mt(.5, .5).rb(.64, .58, .06, NG, 0, .96, 1.55); b.mt(.2, .9); for (let i = 0; i < 7; i++) b.rb(.022, .56, .03, OR, -.27 + i * .09, .96, 1.59); b.ball(.06, OR, 0, 1.42, 1.5); b.rod([0, 1.42, 1.5], [0, 1.56, 1.42], .018, OR);
    for (const s of [-1, 1]) { b.mt(.5, .5); for (let i = 0; i < 6; i++) b.rb(.02, .28, .04, NG, s * .435, .96, .5 + i * .12, .2); b.mt(.2, .8).rb(.02, .03, 2.0, OR, s * .5, 1.16, .2); }
    b.mt(.75).rb(1.05, .12, .56, CU, 0, 1.0, -.42); b.rb(1.05, .56, .15, CU, 0, 1.3, -.78, -.15, 0, 0, .4); b.mt(.2, .85).tube([[-.6, 1.18, .24], [-.54, 1.58, .12], [.54, 1.58, .12], [.6, 1.18, .24]], .024, OR, 26, 7);
    // Tapabarros largos y pisaderas
    b.mt(.18, .45); for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) { const w = -1.5 + i * .3, r = .56; b.rb(.34, .055, .2, NG, s * .76, .44 + Math.cos(w) * r, 1.12 - Math.sin(-w) * r, w, 0, 0, .4); b.rb(.34, .055, .2, NG, s * .76, .44 + Math.cos(w) * r, -1.08 + Math.sin(w) * r, w, 0, 0, .4); } b.rb(.3, .06, 1.2, NG, s * .76, .5, .02, 0, 0, 0, .4); b.mt(.2, .85); for (const z of [-.3, 0, .3]) b.rb(.26, .015, .05, OR, s * .76, .54, z); b.mt(.18, .45); }
    // Focos grandes, bocina y rueda de repuesto
    for (const s of [-1, 1]) { b.mt(.2, .9).ball(.19, OR, s * .5, 1.12, 1.42, 1, 1, 1.05, 18); b.mt(.1, 0, 2.2).cyl(.155, .03, 0xffe9b0, s * .5, 1.12, 1.6, PI / 2, 0, 0, 18); ROJA(b, s * .56, .92, -1.6, .1, .1); } b.mt(.2, .9).tube([[.62, 1.1, .3], [.7, 1.1, .5], [.7, 1.14, .8]], .028, OR, 14, 7); b.cone(.12, .22, OR, .7, 1.16, .88, -PI / 2 + .1, 0, 0, 16);
    b.mt(.93).tor(.33, .09, RUB, 0, 1.02, -1.62, .12, 0, 0, 26); b.mt(.2, .9).cyl(.2, .06, OR, 0, 1.02, -1.64, PI / 2 + .12, 0, 0, 20); b.mt(.3, .8).rb(1.5, .07, .07, 0xb4bcbd, 0, .5, -1.78); b.rb(1.5, .07, .07, 0xb4bcbd, 0, .52, 1.76);
    // Farol en una vara, manta y maletero
    b.mt(.4, .6).tube([[-.5, 1.1, -1.05], [-.52, 2.2, -1.1], [-.5, 2.5, -.9], [-.46, 2.48, -.62]], .028, 0x3a3435, 30, 8); b.mt(.25, .85).cyl(.13, .04, OR, -.46, 2.36, -.62, 0, 0, 0, 12); b.cone(.13, .12, OR, -.46, 2.44, -.62, 0, 0, 0, 12); b.mt(.15, 0, 3.2).cyl(.09, .24, 0xffd98a, -.46, 2.21, -.62, 0, 0, 0, 12); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + .4; b.mt(.25, .85).rod([-.46 + Math.cos(w) * .11, 2.34, -.62 + Math.sin(w) * .11], [-.46 + Math.cos(w) * .11, 2.08, -.62 + Math.sin(w) * .11], .012, OR, .012, 5); } b.cyl(.13, .04, OR, -.46, 2.07, -.62, 0, 0, 0, 12);
    b.mt(.95).cap([-.4, 1.28, -1.12], [.4, 1.28, -1.12], .13, 0x3c4478, .13, 14); b.mt(.7); for (const s of [-1, 1]) b.tor(.137, .02, CU, s * .22, 1.28, -1.12, 0, PI / 2, 0, 16);
    b.mt(.45, .6); for (const s of [-1, 1]) b.rod([s * .6, 1.12, .1], [s * .84, 1.16, .1], .035, 0x3a3435); SOPORTES(b, this); carWheels(tilt, [.76, .44, 1.12, 'c'], [.76, .44, -1.08, 'c']);
  },
  far(q, col) { q.mt(.3, .3).box(.86, .6, 1.4, col, 0, .95, .85); q.box(1.3, .56, 1.9, col, 0, .92, -.7); q.box(.8, .74, .12, 0xd8b45a, 0, .98, 1.5); for (const s of [-1, 1]) q.box(.34, .08, 3, 0x1b1e33, s * .76, .9, 0); q.ball(.13, 0xffd98a, -.46, 2.2, -.62, 1, 1.3, 1, 6); farRuedas(q, .76, .44, [1.12, -1.08]); }
};
