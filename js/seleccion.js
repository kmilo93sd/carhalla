/* Pantalla de selección: retratos, ficha del piloto, quién más está en la sala y el vehículo en el taller.
   Los retratos (m/ui/pilotos-b.webp y -l.webp) salen de los mismos modelos: seis por fila, en el orden de CHARS. */
const Sel = { luz: 1, cae: 0, vy: 0, base: 0, giro: 0, gv: 0, agarra: null, esT: 0, gT: 0, gk: '', hojas: {} };
const QUIETO = matchMedia('(prefers-reduced-motion:reduce)'), RORD = ['dano', 'apoyo', 'tanque', 'explora'];

const lum = c => ((c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11) / 255;
/* ---- retratos ---- */
Sel.hoja = tn => Sel.hojas[tn] ||= new Promise(ok => { const u = Mdl.base + 'ui/pilotos-' + (tn ? 'l' : 'b') + '.webp?v=' + MDV, i = new Image(); i.onload = () => { document.documentElement.style.setProperty(tn ? '--hl' : '--hb', `url("${new URL(u, document.baseURI)}")`); ok(true); }; i.onerror = () => { Sel.hojas[tn] = null; ok(false); }; i.src = u; });
/* tn sin definir: el retrato sigue al tono que tienes elegido */
Sel.cara = (i, tn) => { const e = el('span', 'cara'); e.style.backgroundPosition = `${i % 6 * 20}% ${(i / 6 | 0) * 100}%`; if (tn !== undefined) { e.style.backgroundImage = `var(--h${tn ? 'l' : 'b'})`; Sel.hoja(tn); } return e; };

/* ---- barras: salen de los datos con que se juega, comparadas con los otros once ---- */
const EST = [['Vida', c => c.vida], ['Daño', c => c.T.bala1 / c.T.cad * (c.rol === 'dano' ? 1.16 : 1)], ['Velocidad', c => c.vel], ['Aceleración', c => c.acc], ['Peso', c => c.masa]];
Sel.barras = c => EST.map(([n, f]) => { const V = CHARS.map(f), a = Math.min(...V), b = Math.max(...V); return [n, Math.round(3 + 7 * (f(c) - a) / (b - a || 1))]; });

Sel.init = () => {
  const P = Sel.T = [];
  for (const r of RORD) {
    const g = el('div', 'gr'), h = el('p'), d = el('div'); h.append(...[Mdl.iconEl('R' + r, '#f3e7d0', 20)].filter(Boolean), el('span', '', ROLES[r].n)); g.append(h, d); $('pick').append(g);
    CHARS.forEach((c, i) => { if (c.rol !== r) return; const b = el('button', 'pil'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', `${c.name}, ${ROLES[r].n}`); b.style.setProperty('--k', c.css); b.append(Sel.cara(i), el('b', '', c.name), el('em')); b.onclick = () => UI.choose(i); b.ondblclick = () => Sel.entra(); b.onpointerenter = () => Sel.pide(i, 1); d.append(b); P[i] = b; });
  }
  Sel.orden = RORD.flatMap(r => CHARS.map((c, i) => i).filter(i => CHARS[i].rol === r));
  TONOS.forEach((n, i) => { const b = el('button', '', n); b.type = 'button'; b.onclick = () => UI.tono(i); $('tono').append(b); }); $('tono').hidden = !Mdl.on;
  $('ant').onclick = () => Sel.paso(-1); $('sig').onclick = () => Sel.paso(1);
  for (const id of ['bhelp', 'bmute', 'bqual', 'bfs']) { const b = $(id), f = () => { b.dataset.t = b.textContent; }; new MutationObserver(f).observe(b, { childList: true, characterData: true, subtree: true }); f(); }
  // Arrastrar gira el vehículo
  const v = $('vit'), M = Sel; v.onpointerdown = e => { if (e.target.closest('button') || e.button > 0) return; M.agarra = { id: e.pointerId, x: evX(e) }; M.gv = 0; try { v.setPointerCapture(e.pointerId); } catch { } v.classList.add('gira'); };
  v.onpointermove = e => { if (M.agarra?.id !== e.pointerId) return; const x = evX(e), d = (x - M.agarra.x) * .011; M.agarra.x = x; M.giro += d; M.gv = clamp(d * 60, -9, 9); };
  v.onpointerup = v.onpointercancel = e => { if (M.agarra?.id === e.pointerId) { M.agarra = null; v.classList.remove('gira'); } };
  Sel.previo(); Sel.hoja(G.tn || 0).then(() => setTimeout(() => Sel.hoja(G.tn ? 0 : 1), 1500));
};
/* La versión de celular pesa poco y llega primero: así pasar de uno a otro es inmediato, y al rato se cambia sola por la de detalle */
Sel.previo = () => { if (Mdl.on) for (const t of [0, 1]) Sel.orden.forEach((i, j) => { const k = vKey(i, t); if (!Mdl.ready(k + Mdl.x)) Mdl.want(k + '.l', (t === (G.tn || 0) ? 2 : 2.5) + j * .01); }); };
/* Adelanta en la cola el modelo de un vehículo que probablemente se va a ver */
Sel.pide = (i, pr) => { if (Mdl.on && window.READY) Mdl.want(vKey(i, G.tn) + Mdl.x, pr); };
Sel.paso = d => { const O = Sel.orden; UI.choose(O[(O.indexOf(G.ch) + d + O.length) % O.length]); };
Sel.entra = () => { if (!$('enter').disabled) $('go').requestSubmit(); };

/* Brutal o loca: cambia cómo se ve tu vehículo, no cómo pega */
UI.tono = t => { G.tn = t; Sel.hoja(t); Sel.previo(); UI.choose(G.ch); };
UI.choose = i => {
  const c = CHARS[i], otro = Sel.vis !== i; Sel.vis = i; G.ch = i; [...$('tono').children].forEach((b, j) => b.setAttribute('aria-pressed', j === (G.tn || 0)));
  const R = document.documentElement.style, foc = Sel.T.includes(document.activeElement); R.setProperty('--c', c.css); R.setProperty('--hoja', `var(--h${G.tn ? 'l' : 'b'})`);
  Sel.T.forEach((b, j) => { b.setAttribute('aria-checked', i === j); b.tabIndex = i === j ? 0 : -1; }); if (foc) Sel.T[i].focus({ preventScroll: true });
  const ic = (id, k) => $(id).replaceChildren(...[Mdl.iconEl(k, lum(c.col) > .62 ? '#1a1310' : '#fff', 36)].filter(Boolean)), min = s => s.charAt(0).toLowerCase() + s.slice(1);
  ic('iric', 'R' + c.rol); $('irol').textContent = ROLES[c.rol].n; $('irold').textContent = ROLES[c.rol].d; $('iname').textContent = c.name; $('iveh').replaceChildren(...[Mdl.iconEl('T' + c.tipo, '#f3e7d0', 24)].filter(Boolean), c.tipo === 'moto' ? c.veh : `${c.veh}, ${min(c.T.n)}`); $('iwho').textContent = c.who;
  $('ist').replaceChildren(...Sel.barras(c).map(([n, v]) => { const g = el('div'), d = el('dd'), b = el('i'); b.style.setProperty('--v', v); d.setAttribute('aria-label', `${v} de 10`); d.append(b); g.append(el('dt', '', n), d); return g; }));
  ic('ispic', 'S' + c.id); $('ispn').textContent = c.sp; $('ispd').textContent = c.spd;
  const con = c.cb.slice(0, c.cb.indexOf(':')), am = CHARS.map((o, j) => j).filter(j => con.includes(CHARS[j].name) || con.includes(' ' + CHARS[j].name.split(' ')[0] + ' ') && !/^(El|Don|Doña|Tía|Tita)$/.test(CHARS[j].name.split(' ')[0])); $('icb').replaceChildren(...am.map(j => Sel.cara(j)), el('span', '', c.cb));
  save(); Sel.gk = ''; if (otro && !QUIETO.matches && !G.in) for (const id of ['quees', 'ficha']) $(id).animate([{ opacity: 0, transform: 'translateX(-16px)' }, { opacity: 1, transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.2,.8,.3,1)', delay: id === 'ficha' ? 50 : 0, fill: 'backwards' });
  $('espera').replaceChildren(Sel.cara(i), 'Trayendo el vehículo'); { const O = Sel.orden, k = O.indexOf(i); for (const d of [1, -1]) Sel.pide(O[(k + d + 12) % 12], 2); }
  if (!show) { if (window.READY || G.phase === 'none') showBike(i); }
};

/* ---- teclado: flechas para pasar, T para el tono, Enter para entrar ---- */
addEventListener('keydown', e => {
  if (G.in || !window.READY || e.ctrlKey || e.metaKey || e.altKey || !$('volver').hidden) return; if (!$('help').hidden) { if (e.key === 'Escape') UI.help(false); return; } if (e.target.id === 'nick') return;
  const f = document.body.classList.contains('mb') ? 6 : 1, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: f, ArrowUp: -f }[e.key]; if (d) { e.preventDefault(); Sel.paso(d); return; }
  if (e.code === 'KeyT' && !e.repeat && Mdl.on) UI.tono(G.tn ? 0 : 1); else if (e.key === 'Enter' && !e.repeat && (!e.target.closest?.('button') || Sel.T.includes(e.target))) { e.preventDefault(); e.stopImmediatePropagation(); Sel.entra(); }
});

/* ---- quién más está en la sala ---- */
Sel.gente = now => {
  const ps = [...Net.P.values()].filter(p => !p.gone && now - p.at < 8000).sort((a, b) => b.in - a.in), nm = p => !p.n || p.n === CHARS[p.c].name ? 'Alguien' : p.n, eq = p => p.tp ? TEAMC[p.tp - 1] : '#f3e7d0', k = ps.map(p => [p.u, p.n, p.c, p.in, p.tn, p.tp].join()).join('|') + (Net.room?.bad?.() ? 1 : 0) + G.mode + G.nextMode; if (k === Sel.gk) return; Sel.gk = k;
  const L = ps.slice(0, 5).map(p => { const l = el('li', p.in ? '' : 'mira'); l.append(Sel.cara(p.c, p.tn), el('b', '', nm(p)), el('span', '', p.in ? CHARS[p.c].name : 'Eligiendo')); l.style.setProperty('--k', eq(p)); return l; }); if (ps.length > 5) L.push(el('li', 'mas', `y ${ps.length - 5} más`));
  $('quien').replaceChildren(...L); $('quien').hidden = !ps.length; $('net').hidden = !!ps.length && !Net.room?.bad?.();
  const van = ps.filter(p => p.in); Sel.T.forEach((b, i) => { const q = van.filter(p => p.c === i), e = b.lastChild; e.textContent = q.map(nm).join(', '); if (q[0]) e.style.setProperty('--k', eq(q[0])); b.classList.toggle('tomado', !!q.length); b.setAttribute('aria-label', `${CHARS[i].name}, ${ROLES[CHARS[i].rol].n}${q.length ? ', lo lleva ' + q.map(nm).join(' y ') : ''}`); });
  const r = (G.nextMode || G.mode) > 1 && van.find(p => p.c === G.ch); $('irep').hidden = !r; $('icb').hidden = !!r; $('ficha').classList.toggle('rep', !!r); $('irep').textContent = r ? `${nm(r)} ya lleva este piloto. Si quedan en el mismo equipo, a uno le toca otro.` : '';
};

/* ---- luces del taller: una cálida de frente, y dos por detrás, una del color del piloto. Al cambiar de vehículo se corta la luz un instante ---- */
Sel.luces = () => {
  const k = Sel.luz, c = CHARS[G.ch].css === '#39406b' ? '#6a78ff' : CHARS[G.ch].css, L = LITE ? [[3.4, 4.6, 5.4, '#ffdcb4', 240]] : [[4.2, 4.6, 5.2, '#ffe2c0', 300], [-4.6, 3, -3.2, c, 125], [4.8, 3.6, -4.4, '#ffb070', 170]];
  FX.lts.forEach((l, i) => { const q = L[i]; if (!q) return; l.position.set(SHOW.x + q[0], SHOWY + q[1], SHOW.z + q[2]); l.color.set(q[3]); l.intensity = q[4] * k; l.l = 0; });
  const W = World, s = Sel.antes ||= [W.sun.intensity, W.hemi.intensity, scene.environmentIntensity]; W.sun.intensity = s[0] * .42 * (.15 + .85 * k); W.hemi.intensity = s[1] * .7 * (.35 + .65 * k); scene.environmentIntensity = s[2] * .75 * (.3 + .7 * k);
};
Sel.apaga = () => { const s = Sel.antes; if (s) { World.sun.intensity = s[0]; World.hemi.intensity = s[1]; scene.environmentIntensity = s[2]; Sel.antes = null; } };

/* ---- cámara y vehículo ---- */
/* Cambio: se apaga la luz, entra el nuevo desde arriba y rebota en sus resortes mientras la ampolleta vuelve a prender */
Sel.mueve = (dt, now) => {
  const k = vKey(G.ch, G.tn), e = Mdl.on && Mdl.E.get(k + Mdl.x), listo = !Mdl.on || e && (e.st === 2 || e.st === -1) || Mdl.ready(k + '.l'), dist = show && show.vk !== k;
  if (Mdl.on && (!e || !e.st && e.pr)) { if (!LITE) Mdl.want(k + '.l', 0); Mdl.want(k + Mdl.x, 0); }
  if (dist && !Sel.fuera) { Sel.fuera = 1; Sel.esT = now; }
  if (Sel.fuera) { Sel.luz = QUIETO.matches ? 0 : Math.max(0, Sel.luz - dt * 9); if (Sel.luz <= .02 && listo) { showBike(G.ch); Sel.fuera = 0; Sel.pT = now; Sel.giro = 0; Sel.gv = 0; Sel.base = QUIETO.matches ? 0 : -.7; Sel.cae = QUIETO.matches ? 0 : .55; Sel.vy = 0; if (QUIETO.matches) Sel.luz = 1; } }
  else { showSync(); const t = (now - (Sel.pT || -9e9)) / 1000; Sel.luz = QUIETO.matches || t > .6 ? 1 : t < .05 ? .55 : t < .11 ? .12 : t < .17 ? .85 : t < .22 ? .4 : lerp(.8, 1, clamp((t - .22) / .38, 0, 1)); }
  $('espera').hidden = !(Sel.fuera && now - Sel.esT > 350); if (show) show.root.visible = !(Sel.fuera && Sel.luz <= .02);
  if (Sel.cae > 0 || Sel.vy) { Sel.vy -= 15 * dt; Sel.cae += Sel.vy * dt; if (Sel.cae <= 0) { Sel.cae = 0; Sel.vy = Sel.vy < -1.3 ? -Sel.vy * .28 : 0; } } Sel.base = damp(Sel.base, 0, 5, dt);
  if (!Sel.agarra) { Sel.giro += Sel.gv * dt; Sel.gv = damp(Sel.gv, 0, 2.6, dt); }
};
Sel.camara = (dt, now) => {
  if (Mdl.on && !Mdl.taller) Mdl.shop(); Sel.mueve(dt, now); if (now - Sel.gT > 250) { Sel.gT = now; Sel.gente(now); }
  // El vehículo se encuadra en su marco (#marco), del porte que sea la pantalla
  const y0 = showY(), v = $('marco'), o = $('vit'), W = VP.w, H = VP.h;
  if (show && !show.box) { const q = new THREE.Box3(), t = new THREE.Box3(); show.root.updateWorldMatrix(true, true); show.root.traverse(o => { if (o.isMesh && o.geometry && o.visible) { o.geometry.boundingBox || o.geometry.computeBoundingBox(); q.union(t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); const s = q.getSize(new V3()); show.box = q.isEmpty() ? [2.4, 2.2] : [clamp(Math.max(s.x, s.z) * .5, 1.3, 3.6), clamp(q.max.y - show.root.position.y, 1.2, 4)]; }
  const [R, hh] = show ? show.box : [2.4, 2.2], vw = Math.max(v.offsetWidth, 120), vh = Math.max(v.offsetHeight, 90), cx = o.offsetLeft + v.offsetLeft + vw / 2, cy = o.offsetTop + v.offsetTop + vh / 2 - $('menu').scrollTop, a = .5 + Math.sin(now / 6200) * .1, r = 5.9 + R * .5, s = Math.min(vw / (R * 1.95), vh * .83 / hh);
  cam.fov = clamp(2 * Math.atan(H / (2 * r * s)) * 180 / PI, 22, 92); cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); const my = y0 + hh * .5; Cam.p.set(SHOW.x + Math.sin(a) * r, my + .45, SHOW.z + Math.cos(a) * r); cam.position.copy(Cam.p); cam.lookAt(SHOW.x, my, SHOW.z);
  if (show) { const g = Math.sin(now / 900); show.root.position.y = y0 + Sel.cae; show.root.rotation.y = a + .62 + Math.sin(now / 5200) * .22 + Sel.giro + Sel.base; for (const o of show.car || show.nu ? show.st : [show.fork]) o.rotation.y = g * (show.nu ? .25 : show.car ? .3 : .2); if (show.nu && Mdl.taller) Mdl.taller.plato.rotation.y = show.root.rotation.y; show.gun.rotation.y = Math.sin(now / 1500) * .5; } Cam.snap = true;
};
