/* Varias personas en una misma pestaña, cada una con su propio guardado, para probar la sala, las recargas y los cortes.
   Se corre en una página en blanco del sitio: const S = await sala('<commit>', 'codigo'); const a = await S.entra('a'); await S.recarga('a') */
async (sha, cod, extra = '&sin3d') => {
  const B = 'https://raw.githubusercontent.com/kmilo93sd/carhalla/' + sha + '/', cod0 = (await (await fetch(B + 'pruebas/cargar.js')).text()).replace(/^\/\*.*\*\/\n/, ''), W = {}, D = {}, w = ms => new Promise(r => setTimeout(r, ms));
  const caja = d => new Proxy({ getItem: k => k in d ? d[k] : null, setItem: (k, v) => { d[k] = String(v); }, removeItem: k => { delete d[k]; } }, { ownKeys: () => Object.keys(d), getOwnPropertyDescriptor: (t, k) => k in d ? { value: d[k], enumerable: true, configurable: true } : undefined, get: (t, k) => k in t ? t[k] : d[k], deleteProperty: (t, k) => delete d[k] });
  const S = { W, D, w, f: (n, code) => W[n].eval(code), abre: async n => {
    let f = document.getElementById('f' + n); if (!f) { f = document.createElement('iframe'); f.id = 'f' + n; f.style.cssText = 'width:420px;height:260px;border:2px solid red'; document.body.append(f); } D[n] ||= [{}, {}];
    await new Promise(r => { f.onload = r; f.src = '/css/estilo.css?sala=' + cod + extra + '&x=' + Math.random(); }); f.onload = null; const v = W[n] = f.contentWindow; Object.defineProperty(v, 'localStorage', { configurable: true, value: caja(D[n][0]) }); Object.defineProperty(v, 'sessionStorage', { configurable: true, value: caja(D[n][1]) });
    await v.eval('(' + cod0 + ')')(sha); const t = performance.now(); while (!v.READY && performance.now() - t < 25000) await w(100); return !!v.READY; },
    entra: async n => { await S.abre(n); await w(300); S.f(n, 'Snd.set(false);G.nick="' + n + '";Game.join()'); return S.f(n, 'Net.uid'); },
    cierra: n => { W[n].dispatchEvent(new Event('pagehide')); document.getElementById('f' + n).remove(); delete W[n]; },
    est: n => S.f(n, `(()=>{const o=b=>b.id+':'+Math.round(b.hp)+(b.down?'d':'')+(b.sup?'S':'')+(b.local?'L':'')+'@'+Math.round(b.x)+','+Math.round(b.z);return '${n} '+Net.uid+' '+Net.state+' '+G.phase+' r'+G.r+' host '+(G.host?'YO':G.hostU)+' T'+G.T+' in '+G.in+' vu '+Volver.on+' me '+(G.me?o(G.me)+' '+(G.me.wpn?.k||'-')+(G.me.pw?.k||'-')+Math.round(G.me.meter):'-')+' out '+G.out+' | '+[...G.bikes.values()].filter(b=>!isBot(b.id)&&!b.cl).map(o).join(' ')+' bots '+[...G.bikes.values()].filter(b=>isBot(b.id)&&b.hp>0).length+' au '+[...G.au.keys()]+' mu '+[...G.mu].filter(i=>!isBot(i))+' feed '+[...document.querySelectorAll('#feed p')].map(p=>p.textContent).join('/')+' toast '+document.getElementById('toast').textContent+' '+[...new Set(ERR)].slice(0,3).join('|');})()`) };
  return S;
}
