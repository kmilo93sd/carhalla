/* Volver a la partida: recargar la página o quedarse sin conexión no te saca de la ronda.
   - Cada pestaña guarda en el navegador, una vez por segundo, quién eres y cómo va tu ronda. Al recargar entras derecho.
   - Mientras no estás, el anfitrión maneja tu vehículo como bot (b.sup): se mueve, se defiende y lo pueden destruir.
     Al volver tomas el mando con la vida y el lugar que tenga en ese momento. Si lo destruyeron, quedas mirando.
   - Pasado AUS_T sin volver, queda fuera. El anfitrión lleva la lista de los que ya cayeron (G.mu): nadie revive recargando.
   - Si jugabas solo contra bots, no hay nadie más que guarde la ronda: se rearma completa desde lo guardado. */
const AUS_T = 60000, VOL_T = 5 * 60000;
const Volver = { pre: GAME.id + '.r.' + (new URLSearchParams(location.search).get('sala') || 'x') + '.', R: null, on: false, t0: 0, sN: 1 + Math.floor(Math.random() * 8e5), ack: 0, sT: 0 };
G.mu = new Set(); G.au = new Map(); Net.k = 1 + Math.floor(Math.random() * 1e9); G.pid = Math.floor(Math.random() * 1e6); G.dn = Math.floor(Math.random() * 1000);

/* ---- lo guardado ---- */
Volver.leer = () => {
  let best = null, mia = ''; const now = Date.now(), rec = performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload'; try { mia = sessionStorage.getItem(GAME.id + '.tab') || ''; } catch { }
  try {
    for (const k of Object.keys(localStorage)) { if (!k.startsWith(GAME.id + '.r.')) continue; let r = null; try { r = JSON.parse(localStorage.getItem(k)); } catch { } const age = now - fin(r?.at); if (!r || !(age < VOL_T) || r.v !== NV) { localStorage.removeItem(k); continue; }
      if (!k.startsWith(Volver.pre) || !/^[a-z0-9]{6}$/.test(r.u)) continue; const m = r.u === mia; if (!(r.fin || age > 4000 || m && rec)) continue; if (!best || m || r.at > best.at && best.u !== mia) best = r; }
  } catch { } return best;
};
Volver.borra = () => { try { localStorage.removeItem(Volver.pre + Net.uid); } catch { } };
const FOTO = ['x', 'y', 'z', 'h', 'vx', 'vy', 'vz', 'hp', 'sh', 'turbo', 'meter', 'dashCd', 'run', 'hyd', 'cloak', 'life'], foto1 = b => { const o = { id: b.id }; for (const k of FOTO) o[k] = r2(fin(b[k])); o.dn = b.down ? 1 : 0; o.ch = b.chute ? 1 : 0; o.ad = b.adr ? 1 : 0; o.w = b.wpn ? [b.wpn.k, b.wpn.n] : 0; o.p = b.pw ? [b.pw.k, b.pw.n] : 0; o.fu = b.hp > 0 && !b.dead ? 0 : 1; return o; };
Volver.guarda = cierra => {
  if (Volver.on || !G.in || G.phase !== 'fight' && G.phase !== 'count' || !G.ro.includes(Net.uid) || !G.me) return; const now = performance.now(); Volver.sT = now; Volver.sv = 1;
  const hum = G.ro.filter(id => !isBot(id) && id !== Net.uid && Net.P.has(id)), B = []; for (const id of G.ro) { const b = bike(id); if (b && b !== G.me) B.push({ ...foto1(b), c: b.ch, n: b.name }); }
  const r = { v: NV, at: Date.now(), fin: cierra ? 1 : 0, u: Net.uid, n: G.nick, c: G.ch, hum, m: Game.matchState(), el: Math.round(now - G.fightAt), yo: foto1(G.me), B, dr: [...G.drops.values()].map(d => [d.id, d.k, d.n, d.x, d.y, d.z]), sc: Volver.mapa(), st: [G.kills, G.downs, G.revs, Math.round(G.dealt), G.place, G.out ? 1 : 0, G.deadAt ? 1 : 0, G.killer || ''] };
  try { localStorage.setItem(Volver.pre + Net.uid, JSON.stringify(r)); sessionStorage.setItem(GAME.id + '.tab', Net.uid); } catch { }
};
/* Todo lo quemado y roto, venga de quien venga */
Volver.mapa = () => { let s = ''; for (let i = 0; i < Scn.own.length; i += 6) { let v = 0; for (let k = 0; k < 6 && i + k < Scn.own.length; k++) if (i + k < Scn.nb ? Scn.burnt[i + k] : Scn.brk[i + k - Scn.nb]) v |= 1 << k; s += B64[v]; } return G.seed.toString(36) + '.' + s.replace(/A+$/, ''); };
addEventListener('pagehide', () => Volver.guarda(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) Volver.guarda(true); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

/* Cambiar de app, contestar una llamada o bloquear la pantalla: en sala, un bot maneja tu vehículo hasta que vuelvas; solo contra bots, la ronda te espera */
document.addEventListener('visibilitychange', () => {
  clearTimeout(Volver.idT); if (!document.hidden) { Volver.ido = 0; Snd.ctx?.resume?.().catch(() => { }); despierto(); return; } for (const s of [...KD.keys()]) lift(s); Snd.ctx?.suspend?.().catch(() => { });
  if (!G.in || !enRonda() || !G.me || G.me.hp <= 0) return; if (![...Net.P.values()].some(p => !p.gone && p.in)) { if (G.phase === 'fight' && !Volver.esp) { Volver.esp = 1; UI.big(TOUCH ? 'Toca para seguir' : 'Haz clic para seguir', 1e9, true); } } else Volver.idT = setTimeout(() => { if (document.hidden) Volver.ido = 1; }, 1500);
});
/* Que la pantalla no se apague a media ronda */
let velaL = null; const despierto = async () => { if (!TOUCH || !G.in || document.hidden || velaL && !velaL.released) return; try { velaL = await navigator.wakeLock?.request('screen'); } catch { } };

/* Al volver no hubo clic: el sonido parte con lo primero que se toque */
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { Volver.sigue(); if (G.in) { if (Snd.ctx?.state !== 'running') Snd.start(); despierto(); } }, true);

/* Si estabas solo contra bots, la ronda te espera quieta hasta que toques algo */
Volver.sigue = () => { if (Volver.esp) { Volver.esp = 0; UI.big('', 0); UI.hint(); } };

/* ---- volver a entrar ---- */
{ const r = Volver.leer(); if (r) { Volver.R = r; Volver.on = true; Net.uid = r.u; } }
Volver.parte = () => { if (!Volver.on) return; const r = Volver.R; G.ch = clamp(Math.floor(fin(r.c)), 0, CHARS.length - 1); G.nick = str(r.n, 14); $('nick').value = G.nick; UI.choose(G.ch); Volver.t0 = performance.now(); $('volver').hidden = false; $('vno').onclick = () => Volver.cancela(); };
Volver.cancela = () => { Volver.on = false; Volver.borra(); $('volver').hidden = true; };
/* Cada 200 ms mientras se espera: seguir la ronda de la sala o, si no hay nadie, rearmarla */
Volver.tick = now => {
  const r = Volver.R, wait = now - Volver.t0, hay = [...Net.P.values()].filter(p => !p.gone && now - p.at < 4000), H = Net.P.get(Game.hostOf());
  try {
    if (H?.m) {
      if (G.r === r.m.r && G.seed === r.m.s && (G.phase === 'fight' || G.phase === 'count')) { const i = G.ro.indexOf(Net.uid); if (i < 0 || G.mu.has(Net.uid) || r.yo.fu) return Volver.entra(r, 0); const au = G.au.get(Net.uid); if (au && au.row) return Volver.entra(r, au); if (wait > 9000) return Volver.entra(r, { n: 0 }); return; }
      if (G.phase !== 'none') { Volver.on = false; Volver.borra(); $('volver').hidden = true; Snd.start(); Game.join(); UI.toast(G.phase === 'fight' || G.phase === 'count' ? 'Tu ronda ya terminó: entras en la próxima' : 'Tu ronda ya terminó'); return; }
    }
    const solo = !hay.length && (Net.state === 'solo' || Net.state === 'sala' && now - Net.okAt > 5500); if (!r.hum.length && !hay.length && (Net.state !== 'busca' || wait > 2500) || solo || wait > 16000) Volver.rearma(r);
  } catch (e) { console.error(e); Volver.cancela(); }
};
const pone = (b, o, todo) => { if (todo) { for (const k of FOTO) b[k] = fin(o[k], b[k]); b.down = !!o.dn; b.chute = !!o.ch; b.lean = b.pitch = b.flip = 0; b.ay = b.h; } else for (const k of ['turbo', 'meter', 'dashCd']) b[k] = fin(o[k], b[k]); b.adr = !!o.ad; b.wpn = o.w && WEAPS[o.w[0]] ? { k: o.w[0], n: clamp(Math.floor(fin(o.w[1], 1)), 1, WEAPS[o.w[0]].n) } : null; b.pw = o.p && POWS[o.p[0]] ? { k: o.p[0], n: clamp(Math.floor(fin(o.p[1], 1)), 1, POWS[o.p[0]].n) } : null; };
const cuenta = st => { [G.kills, G.downs, G.revs, G.dealt, G.place] = st.slice(0, 5).map(v => fin(v)); G.killer = str(st[7], 7); };
Volver.lista = () => { Volver.on = false; $('volver').hidden = true; G.in = true; if (G.me) G.me.dispose(); G.me = new Bike(Net.uid, G.ch, G.nick || CHARS[G.ch].name, Net.uid); G.bikes.set(Net.uid, G.me); };
Volver.fuera = r => { const b = G.me; b.hp = 0; b.down = false; b.hide = b.dead = true; G.deadAt = -9; };
/* La ronda sigue en la sala */
Volver.entra = (r, au) => {
  const old = bike(Net.uid); if (old) { old.dispose(); G.bikes.delete(Net.uid); } G.me = null; Volver.lista(); const b = G.me, i = G.ro.indexOf(Net.uid); b.tm = G.te[i] || 0; b.sr = b.sr0 = G.r; G.out = i < 0; cuenta(r.st);
  if (!au) { Volver.fuera(r); UI.phase(); if (!r.yo.fu) UI.toast('Te destruyeron mientras no estabas'); Snd.start(); return; }
  if (au.row) Volver.toma(b, au.row, au.n); else pone(b, r.yo, true); pone(b, r.yo, false); b.frozen = G.phase === 'count'; Cam.yaw = b.h; Cam.pitch = -.1; Cam.snap = true; Snd.start(); UI.phase(); UI.toast('De vuelta en tu vehículo');
};
/* Tomar el estado que llevaba el anfitrión. El número confirma que ya lo recibí */
Volver.toma = (b, v, n) => { b.x = v[1]; b.y = v[2]; b.z = v[3]; b.h = b.ay = v[4]; b.pitch = b.lean = b.flip = 0; b.vx = v[7]; b.vy = v[8]; b.vz = v[9]; b.hp = Math.max(v[10], 1); b.sh = v[11]; const f = v[12]; b.down = !!(f & F.down); b.chute = !!(f & F.chute); b.hide = b.dead = false; b.q0 = undefined; b.q1 = null; Volver.ack = n; if (b === G.me) Cam.snap = true; };
/* No hay nadie: se rearma la ronda entera como anfitrión */
Volver.rearma = r => {
  const m = r.m, now = performance.now(), fight = m.p === 'fight'; Volver.lista(); G.host = true; G.hostU = Net.uid; G.T = fin(m.T) + (r.hum.length ? -.5 : 0); G.r = m.r; G.seed = m.s; G.ro = m.ro; G.te = m.te; G.bo = m.bo; G.w = m.w || {}; G.x = 0; G.fill = m.f; G.mode = m.md; G.dif = m.df; G.phase = fight ? 'fight' : 'count'; G.fightAt = G.endAt = fight ? now - Math.max(fin(r.el), 0) : now + clamp(-fin(r.el), 1500, 5200);
  for (const o of r.B) if (!isBot(o.id) && !bike(o.id)) { const b = new Bike(o.id, clamp(Math.floor(fin(o.c)), 0, CHARS.length - 1), str(o.n, 14), o.id); G.bikes.set(o.id, b); }
  Game.setup(false, true); for (let i = 0; i < m.lt.length && i < PICKS.length; i++) { const g = parseInt(m.lt[i], 36); if (g > 0) Game.movePick(i, g, 0); } for (const d of r.dr) Game.drop(...d); Scn.merge({}, r.sc); Scn.ds = true;
  for (const o of [r.yo, ...r.B]) { const b = bike(o.id); if (!b) continue; b.sr = G.r; if (fight) { pone(b, o, true); b.frozen = false; } if (o.fu) { b.hp = 0; b.hide = b.dead = true; G.mu.add(o.id); } } cuenta(r.st);
  if (r.yo.fu) Volver.fuera(r); Cam.yaw = G.me.h; Cam.snap = true; Snd.start(); UI.phase(); if (!r.hum.length && !r.yo.fu) { Volver.esp = 1; UI.big(TOUCH ? 'Toca para seguir' : 'Haz clic para seguir', 1e9, true); } else UI.toast(r.yo.fu ? 'De vuelta en la ronda' : 'De vuelta en tu vehículo');
};

/* ---- el lado de los que siguen jugando ---- */
const enRonda = () => G.phase === 'fight' || G.phase === 'count';
/* Lo destruyeron para la sala mientras yo estaba sin conexión */
Volver.yaFuera = () => { const b = G.me; if (!b || b.hp <= 0) return; const z = bike('z' + b.id); if (z) Game.popClone(z); b.hp = 0; b.down = false; b.hide = b.dead = true; b.flags = 0; G.deadAt = G.simT; Snd.lose(); UI.phase(); UI.toast('Te destruyeron mientras no tenías conexión'); };
Volver.saca = b => { b.sup = 0; b.bot = false; b.hp = 0; b.down = false; Net.push('k', b.id, b.id, 'q'); Game.wreck(b); Game.onKill(b.id, b.id, 'q'); };
/* El anfitrión toma los vehículos de quienes no están y los suelta cuando vuelven */
Volver.cuida = now => {
  // Fuera de la ronda no queda nadie esperando
  if (G.host) G.au.clear(); if (!enRonda()) { if (G.phase !== 'end') for (const [id, b] of G.bikes) if (!b.cl && !isBot(id) && id !== Net.uid && !Net.P.has(id)) { b.dispose(); G.bikes.delete(id); } return; } if (!G.host) return;
  for (const id of G.ro) { if (isBot(id) || id === Net.uid) continue; const b = bike(id), p = Net.P.get(id); if (!b || b.hp <= 0 || b.dead) continue; const viva = p && !p.gone && now - p.at < 3000;
    if (viva && !p.in && !p.vu) { Volver.saca(b); continue; } if (!b.sup && (!viva || p.vu) ) { UI.nota(b.name + ' perdió la conexión: un bot lo maneja mientras vuelve'); b.sup = ++Volver.sN; b.supT = now; b.local = b.bot = true; b.owner = Net.uid; b.sr = G.r; b.buf.length = 0; b.wpn = b.pw = null; b.frozen = G.phase === 'count'; b.q0 = undefined; b.q1 = null; b.ai = { t: 0, stuck: 0, rev: 0, goal: null, seed: Math.random() * 100, mem: new Map() }; }
    if (b.sup && now - b.supT > AUS_T) Volver.saca(b); }
};
Volver.suelta = (b, p) => { UI.nota(b.name + ' volvió'); b.sup = 0; b.bot = b.local = false; b.owner = p.u; b.buf.length = 0; b.hide = false; Game.noClones(q => root(q.id) === b.id); };
/* Quiénes están a cargo del anfitrión: [quién, número, piloto, nombre] */
Volver.pack = () => { const o = []; for (const b of G.bikes.values()) if (b.sup) o.push([b.id, b.sup, b.ch, b.name]); return o; };
Volver.lee = m => { const n = new Map(); if (isArr(m.au)) for (const a of m.au.slice(0, 16)) if (isArr(a)) { const id = str(a[0], 6), o = G.au.get(id), k = Math.floor(fin(a[1])); if (!o && id !== Net.uid && enRonda()) UI.nota(str(a[3], 14) + ' perdió la conexión: un bot lo maneja mientras vuelve'); n.set(id, { n: k, c: clamp(Math.floor(fin(a[2])), 0, CHARS.length - 1), nm: str(a[3], 14), row: o?.n === k ? o.row : null }); } for (const [id, o] of G.au) if (!n.has(id) && id !== Net.uid && enRonda() && !(Math.floor(fin(m.mu)) >> G.ro.indexOf(id) & 1)) UI.nota(o.nm + ' volvió'); G.au = n; const mu = Math.floor(fin(m.mu)); G.ro.forEach((id, i) => { if (mu >> i & 1) { G.mu.add(id); if (!enRonda()) return; if (id === Net.uid) Volver.yaFuera(); else { const b = bike(id); if (b && !b.local && b.hp > 0) { b.hp = 0; Game.wreck(b); } } } }); };
Volver.mu = () => G.ro.reduce((a, id, i) => a | (G.mu.has(id) ? 1 << i : 0), 0);
Volver.paso = now => { Volver.cuida(now); if (Volver.on && window.READY) Volver.tick(now); else if (now - Volver.sT > 1000) { if (enRonda()) Volver.guarda(); else if (Volver.sv) { Volver.sv = 0; Volver.borra(); } Volver.sT = now; } };
