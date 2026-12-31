/* Sala en línea sin cuentas ni servidor propio: los navegadores se conectan directo entre ellos (WebRTC, con PeerJS).
   El servicio público de PeerJS solo los presenta; después el juego viaja de equipo a equipo.
   La sala es un código en el link. Cada persona ocupa un puesto numerado y llama a todos los demás puestos. */
(() => {
  const MAX = 10, Q = new URLSearchParams(location.search), ABC = 'abcdefghjkmnpqrstuvwxyz23456789', clean = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
  let sala = clean(Q.get('sala')); if (sala.length < 3) { sala = Array.from(crypto.getRandomValues(new Uint8Array(5)), v => ABC[v % ABC.length]).join(''); Q.set('sala', sala); try { history.replaceState(null, '', '?' + Q); } catch { } }
  const url = () => location.origin + location.pathname + '?sala=' + sala, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), brk = local && Q.get('broker');
  const opt = brk ? { host: 'localhost', port: +brk, path: '/', secure: false, config: { iceServers: [] } } : { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], sdpSemantics: 'unified-plan' } };
  // Relevo: si dos redes no dejan una conexión directa, los mensajes pasan por un servidor chico que no guarda nada. ?solorele lo prueba solo.
  const RELE = local ? Q.get('relevo') || '' : window.PB_RELE || '', SOLO = Q.has('solorele');
  window.PB_ROOM = async () => {
    if (!window.Peer || !window.RTCPeerConnection) return null;
    const pid = k => `${GAME.id}-${sala}-${k}`, C = new Map(), seen = new Map(), bad = new Set(), na = new Map(); let me = null, slot = 0, onC = () => { }, onP = () => { }, on = false, wait = 1500, last = '';
    const list = () => { const now = performance.now(), a = [...C.values()].filter(c => c.pr && now - c.at < 6000).map(c => ({ presence: c.pr })); for (const m of R.values()) if (m.pr && now - m.at < 6000 && !dir(m, now)) a.push({ presence: m.pr }); return a; };
    const R = new Map(), ya = new Map(), rid = Array.from(crypto.getRandomValues(new Uint8Array(10)), v => ABC[v % ABC.length]).join(''), dir = (m, now) => { const c = C.get(pid(m.k)); return m.k >= 0 && c?.open && c.pr && now - c.at < 2500; }; let ws = null, wsT = 1500, relAt = 0, wsAt = 0, pT = 0;
    const falta = now => [...R.values()].some(m => !dir(m, now) && (now - m.t > 4500 || now - m.at < 3000)); // alguien a quien no llego directo, o que me está hablando por el relevo
    const rele = () => {
      if (!RELE || ws) return; let w; try { w = ws = new WebSocket(`${RELE}/s/${GAME.id}-${sala}?i=${rid}&k=${on ? slot : -1}`); } catch { return; }
      w.onopen = () => { wsT = 1500; wsAt = performance.now(); if (!on) { on = true; onC(true); } };
      w.binaryType = 'arraybuffer'; w.onmessage = e => { const d = e.data, now = wsAt = performance.now(); if (typeof d !== 'string') { if (d.byteLength < 12 || d.byteLength > 9100) return; Net.baja = (Net.baja || 0) + d.byteLength; let i = ''; for (const c of new Uint8Array(d, 0, 10)) i += String.fromCharCode(c); const m = R.get(i), p = Cod.lee(new Uint8Array(d, 10)); if (m && p) { m.pr = p; m.at = now; ya.set(i, now); if (!dir(m, now)) onP({ peers: list() }); } return; } if (d === 'p') { Net.ping = now - pT; return; } if (d.length > 9100) return; try {
        if (d[0] === 'r') { const l = JSON.parse(d.slice(1)).filter(m => m && m.i !== rid), ids = new Set(l.map(m => m.i)); for (const i of R.keys()) if (!ids.has(i)) R.delete(i); for (const m of l) { const o = R.get(m.i); if (o) o.k = m.k; else R.set(m.i, { k: m.k, t: now - (ya.get(m.i) > now - 90000 ? 9000 : 0), at: 0, pr: null }); /* con quien ya hablaba por aquí se sigue al tiro */ } }
        else if (d[0] === 'm') { const j = d.indexOf(' '), m = R.get(d.slice(1, j)), p = JSON.parse(d.slice(j + 1)); if (m && p && typeof p === 'object') { m.pr = p; m.at = now; if (!dir(m, now)) onP({ peers: list() }); } } } catch { } };
      w.onclose = w.onerror = () => { if (ws !== w) return; ws = null; R.clear(); setTimeout(rele, wsT = Math.min(wsT * 2, G.in ? 12000 : 120000)); };
    };
    const drop = c => { if (C.get(c.peer) === c) { C.delete(c.peer); onP({ peers: list() }); } };
    const wire = c => { if (SOLO) return c.close();
      c.on('open', () => { bad.delete(c.peer); const o = C.get(c.peer); C.set(c.peer, c); if (o && o !== c) { c.pr = o.pr; c.at = o.at; setTimeout(() => o.close(), 1500); } seen.set(c.peer, performance.now()); if (last) try { c.send(last); } catch { } });
      c.on('data', d => { const p = Cod.lee(d); Net.baja = (Net.baja || 0) + (d?.byteLength || d?.length || 0); if (!p || typeof p !== 'object') return; const o = C.get(c.peer) || c; o.pr = p; o.at = performance.now(); seen.set(c.peer, o.at); onP({ peers: list() }); });
      c.on('close', () => drop(c)); c.on('error', () => drop(c));
    };
    const call = k => { if (SOLO || k === slot || !me || me.disconnected || me.destroyed || C.get(pid(k))?.open) return; const c = me.connect(pid(k), { reliable: false, serialization: 'raw' }); if (c) { wire(c); const id = pid(k), t = performance.now(); setTimeout(() => { if (me && !c.open && !C.get(id)?.open && !((na.get(id) || 0) > t)) bad.add(id); }, 13000); } };
    const start = () => {
      const p = me = new Peer(pid(slot), { debug: 0, ...opt });
      p.on('open', () => { wait = 1500; if (!on) { on = true; onC(true); } rele(); for (let k = 0; k < MAX; k++) call(k); });
      p.on('connection', wire);
      p.on('disconnected', () => { if (me === p && !p.destroyed) setTimeout(() => { if (me === p && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { } }, wait = Math.min(wait * 1.6, 20000)); });
      p.on('error', e => { if (e.type === 'peer-unavailable') { const id = /\S+$/.exec(e.message || '')?.[0]; if (id) { na.set(id, performance.now()); bad.delete(id); } return; } if (me !== p) return; if (e.type === 'unavailable-id' && !on) { p.destroy(); slot = (slot + 1) % MAX; setTimeout(start, slot ? 30 : 3000); } else if (!on) { p.destroy(); setTimeout(start, wait = Math.min(wait * 1.6, 20000)); } });
    };
    start(); setTimeout(rele, 6000); // si el presentador no contesta, el relevo basta para jugar
    setInterval(() => { if (ws?.readyState === 1) { pT = performance.now(); ws.send('p'); } }, 25000);
    // Si se corta alguien que estaba hace poco, volver a llamarlo
    setInterval(() => { for (const id of bad) if (Math.random() < .3) call(+id.split('-').pop()); const now = performance.now(); for (let k = 0; k < MAX; k++) { const id = pid(k), c = C.get(id); if (seen.has(id) && now - seen.get(id) < 60000 && (!c?.open || now - (c.at || now) > 7000)) { if (c && !c.open) C.delete(id); call(k); } } }, 5000);
    /* Cambió la red (de wifi a datos) o el celular volvió de una llamada: lo que estaba abierto suele quedar muerto sin avisar. Se prueba y se rehace al tiro */
    const despierta = () => {
      const t = performance.now(); wsT = 1500; wait = 1500; if (ws?.readyState === 1) { try { ws.send('p'); } catch { } const w = ws; setTimeout(() => { if (ws === w && wsAt < t) { ws = null; R.clear(); try { w.close(); } catch { } rele(); } }, 1800); } else if (!ws || ws.readyState > 1) { ws = null; rele(); }
      if (me && !me.destroyed && me.disconnected) try { me.reconnect(); } catch { }
      setTimeout(() => { const now = performance.now(); for (const [id, c] of C) if (now - (c.at || 0) > 2200) { try { c.close(); } catch { } C.delete(id); } for (let k = 0; k < MAX; k++) if (seen.has(pid(k)) && now - seen.get(pid(k)) < 180000) call(k); }, 2300);
    };
    addEventListener('online', despierta); navigator.connection?.addEventListener?.('change', despierta); document.addEventListener('visibilitychange', () => { if (!document.hidden) despierta(); });
    addEventListener('pagehide', () => me?.destroy());
    return {
      onConnection: f => { onC = f; if (on) f(true); }, onPeers: f => { onP = f; }, peers: list, bad: () => { const now = performance.now(); return ws?.readyState === 1 ? [...R.values()].some(m => now - m.t > 15000 && !dir(m, now) && now - m.at > 6000 && now - m.t < 9e7 && m.k >= 0) : bad.size; }, // hay alguien, pero la red no deja llegar a él
      // El estado nuevo reemplaza al viejo: si la conexión viene atrasada, se salta un envío en vez de hacer cola
      presence: async B => { last = B; for (const c of C.values()) if (c.open && !(c.dataChannel?.bufferedAmount > 12000)) try { c.send(B); Net.sub += B.length; } catch { } const now = performance.now(); if (ws?.readyState === 1 && now - relAt > 78 && ws.bufferedAmount < 6000 && falta(now)) { relAt = now; ws.send(B); Net.sub += B.length; Net.rel = (Net.rel || 0) + 1; } },
      // Cuánto demora la ida y vuelta, para los datos del equipo
      mide: () => { let hay = 0; for (const c of C.values()) if (c.open && c.peerConnection) { hay = 1; c.peerConnection.getStats().then(S => S.forEach(q => { if (q.type === 'candidate-pair' && q.nominated && q.currentRoundTripTime) Net.ping = q.currentRoundTripTime * 1000; })).catch(() => { }); } if (!hay && ws?.readyState === 1 && performance.now() - pT > 4000) { pT = performance.now(); ws.send('p'); } },
      despierta, via: () => { const now = performance.now(); let d = 0, r = 0; for (const m of R.values()) if (now - m.at < 4000 || dir(m, now)) dir(m, now) ? d++ : r++; if (!R.size) d = [...C.values()].filter(c => c.open).length; return { d, r, ws: ws?.readyState === 1 }; },
    };
  };
  addEventListener('DOMContentLoaded', () => {
    for (const b of document.querySelectorAll('.copiar')) b.onclick = async () => { let ok = true; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: GAME.n, url: url() }); else await navigator.clipboard.writeText(url()); } catch (e) { ok = e.name === 'AbortError'; } b.textContent = ok ? 'Link copiado' : url(); setTimeout(() => { b.textContent = 'Copiar link de la sala'; }, ok ? 1800 : 9000); };
    for (const e of document.querySelectorAll('.sala')) e.textContent = 'Sala ' + sala.toUpperCase();
  });
})();
