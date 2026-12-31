/* Rondas completas entre rivales, sin dibujar y a toda velocidad, para medir balance. Se corre dentro de una página con ?sin3d: await simular(rondas, msTope) */
async (N, tope) => {
  const real = performance.now.bind(performance), t0 = real(); window.requestAnimationFrame = () => 0; let V = real(); performance.now = () => V;
  const S = window.SIMS ||= { n: 0, dur: [], tipo: {}, arma: 0, poder: 0, vivos: 0, sin: 0, bots: 0, primera: [], toma: {}, clon: 0, mata: 0, danoK: {}, fin: 0, ms: 0 }, st = Game.stepBike, mk = Game.mkClone, ok = Game.onKill, got = Net.push;
  window.AUTO = 1; Game.stepBike = (b, dt) => { if (b === G.me) { b.ai ||= {}; Bot.think(b, dt); } st(b, dt); }; Game.mkClone = (b, h) => { S.clon++; return mk(b, h); };
  Net.push = (t, ...d) => { if (t === 't' && PICKS[d[0]]) { const k = PICKS[d[0]].k; S.toma[k] = (S.toma[k] || 0) + 1; } }; Game.onKill = (v, k, q) => { S.danoK[q] = (S.danoK[q] || 0) + 1; return ok(v, k, q); };
  if (!G.in) { Game.join(); for (let i = 0; i < 40; i++) { V += 100; Game.election(V); Game.hostTick(V); } }
  while (N-- > 0 && real() - t0 < tope) {
    Game.newRound(V); G.endAt = G.fightAt = V + 60; const prim = new Map(); let k = 0, a0 = V;
    for (; k < 60 * 420 && G.phase !== 'end'; k++) { V += 1000 / 60; Game.step(1 / 60); if (k % 12 === 0) { Game.election(V); Game.hostTick(V); if (G.phase === 'fight') for (const b of G.bikes.values()) if (b.hp > 0 && !b.hide && !b.cl && !b.down && !b.chute) { S.vivos++; if (b.wpn) S.arma++; if (b.pw) S.poder++; if (b.bush >= 0) S.mata++; if (b.wpn && !prim.has(b.id)) prim.set(b.id, (V - a0) / 1000); } } if (k % 3000 === 0) await 0; }
    S.n++; S.dur.push(Math.round((V - a0) / 1000)); S.bots += G.ro.length; S.sin += G.ro.length - prim.size; S.primera.push(...prim.values()); G.ro.forEach((id, i) => { const t = bike(id)?.C.tipo; if (!t) return; const q = S.tipo[t] ||= [0, 0]; q[1]++; if (G.te[i] === G.x) q[0]++; }); G.phase = 'wait';
  }
  performance.now = real; Game.stepBike = st; Game.mkClone = mk; Net.push = got; Game.onKill = ok; S.ms += real() - t0; const m = a => a.sort((x, y) => x - y)[a.length >> 1];
  return JSON.stringify({ n: S.n, dur: S.dur, arma: +(S.arma / S.vivos).toFixed(2), poder: +(S.poder / S.vivos).toFixed(2), mata: +(S.mata / S.vivos).toFixed(2), sinArma: `${S.sin}/${S.bots}`, primera: m(S.primera)?.toFixed(0), tipo: S.tipo, toma: S.toma, clon: S.clon, muertes: S.danoK, ms: Math.round(S.ms) });
}
