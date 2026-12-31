/* Red. La sala (js/red.js) entrega la presencia de cada página.
   Todo viaja en la presencia de cada página (estado absoluto, hasta 20 veces por segundo), nada por tópicos: así puede jugar
   cualquiera que entre a la sala, sin importar su nivel de acceso.
   - Cada quien simula su moto y es dueño de su vida. El que dispara decide si dio; el que recibe descuenta.
   - Los sucesos (disparos, golpes) van numerados en una lista corta que se repite hasta que los demás la confirman: si se pierde un envío, llega en el siguiente.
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
    const d = q.presence; if (q.sameTab || q.kind === 'agent' || !d ) continue; if (d.v !== NV) { if (d.v < NV && !Net.vieja) { Net.vieja = true; UI.toast('Alguien de la sala tiene la versión anterior: que recargue la página'); } continue; } const u = str(d.u, 6); if (!u || u === Net.uid || seen.has(u)) continue; seen.add(u);
    let p = Net.P.get(u); if (!p) Net.P.set(u, p = { u, last: null, off: Infinity, jit: 30, seq: -1, at: now });
    p.gone = 0; if (p.last === d) continue; if (p.k !== d.k) { if (p.k !== undefined) { p.seq = -1; p.off = Infinity; p.jit = 30; p.sc = p.scOk = null; const b = bike(u); if (b) b.buf.length = 0; Game.noClones(q => q.owner === u && !isBot(root(q.id))); } p.k = d.k; } p.last = d; p.vu = d.vu === 1; p.mv = d.mv === 1; { const a = isArr(d.a) && d.a.find(a => a[0] === Net.uid); p.miAck = a ? fin(a[1]) : 0; } p.ack = Math.floor(fin(d.ak)); p.at = now; p.in = d.in === 1; p.hid = d.hid === 1; p.n = str(d.n, 14); p.tp = clamp(Math.floor(fin(d.tp)), 0, 8); p.c = clamp(Math.floor(fin(d.c)), 0, CHARS.length - 1); p.tn = d.tn === 1 ? 1 : 0; p.m = d.m && typeof d.m === 'object' ? d.m : null;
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
/* ---- mensajes chicos ----
   Cada mensaje va en binario. Lo que casi no cambia (nombre, ronda, cajas, cosas rotas) viaja aparte: al cambiar, y cada 0,7 s por si se pierde.
   El que recibe guarda lo último y arma el estado completo. Así una partida gasta varias veces menos datos. */
const NV = 9, Cod = { sl: '', sT: 0, sB: 0, nP: 0, mem: new Map(), te: new TextEncoder(), td: new TextDecoder() }, I16 = v => Math.max(-32768, Math.min(32767, v | 0));
Cod.enc = (pr, now) => {
  const sl = JSON.stringify({ n: pr.n, c: pr.c, tn: pr.tn, tp: pr.tp, mv: pr.mv, s: pr.s, m: pr.m }); if (sl !== Cod.sl) { Cod.sl = sl; Cod.sB = 3; } if (Net.P.size > Cod.nP) Cod.sB = 3; Cod.nP = Net.P.size; if (now - Cod.sT > 700) Cod.sB = Math.max(Cod.sB, 2); /* dos seguidos: por el relevo pasa uno de cada dos */ const con = Cod.sB > 0; if (con) { Cod.sT = now; Cod.sB--; }
  const S = con ? Cod.te.encode(sl) : null, E = pr.e.length ? Cod.te.encode(JSON.stringify(pr.e)) : null, A = pr.a, D = new DataView(new ArrayBuffer(32 + A.length * 10 + pr.b.length * 44 + (S ? S.length + 2 : 0) + (E ? E.length + 2 : 0))), U = new Uint8Array(D.buffer); let o = 0; const u8 = v => { D.setUint8(o, v); o++; }, u16 = v => { D.setUint16(o, v); o += 2; }, u32 = v => { D.setUint32(o, v >>> 0); o += 4; }, i16 = v => { D.setInt16(o, I16(v)); o += 2; }, tx = (t, n) => { for (let i = 0; i < n; i++) u8(t.charCodeAt(i) & 127); }, bl = B => { u16(B.length); U.set(B, o); o += B.length; };
  u8(NV); u8(pr.in | pr.hid << 1 | pr.vu << 2 | (S ? 8 : 0) | (E ? 16 : 0)); tx(pr.u, 6); u32(pr.k); u32(pr.ak); u32(pr.t); u8(A.length); for (const [u, q] of A) { tx(u, 6); u32(q); }
  u8(pr.b.length); for (const b of pr.b) { u8(b[0].length); tx(b[0], b[0].length); for (let i = 1; i < 10; i++) i16(b[i]); u16(clamp(b[10], 0, 65535)); u8(clamp(b[11], 0, 255)); u32(b[12]); u16(b[13]); i16(b[14]); i16(b[15]); u8(b[16]); }
  if (S) bl(S); if (E) bl(E); return U.subarray(0, o);
};
Cod.dec = B => {
  if (!(B instanceof Uint8Array)) B = new Uint8Array(B); if (B.length < 22 || B.length > 9000 || B[0] !== NV) return B[0] < NV ? { v: B[0] } : null; const D = new DataView(B.buffer, B.byteOffset, B.byteLength); let o = 1; const u8 = () => D.getUint8(o++), u16 = () => { o += 2; return D.getUint16(o - 2); }, u32 = () => { o += 4; return D.getUint32(o - 4); }, i16 = () => { o += 2; return D.getInt16(o - 2); }, tx = n => { let t = ''; while (n--) t += String.fromCharCode(u8()); return t; }, js = () => { const n = u16(); o += n; return JSON.parse(Cod.td.decode(B.subarray(o - n, o))); };
  const f = u8(), d = { v: NV, in: f & 1, hid: f >> 1 & 1, vu: f >> 2 & 1, u: tx(6), k: u32(), ak: u32(), t: u32(), a: [], b: [], e: [] }; for (let n = u8(); n--;) d.a.push([tx(6), u32()]);
  for (let n = u8(); n--;) { const b = [tx(Math.min(u8(), 9))]; for (let i = 1; i < 10; i++) b.push(i16()); b.push(u16(), u8(), u32(), u16(), i16(), i16(), u8()); d.b.push(b); }
  if (f & 8) { const s = js(); if (s && typeof s === 'object') { if (Cod.mem.size > 24) Cod.mem.clear(); Cod.mem.set(d.u, { k: d.k, s }); } } const m = Cod.mem.get(d.u); if (!m || m.k !== d.k) return null; if (f & 16) d.e = js(); const { n, c, tn, tp, mv, s, m: M } = m.s; return Object.assign(d, { n, c, tn, tp, mv, s, m: M });
};
Cod.lee = d => { try { return typeof d === 'string' ? JSON.parse(d) : Cod.dec(d); } catch { return null; } };
Net.send = now => {
  // En el menú basta con avisar que uno está; en la isla, 20 veces por segundo
  if (!Net.room || now - Net.sentAt < (G.in ? 48 : 240)) return; Net.sentAt = now; Net.tick = (Net.tick || 0) + 1; if (G.in && !Net.t0) { Net.t0 = now; Net.baja = Net.sub = 0; }
  // Un suceso se repite hasta que todos dicen que ya lo tienen, a lo más 1,6 s
  let visto = Infinity; for (const p of Net.P.values()) if (!p.gone && now - p.at < 3000) visto = Math.min(visto, p.miAck || 0);
  Net.ev = Net.ev.filter(e => now - e.at < 1600 && e.d[0] > visto).slice(-44);
  const pr = { k: Net.k, ak: Volver.ack, vu: Volver.on || Volver.ido ? 1 : 0, u: Net.uid, n: G.nick || CHARS[G.ch].name, c: G.ch, tn: G.tn ? 1 : 0, tp: G.tp, mv: LITE ? 1 : 0, in: G.in ? 1 : 0, hid: document.hidden ? 1 : 0, t: Math.round(now), a: [...Net.P.values()].filter(p => p.seq >= 0).slice(0, 9).map(p => [p.u, p.seq]), b: Game.pack(), e: Net.ev.map(e => e.d), s: Scn.pack(), m: G.host ? Game.matchState() : null };
  let B = Cod.enc(pr, now); while (B.length > 3800 && pr.e.length) { pr.e = pr.e.slice(0, Math.floor(pr.e.length * .7)); B = Cod.enc(pr, now); } Net.bytes = B.length; Net.sub = (Net.sub || 0) + B.length * Math.max(1, Net.P.size);
  Net.room.presence(B, now).catch(() => { });
};
