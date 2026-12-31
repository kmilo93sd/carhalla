/* Relevo de Carhalla. Una sala por link; cada mensaje de un jugador se pasa a los demás de su sala y se olvida.
   Solo acepta páginas del juego, con tope de personas, de tamaño y de ritmo. */
import { DurableObject } from 'cloudflare:workers';
const PAGINAS = [/^https:\/\/([a-z0-9-]+\.)?(carhalla|fierrazo)\.pages\.dev$/, /^https:\/\/kmilo93sd\.github\.io$/];
const GENTE = 8, LARGO = 9000, RITMO = 20, RAFAGA = 40, TOPE = 1200000; // por sala: personas, letras por mensaje, mensajes por segundo de cada uno, mensajes en total mientras esté despierta

export default {
  async fetch(q, env) {
    const u = new URL(q.url), m = /^\/s\/([a-z0-9-]{3,40})$/.exec(u.pathname), o = q.headers.get('Origin') || '';
    if (!m) return Response.redirect('https://carhalla.pages.dev/', 302); // aquí no vive el juego, solo el relevo
    if (!PAGINAS.some(r => r.test(o)) && !(env.LOCAL && /^http:\/\/localhost(:\d+)?$/.test(o))) return new Response('No', { status: 403 });
    if (q.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket', { status: 426 });
    return env.SALAS.get(env.SALAS.idFromName(m[1])).fetch(q);
  },
};

export class Sala extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ritmo = new Map(); this.total = 0; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'p')); }
  gente(menos) { return this.ctx.getWebSockets().filter(w => w !== menos && w.readyState === 1); }
  aviso(menos) { const g = this.gente(menos), t = 'r' + JSON.stringify(g.map(w => w.deserializeAttachment())); for (const w of g) try { w.send(t); } catch { } }
  async fetch(q) {
    const s = new URL(q.url).searchParams, i = (s.get('i') || '').replace(/[^a-z0-9]/g, '').slice(0, 10), k = Math.max(-1, Math.min(9, parseInt(s.get('k')) || 0)); if (i.length < 6) return new Response('No', { status: 400 });
    for (const w of this.gente()) if (w.deserializeAttachment()?.i === i) try { w.close(4001, 'otra'); } catch { }
    if (this.gente().length >= GENTE) return new Response('Llena', { status: 429 });
    const [cli, srv] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(srv); srv.serializeAttachment({ i, k }); this.aviso();
    return new Response(null, { status: 101, webSocket: cli });
  }
  webSocketMessage(w, d) {
    const bin = typeof d !== 'string', largo = bin ? d.byteLength : d.length; if (largo > LARGO || ++this.total > TOPE) return w.close(4002, 'tope');
    const n = Date.now(), r = this.ritmo.get(w) || { q: RAFAGA, t: n }; r.q = Math.min(RAFAGA, r.q + (n - r.t) * RITMO / 1000); r.t = n; this.ritmo.set(w, r); if (r.q < 1) return; r.q--;
    const i = w.deserializeAttachment().i; let t; if (bin) { t = new Uint8Array(largo + 10); for (let k = 0; k < 10; k++) t[k] = i.charCodeAt(k) || 32; t.set(new Uint8Array(d), 10); } else t = 'm' + i + ' ' + d; // diez letras de quién lo manda, y el mensaje tal cual
    for (const o of this.gente(w)) try { o.send(t); } catch { }
  }
  webSocketClose(w) { this.ritmo.delete(w); this.aviso(w); try { w.close(); } catch { } }
  webSocketError(w) { this.ritmo.delete(w); this.aviso(w); }
}
