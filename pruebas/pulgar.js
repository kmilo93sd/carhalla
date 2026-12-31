/* Un pulgar simulado maneja la mira con toques de verdad, para comparar versiones con la misma vara. Ve el error tarde (demora), se mueve a una velocidad de dedo, tirita y se queda sin pantalla.
   Se corre dentro del juego con ?tactil&sin3d en un marco de 780 x 360: await pulgar({ modo: 'fuego' | 'solo' | 'mouse', seg, demora }) */
async ({ modo = 'fuego', seg = 40, demora = .2, hz = 120, semilla = 5, lejos = 26, giro = .8, cambia = 4 } = {}) => {
  let sd = semilla; const az = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ruido = () => (az() + az() + az() - 1.5) / 1.5;
  const real = performance.now.bind(performance); let V = real(); window.requestAnimationFrame = () => 0; performance.now = () => V; window.NOAUTO = 1; const mr = Math.random; Math.random = az;
Game.election = Game.hostTick = Volver.paso = () => { }; Net.send = () => { }; if (!G.in) { G.host = true; G.hostU = Net.uid; Game.join(); } if (G.phase !== 'fight') { G.host = true; G.hostU = Net.uid; if (G.phase !== 'wait') G.phase = 'wait'; Game.newRound(V); G.fightAt = V; Game.setPhase('fight'); for (let i = 0; i < 20; i++) Game.step(1 / 60); }
  const m = G.me; G.zone.r = 9999; let R = [...G.bikes.values()].filter(b => b !== m && !mate(m, b) && !b.cl).slice(0, 3); const otros = [...G.bikes.values()].filter(b => b !== m && !R.includes(b));
  // Un llano sin nada: ahí maneja en ese, y los rivales se mueven alrededor
  let L = null; for (let i = 0; i < 4000 && !L; i++) { const x = (az() - .5) * 1000, z = (az() - .5) * 1000; let ok = 1; for (let a = 0; a < 16 && ok; a++) for (const r of [0, 30, 60, 95]) { const X = x + Math.sin(a / 16 * TAU) * r, Z = z + Math.cos(a / 16 * TAU) * r, h = terrainH(X, Z); if (h < WATER + .6 || Math.abs(h - terrainH(x, z)) > 3.5 || groundAt(X, Z, h + 9) > h + .4) { ok = 0; break; } } if (ok && !castWorldLibre(x, z)) L = [x, z]; }
  function castWorldLibre(x, z) { for (let a = 0; a < 24; a++) if (castWorld(x, terrainH(x, z) + 1.6, z, Math.sin(a / 24 * TAU), 0, Math.cos(a / 24 * TAU), 80) < 78) return true; return false; }
  if (!L) { performance.now = real; Math.random = mr; return 'sin llano'; }
  m.x = L[0]; m.z = L[1]; m.y = terrainH(m.x, m.z) + .3; m.h = 0; m.chute = false; m.frozen = false; Cam.yaw = 0; Cam.pitch = -.1; Cam.snap = true; m.vx = m.vz = 0; m.wpn = null; m.pw = null;
  const st0 = Game.stepBike, tr0 = Game.trace, ah = Game.applyHit; let T = 0, obj = 0, tO = 0; const E = { tiros: 0, da: 0, dano: 0, otro: 0, en: 0, n: 0, primer: [], ang: 0, vista: 0, dedos: 0, px: 0, contra: 0 }; let visto = false;
  const pos = i => { const s = T * .55 + i * 2.1, a = R[i].b0 + Math.sin(s) * .55 + Math.sin(s * 2.3 + i) * .14, d = lejos + Math.sin(T * .4 + i * 3) * 9; return [m.x + Math.sin(a) * d, m.z + Math.cos(a) * d]; };
  const nuevo = () => { obj = (obj + 1) % R.length; const a = Cam.yaw + (az() < .5 ? -1 : 1) * (.45 + az() * 1.1); R.forEach((r, i) => { r.b0 = i === obj ? a : a + 2.4 + i * .7; }); tO = T; visto = false; }; nuevo();
  Game.stepBike = (b, dt) => { const i = R.indexOf(b); if (i < 0) { if (b !== m) { b.x = 640; b.z = 640; b.hide = true; b.hp = 0; return; } m.hp = m.C.vida; const c = L[0] - m.x, e = L[1] - m.z; if (hyp(c, e) > 34) { /* vuelve al medio */ const w = wrapA(Math.atan2(c, e) - m.h); Tch.x = clamp(-w * 1.4, -1, 1); } else Tch.x = Math.sin(T * 1.3) * giro; Tch.y = -.8; if (modo === 'mouse') { m.inp.thr = .9; m.inp.st = clamp(-Tch.x, -1, 1); Tch.x = Tch.y = 0; } st0(b, dt); return; }
    const [x, z] = pos(i); b.vx = (x - b.x) / dt; b.vz = (z - b.z) / dt; if (hyp(b.vx, b.vz) > 60) b.vx = b.vz = 0; b.x = x; b.z = z; b.y = terrainH(x, z) + .1; b.h = Math.atan2(b.vx, b.vz); b.spd = hyp(b.vx, b.vz); b.hp = b.C.vida; b.down = b.dead = b.hide = false; b.bush = -1; b.flags = 0; b.inv = 0; };
  Game.applyHit = (b, ...a) => { if (b === m || R.includes(b)) return; ah(b, ...a); }; const sh0 = Game.shotAt; Game.shotAt = () => { };
  Game.trace = (b, p, d, max, fat) => { const r = tr0(b, p, d, max, fat); if (b === m && r.q !== undefined && max === 90) { E.tiros++; if (r.q === R[obj]) { E.da++; E.dano += m.C.T.bala1 * lerp(1, .6, clamp((r.t - 30) / 60, 0, 1)); if (!visto) { visto = true; E.primer.push(T - tO); } } else if (r.q) E.otro++; } return r; };
  // El pulgar
  const tz = $('tz'), bf = $('bfire'), rf = bf.getBoundingClientRect(), W = innerWidth, H = innerHeight, id = 77, ev = (el, t, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })), casa = modo === 'fuego' ? [rf.left + rf.width / 2, rf.top + rf.height / 2] : [W * .74, H * .5], el = modo === 'fuego' ? bf : tz;
  let fx = casa[0], fy = casa[1], ab = false, lev = 0, vx = 0, vy = 0; const cola = [], NOM = .0058, max = modo === 'mouse' ? 4200 : 1500;
  const err = () => { const o = R[obj], a = Math.atan2(o.x - cam.position.x, o.z - cam.position.z), d = hyp(o.x - cam.position.x, o.z - cam.position.z), F = Math.atan(Math.tan(cam.fov * PI / 360) * .1); return [wrapA(a - Cam.yaw), Math.atan2(o.y + 1 - cam.position.y, d) - (Cam.pitch + F)]; };
  const dt = 1 / 60, sub = Math.max(1, Math.round(hz / 60)); last = V; acc = 0; if (modo === 'mouse') { Cam.lock = true; press('m0', 'gun'); }
  for (let k = 0; k < seg * 60; k++) {
    T += dt; if (T - tO > cambia) nuevo();
    for (let s = 0; s < sub; s++) {
      const h = dt / sub, e = err(); cola.push([T + s * h, e]); while (cola.length > 1 && cola[1][0] <= T + s * h - demora) cola.shift(); const q = cola[0][1], kk = NOM * (OSE[Opt.se] || 1), quieto = Math.abs(q[0]) < (modo === 'solo' ? pulgar.zona ?? .1 : .03) ? .25 : 1;
      let wx = clamp(-q[0] / kk * 5.2 * quieto, -max, max), wy = clamp(-q[1] / kk * 3 * quieto, -max * .5, max * .5); const f = 1 - Math.exp(-h / .05); vx += (wx - vx) * f; vy += (wy - vy) * f; const dx = vx * h + ruido() * .5, dy = vy * h + ruido() * .5 + Math.abs(dx) * .12; // el pulgar gira en arco: al barrer de lado también sube o baja un poco
      if (modo === 'mouse') { const M = new MouseEvent('mousemove', { movementX: dx * kk / .0021, movementY: (dy - Math.abs(dx) * .12) * kk / .0021, bubbles: true }); dispatchEvent(M); continue; }
      if (lev > 0) { lev -= h; if (lev <= 0) { fx = casa[0]; fy = casa[1]; ab = false; } continue; }
      if (!ab) { ab = true; E.dedos++; ev(el, 'pointerdown', fx, fy); continue; } fx += dx; fy = clamp(fy + dy, 14, H - 8); E.px += hyp(dx, dy); if (fx > W - 6 || fx < W * .47) { ev(el, 'pointerup', fx, fy); lev = modo === 'fuego' ? .2 : .13; continue; } ev(el, 'pointermove', fx, fy);
    }
    V += 1000 * dt; const y0 = Cam.yaw; advance(V, false); suave(); pinta(dt, V); firme(); const e = err(); E.n++; E.ang += Math.abs(e[0]); if (Math.abs(e[0]) < .09) E.en++; if (Math.abs(e[0]) < .7) E.vista++; if (k % 600 === 0) await 0;
  }
  if (ab) ev(el, 'pointerup', fx, fy); if (modo === 'mouse') { lift('m0'); Cam.lock = false; } Game.stepBike = st0; Game.trace = tr0; Game.applyHit = ah; Game.shotAt = sh0; performance.now = real; Math.random = mr; Tch.x = Tch.y = 0;
  const md = a => a.length ? +[...a].sort((x, y) => x - y)[a.length >> 1].toFixed(2) : null; return { modo, tiros: E.tiros, acierto: Math.round(E.da / Math.max(1, E.tiros) * 100), danoSeg: +(E.dano / seg).toFixed(1), otro: E.otro, primer: md(E.primer), logrados: `${E.primer.length}/${Math.ceil(seg / cambia)}`, centrado: Math.round(E.en / E.n * 100), aLaVista: Math.round(E.vista / E.n * 100), error: +(E.ang / E.n * 57.3).toFixed(1), toques: E.dedos, cmDedo: Math.round(E.px / 63), err: (window.ERR || []).slice(0, 2) + '' };
}
