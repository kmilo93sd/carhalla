/* Constructor de mallas y materiales PBR. Cada vértice lleva color, rugosidad, metal, brillo propio y patrón,
   así una moto entera o un trozo de ciudad se dibuja con un solo material. */
const prim = new Map(), pg = (k, f) => prim.get(k) || (prim.set(k, f()), prim.get(k));
const UB = () => pg('b', () => new THREE.BoxGeometry(1, 1, 1));
class Build {
  constructor() { this.l = []; this.nv = 0; this.ni = 0; this.r = .8; this.me = 0; this.e = 0; this.pt = 0; }
  /* rugosidad, metal, brillo propio (0 a 4), patrón (1 calamina, 2 tablas, 3 bloques) */
  mt(r = .8, m = 0, e = 0, p = 0) { this.r = r; this.me = m; this.e = e; this.pt = p; return this; }
  add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, flat = false) {
    if (flat) { g = g.toNonIndexed(); g.computeVertexNormals(); }
    TE.set(rx, ry, rz); TM.compose(TP.set(x, y, z), TQ.setFromEuler(TE), TS.set(sx, sy, sz)); return this.addM(g, col, TM);
  }
  addM(g, col, m) { const c = TCOL.set(col); this.l.push({ g, m: m.clone(), c: [c.r, c.g, c.b], k: [this.r, this.me, this.e / 4, this.pt / 8] }); this.nv += g.attributes.position.count; this.ni += g.index ? g.index.count : g.attributes.position.count; return this; }
  box(w, h, d, col, x, y, z, rx, ry, rz) { return this.add(UB(), col, x, y, z, rx, ry, rz, w, h, d); }
  rb(w, h, d, col, x, y, z, rx, ry, rz, r = .3) { const m = Math.min(w, h, d), q = Math.round(r * 10); return this.add(pg('r' + [w / m, h / m, d / m].map(v => v.toFixed(1)) + q, () => new THREE.RoundedBoxGeometry(w / m, h / m, d / m, 2, r)), col, x, y, z, rx, ry, rz, m, m, m); }
  cyl(r, h, col, x, y, z, rx, ry, rz, seg = 12, r2 = r, open = false) { const q = Math.round(r2 / r * 20); return this.add(pg('c' + seg + '_' + q + open, () => new THREE.CylinderGeometry(q / 20, 1, 1, seg, 1, open)), col, x, y, z, rx, ry, rz, r, h, r); }
  rod(a, b, r, col, r2 = r, seg = 8) { const A = TP.set(...a).clone(), B = TS.set(...b).clone(), d = B.clone().sub(A), q = Math.round(r2 / r * 20), L = d.length(); TM.compose(A.add(B).multiplyScalar(.5), TQ.setFromUnitVectors(UP, d.normalize()), TS.set(r, L, r)); return this.addM(pg('c' + seg + '_' + q + 'false', () => new THREE.CylinderGeometry(q / 20, 1, 1, seg)), col, TM); }
  ball(r, col, x, y, z, sx = 1, sy = 1, sz = 1, seg = 12) { return this.add(pg('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.ceil(seg * .7))), col, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz); }
  cap(a, b, r, col, r2 = r, seg = 10) { this.rod(a, b, r, col, r2, seg); this.ball(r, col, ...a, 1, 1, 1, seg); return this.ball(r2, col, ...b, 1, 1, 1, seg); }
  tor(R, r, col, x, y, z, rx, ry, rz, seg = 20, arc = TAU, sx = 1, sy = 1, sz = 1, rs = 8) { return this.add(pg('t' + [(r / R).toFixed(3), seg, arc.toFixed(2), rs], () => new THREE.TorusGeometry(1, r / R, rs, seg, arc)), col, x, y, z, rx, ry, rz, R * sx, R * sy, R * sz); }
  tube(pts, r, col, seg = 14, rs = 7) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), seg, r, rs), col); }
  lathe(pr, col, x, y, z, rx, ry, rz, seg = 16) { return this.add(new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(p[0], p[1])), seg), col, x, y, z, rx, ry, rz); }
  cone(r, h, col, x, y, z, rx, ry, rz, seg = 10) { return this.add(pg('k' + seg, () => new THREE.ConeGeometry(1, 1, seg)), col, x, y, z, rx, ry, rz, r, h, r); }
  geo() {
    const P = new Float32Array(this.nv * 3), N = new Int8Array(this.nv * 4), C = new Uint8Array(this.nv * 4), K = new Uint8Array(this.nv * 4), I = this.nv > 65535 ? new Uint32Array(this.ni) : new Uint16Array(this.ni); let v = 0, q = 0;
    for (const { g, m, c, k } of this.l) {
      const p = g.attributes.position.array, n = g.attributes.normal.array, e = m.elements, nv = p.length / 3, nm = TN.getNormalMatrix(m).elements, c0 = c[0] ** .4545 * 255, c1 = c[1] ** .4545 * 255, c2 = c[2] ** .4545 * 255, k0 = k[0] * 255, k1 = k[1] * 255, k2 = k[2] * 255, k3 = k[3] * 255;
      for (let i = 0; i < nv; i++) {
        const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], a = n[i * 3], b = n[i * 3 + 1], d = n[i * 3 + 2], o = (v + i) * 3, w = (v + i) * 4;
        P[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const X = nm[0] * a + nm[3] * b + nm[6] * d, Y = nm[1] * a + nm[4] * b + nm[7] * d, Z = nm[2] * a + nm[5] * b + nm[8] * d, l = 127 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); N[w] = X * l; N[w + 1] = Y * l; N[w + 2] = Z * l;
        C[w] = c0; C[w + 1] = c1; C[w + 2] = c2; C[w + 3] = 255; K[w] = k0; K[w + 1] = k1; K[w + 2] = k2; K[w + 3] = k3;
      }
      if (g.index) { const id = g.index.array; for (let i = 0; i < id.length; i++) I[q++] = id[i] + v; } else for (let i = 0; i < nv; i++) I[q++] = v + i; v += nv;
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); G.setAttribute('vc', new THREE.BufferAttribute(C, 4, true)); G.setAttribute('rk', new THREE.BufferAttribute(K, 4, true)); G.setIndex(new THREE.BufferAttribute(I, 1)); return G;
  }
  mesh(mat = MPBR, sh = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = sh; m.receiveShadow = true; return m; }
}
const TM = new THREE.Matrix4(), TN = new THREE.Matrix3(), TQ = new THREE.Quaternion(), TP = new V3(), TS = new V3(), TE = new THREE.Euler(), TCOL = new THREE.Color(), UP = new V3(0, 1, 0);

/* Mundo: en modo liviano, luz simple sin reflejos ni ruido por píxel */
const stdMat = o => LITE ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, ...o });
/* Las hojas entre la cámara y tu moto se deshacen para no tapar la vista */
const HOJA = 'if(vRk.w>.45&&vRk.w<.55){float vd=length(vViewPosition);if(vd<11.&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(5.5,11.,vd))discard;}';
const patchLite = (mat, bike) => { mat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 vc,rk;varying vec4 vRk;varying vec3 vCc;varying vec2 vP;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vCc=pow(vc.rgb,vec3(2.2));vRk=rk;vec3 tg=abs(normal.y)>.7?vec3(1.,0.,0.):normalize(vec3(normal.z,0.,-normal.x));vP=vec2(dot(position,tg),position.y);`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRk;varying vec3 vCc;varying vec2 vP;').replace('#include <color_fragment>', `#include <color_fragment>
    ${bike ? '' : HOJA}
    diffuseColor.rgb*=vCc${bike ? '' : `*mix(1.,.7,vRk.y);float pt=floor(vRk.w*8.+.5),fb=1.-smoothstep(.06,.2,fwidth(vP.x)+fwidth(vP.y));if(pt==1.)diffuseColor.rgb*=1.+.16*sin(vP.x*13.)*fb;else if(pt==2.){float q=fract(vP.y*3.2);diffuseColor.rgb*=mix(1.,.62+.38*step(.1,q),fb);}else if(pt==3.){float q=vP.y*2.2,u=vP.x*1.05+floor(q)*.5;diffuseColor.rgb*=mix(1.,.74+.26*step(.08,fract(q))*step(.04,fract(u)),fb);}`};`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(vRk.x,.12);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRk.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vCc*vRk.z*4.;'); }; mat.customProgramCacheKey = () => 'liviano' + !!bike; return mat; };
const patchPBR = (mat, grime = .22) => { if (LITE) return patchLite(mat); mat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 vc,rk;varying vec4 vRk;varying vec3 vCc,vTn,vOp;varying float vS;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vCc=pow(vc.rgb,vec3(2.2));vRk=rk;vOp=position;vec3 tg=abs(normal.y)>.7?vec3(1.,0.,0.):normalize(vec3(normal.z,0.,-normal.x));vS=dot(position,tg);vTn=normalMatrix*tg;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec4 vRk;varying vec3 vCc,vTn,vOp;varying float vS;float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    ${HOJA}
    float pt=floor(vRk.w*8.+.5),fa=1.-smoothstep(.05,.16,fwidth(vS)),fb=1.-smoothstep(.08,.3,fwidth(vOp.y)+fwidth(vS)),gm=n3(vOp*1.3)*.6+n3(vOp*5.)*.4;diffuseColor.rgb*=vCc*(1.-${grime.toFixed(2)}+${(grime * 1.5).toFixed(2)}*gm);float rz=0.;
    if(pt==1.)diffuseColor.rgb*=.9+.1*sin(vS*13.)*fa;if(pt==2.){float q=fract(vOp.y*3.2);rz=smoothstep(.0,.1,q)*smoothstep(1.,.9,q);diffuseColor.rgb*=mix(.93,.62+.38*rz,fb);}if(pt==3.){float q=vOp.y*2.2,u=vS*1.05+floor(q)*.5;rz=smoothstep(0.,.07,fract(q))*smoothstep(0.,.035,fract(u));diffuseColor.rgb*=mix(.95,(.72+.28*rz)*(.86+.28*h31(floor(vec3(q,u,1.)))),fb);}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vRk.x+(gm-.5)*.22*step(.01,vRk.x),.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRk.y;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(pt==1.)normal=normalize(normal+normalize(vTn)*cos(vS*13.)*.62*fa);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vCc*vRk.z*4.;');
}; mat.customProgramCacheKey = () => 'pbr' + grime; return mat; };
const MPBR = patchPBR(stdMat({})), MBIKE = LITE ? patchLite(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1.1 }), true) : patchPBR(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1.35 }), .08), MPBR2 = patchPBR(stdMat({ side: THREE.DoubleSide }));

function canvasTex(w, h, fn, rep, mip = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = mip; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
/* Atlas de calcomanías: logos, franjas, letreros y murales propios */
const AT = { W: 2048, H: 1024, r: {} };
function buildAtlas() {
  const F = '"Saira Stencil One","Saira Condensed",Impact,sans-serif', R = rng(31);
  AT.tex = canvasTex(AT.W, AT.H, g => {
    const cell = (n, x, y, w, h, f) => { AT.r[n] = [x / AT.W, 1 - (y + h) / AT.H, (x + w) / AT.W, 1 - y / AT.H]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, wear = (w, h, n) => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = R(); g.beginPath(); g.ellipse(R() * w, R() * h, R() * 9, R() * 4, R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
    ['RODAJE', 'SURMAR', 'AUSTRAL', 'COCHAYUYO'].forEach((t, i) => cell('l' + i, 4, 4 + i * 128, 504, 120, (w, h) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${i === 3 ? 74 : 94}px ${F}`; g.fillText(t, w / 2, h / 2 + 4); wear(w, h, 70); }));
    cell('rampa', 516, 4, 248, 504, (w, h) => { g.fillStyle = '#e8dfcc'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8452a'; for (let i = -1; i < 5; i++) { const y = i * 124; g.beginPath(); g.moveTo(0, y + 124); g.lineTo(w / 2, y + 34); g.lineTo(w, y + 124); g.lineTo(w, y + 186); g.lineTo(w / 2, y + 96); g.lineTo(0, y + 186); g.fill(); } g.fillStyle = 'rgba(20,10,10,.25)'; for (let i = 0; i < 26; i++) g.fillRect(w * (.2 + .6 * R()), R() * h, 3 + R() * 8, 60 + R() * 160); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); });
    ['PANADERÍA', 'FIERROS', 'PESCADO', 'BENCINA', 'REPUESTOS', 'COMPLETOS', 'VULCA', 'BAZAR'].forEach((t, i) => cell('t' + i, 772 + (i % 2) * 254, 4 + Math.floor(i / 2) * 78, 248, 70, (w, h) => { const c = [['#0f555d', '#f7ead2'], ['#d8452a', '#fff'], ['#2f62d9', '#fff'], ['#f0b429', '#2b2526'], ['#2b2526', '#f0b429'], ['#c33b3b', '#ffe9b0'], ['#3f7d3a', '#fff'], ['#f7ead2', '#b0307a']][i]; g.fillStyle = c[0]; g.fillRect(0, 0, w, h); g.strokeStyle = c[1]; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = c[1]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `46px ${F}`; g.fillText(t, w / 2, h / 2 + 3, w - 30); }));
    const C = ['#e2502f', '#f2c14e', '#2fa3a0', '#f7ead2', '#c9578a', '#3a5fc0', '#7dbb4f', '#1f2d33']; // murales: olas, soles, peces y cerros
    cell('m0', 1284, 4, 376, 248, (w, h) => { g.fillStyle = C[5]; g.fillRect(0, 0, w, h); g.fillStyle = C[1]; g.beginPath(); g.arc(270, 90, 58, 0, 7); g.fill(); for (let j = 0; j < 6; j++) { g.fillStyle = C[(j * 2 + 2) % 7]; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, 118 + j * 24 + Math.sin(x * .035 + j * 1.3) * 16); g.lineTo(w, h); g.fill(); } });
    cell('m1', 1668, 4, 376, 248, (w, h) => { g.fillStyle = C[4]; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = 40 + (i % 3) * 126 + (i > 2 && i < 6 ? 34 : 0), y = 46 + Math.floor(i / 3) * 78; g.fillStyle = C[i % 4]; g.beginPath(); g.ellipse(x, y, 42, 21, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 34, y); g.lineTo(x + 64, y - 22); g.lineTo(x + 64, y + 22); g.fill(); g.fillStyle = C[7]; g.beginPath(); g.arc(x - 22, y - 4, 5, 0, 7); g.fill(); } });
    cell('m2', 1284, 260, 376, 248, (w, h) => { g.fillStyle = C[1]; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = C[[0, 2, 3, 4, 5, 6][i % 6]]; const x = (i % 7) * 58 - 12, y = 40 + Math.floor(i / 7) * 54 + (i % 2) * 14; g.fillRect(x, y, 48, 46); g.fillStyle = C[7]; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 24, y - 20); g.lineTo(x + 53, y); g.fill(); g.fillRect(x + 8, y + 12, 11, 14); g.fillRect(x + 28, y + 12, 11, 14); } });
    cell('m3', 1668, 260, 376, 248, (w, h) => { g.fillStyle = C[7]; g.fillRect(0, 0, w, h); g.lineWidth = 15; for (let i = 0; i < 9; i++) { g.strokeStyle = C[i % 7]; g.beginPath(); g.arc(w / 2, h + 14, 34 + i * 26, PI, 0); g.stroke(); } g.fillStyle = C[3]; g.font = `52px ${F}`; g.textAlign = 'center'; g.fillText('A FONDO', w / 2, 52); });
    cell('pal', 772, 320, 502, 60, (w, h) => { g.fillStyle = '#f0b429'; g.fillRect(0, 0, w, h); g.fillStyle = '#221c1c'; for (let i = -1; i < 12; i++) { g.beginPath(); g.moveTo(i * 60, h); g.lineTo(i * 60 + 30, h); g.lineTo(i * 60 + 74, 0); g.lineTo(i * 60 + 44, 0); g.fill(); } });
    cell('num', 772, 388, 250, 120, (w, h) => { g.fillStyle = '#f7ead2'; g.font = `112px ${F}`; g.textAlign = 'center'; g.fillText('09', w / 2, 102); wear(w, h, 40); });
    cell('hel', 1030, 388, 120, 120, () => { g.strokeStyle = g.fillStyle = '#f7ead2'; g.lineWidth = 9; g.beginPath(); g.arc(60, 60, 50, 0, 7); g.stroke(); g.font = `72px ${F}`; g.textAlign = 'center'; g.fillText('H', 60, 86); });
    cell('blanco', 1160, 388, 60, 60, (w, h) => { g.fillStyle = '#efe6d3'; g.fillRect(0, 0, w, h); });
    // Símbolos de las cajas
    Object.keys(ITEMS).forEach((k, i) => cell('x' + k, 4 + i * 112, 520, 106, 106, w => icon(g, k, w, true)));
    // Los mismos, sueltos sobre un disco oscuro: van flotando encima de cada caja
    Object.keys(ITEMS).forEach((k, i) => cell('y' + k, 4 + (i % 12) * 168, 636 + Math.floor(i / 12) * 168, 160, 160, w => { g.fillStyle = '#171214'; g.beginPath(); g.arc(80, 80, 76, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = ITEMS[k].css; g.stroke(); g.save(); g.translate(30, 30); g.fillStyle = g.strokeStyle = ITEMS[k].css; icon(g, k, 100); g.restore(); }));
  }, false);
  AT.mat = new THREE[LITE ? 'MeshLambertMaterial' : 'MeshStandardMaterial']({ map: AT.tex, transparent: true, ...(LITE ? {} : { roughness: .75, metalness: 0 }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, alphaTest: .04 }); // calcomanías pegadas al muro
}
/* Dibuja el símbolo de un arma o poder; se usa en las cajas y en la pantalla */
function icon(g, k, w, bg) {
  const s = w / 128, I = ITEMS[k] || POWS[k]; if (typeof Mdl !== 'undefined' && Mdl.ic && k in IC) { g.save(); if (bg) { g.fillStyle = '#231d1f'; g.fillRect(0, 0, w, w); g.fillStyle = I.css; g.fillRect(w * .055, w * .055, w * .89, w * .89); g.translate(w * .1, w * .1); Mdl.icon(g, k, w * .8, '#231d1f'); } else Mdl.icon(g, k, w, g.fillStyle); g.restore(); return; } g.save(); g.scale(s, s); if (bg) { g.fillStyle = '#231d1f'; g.fillRect(0, 0, 128, 128); g.fillStyle = I.css; g.fillRect(7, 7, 114, 114); g.fillStyle = g.strokeStyle = '#231d1f'; } g.lineCap = g.lineJoin = 'round'; g.lineWidth = 11; const P = (...a) => { g.beginPath(); a.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  if (k === 'v') { g.fillRect(52, 26, 24, 76); g.fillRect(26, 52, 76, 24); }
  if (k === 'c') { P([64, 22], [98, 34], [94, 74], [64, 106], [34, 74], [30, 34]); g.closePath(); g.fill(); }
  if (k === 't') { P([34, 30], [64, 64], [34, 98]); g.stroke(); P([66, 30], [96, 64], [66, 98]); g.stroke(); }
  if (k === 'm') { P([98, 30], [92, 58], [54, 96], [32, 74], [70, 36]); g.closePath(); g.fill(); P([38, 60], [24, 62], [20, 84], [36, 80]); g.fill(); P([68, 90], [66, 104], [44, 108], [48, 92]); g.fill(); }
  if (k === 's') { g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 31 : 45; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fill(); g.globalCompositeOperation = bg ? 'source-over' : 'destination-out'; if (bg) g.fillStyle = I.css; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
  if (k === 'i') { g.beginPath(); g.arc(64, 66, 26, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P([64, 66], [64 + Math.cos(a) * 41, 66 + Math.sin(a) * 41]); g.stroke(); } }
  if (k === 'e') for (const a of [-.55, -.19, .19, .55]) { P([64, 104], [64 + Math.sin(a) * 78, 104 - Math.cos(a) * 78]); g.stroke(); }
  if (k === 'd') { P([22, 50], [62, 50], [62, 28], [108, 64], [62, 100], [62, 78], [22, 78]); g.closePath(); g.fill(); g.lineWidth = 7; P([10, 40], [34, 40]); g.stroke(); P([10, 88], [34, 88]); g.stroke(); }
  if (k === 'j') { P([64, 16], [98, 54], [76, 54], [76, 78], [52, 78], [52, 54], [30, 54]); g.closePath(); g.fill(); for (const x of [34, 64, 94]) { P([x, 92], [x + (x - 64) * .4, 110]); g.stroke(); } }
  if (k === 'h') { for (const y of [50, 74, 98]) { g.beginPath(); for (let x = 18; x <= 110; x += 4) g.lineTo(x, y + Math.sin((x - 18) / 92 * TAU * 1.5) * 8); g.stroke(); } P([44, 32], [84, 32]); g.stroke(); }
  if (k === 'u') { for (const [x, y, r] of [[44, 72, 24], [70, 54, 27], [90, 76, 20], [62, 84, 20]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  if (k === 'a') { P([64, 18], [90, 62], [88, 86], [64, 104], [40, 86], [38, 62]); g.closePath(); g.fill(); }
  if (k === 'l') { for (const [x, a] of [[84, .45], [46, 1]]) { g.globalAlpha = a; g.beginPath(); g.arc(x, 36, 15, 0, 7); g.fill(); P([x - 24, 104], [x - 20, 66], [x, 56], [x + 20, 66], [x + 24, 104]); g.closePath(); g.fill(); } g.globalAlpha = 1; }
  if (k === 'r') { g.save(); g.translate(64, 64); g.rotate(.78); g.fillRect(-9, -22, 18, 62); g.beginPath(); g.arc(0, -30, 24, -1.02, PI + 1.02); g.lineTo(-9, -36); g.lineTo(9, -36); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 42, 13, 0, 7); g.fill(); g.restore(); }
  if (k === 'g') { P([22, 108], [70, 58]); g.stroke(); g.lineWidth = 12; g.beginPath(); g.arc(80, 48, 26, 2.5, 6.6); g.stroke(); P([100, 62], [112, 44], [92, 42]); g.closePath(); g.fill(); g.beginPath(); g.arc(22, 106, 11, 0, 7); g.fill(); }
  if (k === 'b') { g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = i % 2 ? 26 : i % 4 ? 46 : 38; g.lineTo(64 + Math.cos(a) * r, 58 + Math.sin(a) * r); } g.closePath(); g.fill(); g.fillRect(50, 70, 11, 42); g.fillRect(74, 66, 9, 30); g.beginPath(); g.arc(104, 100, 8, 0, 7); g.arc(22, 98, 6, 0, 7); g.fill(); }
  if (k === 'f') { g.lineWidth = 10; g.strokeRect(24, 40, 80, 66); P([24, 62], [104, 62]); g.stroke(); g.lineWidth = 8; P([40, 28], [88, 28]); g.stroke(); g.beginPath(); g.arc(48, 82, 8, 0, 7); g.arc(80, 82, 8, 0, 7); g.fill(); }
  if (k === 'k') { g.lineWidth = 12; g.beginPath(); g.arc(66, 66, 38, -2.3, 2.6); g.stroke(); P([18, 34], [56, 26], [44, 62]); g.closePath(); g.fill(); g.lineWidth = 9; P([66, 44], [66, 68], [82, 78]); g.stroke(); }
  if (k === 'o') { g.lineWidth = 10; P([64, 66], [34, 108]); g.stroke(); P([64, 66], [94, 108]); g.stroke(); P([64, 66], [64, 108]); g.stroke(); g.fillRect(40, 38, 40, 30); g.fillRect(76, 42, 40, 9); g.fillRect(76, 55, 40, 9); g.beginPath(); g.arc(40, 53, 15, 0, 7); g.fill(); }
  g.restore();
}
class Decals {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  /* centro, eje derecho, eje arriba, ancho, alto, celda */
  quad(c, r, u, w, h, k) { const b = this.p.length / 3, [a0, b0, a1, b1] = AT.r[k], N = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]]; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let q = 0; q < 3; q++) this.p.push(c[q] + r[q] * i * w / 2 + u[q] * j * h / 2 + N[q] * .03); this.n.push(...N); this.u.push(i < 0 ? a0 : a1, j < 0 ? b0 : b1); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); const m = new THREE.Mesh(g, AT.mat); m.receiveShadow = true; return m; }
}
