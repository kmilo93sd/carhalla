/* Sala en línea sin cuentas ni servidor propio: los navegadores se conectan directo entre ellos (WebRTC, con PeerJS).
   El servicio público de PeerJS solo los presenta; después el juego viaja de equipo a equipo.
   La sala es un código en el link. Cada persona ocupa un puesto numerado y llama a todos los demás puestos. */
(() => {
  const MAX = 10, Q = new URLSearchParams(location.search), ABC = 'abcdefghjkmnpqrstuvwxyz23456789', clean = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
  let sala = clean(Q.get('sala')); if (sala.length < 3) { sala = Array.from(crypto.getRandomValues(new Uint8Array(5)), v => ABC[v % ABC.length]).join(''); Q.set('sala', sala); try { history.replaceState(null, '', '?' + Q); } catch { } }
  const url = () => location.origin + location.pathname + '?sala=' + sala, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), brk = local && Q.get('broker');
  const opt = brk ? { host: 'localhost', port: +brk, path: '/', secure: false, config: { iceServers: [] } } : {};
  window.PB_ROOM = async () => {
    if (!window.Peer || !window.RTCPeerConnection) return null;
    const pid = k => `${GAME.id}-${sala}-${k}`, C = new Map(), seen = new Map(); let me = null, slot = 0, onC = () => { }, onP = () => { }, on = false, wait = 1500, last = '';
    const list = () => { const now = performance.now(); return [...C.values()].filter(c => c.pr && now - c.at < 6000).map(c => ({ presence: c.pr })); };
    const drop = c => { if (C.get(c.peer) === c) { C.delete(c.peer); onP({ peers: list() }); } };
    const wire = c => {
      c.on('open', () => { const o = C.get(c.peer); C.set(c.peer, c); if (o && o !== c) { c.pr = o.pr; c.at = o.at; setTimeout(() => o.close(), 1500); } seen.set(c.peer, performance.now()); if (last) try { c.send(last); } catch { } });
      c.on('data', d => { if (typeof d !== 'string' || d.length > 9000) return; let p; try { p = JSON.parse(d); } catch { return; } if (!p || typeof p !== 'object') return; const o = C.get(c.peer) || c; o.pr = p; o.at = performance.now(); seen.set(c.peer, o.at); onP({ peers: list() }); });
      c.on('close', () => drop(c)); c.on('error', () => drop(c));
    };
    const call = k => { if (k === slot || !me || me.disconnected || me.destroyed || C.get(pid(k))?.open) return; const c = me.connect(pid(k), { reliable: false, serialization: 'raw' }); if (c) wire(c); };
    const start = () => {
      const p = me = new Peer(pid(slot), { debug: 0, ...opt });
      p.on('open', () => { wait = 1500; if (!on) { on = true; onC(true); } for (let k = 0; k < MAX; k++) call(k); });
      p.on('connection', wire);
      p.on('disconnected', () => { if (me === p && !p.destroyed) setTimeout(() => { if (me === p && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { } }, wait = Math.min(wait * 1.6, 20000)); });
      p.on('error', e => { if (e.type === 'peer-unavailable' || me !== p) return; if (e.type === 'unavailable-id' && !on) { p.destroy(); slot = (slot + 1) % MAX; setTimeout(start, slot ? 30 : 3000); } else if (!on) { p.destroy(); setTimeout(start, wait = Math.min(wait * 1.6, 20000)); } });
    };
    start();
    // Si se corta alguien que estaba hace poco, volver a llamarlo
    setInterval(() => { const now = performance.now(); for (let k = 0; k < MAX; k++) { const id = pid(k), c = C.get(id); if (seen.has(id) && now - seen.get(id) < 60000 && (!c?.open || now - (c.at || now) > 7000)) { if (c && !c.open) C.delete(id); call(k); } } }, 5000);
    addEventListener('pagehide', () => me?.destroy());
    return {
      onConnection: f => { onC = f; if (on) f(true); }, onPeers: f => { onP = f; }, peers: list,
      presence: async pr => { last = JSON.stringify(pr); for (const c of C.values()) if (c.open && !(c.dataChannel?.bufferedAmount > 60000)) try { c.send(last); } catch { } },
    };
  };
  addEventListener('DOMContentLoaded', () => {
    for (const b of document.querySelectorAll('.copiar')) b.onclick = async () => { let ok = true; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: GAME.n, url: url() }); else await navigator.clipboard.writeText(url()); } catch (e) { ok = e.name === 'AbortError'; } b.textContent = ok ? 'Link copiado' : url(); setTimeout(() => { b.textContent = 'Copiar link de la sala'; }, ok ? 1800 : 9000); };
    for (const e of document.querySelectorAll('.sala')) e.textContent = 'Sala ' + sala.toUpperCase();
  });
})();
