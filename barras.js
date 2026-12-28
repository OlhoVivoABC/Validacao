/* Barras de sinal: cada barra é uma validação e a altura é a potência medida.
   As barras têm mola: reagem ao mouse e ao dedo e se acomodam de volta.
   barras(canvas, { dados: [{forca, cor, id}], novo: true, aoTocar: id => {}, vazio: densidade }) */
function barras(cv, op){
  const cx = cv.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W = 0, H = 0, D = 1, bs = [], px = -1e4, vel = 0, t0 = performance.now(), roda = false, vendo = true, sobre = -1;
  function medir(){
    const r = cv.getBoundingClientRect(); if(!r.width || (r.width === W && r.height === H)) return;
    W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, 2); cv.width = W * D; cv.height = H * D;
    const passo = W < 600 ? 17 : 26, n = Math.ceil(W / passo), dados = op.dados.slice(-n), ini = n - dados.length;
    bs = Array.from({ length: n }, (_, i) => { const d = dados[i - ini], ant = bs[i];
      // sem validação ainda: barra de espera, baixa e apagada
      const base = d ? .16 + d.forca * .62 : .05 + .05 * Math.sin(i * 1.7) ** 2;
      return { d, base, h: ant ? ant.h : 0, v: 0, x: i * W / n, w: W / n, at: d && op.novo && i === n - 1 ? 650 : i * 14 }; });
    if(calmo) quadro(1e9);
  }
  function quadro(agora){
    const t = agora - t0; cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H);
    bs.forEach((b, i) => {
      const dist = (b.x + b.w / 2 - px) / (W < 600 ? 60 : 110), perto = Math.exp(-dist * dist), onda = calmo ? 0 : Math.sin(t / 700 + i * .42) * .012 + Math.sin(t / 1130 - i * .23) * .012;
      const alvo = (t < b.at ? 0 : b.base + onda) + perto * .17;
      if(calmo) b.h = b.base; else { b.v = (b.v + (alvo - b.h) * .11) * .76; b.h += b.v; }
      const h = Math.max(2, b.h * H), vao = Math.max(2, b.w * .2);
      cx.fillStyle = b.d ? b.d.cor : 'rgba(255,255,255,.16)'; cx.globalAlpha = b.d && sobre >= 0 && sobre !== i ? .45 : 1; cx.fillRect(b.x + vao / 2, H - h, b.w - vao, h);
    }); cx.globalAlpha = 1;
  }
  function laco(a){ if(!cv.isConnected) return fim(); if(!vendo){ roda = false; return; } quadro(a); requestAnimationFrame(laco); }
  const liga = () => { if(!roda && !calmo){ roda = true; requestAnimationFrame(laco); } };
  const alvo = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, i = Math.floor(x / (W / bs.length)), b = bs[i]; return b && b.d && b.d.id && y > H - b.h * H - 14 && y <= H && e.target === cv ? i : -1; };
  const mexe = e => { px = e.clientX - cv.getBoundingClientRect().left; const s = alvo(e); if(s !== sobre){ sobre = s; cv.style.cursor = s >= 0 ? 'pointer' : ''; op.aoPassar && op.aoPassar(s >= 0 ? bs[s].d.id : null, s >= 0 ? bs[s].x + bs[s].w / 2 : 0, s >= 0 ? H - bs[s].h * H : 0); if(calmo) quadro(1e9); } };
  const solta = e => { if(e.pointerType !== 'mouse'){ px = -1e4; sobre = -1; op.aoPassar && op.aoPassar(null); } };
  const toca = e => { const i = alvo(e); if(i >= 0 && op.aoTocar) op.aoTocar(bs[i].d.id); };
  const ro = new ResizeObserver(medir), io = new IntersectionObserver(e => { vendo = e[0].isIntersecting; if(vendo) liga(); });
  function fim(){ ro.disconnect(); io.disconnect(); removeEventListener('pointermove', mexe); removeEventListener('pointerup', solta); removeEventListener('pointercancel', solta); }
  addEventListener('pointermove', mexe, { passive: true }); addEventListener('pointerup', solta, { passive: true }); addEventListener('pointercancel', solta, { passive: true }); cv.addEventListener('click', toca);
  ro.observe(cv); io.observe(cv); medir(); liga();
}
