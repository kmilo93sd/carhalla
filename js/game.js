/* Reglas y simulación. Paso fijo de 1/60 s para lo propio; lo ajeno se interpola. */
const G = { bikes: new Map(), me: null, in: false, nick: '', ch: 0, tp: 0, mode: 3, host: false, T: 0, hostU: '', phase: 'none', r: 0, seed: 1, endAt: 0, fightAt: 0, ro: [], te: [], bo: [], w: {}, x: 0, fill: 12, zc: [[0, 0]], zone: null, proj: new Map(), mines: new Map(), oils: new Map(), smokes: new Map(), trails: new Map(), kills: 0, downs: 0, revs: 0, place: 0, dealt: 0, pid: 0, noHost: 0, simT: 0 };
const GRAV = 27, F = { gun: 1, turbo: 2, sp: 4, air: 8, stun: 16, inv: 32, chute: 64, drift: 128, down: 256, rev: 512, hyd: 1024, dash: 2048, wet: 4096, run: 8192 };
const newInp = () => ({ thr: 0, st: 0, jump: 0, turbo: 0, gun: 0, wp: 0, sp: 0, kick: 0, horn: 0, pow: 0, rev: 0, ay: 0, ap: 0, fat: .012 });
const isBot = id => /^b[0-9a-f]$/.test(id), WK = ['', 'm', 's', 'i', 'e'], newId = () => Net.uid.slice(0, 5) + (G.pid++).toString(36);

class Bike {
  constructor(id, ch, name, owner) { Object.assign(this, { id, ch, name, owner, C: CHARS[ch], local: owner === Net.uid, bot: isBot(id), buf: [], inp: newInp(), pInp: newInp(), sr: -1, wpn: null, tm: 0 }); this.reset(0, 0, 0, 0); if (!window.NOREN) { this.mdl = buildBike(ch); scene.add(this.mdl.root); } }
  reset(x, y, z, h) { Object.assign(this, { x, y, z, h, vx: 0, vy: 0, vz: 0, pitch: 0, lean: 0, flip: 0, gnd: false, hp: this.C.vida, sh: 0, down: false, turbo: 100, tOut: false, heat: 0, hot: false, meter: 0, wpn: null, pw: null, dashCd: 0, dashT: 0, dashH: 0, hyd: 0, run: 0, oil: 0, oilS: 1, rv: 0, rvId: '', rvP: 0, adr: false, wet: 0, ay: h, ap: 0, avy: 0, avp: 0, spT: 0, stun: 0, inv: 0, chute: false, frozen: false, airT: 0, gunCd: 0, kickCd: 0, wpCd: 0, kickT: 0, flash: 0, lastBy: '', lastByT: -9, lastK: 'x', trT: 0, trCd: 0, pair: {}, coy: 0, flags: 0, spd: 0, dead: false, gacc: null, loneT: 0, ai: { t: 0, stuck: 0, rev: 0, goal: null, seed: Math.random() * 100, mem: new Map() }, zT: 0, burnT: 0, sk: null, seenT: -9 }); this.buf.length = 0; }
  get up() { return this.hp > 0 && !this.down && !this.hide; } // de pie: puede pelear y revivir
  dispose() { if (this.mdl) { scene.remove(this.mdl.root); this.mdl.root.traverse(o => o.geometry && !o.geometry.shared && o.geometry.dispose()); } G.trails.delete(this.id); }
}
const Game = {};
const bike = id => G.bikes.get(id), nameOf = id => bike(id)?.name || G.names?.[id] || 'Alguien';
const hot = () => G.phase === 'fight', teams = () => G.mode > 1 && G.phase !== 'wait' && G.phase !== 'none';
const mate = (a, b) => a !== b && a.tm === b.tm && teams();
const foes = b => { const o = []; for (const q of G.bikes.values()) if (q !== b && q.hp > 0 && !q.hide && !mate(b, q)) o.push(q); return o; };
const mates = b => { const o = []; if (teams()) for (const q of G.bikes.values()) if (q !== b && q.tm === b.tm && q.hp > 0 && !q.hide) o.push(q); return o; };
const dCam = b => hyp(b.x - Cam.p.x, b.y - Cam.p.y, b.z - Cam.p.z);

/* ================= ver y esconderse ================= */
const smokeCuts = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; for (const s of G.smokes.values()) if (s.t < s.L - .8) { const t = clamp(((s.x - ax) * dx + (s.z - az) * dz) / L, 0, 1); if (hyp(ax + dx * t - s.x, az + dz * t - s.z) < s.r * .82) return true; } return false; };
Game.seesFrom = (x, y, z, o) => { const d = hyp(o.x - x, o.z - z); if (d > 170 || o.flags & F.run && d > 24 || smokeCuts(x, z, o.x, o.z)) return false; if (d > 9 && !(o.flags & (F.gun | F.turbo | F.dash)) && inReeds(o.x, o.z)) return false; return losClear(x, y, z, o.x, o.y + 1.2, o.z); };
Game.sees = (b, o) => Game.seesFrom(b.x, b.y + 1.6, b.z, o);

/* ================= anfitrión, rondas y sala ================= */
Game.hostOf = () => {
  let best = G.host ? { T: G.T, u: Net.uid } : null;
  for (const p of Net.P.values()) if (p.m && !p.gone) { const T = fin(p.m.T); if (!best || T > best.T || (T === best.T && p.u < best.u)) best = { T, u: p.u }; }
  return best ? best.u : '';
};
Game.election = now => {
  const h = Game.hostOf(); if (G.host && h !== Net.uid) Game.stepDown(); G.hostU = h;
  if (!G.in || Net.state === 'busca' || (Net.state === 'sala' && now - Net.okAt < 1600)) { G.noHost = now; return; }
  const hp = Net.P.get(h), bad = !h || (h !== Net.uid && hp && hp.hid && !document.hidden) || (h !== Net.uid && hp && now - hp.at > 6000);
  if (!bad) { G.noHost = now; return; }
  const cand = [Net.uid, ...[...Net.P.values()].filter(p => p.in && !p.gone && (!p.hid || document.hidden) && now - p.at < 6000 && p.u !== h).map(p => p.u)].sort();
  if (now - G.noHost > 900 && cand[0] === Net.uid && (!document.hidden || cand.length === 1)) { G.host = true; G.T = Math.max(G.T, hp ? fin(hp.m?.T) : 0) + 1; G.hostU = Net.uid; for (const b of G.bo) { const q = bike(b[0]); if (q) { q.local = true; q.owner = Net.uid; q.buf.length = 0; } } if (G.phase === 'none') Game.setPhase('wait'); }
};
Game.stepDown = () => { G.host = false; for (const q of G.bikes.values()) if (q.bot) { q.local = false; q.buf.length = 0; } };
Game.matchState = () => ({ T: G.T, p: G.phase, r: G.r, s: G.seed, e: Math.round(G.endAt), a: Math.round(G.fightAt), ro: G.ro, te: G.te, bo: G.bo, w: G.w, x: G.x, f: G.fill, md: G.mode });
Game.follow = (m, p) => {
  const r = Math.floor(fin(m.r)), ph = ['wait', 'count', 'fight', 'end'].includes(m.p) ? m.p : 'wait', ids = a => isArr(a) ? a.slice(0, 16).map(s => str(s, 6)) : [];
  G.T = Math.max(G.T, fin(m.T)); G.fill = clamp(Math.floor(fin(m.f, 12)), 0, 16); G.endAt = fin(m.e) + p.off; G.fightAt = fin(m.a) + p.off; G.x = Math.floor(fin(m.x));
  G.w = {}; if (m.w && typeof m.w === 'object') for (const k of Object.keys(m.w).slice(0, 20)) G.w[str(k, 6)] = Math.floor(fin(m.w[k])); const md = MODES[m.md] ? m.md : 1;
  if (r !== G.r || fin(m.s, 1) !== G.seed || G.phase === 'none') { G.mode = md; G.ro = ids(m.ro); G.te = (isArr(m.te) ? m.te : []).slice(0, 16).map(v => clamp(Math.floor(fin(v)), 0, 16)); G.bo = (isArr(m.bo) ? m.bo : []).slice(0, 16).filter(b => isArr(b) && isBot(b[0])).map(b => [b[0], clamp(Math.floor(fin(b[1])), 0, CHARS.length - 1), str(b[2], 14)]); G.seed = fin(m.s, 1); G.r = r; G.phase = ph; if (ph !== 'wait') Game.setup(ph !== 'count'); UI.phase(); }
  else { if (ph === 'wait' || ph === 'end') G.nextMode = md; if (ph === 'wait') G.mode = md; if (ph !== G.phase) { G.phase = ph; UI.phase(); } }
};
Game.setPhase = p => { G.phase = p; UI.phase(); };
/* Reparto de equipos: primero los que eligieron color, después el resto se junta con quien ya esté. */
Game.teamsFor = (list, size) => {
  const n = clamp(Math.max(2, Math.ceil(list.length / size), Math.round(G.fill / size)), 2, Math.min(8, Math.floor(16 / size))), T = Array.from({ length: n }, () => []), out = new Map(), L = [...list].sort((a, b) => a.u < b.u ? -1 : 1), go = (p, t) => { T[t].push(p.u); out.set(p.u, t + 1); };
  for (const p of L) if (p.tp > 0 && p.tp <= n && T[p.tp - 1].length < size) go(p, p.tp - 1);
  for (const p of L) if (!out.has(p.u)) { let t = T.findIndex(a => a.length && a.length < size); if (t < 0) t = T.findIndex(a => !a.length); if (t < 0) t = T.findIndex(a => a.length < size); if (t >= 0) go(p, t); } return { T, out };
};
Game.humans = now => [{ u: Net.uid, tp: G.tp, c: G.ch }, ...[...Net.P.values()].filter(p => p.in && !p.gone && now - p.at < 6000).map(p => ({ u: p.u, tp: p.tp, c: p.c }))].slice(0, 16);
/* El anfitrión arma la ronda: humanos presentes más bots hasta llenar. */
Game.newRound = now => {
  if (!G.host || G.phase === 'count' || G.phase === 'fight') return; if (G.nextMode) { G.mode = G.nextMode; G.nextMode = 0; }
  const hum = Game.humans(now), used = hum.map(h => h.c), nm = [...BOTN].sort(() => Math.random() - .5), cnt = CHARS.map((_, i) => used.filter(u => u === i).length);
  const ro = [], te = [], bo = [], bot = t => { const mine = ro.filter((_, i) => te[i] === t).map(id => isBot(id) ? bo[parseInt(id[1], 16)][1] : hum.find(h => h.u === id).c), rl = mine.map(c => CHARS[c].rol), w = CHARS.map((c, i) => cnt[i] + (mine.includes(i) ? 50 : 0) + (rl.includes(c.rol) ? 1.5 : 0) + Math.random()), k = w.indexOf(Math.min(...w)), id = 'b' + bo.length.toString(16); cnt[k]++; bo.push([id, k, nm[bo.length % nm.length]]); ro.push(id); te.push(t); };
  if (G.mode === 1) { hum.forEach((h, i) => { ro.push(h.u); te.push(i + 1); }); while (ro.length < Math.min(G.fill, 16)) bot(ro.length + 1); }
  else { const { T } = Game.teamsFor(hum, G.mode); T.forEach((a, t) => { for (const u of a) { ro.push(u); te.push(t + 1); } if (G.fill) for (let k = a.length; k < G.mode && ro.length < 16; k++) bot(t + 1); }); }
  G.r++; G.seed = 1 + Math.floor(Math.random() * 1e6); G.bo = bo; G.ro = ro; G.te = te; G.endAt = now + 5200; G.fightAt = G.endAt; G.x = 0; G.phase = 'count'; Game.setup(false); UI.phase();
};
Game.clearStuff = () => { for (const m of [G.proj, G.mines, G.oils]) { for (const p of m.values()) FX.put(p.mesh); m.clear(); } G.smokes.clear(); G.trails.clear(); };
/* Deja todo listo para la ronda en cada cliente. late: llegué con la pelea andando. */
Game.setup = late => {
  G.zc = zoneCenters(G.seed); G.zone = zoneAt(G.zc, 0); Game.clearStuff(); for (const k of PICKS) k.at = 0;
  for (const [id, b] of G.bikes) if (b.bot) { b.dispose(); G.bikes.delete(id); }
  for (const [id, ch, n] of G.bo) { const b = new Bike(id, ch, n, G.host ? Net.uid : G.hostU); b.local = G.host; G.bikes.set(id, b); }
  const R = rng(G.seed + 5), rot = R() * TAU, tl = [...new Set(G.te)]; for (let i = tl.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[tl[i], tl[j]] = [tl[j], tl[i]]; }
  G.names = {}; const cnt = {}; G.ro.forEach((id, i) => {
    const t = G.te[i] || 0, k = cnt[t] = (cnt[t] || 0) + 1, b = bike(id); if (!b) return; b.tm = t; G.names[id] = b.name; const a = rot + tl.indexOf(t) / tl.length * TAU, rr = 205, x = Math.cos(a) * rr + Math.cos(a + PI / 2) * (k - 1) * 8, z = Math.sin(a) * rr + Math.sin(a + PI / 2) * (k - 1) * 8;
    if (b.local || !late) b.reset(x, 92, z, Math.atan2(-x, -z)); b.chute = true; b.frozen = true; b.hide = false;
  });
  G.kills = G.dealt = G.place = G.downs = G.revs = 0; G.out = !G.ro.includes(Net.uid); if (G.me) { if (G.out) { G.me.hp = 0; G.me.hide = true; G.me.tm = 0; } G.deadAt = 0; Cam.yaw = G.me.h; Cam.pitch = -.35; } Cam.snap = true; Cam.tgt = '';
};
Game.go = () => { if (G.host) Game.newRound(performance.now()); else Net.push('g'); };
Game.setFill = n => { if (G.host) G.fill = n; else Net.push('fl', n); };
Game.setMode = n => { if (G.host) { if (G.phase === 'end') G.nextMode = n; else G.mode = n; } else Net.push('md', n); };
const standing = t => { let n = 0; for (const q of G.bikes.values()) if (q.tm === t && q.up) n++; return n; };
Game.teamsUp = now => { const s = new Set(); G.ro.forEach((id, i) => { const b = bike(id); if (!b) return; if (!b.local && b.sr !== G.r ? now - G.fightAt < 6000 : b.up) s.add(G.te[i]); }); return s; };
Game.hostTick = now => {
  if (!G.host) return;
  if (G.phase === 'count' && now >= G.endAt) { G.fightAt = now; Game.setPhase('fight'); G.lastSince = 0; }
  if (G.phase === 'fight') {
    const s = Game.teamsUp(now), nT = new Set(G.te).size, over = s.size <= (nT > 1 ? 1 : 0), botsOnly = !G.ro.some((id, i) => !isBot(id) && s.has(G.te[i]));
    if (!over && !botsOnly) G.lastSince = 0; else if (!G.lastSince) G.lastSince = now;
    if (G.lastSince && now - G.lastSince > (over ? 1300 : 8000)) { const v = t => G.ro.reduce((a, id, i) => a + (G.te[i] === t && bike(id)?.up ? bike(id).hp : 0), 0), win = [...s].sort((a, b) => v(b) - v(a))[0] || 0; G.x = win; G.ro.forEach((id, i) => { if (win && G.te[i] === win && !isBot(id)) G.w[id] = (G.w[id] || 0) + 1; }); G.endAt = now; Game.setPhase('end'); }
  }
};
Game.join = () => { G.in = true; if (G.me) { G.me.dispose(); G.bikes.delete(Net.uid); } G.me = new Bike(Net.uid, G.ch, G.nick || CHARS[G.ch].name, Net.uid); G.bikes.set(Net.uid, G.me); Game.freeSpawn(G.me); if (G.phase === 'count' || G.phase === 'fight') { G.me.hp = 0; G.me.hide = true; G.out = true; } UI.phase(); };
Game.leave = () => { G.in = false; if (G.host) Game.stepDown(); if (G.me) { G.me.dispose(); G.bikes.delete(Net.uid); G.me = null; } if (!Net.P.size) { G.phase = 'none'; Game.clearStuff(); for (const [id, b] of G.bikes) { b.dispose(); G.bikes.delete(id); } } UI.phase(); };
Game.freeSpawn = b => { const a = Math.random() * TAU, [x, y, z] = landNear(Math.cos(a) * 30, 40 + Math.sin(a) * 27); b.reset(x, y + .2, z, Math.atan2(-x, 40 - z)); b.inv = 1; b.hide = false; if (b === G.me) { Cam.yaw = b.h; Cam.snap = true; } };
Game.dropPeer = u => { const b = bike(u); if (!b) return; if (hot() && b.hp > 0 && G.ro.includes(u)) UI.kill(u, u, 'q'); b.dispose(); G.bikes.delete(u); };

/* ================= red: empaquetar, recibir, interpolar ================= */
const q20 = v => Math.round(v * 20), q100 = v => Math.round(v * 100), q10 = v => Math.round(v * 10);
Game.pack = () => { const o = []; for (const b of G.bikes.values()) if (b.local && (b.bot || G.in)) o.push([b.id, q20(b.x), q20(b.y), q20(b.z), q100(wrapA(b.h)), q100(wrapA(b.pitch + b.flip)), q100(b.lean), q10(b.vx), q10(b.vy), q10(b.vz), Math.ceil(Math.max(b.hp, 0)), Math.round(b.sh), b.flags, G.r, q100(wrapA(b.ay)), q100(b.ap), b.wpn ? WK.indexOf(b.wpn.k) : 0]); return o; };
const UNQ = [0, .05, .05, .05, .01, .01, .01, .1, .1, .1, 1, 1, 1, 1, .01, .01, 1];
Game.ingest = (p, s) => {
  const id = str(s[0], 6), bot = isBot(id); let b = bike(id); if (bot ? (G.host || G.hostU !== p.u) : id !== p.u) return; if (bot && !b) return;
  if (!bot && (!b || b.ch !== p.c || b.name !== (p.n || CHARS[p.c].name))) { const old = b; if (b) b.dispose(); b = new Bike(id, p.c, p.n || CHARS[p.c].name, p.u); if (old) { b.sr = old.sr; b.tm = old.tm; } else { const i = G.ro.indexOf(id); if (i >= 0) b.tm = G.te[i]; } G.bikes.set(id, b); }
  b.local = false; b.owner = p.u; const t = fin(p.last.t), l = b.buf[b.buf.length - 1]; if (l && t <= l[0]) return; const v = s.map((q, i) => i ? q * UNQ[i] : t); b.buf.push(v); if (b.buf.length > 24) b.buf.shift();
  const was = b.hp; b.sr = v[13]; b.flags = v[12]; if (b.sr === G.r) { b.hp = v[10]; b.sh = v[11]; b.down = !!(b.flags & F.down); } b.wk = WK[clamp(v[16] | 0, 0, 4)];
  if (was > 0 && b.hp <= 0 && b.sr === G.r && !b.dead && (hot() || G.phase === 'end')) Game.wreck(b); if (b.hp > 0) { b.dead = false; b.hide = false; } else if (!b.dead) b.hide = true;
};
Game.sample = (b, now) => {
  const p = Net.P.get(b.owner), B = b.buf; if (!p || !B.length) return; const T = now - p.off - clamp(70 + p.jit * 2.5, 90, 320);
  let i = B.length - 1; while (i > 0 && B[i][0] > T) i--; const a = B[i], c = B[i + 1]; let x, y, z;
  if (c && T >= a[0] && hyp(c[1] - a[1], c[3] - a[3]) < 26) { const k = (T - a[0]) / (c[0] - a[0]); x = lerp(a[1], c[1], k); y = lerp(a[2], c[2], k); z = lerp(a[3], c[3], k); b.h = a[4] + wrapA(c[4] - a[4]) * k; b.pitch = a[5] + wrapA(c[5] - a[5]) * k; b.lean = lerp(a[6], c[6], k); b.vx = lerp(a[7], c[7], k); b.vy = lerp(a[8], c[8], k); b.vz = lerp(a[9], c[9], k); b.ay = a[14] + wrapA(c[14] - a[14]) * k; b.ap = lerp(a[15], c[15], k); }
  else { const e = clamp((T - a[0]) / 1000, 0, .25); x = a[1] + a[7] * e; z = a[3] + a[9] * e; y = a[12] & F.wet ? a[2] : Math.max(a[2] + (a[12] & F.air ? a[8] * e : 0), groundAt(x, z, a[2])); b.h = a[4]; b.pitch = a[5]; b.lean = a[6]; b.vx = a[7]; b.vy = a[8]; b.vz = a[9]; b.ay = a[14]; b.ap = a[15]; }
  const f = b.flags; b.x = x; b.y = y; b.z = z; b.flip = 0; b.chute = !!(f & F.chute); b.gnd = !(f & F.air); b.inv = f & F.inv ? .2 : 0; b.stun = f & F.stun ? .2 : 0; b.spT = f & F.sp ? .2 : 0; b.spd = hyp(b.vx, b.vz); b.pvx = b.vx; b.pvz = b.vz;
};
Game.event = (p, t, d) => {
  const [a, b, c, e, f, g, h] = d, mine = id => { const q = bike(id); return q && !q.local && q.owner === p.u ? q : null; };
  if (t === 'h') { const q = bike(a); if (q && q.local) Game.applyHit(q, clamp(fin(b), 0, 80), str(c, 6), str(e, 1), [clamp(fin(f), -40, 40), clamp(fin(g), -5, 20), clamp(fin(h), -40, 40)], clamp(fin(d[7]), 0, 2)); }
  else if (t === 'k') { if (bike(a)?.owner === p.u || G.ro.includes(a)) Game.onKill(str(a, 6), str(b, 6), str(c, 1)); }
  else if (t === 'dn') { if (bike(a)?.owner === p.u) Game.onDown(str(a, 6), str(b, 6), str(c, 1)); }
  else if (t === 'rv') { const q = bike(a), w = bike(b); if (q && w && w.owner === p.u && w.tm === q.tm) { if (q.local) Game.revive(q, w.id); Game.onRevive(str(a, 6), str(b, 6)); } }
  else if (t === 'm' || t === 's') { const q = mine(b); if (q) Game.spawnProj(t, str(a, 9), q, fin(c), fin(e), fin(f), fin(g), str(h, 6), fin(d[7])); }
  else if (t === 'i') { const q = mine(b); if (q) Game.spawnMine(str(a, 9), q.id, fin(c), fin(e), fin(f)); }
  else if (t === 'O') { const q = mine(b); if (q) Game.spawnOil(str(a, 9), q.id, fin(c), fin(e), fin(f)); }
  else if (t === 'U') { const q = mine(b); if (q) Game.spawnSmoke(str(a, 9), fin(c), fin(e), fin(f)); }
  else if (t === 'x') Game.popMine(str(a, 9));
  else if (t === 'c') { const q = mine(b); if (q && isArr(c)) Game.castle(str(a, 9), q, c.slice(0, 16).map(v => fin(v))); }
  else if (t === 'e') { const q = mine(a); if (q) Game.blastFx(q); }
  else if (t === 'H') { const q = bike(a), w = bike(e); if (q && q.local && w && mate(w, q)) Game.gotAid(q, clamp(fin(b), 0, 40), clamp(fin(c), 0, 40), w.id); }
  else if (t === 'o') { const q = mine(a); if (q) Game.waveFx(q); }
  else if (t === 'D') { const q = mine(a); if (q) Game.dashFx(q, fin(b)); }
  else if (t === 'J') { const q = mine(a); if (q) Game.jumpFx(q); }
  else if (t === 'z') { const q = mine(a); if (q && isArr(b)) Game.zapFx(q, b.slice(0, 3).map(s => bike(str(s, 6))).filter(Boolean)); }
  else if (t === 'q') { const q = mine(a); if (q) { q.kickT = .35; Snd.kick(dCam(q)); } }
  else if (t === 'b') { const q = mine(a); if (q) Snd.horn(dCam(q), q.ch); }
  else if (t === 'P') { const q = mine(a); if (q && G.me && mate(q, G.me)) UI.ping(q, fin(b), fin(c), fin(e)); }
  else if (t === 't') { const k = PICKS[Math.floor(fin(a, -1))]; if (k) k.at = G.simT + 22; }
  else if (t === 'g') { if (G.host) Game.newRound(performance.now()); }
  else if (t === 'fl') { if (G.host) G.fill = clamp(Math.floor(fin(a)), 0, 16); }
  else if (t === 'md') { if (G.host && MODES[a]) Game.setMode(a); }
};

/* ================= daño, quedar herido y revivir ================= */
Game.hit = (q, dmg, by, kind, k = [0, 0, 0], stun = 0) => {
  const a = bike(by); if (a && mate(a, q)) return; if (a?.bot && kind !== 'r') dmg *= .5; if (a === G.me && a) { G.dealt += dmg; Snd.hit(); UI.pop(q, dmg); }
  if (a?.C.rol === 'dano') dmg *= 1.12; if (a?.bot) a.ai.hitT = G.simT; if (a && hot()) a.meter = Math.min(100, a.meter + dmg * .7);
  if (q.local) Game.applyHit(q, dmg, by, kind, k, stun); else Net.push('h', q.id, dmg, by, kind, ...k, stun);
};
Game.applyHit = (b, dmg, by, kind, k = [0, 0, 0], stun = 0) => {
  if (b.hp <= 0 || b.inv > 0) return; b.vx += k[0]; b.vz += k[2]; if (k[1]) { b.vy = Math.max(b.vy, k[1]); b.gnd = false; }
  if (stun) b.stun = Math.max(b.stun, stun); if (!hot()) return;
  if (b.spT > 0 && b.C.id === 'kilo') dmg *= .5; if (b.C.rol === 'tanque') dmg *= .85; if (b.down) dmg *= .45; const s = b.down ? 0 : Math.min(b.sh, dmg); b.sh -= s; dmg -= s; b.hp -= dmg; b.flash = .18; if (dmg + s > 3) b.rvP = .5;
  if (by && by !== b.id) { b.lastBy = by; b.lastByT = G.simT; b.lastK = kind; b.hitT = G.simT; }
  if (b === G.me) { UI.hurt(dmg + s, bike(by)); FX.shake = Math.max(FX.shake, clamp((dmg + s) / 26, .06, .8)); if (dmg + s > 4) Snd.hurt(); }
  if (!b.adr && !b.down && b.hp > 0 && b.hp < b.C.vida * .35) { b.adr = true; b.turbo = 100; b.tOut = false; b.dashCd = Math.min(b.dashCd, .6); if (b === G.me) UI.toast('Última reserva: turbo y cohete cargados'); }
  if (b.hp <= 0) { const cr = G.simT - b.lastByT < 6 && b.lastBy !== b.id ? b.lastBy : '', K = SOLO.includes(kind) && cr ? (b.lastK || kind) : kind; Game.fall(b, cr, cr ? K : SOLO.includes(kind) ? kind : 'x'); }
};
/* Sin vida: si queda un compañero de pie, cae herido; si no, revienta. */
Game.fall = (b, by, kind) => {
  if (!b.down && teams() && mates(b).some(q => q.up)) { b.down = true; b.hp = DOWN_HP; b.sh = 0; b.spT = b.hyd = b.dashT = b.rv = 0; b.inv = .7; b.loneT = 0; b.gacc = null; Net.push('dn', b.id, by || b.id, kind); Game.onDown(b.id, by || b.id, kind); return; }
  b.hp = 0; b.down = false; Net.push('k', b.id, by || b.id, kind); Game.wreck(b); Game.onKill(b.id, by || b.id, kind);
};
Game.wreck = b => { b.dead = true; b.hide = true; b.flags = 0; FX.boom(b.x, b.y + .5, b.z, 1.8, b.C.col); for (let i = 0; i < 12; i++) FX.part(b.x, b.y + 1, b.z, rnd(-9, 9), rnd(5, 15), rnd(-9, 9), rnd(.9, 1.8), .16, .12, i % 2 ? b.C.col : 0x2b2526, 1, 22, .2, 0, 0); };
Game.onDown = (v, k, kind) => { if (G.phase !== 'fight') return; UI.kill(v, k, kind, true); const a = bike(k), q = bike(v); if (a && a.local && k !== v) { a.meter = Math.min(100, a.meter + 22); if (a === G.me) { G.downs++; UI.toast('Tumbaste a ' + nameOf(v)); UI.hitX = .35; } } if (q) { FX.sparks(q.x, q.y + 1, q.z, 14); if (q === G.me) { Snd.down(); UI.phase(); } else if (G.me && mate(q, G.me)) { Snd.down(); UI.toast('Cayó ' + q.name + ': anda a revivirlo'); } } };
Game.revive = (b, by) => { if (!b.down || b.hp <= 0) return; b.down = false; b.hp = Math.round(b.C.vida * .45); b.inv = 1.6; b.stun = 0; b.turbo = 100; b.dashCd = Math.min(b.dashCd, 2); b.adr = false; b.vy = 5; b.gnd = false; };
Game.onRevive = (v, by) => { UI.kill(v, by, 'R'); const q = bike(v), a = bike(by); if (q) { FX.ring(q.x, q.y + .2, q.z, 6, .7, 0x7df0b0, .9); for (let i = 0; i < 26; i++) FX.part(q.x, q.y + .4, q.z, rnd(-3, 3), rnd(3, 8), rnd(-3, 3), rnd(.5, 1), .14, .05, 0x7df0b0, 1, 4, 1, 0, 1, 3); if (q === G.me) { Snd.revive(); UI.toast(nameOf(by) + ' te levantó'); UI.phase(); } } if (a === G.me && a) { G.revs++; Snd.revive(); UI.toast('Levantaste a ' + nameOf(v)); a.meter = Math.min(100, a.meter + 30); } };
Game.onKill = (v, k, kind) => {
  if (G.phase !== 'fight' && G.phase !== 'end') return; UI.kill(v, k, kind); const a = bike(k), q = bike(v);
  if (a && a.local && k !== v && a.up) { a.hp = Math.min(a.C.vida, a.hp + 18); a.meter = Math.min(100, a.meter + 30); a.turbo = 100; if (a === G.me) { G.kills++; UI.hitX = .5; UI.toast('Bajaste a ' + nameOf(v)); } }
  if (v === Net.uid) { G.deadAt = G.simT; G.killer = k !== v ? k : ''; Snd.lose(); UI.phase(); }
  if (G.me && q && q.tm === G.me.tm && !G.out && !G.place && !standing(q.tm)) G.place = 1 + [...new Set(G.te)].filter(t => t !== q.tm && standing(t)).length;
};
/* Mantener F cerca de un compañero caído */
Game.reviveStep = (b, dt) => {
  let t = null, m = REV_R; if (b.up && b.stun <= 0) for (const q of mates(b)) if (q.down && Math.abs(q.y - b.y) < 4) { const d = hyp(q.x - b.x, q.z - b.z); if (d < m) { m = d; t = q; } } b.rvT = t ? t.id : '';
  if (b.rvP > 0) b.rvP -= dt; if (!t || !b.inp.rev) { b.rv = Math.max(0, b.rv - dt * 2); if (!t) b.rv = 0; b.rvOn = false; return; } if (b.rvId !== t.id) { b.rvId = t.id; b.rv = 0; } b.rvOn = true; if (b.rvP <= 0) b.rv += dt * (b.C.rol === 'apoyo' ? 1.75 : 1);
  if (b.rv >= REV_T) { b.rv = 0; Net.push('rv', t.id, b.id); if (t.local) Game.revive(t, b.id); else t.down = false; Game.onRevive(t.id, b.id); }
};
Game.beingRevived = b => { for (const q of mates(b)) if (q.up && (q.local ? q.rvOn : q.flags & F.rev) && hyp(q.x - b.x, q.z - b.z) < REV_R + 1.5) return q; return null; };

/* ================= la moto ================= */
Game.stepBike = (b, dt) => {
  const I = b.inp, C = b.C, P = b.pInp, me = b === G.me, dn = b.down, h0 = b.h; b.pvx = b.vx; b.pvz = b.vz;
  for (const k of ['inv', 'stun', 'gunCd', 'kickCd', 'wpCd', 'trCd', 'flash', 'coy', 'oil', 'hyd', 'dashT', 'kickT', 'run']) if (b[k] > 0) b[k] -= dt; if (b.dashCd > 0) b.dashCd -= dt * (C.rol === 'explora' ? 1.4 : 1);
  if (b.frozen) { if (G.phase === 'fight') b.frozen = false; else { if (!b.bot) b.h += wrapA(I.ay - b.h) * (1 - Math.exp(-4 * dt)); b.ay = b.bot ? b.h : I.ay; b.flags = F.chute | F.air; Object.assign(P, I); return; } }
  const on = b.stun <= 0 && b.oil <= 0, sp = b.spT > 0, kiloOn = sp && C.id === 'kilo', zorOn = sp && C.id === 'zorzal', hyd = b.hyd > 0, dash = b.dashT > 0; if (sp) b.spT -= dt;
  let fx = Math.sin(b.h), fz = Math.cos(b.h), vf = b.vx * fx + b.vz * fz, vl = b.vx * fz - b.vz * fx;
  // Agua: mientras más hondo, más lento. Nunca mata.
  const wk = b.wet > 0 && !hyd ? smooth(.1, 1.8, b.wet) : 0, inW = b.wet > .08 && !hyd, cong = C.id === 'congrio', wf = !inW ? 1 : cong ? lerp(.98, .74, wk) : lerp(.74, .36, wk);
  const wantT = !dn && on && (I.turbo && b.turbo > 0 && !b.tOut || kiloOn || zorOn), road = b.gnd && !inW && roadD(b.x, b.z) < 0 ? 1.07 : 1;
  const vmax = dn ? 5.5 : (b.rvOn ? 12 : C.vel * (kiloOn || zorOn ? 1.5 : wantT ? (b.run > 0 ? 1.55 : 1.42) : b.run > 0 ? 1.28 : 1)) * wf * road * (b.firing ? .87 : 1), thr = on ? (kiloOn || zorOn ? 1 : I.thr) : 0, st = on ? I.st : 0; let drift = false;
  if (I.turbo && on && !dn && !kiloOn && !zorOn && !b.tOut) { b.turbo -= 30 * dt; if (b.turbo <= 0) { b.turbo = 0; b.tOut = true; } } else { b.turbo = Math.min(100, b.turbo + 9 * dt); if (b.tOut && (b.turbo > 22 || !I.turbo)) b.tOut = false; }
  if (dash) { const v = lerp(50, 80, clamp(b.dashT / .42, 0, 1)); b.vx = Math.sin(b.dashH) * v; b.vz = Math.cos(b.dashH) * v; b.h += wrapA(b.dashH - b.h) * (1 - Math.exp(-14 * dt)); b.lean = damp(b.lean, 0, 8, dt); vf = v; }
  else if (b.chute) {
    const v = 25 + 11 * thr; b.h += st * 2 * dt; if (!b.bot && !st) b.h += wrapA(I.ay - b.h) * (1 - Math.exp(-2.2 * dt)); b.vx = damp(b.vx, Math.sin(b.h) * v, 2.5, dt); b.vz = damp(b.vz, Math.cos(b.h) * v, 2.5, dt); b.vy = Math.max(b.vy - GRAV * dt, thr < 0 ? -20 : -13.5); b.lean = damp(b.lean, -st * .35, 5, dt); if (I.jump && !P.jump && b.y - groundAt(b.x, b.z, b.y) < 45) b.chute = false;
  } else if (b.gnd) {
    if (thr > 0) vf += (dn ? 12 : C.acc) * (wantT ? 1.9 : 1) * (inW ? lerp(.8, .5, cong ? 0 : wk) : 1) * thr * Math.max(0, 1 - vf / vmax) * (vf < 0 ? 2.4 : 1) * dt; else if (thr < 0) { if (vf > 1) vf -= 46 * dt; else vf = Math.max(vf - 16 * dt, dn ? -4 : -10); } else vf *= Math.exp(-.55 * dt);
    if (vf > vmax) vf = damp(vf, vmax, inW || dn ? 2.6 : 1.6, dt); drift = thr < 0 && vf > 12 && Math.abs(st) > .3;
    if (b.oil > 0) { b.h += b.oilS * 7 * dt; b.vx *= Math.exp(-.5 * dt); b.vz *= Math.exp(-.5 * dt); b.lean = damp(b.lean, b.oilS * .7, 8, dt); }
    else {
      const k = clamp(Math.abs(vf) / 8, 0, 1) * (1 - .36 * clamp(Math.abs(vf) / 45, 0, 1)) * Math.sign(vf || 1) * (inW ? .8 : 1); b.h += st * C.giro * k * (drift ? 1.55 : 1) * dt;
      const nl = vl * Math.exp(-(drift ? 1.7 : 6.5) * dt); if (vf > 0 && !drift && !inW) vf += (Math.abs(vl) - Math.abs(nl)) * .45; vl = nl; b.vx = vf * fx + vl * fz; b.vz = vf * fz - vl * fx;
      if (!drift) { const s = hyp(b.vx, b.vz), g = 1 - Math.exp(-5.5 * dt); if (vf > 0) { b.vx = lerp(b.vx, Math.sin(b.h) * s, g); b.vz = lerp(b.vz, Math.cos(b.h) * s, g); } }
      b.lean = damp(b.lean, clamp(-st * clamp(vf / 18, 0, 1) * (drift ? .85 : .58), -.9, .9), 9, dt);
    }
  } else {
    b.h += st * 1.9 * dt; const s = hyp(b.vx, b.vz), a = Math.atan2(b.vx, b.vz) + st * .75 * dt; if (s > 1) { b.vx = Math.sin(a) * s; b.vz = Math.cos(a) * s; } if (wantT && vf < vmax) { b.vx += fx * 13 * dt; b.vz += fz * 13 * dt; }
    // Mortal hacia atrás: freno en el aire; al soltar termina la vuelta más cercana
    if (on && !dn && I.thr < 0 && b.airT > .12) b.flip += 7.4 * dt; else { const q = Math.round(b.flip / TAU) * TAU; b.flip += clamp(q - b.flip, -6 * dt, 6 * dt); } b.lean = damp(b.lean, -st * .4, 5, dt);
  }
  if (I.jump && !P.jump && on && !dn && (b.gnd || b.coy > 0) && !b.chute) { b.vy = Math.max(b.vy, 0) + (inW ? lerp(9.5, 7.6, wk) : 10.8); b.y += .05; b.gnd = false; b.coy = 0; b.airT = 0; if (me) Snd.jump(); if (inW) FX.splash(b.x, b.z, .5); }
  // Mover y chocar con el mundo
  const oy = b.y, ox = b.x, oz = b.z; b.vy -= GRAV * (dash ? .35 : 1) * dt; for (const a of ['x', 'z']) { const q = Math.abs(b[a]) - (SEA - 18); if (q > 0) b['v' + a] -= Math.sign(b[a]) * q * 7 * dt; } b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.x = clamp(b.x, -SEA, SEA); b.z = clamp(b.z, -SEA, SEA);
  const n = pushOut(b, .85, oy);
  if (n) { const vn = b.vx * n.x + b.vz * n.z; if (vn < 0) { b.vx -= 1.3 * vn * n.x; b.vz -= 1.3 * vn * n.z; const im = -vn; if (im > 9) { FX.sparks(b.x - n.x * .8, b.y + .7, b.z - n.z * .8, 9); Snd.crash(dCam(b), im); if (me) FX.shake = Math.max(FX.shake, im / 50); if (im > (b.run > 0 ? 34 : 21) && !kiloOn) { b.dashT = 0; b.stun = Math.max(b.stun, clamp((im - 14) / 34, .2, .9)); Game.applyHit(b, Math.min((im - 19) * .5, 16), '', 'x'); } } const s = hyp(b.vx, b.vz); if (s > 3 && vf > 0) b.h += wrapA(Math.atan2(b.vx, b.vz) - b.h) * .22; } }
  const th = terrainH(b.x, b.z), dp = WATER - th; let g = groundAt(b.x, b.z, Math.max(oy, b.y)); const dry = g > th + .02; if (dp > 0 && !dry) g = Math.max(g, WATER - (hyd ? .05 : .62)); const moved = hyp(b.x - ox, b.z - oz), wasG = b.gnd;
  if (b.y <= g + (wasG && b.vy <= .5 && g > oy - .22 - moved * .32 ? .3 : 0)) {
    const rise = g - oy, land = b.vy; b.y = g; const cl = rise / dt; if (wasG) b.vy = rise > moved * 1.1 + .06 ? 0 : clamp(cl, -14, 22); else b.vy = 0;
    if (!wasG) {
      b.avp += clamp(land * .1, -2.4, 0); if (b.chute) { b.chute = false; b.inv = 0; } if (land < -6 && dp < 0) { for (let i = 0; i < 7; i++) FX.dust(b.x, b.y, b.z, 0xc79a72, 1.3); if (me) FX.shake = Math.max(FX.shake, -land / 90); }
      const off = Math.abs(wrapA(b.flip)), tn = Math.round(b.flip / TAU); if (off > 1.15 && b.flip) { b.vx *= .35; b.vz *= .35; Game.applyHit(b, 9, '', 'x'); if (me) UI.toast('Aterrizaje chueco'); } else if (tn >= 1) { b.turbo = Math.min(100, b.turbo + 40 * tn); b.meter = Math.min(100, b.meter + 14 * tn); if (me) UI.toast(tn > 1 ? 'Mortal x' + tn : 'Mortal: turbo recargado'); } else if (b.airT > 1.25) b.turbo = Math.min(100, b.turbo + 15); b.flip = 0;
    }
    b.gnd = true; b.airT = 0; b.coy = .1; const w = !dry && dp > .05 ? dp : 0;
    if (w > .15 && !(b.wet > .15)) { const v = clamp((b.spd + -land) / 30, .35, 1.6); FX.splash(b.x, b.z, v); Snd.water(dCam(b)); if (me) { FX.wet = Math.max(FX.wet, v * .8); FX.shake = Math.max(FX.shake, v * .2); } if (!hyd && !dash) { const k = cong ? .92 : lerp(.85, .58, smooth(.2, 1.6, w)); b.vx *= k; b.vz *= k; } } b.wet = w;
  } else { b.gnd = false; b.airT += dt; if (b.y > WATER + .3) b.wet = 0; }
  // Inclinación según la pendiente
  fx = Math.sin(b.h); fz = Math.cos(b.h); if (b.gnd && !b.wet) { const a = groundAt(b.x + fx, b.z + fz, b.y + .5), c = groundAt(b.x - fx, b.z - fz, b.y + .5); b.pitch = damp(b.pitch, Math.abs(a - c) < 2.6 ? Math.atan2(a - c, 2) : 0, 14, dt); } else b.pitch = damp(b.pitch, b.wet ? clamp(vf * .006, 0, .22) : clamp(b.vy * .025, -.45, .4), 3, dt);
  b.spd = hyp(b.vx, b.vz);
  // Zona
  if (hot() && G.zone && hyp(b.x - G.zone.x, b.z - G.zone.z) > G.zone.r) { b.zT += dt; if (b.zT > .5) { b.zT -= .5; const i = b.inv, s = b.sh, p = b.rvP; b.inv = b.sh = 0; Game.applyHit(b, G.zone.dmg * .5 * (dn ? 1.6 : 1), '', 'n'); b.sh = s; b.inv = i; b.rvP = p; } b.fog = true; } else b.fog = false;
  if (dn && b.hp > 0 && hot()) { if (!Game.beingRevived(b)) b.hp -= BLEED * dt; b.loneT = mates(b).some(q => q.up) ? 0 : b.loneT + dt; if (b.hp <= 0 || b.loneT > .5) { const by = b.lastBy && bike(b.lastBy) ? b.lastBy : ''; Game.fall(b, by, by ? b.lastK : 'b'); } }
  if (hot() && !dn) b.meter = Math.min(100, b.meter + 3.4 * dt);
  Game.aimStep(b, dt, wrapA(b.h - h0)); b.firing = false;
  if (b.hp > 0) { Game.contact(b, dt); if (!dn) { Game.reviveStep(b, dt); Game.arms(b, dt); Game.pickup(b); } else b.rvOn = false; }
  b.flags = (b.firing ? F.gun : 0) | (wantT ? F.turbo : 0) | (b.spT > 0 ? F.sp : 0) | (b.gnd ? 0 : F.air) | (b.stun > 0 || b.oil > 0 ? F.stun : 0) | (b.inv > 0 ? F.inv : 0) | (b.chute ? F.chute : 0) | (drift ? F.drift : 0) | (b.down ? F.down : 0) | (b.rvOn ? F.rev : 0) | (b.hyd > 0 ? F.hyd : 0) | (b.dashT > 0 ? F.dash : 0) | (b.wet > 0 ? F.wet : 0) | (b.run > 0 ? F.run : 0); if (b.hp <= 0) b.flags = 0; Object.assign(P, I);
};
/* El arma va montada en la moto: sigue la mira con un resorte, la arrastra el giro y la sacuden los golpes y el retroceso. */
Game.aimStep = (b, dt, dh) => {
  const I = b.inp, rough = b.gnd && !b.wet && roadD(b.x, b.z) > 0 ? b.spd * .0011 : 0, w = G.simT * 31 + b.ai.seed; b.ay += dh * .5; const ty = I.ay + Math.sin(w) * rough, tp = clamp(I.ap, -.7, .9) + Math.sin(w * 1.37) * rough * 1.3;
  b.avy += (wrapA(ty - b.ay) * 190 - b.avy * 16.5) * dt; b.ay = wrapA(b.ay + b.avy * dt); b.avp += ((tp - b.ap) * 190 - b.avp * 16.5) * dt; b.ap = clamp(b.ap + b.avp * dt, -.8, 1);
};
const aimDir = b => { const c = Math.cos(b.ap); return [Math.sin(b.ay) * c, Math.sin(b.ap), Math.cos(b.ay) * c]; };
const muzzle = b => { const r = -.55, c = Math.cos(b.h), s = Math.sin(b.h); return [b.x + c * r + Math.sin(b.ay) * 1, b.y + 1.25, b.z - s * r + Math.cos(b.ay) * 1]; };
/* Choques entre motos: cada una calcula lo suyo. Caerle encima a otra lo decide quien cae. */
Game.contact = b => {
  for (const o of G.bikes.values()) {
    if (o === b || o.hp <= 0 || o.hide) continue; let dx = o.x - b.x, dz = o.z - b.z; const d = hyp(dx, dz) || .01, dy = b.y - o.y; if (d > 2.3 || Math.abs(dy) > 2.2) continue; dx /= d; dz /= d; const t = b.pair[o.id] || 0, fr = mate(b, o);
    if (!fr && b.vy < -5 && dy > .5 && !b.chute) { if (G.simT - t > 1.5) { b.pair[o.id] = G.simT; const v = -b.vy; Game.hit(o, clamp(10 + v * 1.5, 14, 42), b.id, 'p', [dx * 6, 0, dz * 6], .35); FX.boom(o.x, o.y + .8, o.z, .7, 0xffd9a0); Snd.crash(dCam(b), 26); b.vy = 10.5; if (b === G.me) UI.toast('¡Pisotón!'); } continue; }
    if (!fr && o.vy < -5 && dy < -.5) continue; const R = 1.75; if (d > R || Math.abs(dy) > 1.5) continue; if (fr) { if (o.down) continue; const p = (R - d) * .5; b.x -= dx * p; b.z -= dz * p; continue; }
    const ov = (o.pvx ?? o.vx) * dx + (o.pvz ?? o.vz) * dz, bv = b.pvx * dx + b.pvz * dz, cl = bv - ov, ps = (R - d) * .5; b.x -= dx * ps; b.z -= dz * ps; if (cl <= 0) continue;
    const mb = b.C.masa * (b.spT > 0 && b.C.id === 'kilo' ? 3 : 1), mo = o.C.masa * (o.spT > 0 && o.C.id === 'kilo' ? 3 : 1), j = cl * 1.35 * mo / (mb + mo); b.vx -= dx * j; b.vz -= dz * j;
    if (cl > 7 && G.simT - t > .45) { b.pair[o.id] = G.simT; const th = Math.max(0, -ov), fo = Math.max(0, -(Math.sin(o.h) * dx + Math.cos(o.h) * dz)); const dm = o.down ? 0 : Math.min(55, th * .66 * (.35 + .65 * fo) * Math.pow(mo / mb, .7) + Math.max(0, bv) * .07); FX.sparks(b.x + dx, b.y + .8, b.z + dz, 14); Snd.crash(dCam(b), cl); if (dm > 1.5) Game.applyHit(b, dm, o.id, 'r'); else Game.applyHit(b, dm, '', 'x'); if (o === G.me && !o.dead) { G.dealt += dm; UI.pop(b, dm); } if (o.local && hot()) o.meter = Math.min(100, o.meter + dm * .7); }
  }
};
/* Bala: primer rival que toca el rayo antes que un muro. fat: cuánto perdona según la distancia. */
Game.trace = (b, p, d, max, fat) => { const wall = castWorld(p[0], p[1], p[2], d[0], d[1], d[2], max); let q = null, bt = wall + 1.2; for (const o of foes(b)) { const x = o.x - p[0], y = o.y + .95 - p[1], z = o.z - p[2], t = x * d[0] + y * d[1] + z * d[2]; if (t < 0 || t > bt) continue; const R = 1.05 + fat * t; if (x * x + y * y + z * z - t * t < R * R) { bt = t; q = o; } } return { q, t: q ? bt : wall, wall }; };
Game.gunFx = (b, r, p, d) => { const e = [p[0] + d[0] * r.t, p[1] + d[1] * r.t, p[2] + d[2] * r.t]; if (r.q) FX.sparks(e[0], e[1], e[2], 4, 0xffd27a, 6); else if (r.t < 84) { FX.sparks(e[0], e[1], e[2], 2, 0xffd27a, 4); FX.dust(e[0], e[1], e[2], 0xb99a80, .8); } if (!FX.far(...p, 200)) { const s = Math.min(r.t * .4, 3); FX.line(p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s, ...e, 0xffb45a, .055, .03, 6); FX.part(p[0] + d[0] * .5, p[1] + d[1] * .5, p[2] + d[2] * .5, b.vx, 0, b.vz, .05, .42, .3, 0xffc070, 1, 0, 0, 2, 1, 7); if (b === G.me) FX.light(p[0] + d[0] * 1.6, p[1] + .9, p[2] + d[2] * 1.6, 0xffb060, 26, .06); } Snd.gun(dCam(b)); };
/* A quién seguiría un misil: el más cercano a la mira y a la vista. */
Game.lock = (b, cone = .2) => { let q = null, m = cone; for (const o of foes(b)) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz); if (d > 120 || d < 4) continue; const a = hyp(wrapA(Math.atan2(dx, dz) - b.ay), Math.atan2(o.y - b.y, d) - b.ap) * (o.down ? 2 : 1) - 1 / d; if (a < m && Game.sees(b, o)) { m = a; q = o; } } return q; };
const inCone = (b, o, R, c, dy) => { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || .1; return d < R && Math.abs(wrapA(Math.atan2(dx, dz) - b.ay)) < c + .95 / Math.max(d, 1.5) && Math.abs(o.y - b.y - Math.tan(b.ap) * d) < dy && losClear(b.x, b.y + 1.2, b.z, o.x, o.y + 1, o.z) ? d : 0; };
Game.arms = (b, dt) => {
  const I = b.inp, P = b.pInp, on = b.stun <= 0 && b.oil <= 0 && !b.frozen && !b.rvOn;
  // Metralleta
  if (I.gun && on && !b.hot) { b.firing = true; b.run = Math.min(b.run, .3); if (b.gunCd <= 0) { b.gunCd = .1; b.heat += .05; if (b.heat >= 1) b.hot = true; const p = muzzle(b), d = aimDir(b), r = Game.trace(b, p, d, 90, I.fat); Game.gunFx(b, r, p, d); b.avp += rnd(.15, .4); b.avy += rnd(-.45, .45); if (b === G.me) Cam.kick = Math.min(.012, (Cam.kick || 0) + .0022); if (r.q) { const dm = 4 * lerp(1, .5, clamp((r.t - 22) / 60, 0, 1)); if (b === G.me) UI.hitX = Math.max(UI.hitX, .14); if (b.gacc && b.gacc.q !== r.q) Game.flush(b); b.gacc = b.gacc || { q: r.q, d: 0, t: G.simT }; b.gacc.d += dm; } } }
  else b.heat = Math.max(0, b.heat - (b.hot ? .5 : .42) * dt); if (b.hot && b.heat < .12) b.hot = false; if (b.gacc && G.simT - b.gacc.t > .2) Game.flush(b);
  // Patada
  if (I.kick && !P.kick && on && b.kickCd <= 0) { b.kickCd = .85; b.kickT = .35; Net.push('q', b.id); Snd.kick(dCam(b)); let t = null, m = 3.7; for (const o of foes(b)) { const d = hyp(o.x - b.x, o.z - b.z); if (d < m && Math.abs(o.y - b.y) < 1.9) { m = Math.max(d, .05); t = o; } } if (t) { const dx = (t.x - b.x) / m, dz = (t.z - b.z) / m; Game.hit(t, 14, b.id, 'k', [dx * 19, 4, dz * 19], .45); FX.sparks(t.x - dx, t.y + .9, t.z - dz, 12, 0xffffff); if (b === G.me) FX.shake = Math.max(FX.shake, .15); } }
  // Arma recogida
  if (I.wp && !P.wp && !b.wpn && b === G.me) { Snd.empty(); UI.toast('Sin arma: pasa por encima de una caja'); }
  if (I.wp && !P.wp && on && b.wpn && b.wpCd <= 0) {
    const k = b.wpn.k, id = newId(), d = aimDir(b), x = b.x + d[0] * 1.9, z = b.z + d[2] * 1.9, y = b.y + 1.15; b.wpCd = .35; if (--b.wpn.n <= 0) b.wpn = null;
    if (k === 'm') { const t = Game.lock(b, b.bot ? .5 : I.fat > .02 ? .34 : .2), tid = t ? t.id : ''; Net.push('m', id, b.id, x, y, z, b.ay, tid, d[1] * 52); Game.spawnProj('m', id, b, x, y, z, b.ay, tid, d[1] * 52); b.avp += 1.2; }
    if (k === 's') { Net.push('s', id, b.id, x, y - .4, z, b.ay, '', 0); Game.spawnProj('s', id, b, x, y - .4, z, b.ay, '', 0); }
    if (k === 'i') { const mx = b.x - Math.sin(b.h) * 2.2, mz = b.z - Math.cos(b.h) * 2.2, my = Math.max(groundAt(mx, mz, b.y + .3), WATER - .1); Net.push('i', id, b.id, mx, my, mz); Game.spawnMine(id, b.id, mx, my, mz); }
    if (k === 'e') { Net.push('e', b.id); Game.blastFx(b); b.avp += 3; for (const o of foes(b)) { const q = inCone(b, o, 18, .2, 3.4); if (q) Game.hit(o, lerp(38, 11, q / 18), b.id, 'e', [d[0] * 11, 2, d[2] * 11], q < 8 ? .3 : 0); } b.vx -= d[0] * 5; b.vz -= d[2] * 5; if (b === G.me) FX.shake = Math.max(FX.shake, .35); }
  }
  // Poder para escapar: primero el recogido, si no el turbo cohete
  if (I.pow && !P.pow && b.stun <= 0 && !b.frozen && !b.chute) { if (b.pw) { const k = b.pw.k; if (--b.pw.n <= 0) b.pw = null; Game.power(b, k); } else if (b.dashCd <= 0) { b.dashCd = DASH_CD; Game.power(b, 'd'); } else if (b === G.me) { Snd.empty(); UI.toast(`Turbo cohete listo en ${Math.ceil(b.dashCd)} s`); } }
  if (I.horn && !P.horn) { Net.push('b', b.id); Snd.horn(dCam(b), b.ch); }
  if (I.sp && !P.sp && on && (hot() || G.phase === 'wait')) { if (b.meter >= 100) { b.meter = 0; Game.special(b); } else if (b === G.me) { Snd.empty(); UI.toast(`${b.C.sp}: va en ${Math.floor(b.meter)}%`); } }
  if (b.spT > 0 && b.C.id === 'soplete' && (b.burnT -= dt) <= 0) { b.burnT = .2; for (const o of foes(b)) if (inCone(b, o, 16, .3, 3.4)) Game.hit(o, 6.2, b.id, 'f'); }
};
Game.flush = b => { const a = b.gacc; b.gacc = null; if (a && a.q.hp > 0) Game.hit(a.q, a.d, b.id, 'g'); };
/* Usar un poder da además unos segundos de escapada: más velocidad y nadie te puede fijar ni ver en el mapa. Disparar la corta */
Game.aid = (b, R, hp, sh) => { for (const q of mates(b)) if (q.up && hyp(q.x - b.x, q.z - b.z) < R) { if (q.local) Game.gotAid(q, hp, sh, b.id); else Net.push('H', q.id, hp, sh, b.id); } if (hp) Game.gotAid(b, hp, 0, b.id); };
Game.gotAid = (q, hp, sh, by) => { if (!q.up) return; q.hp = Math.min(q.C.vida, q.hp + hp); q.sh = Math.min(60, Math.max(q.sh, 0) + sh); FX.ring(q.x, q.y + .2, q.z, 4, .5, hp ? 0x7df0b0 : 0x6fc4ff, .9); if (q === G.me && by !== q.id) { Snd.pick(); UI.toast(`${nameOf(by)} te dio ${hp ? hp + ' de vida' : sh + ' de escudo'}`); } };
Game.power = (b, k) => {
  b.run = RUN_T;
  if (k === 'd') { b.dashH = b.bot ? b.ai.dashH ?? b.h : b.inp.dh ?? b.inp.ay; b.dashT = .42; b.vy = Math.max(b.vy, b.gnd ? 3.2 : 1.5); b.gnd = false; b.oil = 0; b.chute = false; b.spd = 80; Net.push('D', b.id, b.dashH); Game.dashFx(b, b.dashH); const X = b.x - Math.sin(b.dashH) * 5, Z = b.z - Math.cos(b.dashH) * 5; for (const o of foes(b)) { const dx = o.x - X, dz = o.z - Z, d = hyp(dx, dz) || 1; if (d < 11 && Math.abs(o.y - b.y) < 4) Game.hit(o, 9, b.id, 'd', [-Math.sin(b.dashH) * 24 + dx / d * 8, 5, -Math.cos(b.dashH) * 24 + dz / d * 8], .8); } }
  if (k === 'j') { b.vy = 26; b.y += .1; b.gnd = false; b.airT = 0; b.oil = 0; const v = Math.max(b.spd, 26); b.vx = Math.sin(b.h) * v; b.vz = Math.cos(b.h) * v; Net.push('J', b.id); Game.jumpFx(b); for (const o of foes(b)) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || 1; if (d < 9 && Math.abs(o.y - b.y) < 5) Game.hit(o, 14, b.id, 'd', [dx / d * 16, 7, dz / d * 16], .6); } }
  if (k === 'h') { b.hyd = HIDRO_T; if (b.wet) { b.vx *= 1.6; b.vz *= 1.6; } Snd.dash(dCam(b)); if (b === G.me) UI.toast('Hidromoto: corre sobre el agua'); }
  if (k === 'u') { const id = newId(), x = b.x - Math.sin(b.h) * 2, z = b.z - Math.cos(b.h) * 2, y = groundAt(x, z, b.y + 1); Net.push('U', id, b.id, x, y, z); Game.spawnSmoke(id, x, y, z); }
  if (k === 'a') { const id = newId(), x = b.x - Math.sin(b.h) * 4.4, z = b.z - Math.cos(b.h) * 4.4, y = Math.max(groundAt(x, z, b.y + 1), WATER); Net.push('O', id, b.id, x, y, z); Game.spawnOil(id, b.id, x, y, z); }
};
Game.dashFx = (b, h) => { const X = Math.sin(h), Z = Math.cos(h); Snd.dash(dCam(b)); if (FX.far(b.x, b.y, b.z, 190)) return; for (let i = 0; i < 26; i++) { const a = h + PI + rnd(-.5, .5), u = rnd(8, 30); FX.part(b.x - X * 1.6, b.y + .8, b.z - Z * 1.6, Math.sin(a) * u, rnd(0, 5), Math.cos(a) * u, rnd(.25, .5), .5, 1.8, i % 3 ? 0xff8a3c : 0x7fc8ff, .9, -1, 3, 2, .9, 5); } FX.smoke(b.x - X * 2, b.y + .7, b.z - Z * 2, 8, 0x8a7a72, 1.9); FX.ring(b.x - X * 2, b.y + .3, b.z - Z * 2, 11, .4, 0xffc58a, .8); FX.light(b.x, b.y + 1.5, b.z, 0xff9040, 380, .35); FX.shock.push({ x: b.x - X * 2, y: b.y + 1, z: b.z - Z * 2, t: 0, s: 1.1 }); if (b === G.me) FX.shake = Math.max(FX.shake, .5); if (b.wet > 0) FX.splash(b.x, b.z, 1.4); };
Game.jumpFx = b => { FX.boom(b.x, b.y, b.z, .95, 0xff5a9a); for (let i = 0; i < 12; i++) FX.part(b.x, b.y, b.z, rnd(-3, 3), rnd(6, 20), rnd(-3, 3), rnd(.4, .8), .6, 1.7, 0xff9a5a, .8, 0, 1.5, 2, .9, 4); };
Game.spawnSmoke = (id, x, y, z) => { if (G.smokes.has(id)) return; G.smokes.set(id, { x, y, z, t: 0, L: 9, r: 9.5 }); if (!FX.far(x, y, z, 260)) FX.cloud(x, y, z, 9, 9.5); Snd.puff(dCam({ x, y, z })); };
Game.spawnOil = (id, by, x, y, z) => { if (G.oils.has(id)) return; const m = FX.get('o', OILG); m.position.set(x, y + .05, z); G.oils.set(id, { id, by, tm: bike(by)?.tm, x, y, z, t: 0, mesh: m }); Snd.blop(dCam({ x, y, z })); for (let i = 0; i < 10; i++) FX.part(x, y + .3, z, rnd(-5, 5), rnd(2, 5), rnd(-5, 5), .5, .2, .1, 0x1c1420, 1, 18, .5, 0, 0); };
Game.special = b => {
  const c = b.C.id, id = newId(); if (b.C.dur) { b.spT = b.C.dur; b.burnT = 0; Snd.whoosh(dCam(b)); }
  if (c === 'polvora') { const T = foes(b).map(o => ({ o, d: hyp(o.x - b.x, o.z - b.z) })).filter(q => q.d < 62 && !smokeCuts(b.x, b.z, q.o.x, q.o.z)).sort((a, c) => a.d - c.d).slice(0, 4), out = []; for (let i = 0; i < 8; i++) { if (T.length) { const { o } = T[i % T.length], j = i < T.length ? 1 : 4, k = .85 + i * .05; out.push(o.x + o.vx * k + rnd(-j, j), o.z + o.vz * k + rnd(-j, j)); } else { const d = 12 + i * 4; out.push(b.x + Math.sin(b.ay) * d + rnd(-4, 4), b.z + Math.cos(b.ay) * d + rnd(-4, 4)); } } const q = out.map(v => Math.round(v * 10) / 10); Net.push('c', id, b.id, q); Game.castle(id, b, q); }
  if (c === 'congrio') { Game.aid(b, 32, 30, 0); Net.push('o', b.id); Game.waveFx(b); for (const o of foes(b)) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || 1, up = o.y - Math.max(groundAt(o.x, o.z, o.y), WATER - .62); if (d < 20 && up < 1.1 && Math.abs(o.y - b.y) < 6) Game.hit(o, lerp(38, 20, d / 20), b.id, 'o', [dx / d * 24, 9, dz / d * 24], .6); } }
  if (c === 'voltio') { Game.aid(b, 36, 0, 30); const L = []; let p = b; for (let i = 0; i < 3; i++) { const q = foes(b).filter(o => !L.includes(o) && hyp(o.x - p.x, o.y - p.y, o.z - p.z) < (i ? 20 : 36) && !smokeCuts(p.x, p.z, o.x, o.z)).sort((a, c) => hyp(a.x - p.x, a.z - p.z) - hyp(c.x - p.x, c.z - p.z))[0]; if (!q) break; L.push(q); p = q; } Net.push('z', b.id, L.map(o => o.id)); Game.zapFx(b, L); L.forEach((o, i) => Game.hit(o, 30 - i * 5, b.id, 'z', [0, 0, 0], 1.3)); }
};
Game.blastFx = b => { const d = aimDir(b), x = b.x + d[0] * 1.6, y = b.y + 1.25, z = b.z + d[2] * 1.6; Snd.shot(dCam(b)); if (FX.far(x, y, z, 170)) return; for (let i = 0; i < 12; i++) { const a = b.ay + rnd(-.24, .24), r = rnd(10, 18), v = b.ap + rnd(-.06, .06); FX.line(x, y, z, x + Math.sin(a) * r, y + Math.tan(v) * r, z + Math.cos(a) * r, 0xffc070, .11, .03, 6); } for (let i = 0; i < 9; i++) FX.part(x, y, z, d[0] * rnd(4, 20) + rnd(-3, 3), rnd(-1, 2), d[2] * rnd(4, 20) + rnd(-3, 3), rnd(.1, .22), .4, 1.3, 0xffb050, .9, 0, 3, 2, 1, 6); FX.smoke(x, y, z, 5, 0xcfc0b0, .9); FX.light(x, y, z, 0xffb060, 200, .12); };
Game.waveFx = b => { for (let i = 0; i < 4; i++) FX.ring(b.x, b.y + .15 + i * .05, b.z, 20 - i * 3, .55 + i * .16, i ? 0x9ad4d2 : 0xffffff, .95 - i * .15); for (let i = 0; i < 90 * FX.amt; i++) { const a = rnd(TAU), u = rnd(14, 34); FX.part(b.x, b.y + .4, b.z, Math.cos(a) * u, rnd(2, 9), Math.sin(a) * u, rnd(.5, 1), .5, 1.7, i % 2 ? 0xe8f6f4 : 0x63b3ae, .65, 13, 1.2, 1, 0); } FX.shock.push({ x: b.x, y: b.y + 1, z: b.z, t: 0, s: 1.5 }); Snd.water(dCam(b)); };
Game.zapFx = (b, L) => { let p = [b.x, b.y + 1.9, b.z]; if (!L.length) for (let i = 0; i < 4; i++) FX.bolt(p, [b.x + rnd(-9, 9), b.y, b.z + rnd(-9, 9)]); for (const o of L) { const q = [o.x, o.y + 1, o.z]; FX.bolt(p, q); FX.sparks(...q, 18, 0xbfefff, 9); p = q; } FX.light(b.x, b.y + 3, b.z, 0x9fe0ff, 420, .4); Snd.zap(dCam(b)); };
Game.castle = (id, b, t) => { Snd.whoosh(dCam(b)); for (let i = 0; i < 8; i++) { const x = fin(t[i * 2], b.x), z = fin(t[i * 2 + 1], b.z); G.proj.set(id + '_' + i, { id: id + '_' + i, k: 'c', by: b.id, auth: b.local, x: b.x, y: b.y + 1.4, z: b.z, tx: x, tz: z, ty: Math.max(groundAt(x, z, 60), WATER), t: -i * .09, sx: 0, col: [0xff5a3c, 0xffc62b, 0x4fb7ff, 0x58d68d, 0xf08cc0][i % 5] }); } };
Game.spawnProj = (k, id, b, x, y, z, h, tgt, vy = 0) => { if (G.proj.has(id)) return; const v = k === 'm' ? 56 : 58; G.proj.set(id, { id, k, by: b.id, auth: b.local, x, y, z, h, vy: k === 'm' ? clamp(vy, -30, 40) : 0, v, tgt, l: k === 'm' ? 3 : 3.2, bn: 6, mesh: FX.get(k, k === 'm' ? MISSILE : SAW) }); Snd.whoosh(dCam(b)); if (tgt === Net.uid && G.me) UI.warn = 1.2; };
Game.spawnMine = (id, by, x, y, z) => { if (G.mines.has(id)) return; const m = FX.get('i', MINE); m.position.set(x, y, z); G.mines.set(id, { id, by, tm: bike(by)?.tm, x, y, z, t: 0, mesh: m }); };
Game.popMine = id => { const m = G.mines.get(id); if (!m) return; G.mines.delete(id); FX.put(m.mesh); FX.boom(m.x, m.y, m.z, 1.1); };
Game.splash = (p, R, dm, kind) => { if (!p.auth) return; const a = bike(p.by); for (const o of G.bikes.values()) { if (o.hp <= 0 || o.id === p.by || o.hide || a && mate(a, o)) continue; const dx = o.x - p.x, dy = o.y + .7 - p.y, dz = o.z - p.z, d = hyp(dx, dy, dz); if (d < R) { const f = 1 - .6 * d / R, u = hyp(dx, dz) || 1; Game.hit(o, dm * f, p.by, kind, [dx / u * 8 * f, 4 * f, dz / u * 8 * f]); } } };
Game.stepProj = dt => {
  for (const [id, p] of G.proj) {
    let end = false;
    if (p.k === 'c') {
      p.t += dt; if (p.t < 0) { const b = bike(p.by); if (b) { p.x = b.x; p.y = b.y + 1.4; p.z = b.z; } continue; } if (!p.mesh) { p.mesh = FX.get('c', ROCKET); p.ox = p.x; p.oy = p.y; p.oz = p.z; Snd.whoosh(60); }
      const t = Math.min(p.t / 1.05, 1), ny = lerp(p.oy, p.ty, t) + Math.sin(t * PI) * 15, nx = lerp(p.ox, p.tx, t), nz = lerp(p.oz, p.tz, t); p.mesh.position.set(nx, ny, nz); p.mesh.lookAt(nx + (nx - p.x), ny + (ny - p.y), nz + (nz - p.z)); p.x = nx; p.y = ny; p.z = nz; FX.part(nx, ny, nz, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), .5, .3, .1, p.col, .95, 0, 1, 0, 1, 4); FX.part(nx, ny, nz, 0, .5, 0, .8, .3, 1, 0xb0a09a, .3, 0, 1, 1, 0); if (t >= 1) { FX.boom(p.x, p.y, p.z, 1.05, p.col); p.y += .5; Game.splash(p, 5, 12.5, 'c'); end = true; }
    } else {
      p.l -= dt; const g = Math.max(groundAt(p.x, p.z, p.y), WATER);
      if (p.k === 'm') { const t = bike(p.tgt); if (t && t.hp > 0 && !smokeCuts(p.x, p.z, t.x, t.z)) { const dh = wrapA(Math.atan2(t.x - p.x, t.z - p.z) - p.h), d = hyp(t.x - p.x, t.z - p.z); p.h += clamp(dh, -2.2 * dt, 2.2 * dt); p.vy = damp(p.vy, clamp((t.y + .8 - p.y) / Math.max(d / p.v, .08), -30, 30), 7, dt); } FX.part(p.x, p.y, p.z, rnd(-1, 1), rnd(0, 1), rnd(-1, 1), .8, .35, 1.3, 0xd8ccc0, .5, 0, 1, 1, 0); FX.part(p.x, p.y, p.z, 0, 0, 0, .1, .5, .2, 0xffa040, 1, 0, 1, 2, 1, 7); }
      p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt; p.y += p.vy * dt;
      if (p.k === 'm') { if (p.y < g + .55 && g - p.y < 1.4) { p.y = g + .55; p.vy = Math.max(p.vy, 0); } if (solidAt(p.x, p.y, p.z)) end = true; }
      else { const n = pushOut(p, .55, p.y - .4, .6); if (n) { let vx = Math.sin(p.h), vz = Math.cos(p.h); const vn = vx * n.x + vz * n.z; if (vn < 0) { vx -= 2 * vn * n.x; vz -= 2 * vn * n.z; p.h = Math.atan2(vx, vz); FX.sparks(p.x, p.y, p.z, 9); Snd.crash(dCam(p), 8); if (--p.bn < 0) end = true; } } p.vy -= 20 * dt; const q = Math.max(groundAt(p.x, p.z, p.y), WATER - .3); if (p.y < q + .5) { p.y = q + .5; p.vy = 0; } if (Math.random() < .5) FX.sparks(p.x, p.y - .3, p.z, 1, 0xffc27a, 4); }
      p.mesh.position.set(p.x, p.y, p.z); if (p.k === 'm') p.mesh.rotation.set(-p.vy * .02, p.h, 0, 'YXZ'); else p.mesh.rotation.y += 30 * dt; if (p.l <= 0) end = true;
      const a = bike(p.by); for (const o of G.bikes.values()) if (o.id !== p.by && o.hp > 0 && !o.hide && !(a && mate(a, o)) && hyp(o.x - p.x, o.y + .8 - p.y, o.z - p.z) < 1.85) { end = true; if (p.k === 's' && p.auth) Game.hit(o, 26, p.by, 's', [Math.sin(p.h) * 9, 3, Math.cos(p.h) * 9], .25); break; }
      if (end) { if (p.k === 'm') { FX.boom(p.x, p.y, p.z, 1.2); Game.splash(p, 5, 36, 'm'); } else FX.boom(p.x, p.y, p.z, .5, 0xffe3b0); }
    }
    if (end) { FX.put(p.mesh); G.proj.delete(id); }
  }
  for (const m of G.mines.values()) { m.t += dt; m.mesh.scale.setScalar(m.t < .3 ? m.t / .3 : 1 + .06 * Math.sin(m.t * 9)); if (m.t > 80) { G.mines.delete(m.id); FX.put(m.mesh); continue; } if (m.t < .6) continue; for (const b of G.bikes.values()) if (b.local && b.hp > 0 && !b.hide && b.inv <= 0 && (b.id !== m.by || m.t > 3) && !(teams() && b.tm === m.tm && b.id !== m.by) && hyp(b.x - m.x, b.z - m.z) < 2 && Math.abs(b.y - m.y) < 1.6) { Net.push('x', m.id); const a = bike(m.by); if (a?.local && a !== b) a.meter = Math.min(100, a.meter + 24); Game.popMine(m.id); Game.applyHit(b, (a?.bot ? .5 : 1) * 34, m.by === b.id ? '' : m.by, m.by === b.id ? 'x' : 'i', [rnd(-6, 6), 11, rnd(-6, 6)], .4); break; } }
  for (const m of G.oils.values()) { m.t += dt; m.mesh.scale.setScalar(3.7 * Math.min(1, m.t * 4) * clamp((17 - m.t) / 1.5, .01, 1)); m.mesh.scale.y = 1; if (m.t > 17) { G.oils.delete(m.id); FX.put(m.mesh); continue; } for (const b of G.bikes.values()) if (b.local && b.gnd && b.hp > 0 && !b.down && b.oil <= 0 && b.inv <= 0 && b.id !== m.by && !(teams() && b.tm === m.tm) && b.spd > 7 && hyp(b.x - m.x, b.z - m.z) < 3.8 && Math.abs(b.y - m.y) < 1 && G.simT - (b.oilAt ?? -9) > 2.5) { b.oilAt = G.simT; b.oil = 1.35; b.oilS = Math.random() < .5 ? -1 : 1; Snd.blop(dCam(b)); Game.applyHit(b, 4, m.by, 'r'); if (b === G.me) UI.toast('¡Aceite!'); } }
  for (const [id, s] of G.smokes) { s.t += dt; if (s.t > s.L) G.smokes.delete(id); }
  // Estelas de Zorzal: quema a quien la cruce, lo decide quien la cruza
  for (const b of G.bikes.values()) if (b.C.id === 'zorzal' && b.spT > 0 && b.hp > 0 && !b.hide) { b.trT -= dt; if (b.trT <= 0) { b.trT = .05; let t = G.trails.get(b.id); if (!t) G.trails.set(b.id, t = []); t.push({ x: b.x - Math.sin(b.h) * 1.2, y: b.y, z: b.z - Math.cos(b.h) * 1.2, l: 5.5, brk: !b.tOn }); b.tOn = true; } } else b.tOn = false;
  for (const [id, t] of G.trails) { for (const n of t) n.l -= dt; while (t.length && t[0].l <= 0) t.shift(); if (!t.length) { G.trails.delete(id); continue; } const a = bike(id); for (const b of G.bikes.values()) if (b.local && b.id !== id && b.hp > 0 && !b.hide && b.trCd <= 0 && !(a && mate(a, b))) for (const n of t) if (Math.abs(n.x - b.x) < 1.15 && Math.abs(n.z - b.z) < 1.15 && b.y - n.y < 1.3 && n.y - b.y < 1) { b.trCd = .5; Game.applyHit(b, a?.bot ? 9 : 15, id, 't'); FX.sparks(b.x, b.y + .6, b.z, 8, 0xff9a4a); if (a?.local) a.meter = Math.min(100, a.meter + 10); break; } }
};
Game.pickup = b => {
  for (let i = 0; i < PICKS.length; i++) { const k = PICKS[i]; if (k.at > G.simT || Math.abs(k.x - b.x) > 2.3 || Math.abs(k.z - b.z) > 2.3 || Math.abs(k.y - b.y) > 2.6) continue; const w = WEAPS[k.k], p = POWS[k.k];
    if (k.k === 'v') { if (b.hp >= b.C.vida) continue; b.hp = Math.min(b.C.vida, b.hp + 50); } else if (k.k === 'c') { if (b.sh >= 60) continue; b.sh = Math.min(60, b.sh + 45); } else if (k.k === 't') { b.turbo = 100; b.dashCd = 0; b.meter = Math.min(100, b.meter + 20); }
    else if (w) { if (b.wpn && b.wpn.k !== k.k && b.wpn.n >= w.n) continue; b.wpn = { k: k.k, n: Math.min(7, w.n + (b.wpn?.k === k.k ? b.wpn.n : 0)) }; } else if (p) { if (b.pw && b.pw.k !== k.k && b.pw.n >= p.n) continue; b.pw = { k: k.k, n: Math.min(3, p.n + (b.pw?.k === k.k ? b.pw.n : 0)) }; }
    k.at = G.simT + 22; Net.push('t', i); FX.sparks(k.x, k.y + 1, k.z, 12, ITEMS[k.k].col, 6); FX.ring(k.x, k.y + .2, k.z, 3, .4, ITEMS[k.k].col, .8); if (b === G.me) { Snd.pick(); UI.got(k.k); } }
};

/* ================= paso general ================= */
Game.step = dt => {
  G.simT += dt; const now = performance.now(); if (hot()) G.zone = zoneAt(G.zc, Math.max(0, now - G.fightAt + (G.zSkip || 0)) / 1000);
  for (const b of G.bikes.values()) if (b.local && b.hp > 0 && !b.hide) { if (b.bot) Bot.think(b, dt); Game.stepBike(b, dt); }
  Game.stepProj(dt); if (G.me && G.phase === 'wait') { G.me.hp = G.me.C.vida; G.me.down = false; if (G.me.meter < 100) G.me.meter = Math.min(100, G.me.meter + 20 * dt); if (G.me.hide) Game.freeSpawn(G.me); }
};
