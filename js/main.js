/* Arranque, calidad gráfica, cámara, entradas y bucle. */
const save = () => { if (window.NOREN) return; try { localStorage.setItem(GAME.id, JSON.stringify({ n: G.nick || $('nick').value, c: G.ch, s: Snd.on, q: Qual.pick, px: Qual.px, tp: G.tp, tn: G.tn, o: Opt })); } catch { } };
/* Gustos del control táctil: tamaño, sensibilidad, zurdo, disparo solo y vibración */
const Opt = { v: 2, sz: 1, se: 1, zu: 0, au: 1, ay: 1, vi: 1, av: 0 }, OSZ = [.88, 1, 1.16], OSE = [.65, 1, 1.4, 1.85], vib = ms => { if (TOUCH && Opt.vi) try { navigator.vibrate?.(ms); } catch { } };
/* Sin 3D: se avisa en vez de quedar cargando */
const mkRen = () => { try { return new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: !!window.HOLD }); } catch (e) { $('boot').textContent = 'Este navegador no puede mostrar 3D. Prueba con otro, o activa la aceleración por hardware.'; throw e; } };
const ren = window.NOREN ? { shadowMap: {}, capabilities: {}, domElement: $('cv') } : mkRen(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, LITE ? .6 : .25, LITE ? 1900 : 2600);
ren.shadowMap.enabled = !LITE; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = .95;

/* ---- calidad: tres niveles; en automático sube o baja según los cuadros por segundo ---- */
const QL = [ // resolución, sombra, radio de sombra, radio de trozos, vegetación, partículas, posproceso
  { n: 'Baja', pr: 1, sh: 1024, sr: 46, R: 128, veg: .22, amt: .5, post: 0, fog: .0021 }, { n: 'Media', pr: 1.25, sh: 2048, sr: 66, R: 185, veg: .65, amt: 1, post: 1, fog: .0013 }, { n: 'Alta', pr: 1.6, sh: 3072, sr: 80, R: 225, veg: 1, amt: 1.3, post: 2, fog: .0012 }];
/* Celular: un solo nivel sencillo, sin sombras ni posproceso. Solo cambia la resolución, contada en pixeles totales */
if (LITE) QL[0] = { n: 'Celular', sh: 0, sr: 46, R: 118, veg: .16, amt: .32, post: 0, fog: .003 };
const PXL = [{ n: 'rápida', px: .4e6 }, { n: 'normal', px: .72e6 }, { n: 'nítida', px: 1.3e6 }];
const Qual = { lv: LITE ? 0 : 1, pick: -1, px: 1, max: 2, lights: LITE ? 1 : 3, pr: 1, post: null, hi: 0, lo: 0, cambios: 0, perdido: 0, k: 1, tope: 60, bl: 0, rondas: [], ac: [0, 0, 999] };
Qual.set = lv => {
  Qual.lv = lv; const q = QL[lv]; Stream.R = q.R; Stream.veg = q.veg; FX.amt = q.amt; Qual.pr = Math.min(devicePixelRatio || 1, q.pr); if (window.NOREN) return; scene.fog.density = q.fog; World.seaU.fogD.value = q.fog; FX.mesh.material.uniforms.fd.value = q.fog;
  if (LITE) { size(); Qual.label(); return; }
  const s = World.sun.shadow; if (s.mapSize.x !== q.sh) { s.mapSize.set(q.sh, q.sh); s.map?.dispose(); s.map = null; } Object.assign(s.camera, { left: -q.sr, right: q.sr, top: q.sr, bottom: -q.sr }); s.camera.updateProjectionMatrix(); s.normalBias = q.sr / q.sh * 1.6;
  Qual.build(); size(true); Qual.label();
};
Qual.name = () => LITE ? PXL[Qual.px].n : Qual.pick < 0 ? 'auto (' + QL[Qual.lv].n.toLowerCase() + ')' : QL[Qual.lv].n.toLowerCase();
Qual.label = () => { const b = $('bqual'); if (b) b.textContent = 'Gráficos: ' + Qual.name(); };
Qual.go = i => { if (LITE) { Qual.px = i; Qual.k = 1; Qual.tope = 60; size(); Qual.label(); } else { Qual.pick = i; Qual.set(i < 0 ? 1 : i); Qual.max = 2; Qual.hi = 0; } Qual.lo = 0; save(); };
/* Datos para saber qué pasa en un equipo ajeno: todo cabe en una sola foto de la pantalla */
let BAT = null, bat0 = 0; try { navigator.getBattery?.().then(b => { BAT = b; bat0 = b.level; }).catch(() => { }); } catch { }
Qual.diag = () => {
  const g = ren.getContext?.(); if (!g) return []; const d = g.getExtension('WEBGL_debug_renderer_info'), N = navigator.connection || {}, V = Net.room?.via?.() || { d: 0, r: 0 }, s1 = v => (v / 1000).toFixed(1).replace('.', ','), mb = v => (v / 1048576).toFixed(1).replace('.', ','), min = Net.t0 ? Math.max((performance.now() - Net.t0) / 60000, .05) : 0, J = [...Net.P.values()].filter(p => !p.gone).map(p => Math.round(p.jit || 0)), M = performance.memory; Net.room?.mide?.();
  return [
    ['Versión', `${document.querySelector('script[src*="main.js"]')?.getAttribute('src').split('?v=')[1] || '?'}, ${LITE ? 'celular' : 'computador'}, ${TOUCH ? 'táctil' : 'mouse'}${COARSE ? ', dedo' : ''}${Mdl.on ? '' : ', modelos antiguos'}`],
    ['Carga', HITOS.map(([n, t]) => `${n} ${s1(t)}`).join(', ') + ' s'], ['Modelos', `${Mdl.got} de ${Mdl.tot}, ${r2(Mdl.kb / 1024)} MB${Mdl.err ? ', ' + Mdl.err + ' fallaron' : ''}`],
    ['Cuadros por segundo', `${Math.round(G.fps || 0)}, el peor ${Math.round(Qual.min || 0)}, tope ${LITE ? Qual.tope : 'libre'}`], ['Rondas (promedio/peor)', Qual.rondas.map(r => `${r[0]}/${r[1]}`).join('  ') || 'ninguna todavía'],
    ['Resolución', `${g.drawingBufferWidth} x ${g.drawingBufferHeight}, ${Qual.name()}${LITE ? ' al ' + Math.round(Qual.k * 100) + '%' : ''}, ${Qual.cambios} cambios${Qual.perdido ? ', gráfica perdida ' + Qual.perdido : ''}`], ['Pantalla', `${innerWidth} x ${innerHeight}, densidad ${r2(devicePixelRatio || 1)}${VP.rot ? ', de lado' : ''}${document.fullscreenElement ? ', completa' : ''}`],
    ['Red', `${N.type || '?'} ${N.effectiveType || ''} ${N.downlink ? N.downlink + ' Mbps' : ''}, directo ${V.d}, relevo ${V.r}, ida y vuelta ${Net.ping ? Math.round(Net.ping) + ' ms' : '?'}${J.length ? ', varía ' + J.join('/') : ''}${G.host ? ', anfitrión' : ''}`], ['Datos por minuto', min ? `baja ${mb((Net.baja || 0) / min)} MB, sube ${mb((Net.sub || 0) / min)} MB, en ${Math.round(min)} min` : 'sin jugar'],
    ['Batería', BAT ? `${Math.round(BAT.level * 100)}%, al abrir ${Math.round(bat0 * 100)}%${BAT.charging ? ', cargando' : ''}` : 'sin dato'], ['Memoria', `${M ? Math.round(M.usedJSHeapSize / 1048576) + ' MB' : '?'}, equipo ${navigator.deviceMemory || '?'} GB, ${navigator.hardwareConcurrency || '?'} núcleos`],
    ['Gráfica', String(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)).slice(0, 70)], ['Dibujo', `${g.getParameter(g.DEPTH_BITS)} bits, bordes ${g.getParameter(g.SAMPLES)}x, textura ${g.getParameter(g.MAX_TEXTURE_SIZE)}, ${Stream.live.size} trozos${Qual.post ? ', con efectos' : ''}`]];
};
/* Un solo pixel con un valor imposible (infinito o sin número) se riega con el brillo y tapa la pantalla de blanco.
   Se revisa bit a bit, porque algunas gráficas optimizan la comparación normal y la saltan */
const SANO = 'vec3 sano(vec3 c,float m){uvec3 b=floatBitsToUint(c)&0x7f800000u;return vec3(b.x==0x7f800000u?0.:clamp(c.x,0.,m),b.y==0x7f800000u?0.:clamp(c.y,0.,m),b.z==0x7f800000u?0.:clamp(c.z,0.,m));}';
const FINAL = { uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2() }, t: World.t, sp: { value: 0 }, wet: { value: 0 }, asp: { value: 1 }, sk: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform vec2 px;uniform float t,sp,wet,asp;uniform vec4 sk[3];${'float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*p.y*43.7);}'}
  ${SANO}
  vec3 S(vec2 p){return sano(texture2D(tDiffuse,clamp(p,px,1.-px)).rgb,24.);}float L(vec3 c){c=c/(1.+c);return dot(c,vec3(.3,.59,.11));}
  void main(){vec2 p=u,c=u-.5;
    for(int i=0;i<3;i++){vec4 k=sk[i];if(k.w>0.){vec2 d=(u-k.xy)*vec2(asp,1.);float l=length(d),e=smoothstep(.16,0.,abs(l-k.z))*k.w;p-=normalize(d+1e-4)*e*.028/vec2(asp,1.);}}
    if(wet>.01){for(int j=0;j<2;j++){float s=j==0?9.:17.;vec2 g=u*vec2(asp,1.)*s;g.y+=t*(j==0?.35:.12);vec2 id=floor(g),f=fract(g)-.5;float r=h(id+float(j)*31.);f+=vec2(h(id+3.)-.5,h(id+7.)-.5)*.5;f.y*=.75;float a=step(1.-wet*.55,r)*smoothstep(.24,.05,length(f));p+=f*a*.09;}}
    vec3 m=S(p);
    #ifdef SUAVE
    vec3 a=S(p+vec2(px.x,0.)),b=S(p-vec2(px.x,0.)),d=S(p+vec2(0.,px.y)),e=S(p-vec2(0.,px.y));float lm=L(m),la=L(a),lb=L(b),ld=L(d),le=L(e),mx=max(lm,max(max(la,lb),max(ld,le))),mn=min(lm,min(min(la,lb),min(ld,le)));if(mx-mn>max(.03,mx*.12)){vec2 dir=normalize(vec2(ld-le,-(la-lb))+1e-5)*px;m=(m+S(p+dir*.75)+S(p-dir*.75))/3.;}
    #endif
    if(sp>.01){vec3 s=m;for(int i=1;i<6;i++)s+=S(p-c*float(i)*.017*sp*smoothstep(.1,.6,length(c)));m=mix(m,s/6.,smoothstep(.08,.4,length(c)));}
    float v=1.-dot(c,c)*.62;m*=v;m=mix(vec3(dot(m,vec3(.3,.59,.11))),m,1.07);gl_FragColor=vec4(m,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float n=h(u*vec2(1234.,711.)+fract(t))-.5;gl_FragColor.rgb+=n*.012;}` };
Qual.build = () => {
  const old = Qual.post; if (old) { old.c.dispose(); old.p.forEach(x => x.dispose?.()); Qual.post = null; } const lv = QL[Qual.lv].post; if (!lv) return;
  if (!ren.extensions.has('EXT_color_buffer_float') && !ren.extensions.has('EXT_color_buffer_half_float')) return;
  const { w, h } = VP, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: lv === 1 ? 4 : 0 }), c = new THREE.EffectComposer(ren, rt), P = [];
  if (lv === 2) { const a = new THREE.N8AOPass(scene, cam, w, h); Object.assign(a.configuration, { aoRadius: 2.6, distanceFalloff: .8, intensity: 2.6, halfRes: true, gammaCorrection: false, aoSamples: 12, denoiseSamples: 4, denoiseRadius: 10, transparencyAware: false }); a.configuration.color.set(0x1a0f16); P.push(a); } else P.push(new THREE.RenderPass(scene, cam));
  const bl = new THREE.UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .34, .55, 1.15), hp = bl.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace('void main()', SANO + '\nvoid main()').replace(/(vec4 texel = texture2D\( ?tDiffuse, ?vUv ?\);)/, '$1 texel.rgb = sano(texel.rgb, 10.);'); if (!hp.fragmentShader.includes('sano(texel')) console.error('brillo sin filtro'); P.push(bl); const f = new THREE.ShaderPass(new THREE.ShaderMaterial({ ...FINAL, defines: lv === 2 ? { SUAVE: 1 } : {}, uniforms: THREE.UniformsUtils.clone(FINAL.uniforms) })); f.material.uniforms.t = World.t; P.push(f); P.forEach(x => c.addPass(x)); Qual.post = { c, p: P, f };
};
/* Cambiar el tamaño borra el lienzo: por eso se vuelve a dibujar ahí mismo, y nunca si no cambió nada */
const size = force => {
  VP.read(); const { w, h, rot } = VP, B = document.body, C = B.classList; C.toggle('rot', rot); C.toggle('vert', h > w); C.toggle('nar', w <= 860); C.toggle('low', h <= 560); C.toggle('bajo', h <= 325); C.toggle('mid', h > 560 && h <= 760 && w > 860); { const mb = w < h * 1.1 || w < 640 && h > 460, u = mb ? clamp(Math.min(w / 520, h / 900), .7, 1.1) : clamp(Math.min(w / 1360, h / 780), .5, 1.12); C.toggle('mb', mb); C.toggle('ma', !mb); C.toggle('nar6', w < 600); C.toggle('h7', h <= 820); C.toggle('h5', h <= 600); C.toggle('h4', h <= 380); for (const id of ['menu', 'tools']) $(id).style.setProperty('--u', u.toFixed(3)); }
  // Botones táctiles: el tamaño elegido, mientras quepan entre el mapa y el borde
  C.toggle('zur', !!Opt.zu); B.style.setProperty('--z', Math.min(OSZ[Opt.sz], h > w ? w / 352 : (h - (h <= 325 ? 86 : 100)) / 228).toFixed(3)); Object.assign(B.style, rot ? { width: w + 'px', height: h + 'px', transform: `translateX(${innerWidth}px) rotate(90deg)` } : { width: '', height: '', transform: '' });
  cam.aspect = w / h; cam.updateProjectionMatrix(); if (window.NOREN) return; if (LITE) Qual.pr = clamp(Math.sqrt(PXL[Qual.px].px * Qual.k / (w * h)), .7, Math.max(1, Math.min(devicePixelRatio || 1, 3)));
  const W = Math.floor(w * Qual.pr), H = Math.floor(h * Qual.pr), cv = ren.domElement; if (cv.width === W && cv.height === H && !force) return; Qual.cambios++; ren.setPixelRatio(Qual.pr); ren.setSize(w, h, false);
  const p = Qual.post; if (p) { p.c.setPixelRatio(Qual.pr); p.c.setSize(w, h); p.f.material.uniforms.px.value.set(1 / (w * Qual.pr), 1 / (h * Qual.pr)); p.f.material.uniforms.asp.value = w / h; } if (window.READY) Qual.render();
};
/* La barra del navegador aparece y desaparece: los cambios chicos esperan a que se quede quieta */
let rzT = 0; const onSize = () => { clearTimeout(rzT); const w = innerWidth, h = innerHeight, o = onSize.o || [0, 0]; if (Math.abs(w - o[0]) > 60 || Math.abs(h - o[1]) > 130 || !LITE) { onSize.o = [w, h]; size(); } else rzT = setTimeout(() => { onSize.o = [w, h]; size(); }, 400); };
addEventListener('resize', onSize); addEventListener('orientationchange', () => setTimeout(onSize, 250));
$('cv').addEventListener('webglcontextlost', e => { e.preventDefault(); Qual.perdido++; $('caida').hidden = false; });
const SKV = new V3();
Qual.render = () => { if (window.HOLD) return;
  const p = Qual.post; if (!p) { ren.render(scene, cam); return; } const u = p.f.material.uniforms, me = G.me; u.wet.value = FX.wet; u.sp.value = damp(u.sp.value, me && me.up && G.in ? (me.dashT > 0 ? 1.6 : me.flags & F.turbo && me.spd > 30 ? .55 : 0) : 0, 8, 1 / 60);
  for (let i = 0; i < 3; i++) { const s = FX.shock[i], k = u.sk.value[i]; k.w = 0; if (s) { SKV.set(s.x, s.y, s.z).project(cam); if (SKV.z < 1) { const d = hyp(s.x - cam.position.x, s.y - cam.position.y, s.z - cam.position.z); k.set(SKV.x * .5 + .5, SKV.y * .5 + .5, s.t * 13 * s.s / Math.max(d, 4), (1 - s.t) * clamp(1.4 - d / 90, 0, 1)); } } } p.c.render();
};

/* ---- entradas ---- */
const Cam = { p: new V3(), l: new V3(), yaw: 0, pitch: -.1, snap: true, tgt: '', idle: 9, mx: 0, my: 0, lock: false, kick: 0, pt: null };
const K = {}, MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'dn', ArrowDown: 'dn', KeyA: 'lf', ArrowLeft: 'lf', KeyD: 'rt', ArrowRight: 'rt', Space: 'jump', ShiftLeft: 'turbo', ShiftRight: 'turbo', KeyQ: 'sp', KeyE: 'kick', KeyR: 'pow', KeyF: 'rev', KeyV: 'wp', KeyH: 'horn', KeyC: 'back' }, KD = new Map(), Tch = { x: 0, y: 0 };
const K1 = {}, press = (src, a) => { KD.set(src, a); K[a] = K1[a] = 1; }, lift = src => { const a = KD.get(src); if (!a) return; KD.delete(src); if (![...KD.values()].includes(a)) K[a] = 0; };
/* El dedo que mira. on: apoyado en la pantalla; v: qué tan rápido va, en puntos por segundo; q: hace cuánto no se mueve */
const Dedo = { on: 0, v: 0, x: 0, q: 9, t: 0, baja(e, on) { if (on) Dedo.on = 1; Dedo.v = Dedo.x = 0; Dedo.t = e.timeStamp || performance.now(); }, paso(dt) { Dedo.q += dt; if (Dedo.q > .05) { const k = Math.exp(-14 * dt); Dedo.v *= k; Dedo.x *= k; } if (Dedo.on) Cam.idle = 0; } };
const look = (dx, dy, k) => { Cam.yaw = wrapA(Cam.yaw - dx * k); Cam.pitch = clamp(Cam.pitch - dy * k * .85, -.95, .75); Cam.idle = 0; };
/* Tomar el mouse. Después de Escape, Chrome rechaza el pedido por más o menos un segundo: se reintenta solo, sin que haya que volver a hacer clic.
   Cam.libre: el navegador nunca lo ha prestado (una página dentro de otra, por ejemplo); ahí se apunta con la flecha */
const grab = () => { const c = $('cv'); if (TOUCH || document.pointerLockElement) return; if (!c.requestPointerLock) { Cam.libre = true; return; } grab.n = 0; clearTimeout(grab.t); pide(); };
const pide = () => {
  if (document.pointerLockElement || !G.in || !$('help').hidden || !document.hasFocus()) return; const no = () => { if (grab.v !== v || document.pointerLockElement) return; grab.v = 0; clearTimeout(grab.t); if (++grab.n < (Cam.everLock ? 9 : 4)) grab.t = setTimeout(pide, 250); else if (!Cam.everLock) { Cam.libre = true; UI.hint(); } }, v = grab.v = Math.random();
  try { const p = $('cv').requestPointerLock(); p?.catch?.(no); if (!p) grab.t = setTimeout(no, 600); } catch { no(); }
};
/* Sin mouse tomado la mira queda al centro y quieta; solo con Cam.libre sigue a la flecha */
const centro = () => Cam.lock || TOUCH || !Cam.libre;
document.addEventListener('pointerlockchange', () => { Cam.lock = document.pointerLockElement === $('cv'); Cam.mx = Cam.my = 0; if (Cam.lock) { Cam.everLock = true; Cam.libre = false; clearTimeout(grab.t); if (!G.in || !$('help').hidden) document.exitPointerLock(); } else for (const s of [...KD.keys()]) if (s[0] === 'm') lift(s); if (!Cam.lock && !$('bigmap').hidden) UI.bigMap(false); UI.hint(); });
addEventListener('keydown', e => {
  if (e.target.id === 'nick' || e.ctrlKey || e.metaKey || e.altKey || !G.in) return; if (e.code === 'Escape') { UI.help(false); UI.bigMap(false); return; } if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return;
  if (!e.repeat) { if (e.code === 'KeyN') UI.mute(); if (e.code === 'KeyM' || e.code === 'Tab') { e.preventDefault(); UI.bigMap(); return; } if (e.code === 'KeyL' && G.phase === 'wait') UI.sala(!UI.min); if (e.code === 'KeyG') Game.ping(); if (e.code === 'Enter' && !$('lobby').hidden && !$('start').disabled) { Game.go(); return; } }
  const a = MAP[e.code]; if (!a) return; e.preventDefault(); if (e.repeat) return; if (G.phase === 'wait' && !UI.min && 'up dn lf rt jump'.includes(a)) UI.sala(true); if ('up dn lf rt jump turbo'.includes(a) && !Cam.lock && !Cam.libre && (enRonda() || UI.min)) grab(); press(e.code, a); if (a === 'lf' || a === 'rt') Cam.cyc = a === 'lf' ? -1 : 1;
});
addEventListener('keyup', e => lift(e.code)); addEventListener('blur', () => { for (const s of [...KD.keys()]) lift(s); });
$('cv').addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || TOUCH) return; $('cv').focus(); if (!G.in) return; if (G.phase === 'wait' && !UI.min) UI.sala(true); if (!Cam.lock) { grab(); if (G.phase !== 'fight') return; } if (e.button === 1) { e.preventDefault(); Game.ping(); return; } press('m' + e.button, e.button === 2 || e.ctrlKey ? 'wp' : 'gun'); if (e.button === 0) Cam.cyc = 1; });
addEventListener('pointerup', e => lift('m' + e.button)); $('cv').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if (!G.in || TOUCH) return; if (Cam.lock) { const m = clamp(e.movementX, -160, 160), n = clamp(e.movementY, -160, 160); { const k = Cam.as && K.gun ? .72 : 1; look(m * k, n * k, .0021); } } else { Cam.mx = clamp(evX(e) / VP.w * 2 - 1, -1, 1); Cam.my = clamp(1 - evY(e) / VP.h * 2, -1, 1); Cam.cur = performance.now(); } });
/* Celular: la palanca aparece donde apoyas el pulgar, la mira se arrastra al otro lado, y los botones van encima. Zurdo es lo mismo en espejo */
function touchUI() {
  if (touchUI.on) return; touchUI.on = 1; $('touch').hidden = false;
  document.body.classList.add('tch'); const s = $('stick'), zone = $('tz'), nub = s.firstElementChild.nextElementSibling, R = 54; let sid = null, ox = 0, oy = 0, lid = null, lx = 0, ly = 0;
  /* El mismo recorrido del dedo gira siempre lo mismo, sin importar cada cuánto avisa la pantalla. Un barrido rápido gira un poco más: media pantalla alcanza para darse vuelta */
  const gira = (dx, dy, e) => { const n = e.timeStamp || performance.now(), dt = clamp(n - Dedo.t, 1, 50), v = hyp(dx, dy) / dt * 1000; Dedo.t = n; Dedo.v = lerp(Dedo.v, v, clamp(dt / 40, .1, 1)); Dedo.x = lerp(Dedo.x, dx / dt * 1000, clamp(dt / 60, .1, 1)); Dedo.q = 0; look(dx, dy * .72, .0062 * OSE[Opt.se] * lerp(.82, 1.5, smooth(140, 950, Dedo.v)) * (Cam.as && Math.abs(Cam.ex) < .07 && Dedo.v < 420 ? .75 : 1)); };
  const mv = e => {
    let x = evX(e) - ox, y = evY(e) - oy, l = hyp(x, y); const M = R * 1.75; if (l > M) { ox += x * (1 - M / l); oy += y * (1 - M / l); x *= M / l; y *= M / l; l = M; pon(); } // si el pulgar se corre, la palanca lo sigue
    x /= R; y /= R; l /= R; const d = Math.max(1, l), c = v => Math.sign(v) * Math.max(0, Math.abs(v) - .08) / .92; Tch.x = c(x / d); Tch.y = c(y / d); Tch.run = l > 1.25 && y < 0 && Math.abs(x) < l * .72; s.classList.toggle('run', Tch.run); nub.style.transform = `translate(${x / d * 40}px,${y / d * 40 - (Tch.run ? 20 : 0)}px)`;
  }, pon = () => { s.style.left = ox - 66 + 'px'; s.style.top = oy - 66 + 'px'; s.style.right = s.style.bottom = 'auto'; };
  zone.onpointerdown = e => { e.preventDefault(); if (G.phase === 'wait' && !UI.min) UI.sala(true); const X = evX(e), Y = evY(e), z = Opt.zu, W = VP.w; if ((z ? X > W * .56 : X < W * .44) && sid === null) { sid = e.pointerId; ox = z ? Math.min(X, W - 46) : Math.max(X, 46); oy = clamp(Y, 80, VP.h - 40); pon(); s.classList.add('on'); mv(e); } else if (lid === null) { lid = e.pointerId; lx = X; ly = Y; Cam.cyc = 1; Dedo.baja(e, 1); } try { zone.setPointerCapture(e.pointerId); } catch { } };
  const drag = e => { if (e.pointerId === sid) mv(e); else if (e.pointerId === lid) { const X = evX(e), Y = evY(e); gira(X - lx, Y - ly, e); lx = X; ly = Y; } }, up = e => { if (e.pointerId === sid) { sid = null; Tch.x = Tch.y = 0; Tch.run = false; nub.style.transform = ''; s.classList.remove('on', 'run'); s.style.left = s.style.top = s.style.bottom = s.style.right = ''; } if (e.pointerId === lid) { lid = null; Dedo.on = 0; } };
  zone.onpointermove = drag; zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = up; document.addEventListener('contextmenu', e => e.preventDefault()); for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
  for (const [id, a] of [['bfire', 'gun'], ['bjump', 'jump'], ['bkick', 'kick'], ['swp', 'wp'], ['ssp', 'sp'], ['spow', 'pow'], ['brev', 'rev'], ['bhorn', 'horn'], ['batras', 'back']]) { const b = $(id); let px = 0, py = 0, pi = null, mv = false; const marg = a === 'gun' ? 4 : 13; /* apretar un botón no mueve la mira; arrastrarlo, sí */ b.onpointerdown = e => { e.preventDefault(); if (pi !== null) return; pi = e.pointerId; try { b.setPointerCapture(pi); } catch { } px = evX(e); py = evY(e); mv = false; if (a === 'gun') Dedo.baja(e, 0); press('t' + a, a); b.classList.add('dn'); vib(8); }; b.onpointermove = e => { if (e.pointerId === pi) { const X = evX(e), Y = evY(e); if (!mv) { if (hyp(X - px, Y - py) < marg) return; mv = true; px = X; py = Y; Dedo.t = e.timeStamp; return; } gira(X - px, Y - py, e); px = X; py = Y; } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => { if (e.pointerId !== pi) return; pi = null; lift('t' + a); b.classList.remove('dn'); }; }
  $('map').onpointerdown = () => UI.bigMap(); $('bping').onpointerdown = e => { e.preventDefault(); vib(8); Game.ping(); };
  // El gesto de volver de Android no te saca de la partida: abre las opciones
  const guarda = () => { if (G.in && history.state?.pj !== 1) try { history.pushState({ pj: 1 }, ''); } catch { } }; let full = false;
  document.addEventListener('pointerup', () => { guarda(); if (full && G.in && !document.fullscreenElement) { full = false; fullscreen(); } }, true); addEventListener('popstate', () => { if (G.in) { UI.bigMap(false); UI.help(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) full = !!document.fullscreenElement; }); // al volver de otra app, el primer toque recupera la pantalla completa
}
/* Un computador con pantalla táctil también puede pasar a los dedos */
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !TOUCH) { TOUCH = true; touchUI(); UI.keys(); size(); } }, true);
const fullscreen = () => { const d = document.documentElement; try { (d.requestFullscreen?.({ navigationUI: 'hide' }) || Promise.resolve()).then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); } catch { } };
const readInput = b => {
  const I = b.inp; I.thr = Tch.y || Tch.x ? (Tch.y > .55 ? -clamp((Tch.y - .4) * 1.7, 0, 1) : clamp(hyp(Tch.x, Tch.y) * 1.25 - .1, 0, 1)) : (K.up ? 1 : 0) - (K.dn ? 1 : 0); const st = Tch.x ? clamp(-Math.sign(Tch.x) * Math.abs(Tch.x) ** 1.25 * 1.22, -1, 1) : (K.lf ? 1 : 0) - (K.rt ? 1 : 0); I.st = Tch.x ? st : damp(I.st, st, st ? 9 : 16, 1 / 60);
  for (const k of ['jump', 'turbo', 'gun', 'wp', 'sp', 'kick', 'horn', 'pow', 'rev']) I[k] = K[k] || K1[k] ? 1 : 0; if (Tch.run) I.turbo = 1; Cam.k1 = true; aimPoint(b); if (TOUCH) { I.fat = Opt.ay ? Fijo.fat : .036; I.pad = Opt.ay ? Fijo.pad : .5; /* con ayuda las balas se abren, y menos si tú lo tienes bien centrado: apuntar bien sigue valiendo */ I.disp = Fijo.q ? lerp(...Fijo.abre, smooth(.03, .2, Math.abs(Cam.ex))) : 0; if (Opt.au && Fijo.dispara(b)) I.gun = 1; } else { I.fat = .021; I.pad = .3; }
};
/* Celular: el arma se fija sola en el rival que tengas cerca del centro, y lo sigue mientras no se vaya muy a un lado. Tú eliges a cuál mirando: el dedo siempre manda.
   entra y sale: ángulos para fijarlo y para soltarlo. Entre varios gana el más centrado, con ventaja para el que ya estaba mientras no muevas el dedo */
const Fijo = { q: null, t: 0, ver: 0, ok: false, au: true, entra: .27, sale: .46, R: 78, mece: .03, fat: .018, pad: .25, abre: [.05, .11],
  busca(b) {
    let q = null, m = 9; const libre = Dedo.v > 130, h = Math.atan2(AR.x, AR.z), p = Math.asin(clamp(AR.y, -1, 1));
    for (const o of foes(b)) { if (!o.see || o.hid) continue; const x = o.x - AO.x, y = o.y + .95 - AO.y, z = o.z - AO.z, r = hyp(x, z), d = hyp(o.x - b.x, o.z - b.z); if (d > Fijo.R || d < 1.5) continue; const ya = o === Fijo.q, ex = Math.abs(wrapA(Math.atan2(x, z) - h)), ey = Math.abs(Math.atan2(y, r) - p), L = ya ? Fijo.sale : Fijo.entra; if (ex > L + 1.2 / r || ey > .42) continue; const s = ex + ey * .35 + d / Fijo.R * .07 + (o.down ? .16 : 0) - (ya && !libre ? .12 : 0); if (s < m) { m = s; q = o; } }
    if (q !== Fijo.q) { Fijo.q = q; Fijo.t = 0; Fijo.ver = 0; } return q; },
  /* Dispara solo cuando el arma ya está sobre él y nada lo tapa. Cuida el calor, y no te delata si estás escondido o escapando */
  dispara(b) { const q = Fijo.q || Cam.as, d = q ? hyp(q.x - b.x, q.z - b.z) : 99; if (b.heat > .86) Fijo.au = false; else if (b.heat < .42) Fijo.au = true; if (!q || !Fijo.au || b.hot || Fijo.q && Fijo.t < .13 || d > 64 || b.run > 0 || b.expT <= G.simT && (b.bush >= 0 || b.flags & (F.clk | F.dis))) return false; if (--Fijo.ver < 0) { Fijo.ver = 5; Fijo.ok = losClear(b.x, b.y + 1.3, b.z, q.x, q.y + 1.1, q.z); } const si = Fijo.ok && Math.abs(wrapA(Math.atan2(q.x - b.x, q.z - b.z) - b.ay)) < .06 + 1.3 / Math.max(d, 4); if (si && !Opt.av) { Opt.av = 1; save(); UI.toast('Tu arma dispara sola cuando lo tienes en la mira. Se cambia en Opciones'); UI.tT = 4.5; } return si; } };
/* Punto del mundo bajo la mira; el arma apunta hacia ahí */
const AR = new V3(), AO = new V3();
function aimPoint(b) {
  const I = b.inp, fijo = TOUCH && Opt.ay && !Cam.back; AO.copy(cam.position); AR.set(centro() || Cam.back ? 0 : Cam.mx, centro() || Cam.back ? .1 : Cam.my, .5).unproject(cam).sub(AO).normalize(); I.dh = Math.atan2(AR.x, AR.z); I.dp = Math.asin(clamp(AR.y, -1, 1)); const s0 = (Cam.d || 7) + .5; let t = s0 + castWorld(AO.x + AR.x * s0, AO.y + AR.y * s0, AO.z + AR.z * s0, AR.x, AR.y, AR.z, 150, 1.6), as = null, am = TOUCH ? .15 : .045;
  for (const o of foes(b)) { const x = o.x - AO.x, y = o.y + .9 - AO.y, z = o.z - AO.z, q = x * AR.x + y * AR.y + z * AR.z; if (q < s0 || q > t + 3) continue; const e = Math.sqrt(Math.max(0, x * x + y * y + z * z - q * q)); if (e < 1.6) t = Math.min(t, q); const a = e / q - 1.2 / q; if (a < am && q < 130 && o.see && !o.hid) { am = a; as = o; } }
  if (fijo) as = Fijo.busca(b); else Fijo.q = null; let px = AO.x + AR.x * t, py = AO.y + AR.y * t, pz = AO.z + AR.z * t;
  if (as) {
    const w = wrapA(Math.atan2(as.x - AO.x, as.z - AO.z) - I.dh), d = hyp(as.x - b.x, as.z - b.z);
    if (fijo) { /* no clava: llega un poco tarde y se mece, más mientras más lejos del centro lo tengas */ const T = G.simT, k = .55 + clamp(Math.abs(w) / .3, 0, 1) * .75, n = d * Fijo.mece * k, c = Math.cos(I.dh), s = Math.sin(I.dh), e = (Math.sin(T * 2.9) + Math.sin(T * 5.3 + 1.7) * .7) * n; px = as.x - as.vx * .035 * k + c * e; pz = as.z - as.vz * .035 * k - s * e; py = as.y + .95 + Math.sin(T * 3.7 + .6) * n * .35; }
    else { const k = TOUCH ? .85 : .7; px = lerp(px, as.x + as.vx * .02, k); py = lerp(py, as.y + .95, k); pz = lerp(pz, as.z + as.vz * .02, k); if (!TOUCH && d < 80 && I.gun && Cam.lock) Cam.yaw += clamp(w * .12, -.0045, .0045); /* con mouse, un empujón muy leve mientras disparas */ }
    Cam.ex = w; Cam.ey = Math.atan2(as.y + 1 - AO.y, hyp(as.x - AO.x, as.z - AO.z)) - I.dp;
  } Cam.as = as;
  const m = muzzle(b), dx = px - m[0], dz = pz - m[2], d = hyp(dx, dz); if (d > 3.5) I.ay = Math.atan2(dx, dz); else I.ay = I.dh; I.ap = Math.atan2(py - m[1], Math.max(d, 5)); Cam.dist = Math.max(8, t);
}
/* La cámara acompaña al rival fijado, pero solo si no la estás moviendo tú. Nunca tira contra el dedo */
Fijo.sigue = (dt, b) => { const q = Fijo.q; if (!q) return; Fijo.t += dt; const suelta = smooth(.12, .4, Dedo.q); if (!suelta) return; const f = Math.max(0, Math.abs(Cam.ex) - .1) * Math.sign(Cam.ex), a = K.gun || b.firing ? 1 : .55; Cam.yaw += clamp(f * 3.4 * a * suelta, -1.5, 1.5) * dt; Cam.pitch = clamp(Cam.pitch + clamp(Math.max(0, Math.abs(Cam.ey) - .06) * Math.sign(Cam.ey) * 2.2, -.5, .5) * suelta * dt, -.6, .5); };
Game.ping = () => { const b = G.me; if (!b || b.hp <= 0) return; const s0 = 8, t = s0 + castWorld(AO.x + AR.x * s0, AO.y + AR.y * s0, AO.z + AR.z * s0, AR.x, AR.y, AR.z, 260, 2.5), p = [AO.x + AR.x * t, AO.y + AR.y * t, AO.z + AR.z * t].map(v => Math.round(v * 10) / 10); Net.push('P', b.id, ...p); UI.ping(b, ...p); };

/* ---- cámara ---- */
let show = null; const SHOW = { x: -14, z: 112 };
function showBike(i) { if (window.NOREN) return; if (show) { scene.remove(show.root); show.root.traverse(o => o.geometry && !o.geometry.shared && o.geometry.dispose()); } const k = vKey(i, G.tn); if (Mdl.on) { Mdl.want(k + Mdl.x, 0); if (!LITE) Mdl.want(k + '.h', 1); } show = Mdl.on && Mdl.bike(i, G.tn, true) || buildBike(i); show.vk = k; show.root.position.set(SHOW.x, showY(), SHOW.z); scene.add(show.root); }
/* El vehículo del menú se cambia solo cuando llega su modelo */
function showSync() { if (!show || !Mdl.on) return; const k = vKey(G.ch, G.tn), w = !Mdl.ready(k + Mdl.x) ? null : k + (!LITE && Mdl.ready(k + '.h') ? 'h' : 'm'); if (show.vk !== k || w && show.key !== w) showBike(G.ch); }
function camera(dt, now) {
  Cam.idle += dt; Cam.kick = damp(Cam.kick || 0, 0, 9, dt); const wide = VP.w / VP.h;
  if (!G.in) { Sel.camara(dt, now); return; }
  if (cam.view) { cam.clearViewOffset(); cam.view = null; } if (show) show.root.visible = false; let b = G.me; const live = b && b.hp > 0 && !b.hide;
  if (!live) { const al = [...G.bikes.values()].filter(q => q.hp > 0 && !q.hide && !q.cl), ms = b ? al.filter(q => q.tm === b.tm && teams() && !G.out) : [], L = ms.length ? ms : al; if (b && G.deadAt && G.simT - G.deadAt < 2.6 && !G.out) { const a = now / 1600; Cam.p.lerp(PV.set(b.x + Math.sin(a) * 11, b.y + 7, b.z + Math.cos(a) * 11), 1 - Math.exp(-3 * dt)); cam.position.copy(Cam.p); Cam.l.set(b.x, b.y + 1, b.z); cam.lookAt(Cam.l); Cam.cyc = 0; return; } let i = L.findIndex(q => q.id === Cam.tgt); if (i < 0) { i = Math.max(0, L.findIndex(q => q.id === G.killer)); Cam.snap = true; } else if (Cam.cyc) i = (i + Cam.cyc + L.length) % L.length; Cam.cyc = 0; b = L[i]; Cam.tgt = b ? b.id : ''; if (!b) { cam.position.copy(Cam.p); return; } } else { Cam.tgt = ''; Cam.cyc = 0; }
  // La mira manda. Si no mueves el mouse un rato, la cámara vuelve detrás de la moto.
  const end = G.phase === 'end' && live; Cam.back = live && K.back; if (Cam.snap && !live) Cam.yaw = b.h; if (end || !live) Cam.yaw += wrapA((end ? now / 1500 : b.h) - Cam.yaw) * (1 - Math.exp(-4 * dt)); else if (!Cam.snap && TOUCH) {
    /* Celular: con un dedo mirando o disparando, el vehículo dobla y la cámara se queda donde la pusiste. Al soltar, vuelve a acompañarte */
    Dedo.paso(dt); const turn = wrapA(b.h - (Cam.bh ?? b.h)), fij = !!Fijo.q || !Opt.ay && !!Cam.as, ocupa = Dedo.on || Dedo.q < .8 && K.gun, k = ocupa || b.chute ? 0 : fij || K.gun ? .3 : .6; Cam.yaw += turn * k; if (Opt.ay) Fijo.sigue(dt, b);
    if (!ocupa && !fij && !K.gun && !b.chute && Cam.idle > .9) { const v = smooth(0, 1.1, Cam.idle - .9) * clamp(b.spd / 12, 0, 1); Cam.yaw += wrapA(b.h - Cam.yaw) * (1 - Math.exp(-2.8 * v * dt)); Cam.pitch = damp(Cam.pitch, -.1, 1.6 * v, dt); }
  } else if (!Cam.snap) {
    const turn = wrapA(b.h - (Cam.bh ?? b.h)), free = Cam.idle > 1.3 && !K.gun && !b.chute; Cam.yaw += turn * (free ? .5 : .34); if (free) { const k = smooth(0, 1.2, Cam.idle - 1.3) * clamp(b.spd / 12, 0, 1); Cam.yaw += wrapA(b.h - Cam.yaw) * (1 - Math.exp(-3.2 * k * dt)); Cam.pitch = damp(Cam.pitch, -.1, 1.6 * k, dt); }
    if (!centro()) { const e = v => Math.sign(v) * Math.max(0, Math.abs(v) - .3); if (now - (Cam.cur || -1e9) < 60000 && document.hasFocus()) { const q = e(Cam.mx); if (q) { Cam.yaw -= q * 2.9 * dt; Cam.idle = 0; } Cam.pitch = clamp(Cam.pitch + e(Cam.my) * .8 * dt, -.6, .4); } } } Cam.yaw = wrapA(Cam.yaw); Cam.bh = b.h;
  const yaw = Cam.yaw + (Cam.back ? PI : 0), pit = live && !end ? Cam.pitch + Cam.kick : -.16, D0 = (b.chute ? 14 + b.C.T.cam : (b.down ? 9.5 : 7.2 + b.spd * .035) + b.C.T.cam) * (TOUCH ? 1.04 : 1), cp = Math.cos(pit), fx = Math.sin(yaw), fz = Math.cos(yaw), up = (b.chute ? 2.6 : b.down ? 3 : 2.3) + b.C.T.up, sd = b.chute ? 0 : -.75 + b.C.T.sd;
  Cam.ly = Cam.snap ? b.y : damp(Cam.ly + (b.gnd ? 0 : b.vy * dt), b.y, b.gnd ? 13 : 20, dt); const tx = b.x + fz * sd, ty = Cam.ly + up, tz = b.z - fx * sd; let d = D0; for (let q = 1; q <= D0; q += .5) if (solidAt(tx - fx * cp * q, ty - Math.sin(pit) * q, tz - fz * cp * q, .28)) { d = Math.max(1.5, q - .6); break; } Cam.d = Cam.snap || d < (Cam.d || D0) ? d : damp(Cam.d, d, 4, dt); Cam.snap = false;
  const X = tx - fx * cp * Cam.d, Z = tz - fz * cp * Cam.d, Y = Math.max(ty - Math.sin(pit) * Cam.d, terrainH(X, Z) + .55, WATER + .45), s = FX.shake * .4; Cam.p.set(X, Y, Z); cam.position.set(X + rnd(-s, s), Y + rnd(-s, s), Z + rnd(-s, s)); cam.lookAt(X + fx * cp * 20, Y + Math.sin(pit) * 20, Z + fz * cp * 20);
  const fv = clamp(2 * Math.atan(.5 / wide) * 180 / PI, 64, 90) + (wide > 1.9 ? -4 : 0) + clamp(b.spd - 18, 0, 34) * .42 + (b.flags & F.turbo ? 4 : 0) + (b.flags & F.dash ? 12 : 0); cam.fov = damp(cam.fov, fv, b.flags & F.dash ? 14 : 5, dt); cam.rotation.z += clamp(b.lean, -.6, .6) * .045; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}

/* ---- dibujo de cada moto ---- */
/* Moto escondida: no se dibuja, no suelta partículas ni lleva nombre. Para el dueño y su equipo, el invisible se ve traslúcido */
const GHOST = window.NOREN ? null : Object.assign(MBIKE.clone(), { transparent: true, opacity: .32, depthWrite: false }); if (GHOST) { GHOST.onBeforeCompile = MBIKE.onBeforeCompile; GHOST.customProgramCacheKey = () => 'espectro'; }
const viewer = () => G.me && G.me.hp > 0 && !G.me.hide ? G.me : bike(Cam.tgt) || null;
const hideAll = () => { const v = viewer(); for (const b of G.bikes.values()) { const h = !!v && b !== v && b.hp > 0 && !b.hide && !mate(b, v) && Game.hidFrom(b, v); if (h && !b.hid) { b.see = false; b.seenT = -9; } b.hid = h; } };
const ghost = (b, on) => { const m = b.mdl; if (!!m.gh === on) return; m.gh = on; m.root.traverse(o => { if (!o.isMesh || o === b.cm || o.parent === b.cm) return; if (on) { if (o.material !== GHOST && !o.userData.m) { o.userData.m = o.material; o.userData.cs = o.castShadow; o.material = m.nu && o !== m.legR ? Mdl.ghost(o) : GHOST; o.castShadow = false; } } else if (o.userData.m) { o.material = o.userData.m; o.castShadow = o.userData.cs; o.userData.m = null; } }); };
let crates = {}; const CM = new THREE.Matrix4(), WET = 0xcfe6e4;
/* Retroceso: el arma se echa atrás con cada tiro */
const culata = (b, m, dt) => { for (const [o, r, k] of [[m.gun, 'rec', .14], [m.alt, 'recA', .4]]) { if (!o) continue; const v = m[r] = damp(m[r] || 0, 0, 16, dt); const p = o.userData.p0 ||= o.position.clone(), y = o.rotation.y; o.position.set(p.x - Math.sin(y) * v * k, p.y, p.z - Math.cos(y) * v * k); } };
function draw(b, dt) {
  Mdl.sync(b); const m = b.mdl, vis = b.hp > 0 && !b.hide, cd = vis ? dCam(b) : 1e9; m.root.visible = vis && cd < 420 && !b.hid; if (!m.root.visible) return; const fl = b.flags, dn = !!(fl & F.down); ghost(b, !!(fl & (F.clk | F.dis)) || b.cl && !!G.me && mate(b, G.me)); /* tu clon y los de tu equipo se te ven traslúcidos */ const cT0 = b.C.T;
  const lod = cd > (LITE ? 30 : Qual.lv === 0 ? 48 : 85) + (m.lod ? -5 : 5); if (m.lod !== lod) { m.lod = lod; m.far.visible = lod; for (const o of m.near) o.visible = !lod; }
  m.dn = damp(m.dn || 0, dn ? 1 : 0, 8, dt); if (m.car && !dn && b.gnd && !lod) { const a = Math.min(b.spd / 30, 1), t = World.t.value; m.sus = Math.sin(t * 23 + b.x) * .012 * a; } else m.sus = 0; m.yo = b.wet || fl & F.wet ? Math.sin(World.t.value * 3 + b.x) * .05 - .08 : 0; m.root.position.set(b.x, b.y + m.yo, b.z); m.root.rotation.y = b.h; m.tilt.rotation.x = -(b.pitch + b.flip); m.tilt.position.y = (b.flip ? .35 * (1 - Math.cos(b.flip)) : 0) + m.dn * (m.car ? .1 : .24) + m.sus; m.tilt.rotation.z = m.car ? b.lean * .16 * (1 - m.dn) + m.dn * .3 : -b.lean * (1 - m.dn) + m.dn * 1.12; const sg = Math.sin(b.h) * b.vx + Math.cos(b.h) * b.vz < 0 ? -1 : 1; m.spin += b.spd * sg * dt * 2.1; const k = b.kickT > 0 ? Math.sin((1 - b.kickT / .35) * PI) : 0;
  if (!lod && m.nu) { const giro = m.giro = damp(m.giro || 0, clamp(-b.lean * (m.car ? 1 : .7), -.5, .5), 10, dt); Mdl.pose(b, m, giro, k, dn); culata(b, m, dt); } else if (!lod) { m.wf.rotation.x = m.wr.rotation.x = m.spin % TAU; const giro = damp(m.giro || 0, clamp(-b.lean * (m.car ? 1 : .7), -.5, .5), 10, dt); m.giro = giro; if (m.car) { for (const o of m.st) o.rotation.y = giro; for (const o of m.w) o.rotation.x = m.wf.rotation.x * .92; m.fork.rotation.z = -giro * 2.4; } else m.fork.rotation.y = giro; m.rider.rotation.z = -b.lean * .25 + Math.sin(World.t.value * 9 + b.x) * .008 * Math.min(b.spd, 20) / 20; m.rider.rotation.y = clamp(wrapA(b.ay - b.h), -.7, .7) * .45; if (m.car) { m.legR.visible = k > .02; m.legR.scale.set(1, 1, Math.max(k, .05) * 1.35); m.legR.rotation.y = wrapA(b.ay - b.h); } else { m.legR.rotation.z = -k * 1.35; m.legR.rotation.y = k * .7; } const y = wrapA(b.ay - b.h), p = -b.ap + (b.pitch || 0); m.gun.rotation.set(p, y, 0); m.alt.rotation.set(p, y, 0); m.gun.visible = !dn; const w = b.local ? b.wpn?.k : b.wk; m.alt.visible = !!w && !dn; if (w && m.wk !== w) { m.wk = w; m.alt.geometry = TURRET[w]; } }
  if (b.chute && !b.cm) { b.cm = Mdl.solo('paracaidas', b.C.col); if (b.cm) b.cm.nu = 1; else b.cm = buildChute(b.C.col); m.root.add(b.cm); } if (b.cm) { b.cm.visible = b.chute; const e = 1 / (m.sc || 1); if (b.cm.nu) { b.cm.position.y = 1.7 * e; b.cm.scale.setScalar((.62 + cT0.o * .16) * e); b.cm.rotation.y = Math.sin(World.t.value * .8 + b.x) * .06; } else { b.cm.position.y = cT0.up * 1.6; b.cm.scale.setScalar(1 + cT0.o * .22); } } if (b.inv > 0) m.root.visible = Math.sin(performance.now() / 45) > -.3; if (cd > 190) return;
  const fx = Math.sin(b.h), fz = Math.cos(b.h), cT = b.C.T, bx = b.x - fx * cT.cola, bz = b.z - fz * cT.cola, wet = fl & F.wet, hyd = fl & F.hyd;
  if (fl & F.clk && Math.random() < .35) FX.part(b.x + rnd(-1, 1), b.y + rnd(.2, 1.8), b.z + rnd(-1, 1), 0, rnd(.4, 1.4), 0, rnd(.5, .9), .14, .04, 0x8fa0ff, .8, 0, 1, 0, 1, 2.5);
  if (fl & F.soak && Math.random() < .5) FX.part(b.x + rnd(-.7, .7), b.y + rnd(.6, 1.7), b.z + rnd(-.9, .9), b.vx * .7, rnd(-1, .5), b.vz * .7, rnd(.3, .6), .1, .07, 0x9fdcf0, .8, 14, .5, 1, 1, 0);
  if (wet) { if (b.spd > 3) { const v = clamp(b.spd / 26, .2, 1.3); for (const s of [-1, 1]) if (Math.random() < (hyd ? 1 : .75)) FX.part(b.x + fz * s * .5 - fx * .4, WATER + .05, b.z - fx * s * .5 - fz * .4, fz * s * rnd(2, 6) * v - fx * 2, rnd(1.5, hyd ? 7 : 4.5) * v, -fx * s * rnd(2, 6) * v - fz * 2, rnd(.35, .7), .22, .9 * v, WET, .5, 12, 1, 1, 0); b.wkT = (b.wkT || 0) - dt; if (b.wkT <= 0) { b.wkT = .16; FX.ring(b.x - fx, WATER + .07, b.z - fz, 2.6 + v * 2, .9, 0xe4f3f1, .32); } } }
  else if (b.gnd) { const as = roadD(b.x, b.z) < 0 || maskAt(b.x, b.z, 1) > 140, d = fl & F.drift; if (b.spd > 7 && Math.random() < (d ? .9 : as ? .08 : clamp(b.spd / 60, 0, .55))) FX.dust(bx, b.y, bz, d ? 0xd8d0c4 : as ? 0x9a8d84 : maskAt(b.x, b.z, 2) > 120 ? 0xdcb683 : 0xb98a66, d ? 1.3 : .9 + b.spd * .012); if (d || fl & F.stun && b.spd > 8) { if (!cT.vt) FX.skid(b, b.x - fx * .95, b.z - fz * .95); else for (const s of [0, 1]) { const q = (b.sks ||= [{ sk: null }, { sk: null }])[s], l = (s ? -1 : 1) * cT.vt; q.y = b.y; FX.skid(q, b.x - fx * cT.vr + fz * l, b.z - fz * cT.vr - fx * l); } } else { b.sk = null; b.sks = null; } } else { b.sk = null; b.sks = null; }
  Game.vivoFx(b, dt, cd, wet);
  if (!b.local && fl & F.gun) { b.gfx = (b.gfx || 0) - dt; if (b.gfx <= 0) { b.gfx = .11; const p = muzzle(b), d = aimDir(b); Game.gunFx(b, Game.trace(b, p, d, 90, .03), p, d); } }
}

/* Celular: una mancha bajo cada moto en vez de sombra calculada */
let BLB = null; const BM = new THREE.Matrix4(), BE = new THREE.Euler(0, 0, 0, 'YXZ'), BQ = new THREE.Quaternion(), BP = new V3(), BS = new V3();
function blobs() {
  if (!BLB) { const t = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(.55, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, false); BLB = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 40); BLB.frustumCulled = false; BLB.renderOrder = 1; scene.add(BLB); }
  let n = 0; const add = (x, y, z, h, p, hid, bl = [1.15, 2]) => { if (hid || n > 39) return; const g = groundAt(x, z, y + .6), up = Math.max(0, y - g); if (g < WATER || up > 14) return; const k = 1 + up * .07; BM.compose(BP.set(x, g + .07, z), BQ.setFromEuler(BE.set(up < .5 ? -p : 0, h, 0)), BS.set(bl[0] * k, 1, bl[1] * k)); BLB.setMatrixAt(n++, BM); };
  if (!G.in) !Mdl.taller && add(SHOW.x, terrainH(SHOW.x, SHOW.z), SHOW.z, show ? show.root.rotation.y : 0, 0, CHARS[G.ch].T.bl); else for (const b of G.bikes.values()) add(b.x, b.y, b.z, b.h, b.pitch || 0, b.hp <= 0 || b.hide || b.hid || dCam(b) > 95, b.C.T.bl); BLB.count = n; BLB.instanceMatrix.needsUpdate = true;
}

/* ---- bucle ---- */
let last = performance.now(), acc = 0, elT = 0, fpsT = 0, fpsN = 0;
/* La simulación va a 60 pasos por segundo y la pantalla a lo que dé el equipo. Para que nada tirite, lo que se dibuja es un punto intermedio entre los dos últimos pasos */
const POSE = ['x', 'y', 'z', 'pitch', 'lean', 'flip', 'ap', 'h', 'ay'], pose = (b, q = []) => { for (let i = 0; i < 9; i++) q[i] = b[POSE[i]]; return q; };
function suave() { const k = clamp(acc * 60, 0, 1); for (const b of G.bikes.values()) if (b.local && b.q0 && !b.q1) { const a = b.q0, c = b.q1 = pose(b); if (hyp(a[0] - c[0], a[1] - c[1], a[2] - c[2]) > 5) continue; for (let i = 0; i < 9; i++) b[POSE[i]] = i > 6 ? a[i] + wrapA(c[i] - a[i]) * k : lerp(a[i], c[i], k); } for (const p of G.proj.values()) { const c = p.vis || [p.x, p.y, p.z]; if (p.mesh && p.q0 && hyp(p.q0[0] - c[0], p.q0[2] - c[2]) < 5) p.mesh.position.set(lerp(p.q0[0], c[0], k), lerp(p.q0[1], c[1], k), lerp(p.q0[2], c[2], k)); } }
function firme() { for (const b of G.bikes.values()) if (b.q1) { const c = b.q1; for (let i = 0; i < 9; i++) b[POSE[i]] = c[i]; b.q1 = null; } }
function advance(now, hidden) {
  const dt = clamp((now - last) / 1000, 0, hidden ? 1.2 : .1); last = now; if (hidden && Net.room) Net.read(Net.room.peers()); for (const b of G.bikes.values()) if (!b.local) Game.sample(b, now);
  if (G.me) { if (hidden || !$('help').hidden) Object.assign(G.me.inp, newInp(), { ay: G.me.ay }); else if (!window.AUTO) readInput(G.me); }
  if (Volver.esp) { if (Net.P.size) Volver.sigue(); else { G.fightAt += dt * 1000; G.endAt += dt * 1000; return dt; } }
  acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; for (const b of G.bikes.values()) if (b.local) b.q0 = pose(b, b.q0); for (const p of G.proj.values()) p.q0 = p.vis || [p.x, p.y, p.z]; if (G.in || G.phase !== 'none') Game.step(1 / 60); if (Cam.k1) { Cam.k1 = false; for (const k in K1) { K1[k] = 0; if (G.me && !K[k] && k in G.me.inp) G.me.inp[k] = 0; } } }
  if (now - elT > 200) { elT = now; UI.entra(); Game.election(now); Game.hostTick(now); Volver.paso(now); } Net.send(now); return dt;
}
let prox = 0;
function frame(ts) {
  requestAnimationFrame(frame); const pn = performance.now(), now = ts > 0 && pn - ts >= 0 && pn - ts < 60 ? ts : pn; if (LITE && !window.LIBRE) { const p = 1000 / Qual.tope; if (now < prox - 2.5) return; prox = now - prox > p * 3 ? now + p : prox + p; } if (!World.listo) return espera(now); const dt = advance(now, false); suave(); try { pinta(dt, now); } finally { firme(); }
}
/* Menú abierto y la isla todavía armándose */
function espera(now) { const dt = clamp((now - last) / 1000, 0, .1); last = now; World.t.value += dt; if (now - elT > 250) { elT = now; UI.lobby(); UI.entra(); } Sel.camara(dt, now); if (Mdl.fresh.has('e/taller_menu' + Mdl.x)) Mdl.shop(); Mdl.shopLight(); World.sky.position.copy(cam.position); if (!LITE) sunAt(cam.position.x, cam.position.z); Qual.render(); }
function pinta(dt, now) {
  World.t.value += dt;
  camera(dt, now); hideAll(); if (window.NOREN) { UI.frame(dt, now); return; } for (const b of G.bikes.values()) draw(b, dt); Poder.frame(dt); Scn.frame(dt); FX.step(dt, G.trails.values()); Mdl.shopLight(); World.sky.position.copy(cam.position); World.beam.rotation.y = now / 2600;
  const c = cam.position; if (LITE) blobs(); else sunAt(c.x, c.z);
  Stream.update(c.x, c.z, G.in ? 3 : 5); Mdl.frame(dt);
  { const T = now / 900; for (const k in crates) crates[k].n = 0; if (G.in) { let i = 0; const una = p => { const m = crates[p.k]; if (++i && (p.at > G.simT || !m || m.n >= m.cap || Math.abs(p.x - c.x) > 170 || Math.abs(p.z - c.z) > 170)) return; const y = p.y + Math.sin(now / 420 + i) * .16; CM.makeRotationY(T + i).setPosition(p.x, y + 1.15, p.z); m.setMatrixAt(m.n, CM); if (m.haz) m.haz.setMatrixAt(m.n, CM.makeTranslation(p.x, p.y, p.z)); if (m.ic) m.ic.setMatrixAt(m.n, CM.makeRotationY(Math.atan2(c.x - p.x, c.z - p.z)).setPosition(p.x, y + 2.75, p.z)); m.n++; }; PICKS.forEach(una); G.drops.forEach(una); Poder.cajas.forEach(una); }
    for (const k in crates) { const m = crates[k]; for (const q of [m, m.ic, m.haz]) if (q) { q.count = m.n; q.instanceMatrix.needsUpdate = true; } } }
  const Z = G.zone, fv = Z && G.in && (G.phase === 'fight' || G.phase === 'count' || G.phase === 'end'); World.fog.visible = !!fv && Z.r > .2; if (fv) { World.fog.position.set(Z.x, 34, Z.z); World.fog.scale.set(Z.r, 1, Z.r); World.fog.material.uniforms.r.value = Z.r; }
  if (G.party > 0) { G.party -= dt; if (Math.random() < dt * 6 && G.me) FX.confetti(G.me.x, G.me.y, G.me.z); }
  const me = G.me && G.me.hp > 0 && !G.me.hide ? G.me : null; Snd.engine(me ? me.spd : 0, me && me.flags & F.turbo, !!me && G.phase !== 'count' && !me.down); UI.frame(dt, now); Qual.render();
  // Ajuste automático: primero resolución, después nivel
  // En celular manda el ritmo parejo: a 60 fijos aunque la pantalla dé 120, para que no se caliente. Si no llega, baja la nitidez de a poco; si ni con la mínima llega, se queda en 30 parejos. Entre rondas intenta recuperar
  fpsN++; if (now - fpsT > 2500) { const f = fpsN / (now - fpsT) * 1000, seen = fpsT && !document.hidden && now - fpsT < 4000; G.fps = f; fpsT = now; fpsN = 0; if (seen && G.in && G.phase === 'fight') { Qual.min = Math.min(Qual.min || 999, f); const A = Qual.ac; A[0] += f; A[1]++; A[2] = Math.min(A[2], f); } if (!$('help').hidden) UI.diag();
    if (G.phase !== 'fight' && Qual.ac[1]) { const A = Qual.ac; Qual.rondas.push([Math.round(A[0] / A[1]), Math.round(A[2]), r2(Qual.k), Qual.tope]); if (Qual.rondas.length > 12) Qual.rondas.shift(); Qual.ac = [0, 0, 999]; if (LITE && (Qual.k < 1 || Qual.tope < 60)) { Qual.k = Math.min(1, Qual.k * 1.35); Qual.tope = 60; Qual.lo = Qual.fa = 0; size(); } }
    if (seen && G.in && !window.NOAUTO) { if (LITE) { if (G.phase === 'fight') { if (f < Qual.tope * .87 && now - G.fightAt > 7000) { if (++Qual.lo >= 2) { Qual.lo = 0; const nada = Qual.fa && f < Qual.fa * 1.04; /* bajar la nitidez no ayudó: el freno es otro, así que se recupera */ if (!nada && PXL[Qual.px].px * Qual.k > .3e6) { Qual.fa = f; Qual.k *= .78; size(); } else if (Qual.tope > 30 && f < 48) { if (nada) { Qual.k = Math.min(1, Qual.k / .78); size(); } Qual.tope = 30; } } } else Qual.lo = 0; } }
      else if (Qual.pick < 0) { if (f < 45) { Qual.hi = 0; if (++Qual.lo >= 2) { Qual.lo = 0; if (Qual.lv > 0) { Qual.max = Qual.lv - 1; Qual.set(Qual.lv - 1); } else if (Qual.pr > .7) { Qual.pr = Math.max(.7, Qual.pr - .15); size(); } } } else { Qual.lo = 0; if (f > 56 && Qual.lv < Qual.max && ++Qual.hi >= 5 && G.phase !== 'fight') { Qual.hi = 0; Qual.set(Qual.lv + 1); } } } } }
}
setInterval(() => { if (document.hidden && World.listo) advance(performance.now(), true); }, 250);

/* Cuándo pasó cada etapa de la carga, para los datos del equipo */
const HITOS = [], hito = n => HITOS.push([n, Math.round(performance.now())]);
const trae = u => new Promise((r, x) => { const e = document.createElement('script'), v = document.querySelector('script[src*="main.js"]')?.getAttribute('src').split('?')[1]; e.onload = r; e.onerror = x; e.src = window.PB_POST || u + (v ? '?' + v : ''); document.head.append(e); });
/* La isla se arma con el menú ya abierto, de a poquito entre cuadro y cuadro. Si ya apretaste Entrar, se apura */
async function isla() {
  const corre = async (it, a, b) => { let n = 0, t = performance.now(); for (const p of it) { n++; World.av = lerp(a, b, typeof p === 'number' ? p : Math.min(n / 60, 1)); const lim = document.hidden || UI.cola || Volver.on ? 45 : LITE ? 9 : 14; if (performance.now() - t > lim) { UI.entra(); await new Promise(r => setTimeout(r)); t = performance.now(); } } };
  Net.init(); await corre(planWorld(), 0, .6); hito('mapa'); Game.loot(G.seed); await corre(initIsla(scene), .6, .85); hito('isla'); await corre(UI.mapa(), .85, 1); Qual.set(Qual.lv); if (Volver.on) Volver.t0 = performance.now(); World.listo = World.av = 1; hito('lista'); UI.entra();
}
(async function boot() {
  hito('código'); const T0 = performance.now(), bar = p => { const b = $('bootbar'); if (b) b.style.transform = `scaleX(${p})`; }; let s = {}; try { s = JSON.parse(localStorage.getItem(GAME.id) || '{}') || {}; } catch { }
  const hot0 = await new Promise(r => window.claude?.hot?.ready ? window.claude.hot.ready(r) : r(window.claude?.hot?.data ?? {})) || {};
  G.ch = clamp(Math.floor(fin(hot0.c ?? s.c)), 0, CHARS.length - 1); $('nick').value = str(hot0.n ?? s.n ?? '', 14); G.nick = $('nick').value; G.tp = clamp(Math.floor(fin(s.tp)), 0, 8); G.tn = s.tn === 1 ? 1 : 0; Snd.on = s.s !== false && !window.NOREN; $('bmute').textContent = 'Sonido: ' + (Snd.on ? 'sí' : 'no'); window.claude?.hot?.snapshot?.(() => ({ c: G.ch, n: $('nick').value })); Qual.pick = LITE ? -1 : clamp(Math.floor(fin(s.q, -1)), -1, 2); Qual.px = clamp(Math.floor(fin(s.px, 1)), 0, 2); for (const [k, n] of [['sz', 2], ['se', 3], ['zu', 1], ['au', 1], ['ay', 1], ['vi', 1], ['av', 1]]) if (k !== 'au' || s.o?.v === 2) /* los ajustes de antes traían el disparo a mano sin que nadie lo eligiera */ Opt[k] = clamp(Math.floor(fin(s.o?.[k], Opt[k])), 0, n); size();
  const fonts = Promise.race([Promise.all([document.fonts.load('40px "Saira Stencil One"'), document.fonts.load('600 20px "Saira Condensed"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
  document.title = GAME.n; const tarde = ms => new Promise(r => setTimeout(r, ms));
  if (window.NOREN) { for (const _ of planWorld()); Game.loot(G.seed); const nul = () => ({ position: { set() { } }, rotation: { set() { }, y: 0 }, scale: { setScalar() { }, y: 1 }, lookAt() { } }); for (const k of Object.keys(FX)) if (typeof FX[k] === 'function') FX[k] = nul; FX.far = () => true; FX.shock = { push() { } }; await fonts; UI.init(); for (const _ of UI.mapa()); World.listo = 1; World.av = 1; UI.phase(); Net.init(); }
  else {
    // Lo que hay que bajar parte al tiro, mientras se arma lo demás
    const lam = Mdl.sheets(), tall = Mdl.boot(p => bar(.35 + .5 * p)), pos = LITE ? null : trae('js/post.vendor.js').catch(() => { });
    $('boottxt').textContent = 'Abriendo el taller'; bar(.1); await tarde(0); World.maxTex = ren.capabilities.maxTextureSize; initCielo(scene); hito('cielo'); bar(.2); await tarde(0); await Promise.race([lam, tarde(6000)]); hito('símbolos'); buildAtlas(); buildWheels(); buildCarWheels(); buildTurrets(); buildProps(); FX.init(scene); crates = buildCrates(scene); hito('piezas'); bar(.35); await tall; hito('taller'); await fonts; await pos; Qual.set(Qual.pick < 0 ? Qual.lv : Qual.pick); UI.init();
  }
  World.loadMs = performance.now() - T0; showBike(G.ch); if (TOUCH) touchUI(); onSize.o = [innerWidth, innerHeight]; size(); requestAnimationFrame(frame); $('boot').remove(); Volver.parte(); window.READY = 1; hito('menú'); if (!window.NOREN) isla(); Mdl.rest();
})().catch(e => { $('boot').textContent = 'No se pudo abrir el 3D en este navegador.'; console.error(e); });
