/* Red. La sala (js/red.js) entrega la presencia de cada página.
   Todo viaja en la presencia de cada página (estado absoluto, ~20 veces por segundo), nada por tópicos: así puede jugar
   cualquiera que entre a la sala, sin importar su nivel de acceso.
   - Cada quien simula su moto y es dueño de su vida. El que dispara decide si dio; el que recibe descuenta.
   - Los sucesos (disparos, golpes) van numerados en una lista corta que se repite 1,6 s: si se pierde un envío, llega en el siguiente.
   - Un anfitrión elegido solo lleva las rondas y los bots. Si se va o esconde la pestaña, toma el puesto otro. */
const Net = { uid: Math.random().toString(36).slice(2, 8).padEnd(6, 'x'), room: null, ok: false, okAt: 0, state: 'busca', P: new Map(), ev: [], seq: 0, sentAt: 0, bytes: 0 };
Net.init = async () => {
  setTimeout(() => { if (Net.state === 'busca') Net.state = 'solo'; }, 9000); // si la sala no contesta se puede jugar igual, y al conectar se juntan
  let room = null; try { room = await window.PB_ROOM?.(); } catch { }
  if (!room) { Net.state = 'solo'; return; }
  Net.room = room;
  const dead = e => { Net.state = 'solo'; Net.ok = false; Net.room = null; Net.why = e?.code; for (const u of [...Net.P.keys()]) Net.drop(u); };
  room.onConnection(ok => { Net.ok = ok; if (ok) { if (Net.state !== 'sala') Net.okAt = performance.now(); Net.state = 'sala'; } }, dead);
  room.onPeers(c => Net.read(c.peers));
};
Net.drop = u => { Net.P.delete(u); Game.dropPeer(u); };
const isArr = Array.isArray, str = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').slice(0, n) : '';
Net.read = peers => {
  if (!World.listo) return; // la isla todavía se está armando
  const now = performance.now(), seen = new Set();
  for (const q of peers) {
    const d = q.presence; if (q.sameTab || q.kind === 'agent' || !d ) continue; if (d.v !== 8) { if (d.v < 8 && !Net.vieja) { Net.vieja = true; UI.toast('Alguien de la sala tiene la versión anterior: que recargue la página'); } continue; } const u = str(d.u, 6); if (!u || u === Net.uid || seen.has(u)) continue; seen.add(u);
    let p = Net.P.get(u); if (!p) Net.P.set(u, p = { u, last: null, off: Infinity, jit: 30, seq: -1, at: now });
    p.gone = 0; if (p.last === d) continue; if (p.k !== d.k) { if (p.k !== undefined) { p.seq = -1; p.off = Infinity; p.jit = 30; p.sc = p.scOk = null; const b = bike(u); if (b) b.buf.length = 0; Game.noClones(q => q.owner === u && !isBot(root(q.id))); } p.k = d.k; } p.last = d; p.vu = d.vu === 1; p.ack = Math.floor(fin(d.ak)); p.at = now; p.in = d.in === 1; p.hid = d.hid === 1; p.n = str(d.n, 14); p.tp = clamp(Math.floor(fin(d.tp)), 0, 8); p.c = clamp(Math.floor(fin(d.c)), 0, CHARS.length - 1); p.tn = d.tn === 1 ? 1 : 0; p.m = d.m && typeof d.m === 'object' ? d.m : null;
    const o = now - fin(d.t, now); if (Math.abs(o - p.off) > 4000) p.off = o; p.off = Math.min(p.off + .6, o); p.jit = lerp(p.jit, o - p.off, .06);
    const ev = isArr(d.e) ? d.e : []; let top = p.seq;
    if (p.m && Game.hostOf() === u) Game.follow(p.m, p);
    if (isArr(d.b)) for (const s of d.b.slice(0, 26)) if (isArr(s) && s.length >= 17 && s.slice(1).every(v => typeof v === 'number' && isFinite(v))) Game.ingest(p, s); Game.lostClones(p); if (p.in) Scn.merge(p, d.s);
    for (const e of ev) if (isArr(e) && typeof e[0] === 'number' && e[0] > p.seq) { top = Math.max(top, e[0]); if (p.seq >= 0) try { Game.event(p, e[1], e.slice(2)); } catch { } }
    p.seq = Math.max(top, 0);
  }
  for (const [u, p] of Net.P) if (!seen.has(u)) { p.gone = p.gone || now; if (now - p.gone > 2500) Net.drop(u); }
};
Net.push = (type, ...data) => { Net.ev.push({ at: performance.now(), d: [++Net.seq, type, ...data.map(v => typeof v === 'number' ? r2(v) : v)] }); };
Net.send = now => {
  if (!Net.room || now - Net.sentAt < 48) return; Net.sentAt = now;
  Net.ev = Net.ev.filter(e => now - e.at < 1600).slice(-44);
  const pr = { v: 8, k: Net.k, ak: Volver.ack, vu: Volver.on ? 1 : 0, u: Net.uid, n: G.nick || CHARS[G.ch].name, c: G.ch, tn: G.tn ? 1 : 0, tp: G.tp, in: G.in ? 1 : 0, hid: document.hidden ? 1 : 0, t: Math.round(now), b: Game.pack(), e: Net.ev.map(e => e.d), s: Scn.pack(), m: G.host ? Game.matchState() : null };
  let s = JSON.stringify(pr); while (s.length > 3800 && pr.e.length) { pr.e = pr.e.slice(Math.ceil(pr.e.length / 4)); s = JSON.stringify(pr); } Net.bytes = s.length;
  Net.room.presence(pr).catch(() => { });
};
