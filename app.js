const $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const dm = d => p2(d.getDate()) + '/' + p2(d.getMonth() + 1);
const dmh = d => dm(d) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
const pct = x => x == null ? '–' : Math.round(x * 100) + '%';
const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const IC = { dia: '<path d="M4 6.5h16V20H4ZM4 11h16M8.5 3.5v4M15.5 3.5v4"/>', sim: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', nao: '<path d="m6.5 6.5 11 11m0-11-11 11"/>', menos: '<path d="M6 12h12"/>', mais: '<path d="M6 12h12M12 6v12"/>', baixo: '<path d="m6 9.5 6 6 6-6"/>', esq: '<path d="m14.5 6-6 6 6 6"/>', dir: '<path d="m9.5 6 6 6-6 6"/>',
  local: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>', foto: '<path d="M4 8h3.500L9 5.500h6L16.5 8H20v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
  meta: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>', regua: '<path d="M5 19V10M10 19V5M15 19v-6M20 19V8"/>', lista: '<path d="M8.5 6.500H20M8.5 12H20M8.5 17.500H20M4 6.500h.01M4 12h.01M4 17.500h.01"/>', gente: '<circle cx="9" cy="8.5" r="3.5"/><path d="M3 19.500c.5-3.6 2.8-5.5 6-5.500s5.5 1.9 6 5.500M16 5.500a3.5 3.5 0 0 1 0 6M18 14.500c1.7.8 2.7 2.5 3 5"/>' };
const icone = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const app = $('#app');
document.title = NOME_SITE;
function avisar(t){ const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('on'), 3500); }
function irPara(k){ const e = $(`[data-q="${k}"]`); if(!e) return; e.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
function caixa(k, titulo, miolo, cls){ const d = document.createElement('div'); d.className = 'q ' + (cls || ''); d.dataset.q = k; d.innerHTML = `<span class="t" id="t_${k}">${esc(titulo)}</span>${miolo}<div class="e" role="alert"></div>`; return d; }
const urlFoto = u8 => { const u = URL.createObjectURL(new Blob([u8], { type: 'image/jpeg' })); setTimeout(() => URL.revokeObjectURL(u), 60000); return u; };
async function reduzir(arq){
  const url = URL.createObjectURL(arq), im = new Image();
  try { im.src = url; await im.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  let lado = 1200, q = .72, b;
  for(let k = 0; k < 8; k++){
    const e = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
    cv.width = Math.round(im.naturalWidth * e); cv.height = Math.round(im.naturalHeight * e); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    b = await new Promise(r => cv.toBlob(r, 'image/jpeg', q)); if(!b) throw new Error('foto');
    if(b.size <= 160000) break; if(q > .5) q -= .1; else lado *= .8;
  }
  if(b.size > 390000) throw new Error('foto');
  return new Uint8Array(await b.arrayBuffer());
}

let S = { estado: 'carregando' };        // situação do acesso
let EU = null;                           // {uid, nome} do coordenador
let VALS = null, USERS = [], falha = '';
let periodo = 30, mostrar = 15, filtro = { co: '', txt: '', motivo: '', vis: '' }, offs = [], telaAnt = '';

/* ================= acesso ================= */
function assinar(){
  offs.forEach(f => f && f()); offs = []; VALS = null; USERS = []; falha = '';
  const err = e => { falha = erroPt(e); desenhar(); };
  // não redesenha por cima do que está sendo preenchido nem da confirmação de envio
  const dados = f => { const primeira = !VALS; f(); if(primeira || !['nova', 'fotos', 'fim'].includes(telaAnt)) desenhar(); };
  offs.push(Acesso.observarVals(S.gestor ? null : EU.uid, r => dados(() => { VALS = r.sort((a, b) => b.quando - a.quando); }), err));
  if(S.gestor){
    if(MODO === 'demo') USERS = DEMO_USUARIOS;
    else offs.push(Acesso.usuarios(u => dados(() => { USERS = u; }), err));
  }
}
$('#sair').onclick = () => { location.hash = ''; Acesso.sair(); };
$('#faixa').onclick = e => { const b = e.target.closest('[data-papel]'); if(!b) return;
  const g = b.dataset.papel === 'ges'; S = { estado: 'liberado', demo: true, gestor: g }; EU = g ? null : { uid: 'demo0', nome: DEMO_USUARIOS[0].nome };
  assinar(); telaAnt = ''; location.hash = '#painel'; desenhar(); };

/* ================= rotas ================= */
const ABAS = [['painel', 'Painel', 'regua'], ['lista', 'Validações', 'lista'], ['acessos', 'Acessos', 'gente']];
function desenhar(){
  const dentro = S.estado === 'liberado', h = location.hash.slice(1), B = document.body.classList;
  $('#topo').hidden = !dentro; $('#faixa').hidden = MODO !== 'demo'; $('#sair').hidden = MODO === 'demo'; $('#rodape').hidden = false;
  $$('#faixa button').forEach(b => { const on = (b.dataset.papel === 'ges') === !!S.gestor; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('#abas').hidden = !(dentro && S.gestor); B.toggle('gestor', dentro && !!S.gestor);
  if(S.estado === 'carregando'){ app.innerHTML = '<p class="w vazio">Carregando…</p>'; return; }
  if(!dentro) return entrada('');
  $('#quem').textContent = S.gestor ? 'Gestor' : EU.nome;
  if(falha){ app.innerHTML = `<div class="w pag"><h1>Não foi possível carregar</h1><p class="leve">${esc(falha)}</p></div>`; return; }
  if(!VALS){ app.innerHTML = '<p class="w vazio">Carregando as validações…</p>'; return; }
  if(S.gestor){
    const t = ABAS.some(a => a[0] === h) ? h : 'painel', pend = USERS.filter(u => u.status === 'pendente').length;
    $('#abas').innerHTML = ABAS.map(([id, n, ic]) => `<a href="#${id}" ${id === t ? 'class="on" aria-current="page"' : ''}>${icone(ic)}${n}${id === 'acessos' && pend ? `<i aria-label="${pend} aguardando">${pend}</i>` : ''}</a>`).join('');
    ({ painel, lista: gLista, acessos: gAcessos })[t]();
    if(telaAnt !== t) scrollTo(0, 0); telaAnt = t;
  } else if(/^nova(\/|$)/.test(h)){ $('#rodape').hidden = true; formulario(+h.split('/')[1] || 0); }
  else if(h.startsWith('fotos/')){ $('#rodape').hidden = true; telaFotos(h.slice(6)); }
  else { painel(); if(telaAnt !== 'painel') scrollTo(0, 0); telaAnt = 'painel'; }
}
addEventListener('hashchange', desenhar);

/* ================= entrada ================= */
function entrada(modo){
  const msg = '<p class="msg" role="alert"></p>', novo = modo === 'novo', s = S;
  let c;
  if(s.estado === 'fora') c = `<h2>${novo ? 'Criar cadastro' : 'Entrar'}</h2>${novo ? '<p>O nome entra sozinho em cada validação. Depois do cadastro, o gestor libera o seu acesso.</p>' : ''}
    <form>${novo ? '<label class="c">Nome do coordenador<input name="nome" autocomplete="name" maxlength="80" required></label>' : ''}
    <label class="c">E-mail<input name="email" type="email" autocomplete="email" required></label>
    <label class="c">Senha<input name="senha" type="password" autocomplete="${novo ? 'new-password' : 'current-password'}" minlength="6" required></label>
    ${msg}<button class="bt">${novo ? 'Cadastrar' : 'Entrar'}</button></form>
    <div class="pe"><button class="lk" id="troca">${novo ? 'Já tenho cadastro' : 'Criar cadastro'}</button>${novo ? '' : '<button class="lk" id="esq">Esqueci a senha</button>'}</div>`;
  else if(s.estado === 'pendente' || s.estado === 'verificar'){
    const g = s.estado === 'verificar', falta = !s.user.emailVerified;
    c = `<h2>${g ? 'Confirme o e-mail do gestor' : 'Aguardando liberação'}</h2>
      <p>${g ? `Enviamos um link para ${esc(s.user.email)}. Abra o link e volte aqui para entrar como gestor.` : 'Seu cadastro foi recebido. Esta tela abre sozinha assim que o gestor liberar o acesso.'}</p>
      ${!g && falta ? `<p>Confirme também o seu e-mail pelo link enviado para ${esc(s.user.email)}.</p>` : ''}${msg}
      ${falta ? '<button class="bt" id="ja">Já confirmei o e-mail</button>' : ''}<div class="pe">${falta ? '<button class="lk" id="re">Reenviar o link</button>' : ''}<button class="lk" id="outra">Sair</button></div>`;
  } else {
    const t = { recusado: ['Acesso não liberado', 'O gestor não liberou este cadastro. Fale com ele se achar que foi engano.'],
      semconfig: ['Falta configurar o login', 'Cole os dados do Firebase no arquivo config.js, como explica o LEIA-ME.'],
      erro: ['Não foi possível verificar o acesso', erroPt(s.erro)] }[s.estado];
    c = `<h2>${t[0]}</h2><p>${esc(t[1])}</p>${s.user ? '<div class="pe"><button class="lk" id="outra">Sair</button></div>' : ''}`;
  }
  app.innerHTML = `<section class="palco capa">${PALCO}<div class="w"><div><span class="marca">vivo</span><h1>Validação<br>Certificação<br>Vivo</h1></div><div class="acesso">${c}</div></div></section>`;
  // antes de entrar, as barras são só desenho: nenhum dado aparece aqui
  barras($('.barras'), { dados: Array.from({ length: 90 }, (_, i) => ({ forca: .18 + .7 * Math.abs(Math.sin(i * .37) * Math.cos(i * .11)), cor: MOTIVOS[[0, 1, 0, 2, 1, 0, 0, 2][i * 5 % 8]].cor })) });
  const diz = (t, ok) => { const m = $('.msg'); if(m){ m.textContent = t; m.classList.toggle('ok', !!ok); } };
  const tenta = (b, f) => async () => { b.disabled = true; try { await f(); } catch(e){ diz(erroPt(e)); } b.disabled = false; };
  const f = $('form', app);
  if(f){
    f.onsubmit = e => { e.preventDefault(); diz(''); const em = f.email.value.trim();
      tenta($('.bt', f), () => novo ? Acesso.cadastrar(f.nome.value.trim() || em.split('@')[0], em, f.senha.value) : Acesso.entrar(em, f.senha.value))(); };
    $('#troca').onclick = () => entrada(novo ? '' : 'novo');
    if(!novo) $('#esq').onclick = async () => { const em = f.email.value.trim(); if(!em) return diz('Preencha o e-mail acima para receber o link.');
      try { await Acesso.esqueci(em); diz('Se houver cadastro, o link para trocar a senha chega nesse e-mail.', true); } catch(e){ diz(erroPt(e)); } };
  }
  if($('#ja')) $('#ja').onclick = tenta($('#ja'), async () => { if(!await Acesso.conferirEmail()) diz('O e-mail ainda não aparece como confirmado. Abra o link que enviamos e tente de novo.'); });
  if($('#re')) $('#re').onclick = tenta($('#re'), async () => { await Acesso.reenviar(); diz('Link reenviado. Confira também a caixa de spam.', true); });
  if($('#outra')) $('#outra').onclick = () => Acesso.sair();
}

/* ================= painel (coordenador e gestor) ================= */
const PERIODOS = [[7, '7 dias'], [30, '30 dias'], [90, '90 dias']];
const segPeriodo = () => `<span class="seg" role="group" aria-label="Período">${PERIODOS.map(([d, n]) => `<button data-per="${d}" class="${d === periodo ? 'on' : ''}" aria-pressed="${d === periodo}">${n}</button>`).join('')}</span>`;
const PALCO = '<canvas class="barras" aria-hidden="true"></canvas><div class="dica" hidden></div>';
function ligarBarras(raiz, vals, novo){
  const dica = $('.dica', raiz), cv = $('.barras', raiz);
  barras(cv, { dados: vals.slice(0, 90).reverse().map(v => ({ id: v.id, cor: corDe(v), forca: forca(dbm(v.respostas.potencia)) })), novo,
    aoTocar: id => { const v = VALS.find(v => v.id === id); if(v) detalhe(v); },
    aoPassar: (id, x, y) => { const v = id && VALS.find(v => v.id === id); dica.hidden = !v; if(!v) return;
      dica.innerHTML = `<b>${esc(v.respostas.designador)}</b><span>${esc(potencia(v))}</span>`; const w = raiz.clientWidth, r = cv.getBoundingClientRect(), o = raiz.getBoundingClientRect();
      dica.style.left = Math.min(w - 100, Math.max(100, x)) + 'px'; dica.style.top = Math.max(70, y + r.top - o.top) + 'px'; } });
}
const potencia = v => { const n = dbm(v.respostas.potencia); return n == null ? v.respostas.potencia : String(n).replace('.', ',').replace('-', '−') + ' dBm'; };
const LEGENDA = `<p class="legenda">${MOTIVOS.map(m => `<span><i style="background:${m.cor}"></i>${esc(m.o)}</span>`).join('')}</p>`;
function painel(){
  const sem = VALS.filter(v => v.quando >= inicioSemana(new Date())), per = VALS.filter(v => v.quando >= Date.now() - periodo * 864e5), pend = VALS.filter(v => faltamFotos(v).length), k = VALS.length + (VALS[0] || {}).id + !!S.gestor;
  // o palco só é refeito quando entra validação nova: trocar o período não reinicia as barras
  if(!$('#corpo') || $('.palco').dataset.k !== k){
    app.innerHTML = `<section class="palco">${PALCO}<div class="w"><h1><b>${sem.length}</b> ${sem.length === 1 ? 'validação' : 'validações'} nesta semana</h1>
      ${S.gestor ? '' : '<button class="bt" id="nova">Nova validação<small id="temRasc" hidden>continuar rascunho</small></button>'}
      ${LEGENDA}<p class="leve">Cada barra é uma validação. Quanto mais alta, mais forte o sinal medido.</p></div></section><div class="w" id="corpo"></div>`;
    $('.palco').dataset.k = k; ligarBarras($('.palco'), VALS);
    if($('#nova')){ $('#nova').onclick = () => { location.hash = '#nova/0'; }; Rascunho.ler(EU.uid).then(r => { const e = $('#temRasc'); if(e) e.hidden = !r; }); }
  }
  const n = per.length, sim = (kk, o) => pct(n ? conta(per, kk, o) / n : null);
  $('#corpo').innerHTML = `
  ${!S.gestor && pend.length ? `<section class="vis" id="pend"><div class="cab"><h2>Visitas sem todas as fotos</h2></div><ul class="linhas">${pend.map(v => `<li><button class="lk" data-val="${esc(v.id)}">${esc(v.respostas.designador)}</button><span class="leve">${pl(faltamFotos(v).length, 'foto falta', 'fotos faltam')}</span><a class="bt sec peq" href="#fotos/${esc(v.id)}">Juntar fotos</a></li>`).join('')}</ul></section>` : ''}
  <section class="vis"><div class="cab"><h2>Motivos</h2>${segPeriodo()}</div>
    ${n ? `<div class="fita">${MOTIVOS.map(m => ({ ...m, n: conta(per, 'motivo', m.o) })).filter(m => m.n).map(m => `<div style="flex:${m.n};--cor:${m.cor}"><i></i><b>${m.n}</b><span>${esc(m.o)}</span></div>`).join('')}</div>
    <dl class="nums"><div><dt>Autenticação aberta</dt><dd>${sim('autenticacao', 'Aberta')}</dd></div><div><dt>Equipamento na ACS</dt><dd>${sim('acs', 'Sim')}</dd></div><div><dt>Precisam de visita</dt><dd>${sim('visita', 'Sim')}</dd></div></dl>` : '<p class="vazio">Nenhuma validação neste período.</p>'}</section>
  ${S.gestor ? `<section class="vis"><div class="cab"><h2>Por coordenador</h2><span class="leve">últimos ${periodo} dias</span></div>${tabCoord(per)}</section>`
    : `<section class="vis"><div class="cab"><h2>Minhas validações</h2></div>${tabVals(VALS.slice(0, mostrar))}${VALS.length > mostrar ? '<button class="bt sec peq" id="mais">Mostrar mais</button>' : ''}</section>`}`;
  if($('#mais')) $('#mais').onclick = () => { mostrar += 30; painel(); };
}
function tabCoord(vs){
  const m = new Map(USERS.filter(u => u.status === 'liberado').map(u => [u.uid, { nome: u.nome, v: [] }]));
  vs.forEach(v => { if(!m.has(v.uid)) m.set(v.uid, { nome: v.coordenador, v: [] }); m.get(v.uid).v.push(v); });
  const l = [...m.values()].sort((a, b) => b.v.length - a.v.length || a.nome.localeCompare(b.nome));
  return l.length ? `<div class="rol"><table><thead><tr><th>Coordenador</th><th class="n">Validações</th><th class="n">Com visita</th><th class="n">Sem todas as fotos</th></tr></thead><tbody>${l.map(x => `<tr><td><b>${esc(x.nome)}</b></td><td class="n">${x.v.length}</td><td class="n">${conta(x.v, 'visita', 'Sim')}</td><td class="n">${x.v.filter(v => faltamFotos(v).length).length || '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="vazio">Nenhum coordenador liberado ainda. Libere os cadastros na aba Acessos.</p>';
}
const selo = v => v.respostas.visita !== 'Sim' ? '<span class="tag">Sem visita</span>' : faltamFotos(v).length ? `<span class="tag pend">${pl(faltamFotos(v).length, 'foto falta', 'fotos faltam')}</span>` : '<span class="tag ok">Com fotos</span>';
function tabVals(vs, ges){
  return vs.length ? `<div class="rol"><table><thead><tr><th>Designador</th>${ges ? '<th class="cel">Coordenador</th>' : ''}<th class="cel">Motivo</th><th class="n">Potência</th><th class="cel">Data</th><th>Visita</th></tr></thead><tbody>${vs.map(v => `<tr data-val="${esc(v.id)}"><td><i class="cor" style="background:${corDe(v)}"></i><button class="lk">${esc(v.respostas.designador)}</button></td>${ges ? `<td class="cel">${esc(v.coordenador)}</td>` : ''}<td class="cel">${esc(v.respostas.motivo)}</td><td class="n">${esc(potencia(v))}</td><td class="cel">${dmh(v.quando)}</td><td>${selo(v)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="vazio">Nenhuma validação encontrada.</p>';
}

/* ================= formulário ================= */
let F = null;   // {uid, envio, resp, fotos, tentou}
const PASSOS = [...GRUPOS.map(g => g.nome), 'Revisão'], ULT = PASSOS.length - 1;
let passoAtual = -1, salvando = Promise.resolve();
function novoF(){ return { uid: EU.uid, envio: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), resp: {}, fotos: {}, tentou: {} }; }
function salvar(){ const f = F; salvando = salvando.then(() => F === f ? Rascunho.gravar(f.uid, f) : null); return salvando; }
function faltaP(p){
  if(p.tipo === 'fixo' || p.tipo === 'foto') return '';   // as fotos podem ser juntadas depois da visita
  if(p.tipo === 'texto') return (F.resp[p.id] || '').trim() ? '' : 'Preencha este campo.';
  return F.resp[p.id] ? '' : 'Escolha uma opção.';
}
const itens = i => i < ULT ? GRUPOS[i].perguntas.filter(p => p.tipo !== 'fixo' && p.tipo !== 'foto' && visivel(p, F.resp)).map(p => ({ k: p.id, falta: faltaP(p) })) : [];
async function formulario(i){
  if(!F || F.uid !== EU.uid){
    const r = await Rascunho.ler(EU.uid); if(!EU || !location.hash.startsWith('#nova')) return;
    if(!F || F.uid !== EU.uid){ F = r || novoF(); if(r) avisar('Rascunho recuperado.'); }
  }
  i = Math.min(Math.max(i, 0), ULT);
  const mudou = passoAtual !== i || telaAnt !== 'nova', atras = telaAnt === 'nova' && i < passoAtual; passoAtual = i; telaAnt = 'nova';
  app.innerHTML = `<div class="form"><ol class="passos">${PASSOS.map((n, k) => `<li><button data-passo="${k}"${k === i ? ' aria-current="step"' : ''}><i><u></u></i>${['Informações', 'Visita', 'Revisão'][k] || n}</button></li>`).join('')}</ol>
    <h1>${PASSOS[i]}</h1><div id="qs" class="${atras ? 'volta' : ''}"></div>
    <div class="barra"><button class="bt sec" id="volta">${i ? 'Voltar' : 'Fechar'}</button><button class="bt" id="segue">${i === ULT ? 'Enviar validação' : 'Continuar'}</button></div></div>`;
  if(i < ULT) GRUPOS[i].perguntas.forEach(p => { if(visivel(p, F.resp)) $('#qs').append(cartaoP(p)); }); else revisao();
  $('#volta').onclick = () => { location.hash = i ? '#nova/' + (i - 1) : '#painel'; };
  $('#segue').onclick = () => { if(i === ULT) return enviar(); F.tentou[i] = true; marcar(); const x = itens(i).find(x => x.falta); if(x) return irPara(x.k); location.hash = '#nova/' + (i + 1); };
  $$('[data-passo]').forEach(b => b.onclick = () => { location.hash = '#nova/' + b.dataset.passo; });
  marcar(); if(mudou) scrollTo(0, 0);
}
function marcar(){
  $$('.passos u').forEach((u, k) => { const t = itens(k); u.style.width = (t.length ? t.filter(x => !x.falta).length / t.length * 100 : 0) + '%'; });
  itens(passoAtual).forEach(x => { const e = $(`[data-q="${x.k}"]`); if(!e) return; const m = F.tentou[passoAtual] ? x.falta : ''; e.classList.toggle('falta', !!m); $('.e', e).textContent = m; });
}
function opcoes(p, val, cb){
  const d = document.createElement('div'); d.className = p.lista ? 'ops lista' : 'ops'; d.setAttribute('role', 'radiogroup'); d.setAttribute('aria-labelledby', 't_' + p.id);
  const por = o => { const i = p.op.indexOf(o); if(!p.lista){ th.classList.toggle('off', i < 0); if(i >= 0) d.style.setProperty('--i', i); } };
  const th = document.createElement('span'); th.className = 'th off'; if(!p.lista){ d.style.setProperty('--c', p.op.length); d.append(th); por(val); }
  p.op.forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', o === val);
    const m = p.id === 'motivo' && MOTIVOS.find(m => m.o === o); b.innerHTML = `${m ? `<i style="--cor:${m.cor}"></i>` : ''}<span>${esc(o)}</span>`;
    b.onclick = () => { $$('button', d).forEach(y => y.setAttribute('aria-checked', y === b)); por(o); cb(o); }; d.append(b); });
  return d;
}
function cartaoP(p){
  const sub = p.se ? 'sub' : '';
  if(p.tipo === 'fixo') return caixa(p.id, p.t, `<p class="fixo">${esc(EU.nome)}</p><p class="leve">Vem do seu cadastro.</p>`, sub);
  if(p.tipo === 'foto'){ const c = caixa(p.id, p.t, '<div class="fx"></div>', sub); fotoUI(p, c, F.fotos, () => { salvar(); }); return c; }
  if(p.tipo === 'texto'){
    const sug = p.sugere ? [...new Set(VALS.map(v => v.respostas[p.id]).filter(Boolean))].slice(0, 30) : [];
    const c = caixa(p.id, p.t, `<input class="cx" maxlength="${p.max}" autocomplete="off" aria-labelledby="t_${p.id}" ${p.maiuscula ? 'autocapitalize="characters" spellcheck="false"' : ''} ${p.dica ? `placeholder="${p.dica}"` : ''} ${sug.length ? `list="l_${p.id}"` : ''} value="${esc(F.resp[p.id] || '')}">${sug.length ? `<datalist id="l_${p.id}">${sug.map(s => `<option value="${esc(s)}">`).join('')}</datalist>` : ''}${p.medidor ? '<div class="medidor" aria-hidden="true"><div class="tr"><i></i></div><div class="es"><span style="--p:0">−40</span><span style="--p:.333">−30</span><span style="--p:.667">−20</span><span style="--p:1">−10 dBm</span></div></div>' : ''}<p class="leve nota"></p>`, sub);
    const n = $('input', c), nota = () => {
      if(p.medidor){ const v = dbm(n.value); $('.medidor i', c).style.setProperty('--f', forca(v)); $('.medidor', c).classList.toggle('sem', v == null); }
      if(p.id === 'designador'){ const a = VALS.find(v => v.respostas.designador === limpo(n.value, p) && v.envio !== F.envio); $('.nota', c).textContent = a ? `Você já validou este designador em ${dmh(a.quando)}. Pode enviar de novo se for outra ocorrência.` : ''; } };
    n.oninput = () => { F.resp[p.id] = n.value; nota(); marcar(); salvar(); }; nota(); return c;
  }
  const c = caixa(p.id, p.t, '', sub);
  c.insertBefore(opcoes(p, F.resp[p.id], o => {
    const primeira = !F.resp[p.id]; F.resp[p.id] = o;
    let ref = c; // subgrupos entram ou saem logo abaixo da pergunta
    GRUPOS[passoAtual].perguntas.filter(f => f.se && f.se.id === p.id).forEach(f => { let e = $(`[data-q="${f.id}"]`);
      if(visivel(f, F.resp)){ if(!e){ e = cartaoP(f); e.classList.add('entra'); ref.after(e); } ref = e; } else if(e) e.remove(); });
    marcar(); salvar();
    if(primeira){ const prox = c.nextElementSibling; if(prox) setTimeout(() => irPara(prox.dataset.q), 160); }
  }), $('.e', c));
  return c;
}
function fotoUI(p, c, guarda, aoMudar){
  const fx = $('.fx', c), tem = guarda[p.id], inp = '<input type="file" accept="image/*">';
  fx.innerHTML = tem ? `<div class="previa"><img alt="${esc(p.t)}"><label class="foto">${icone('foto')}<span>Trocar foto</span>${inp}</label></div>` : `<label class="foto">${icone('foto')}<span>Tirar ou escolher foto</span>${inp}</label>`;
  if(tem) $('img', fx).src = urlFoto(tem);
  $('input', fx).onchange = async e => { const a = e.target.files[0]; if(!a) return; $('.foto span', fx).textContent = 'Preparando a foto…';
    try { guarda[p.id] = await reduzir(a); aoMudar(); } catch(x){ avisar('Não consegui abrir esta foto. Tente outra, em JPG.'); }
    if(c.isConnected) fotoUI(p, c, guarda, aoMudar); };
}
function limpo(v, p){ v = String(v || '').trim().replace(/\s+/g, ' '); return p.maiuscula ? v.toUpperCase() : v; }
function limpas(){ // só o que está visível vai para o banco
  const r = {}; TODAS.forEach(p => { if(p.tipo === 'foto' || p.tipo === 'fixo' || !visivel(p, F.resp) || !F.resp[p.id]) return; r[p.id] = p.tipo === 'texto' ? limpo(F.resp[p.id], p) : F.resp[p.id]; }); return r; }
function revisao(){
  const r = limpas(), falta = GRUPOS.map((g, i) => ({ n: g.nome, i, q: itens(i).filter(x => x.falta).length })).filter(x => x.q), sf = r.visita === 'Sim' ? FOTOS.filter(p => !F.fotos[p.id]) : [];
  $('#qs').innerHTML = `${falta.length ? `<div class="q falta"><span class="t">Falta responder</span><ul class="linhas">${falta.map(x => `<li><span>${x.n}: ${pl(x.q, 'item', 'itens')}</span><button class="bt sec peq" data-ir="${x.i}">Completar</button></li>`).join('')}</ul></div>` : ''}
    <dl class="ficha">${TODAS.filter(p => p.tipo !== 'foto' && visivel(p, F.resp)).map(p => `<div><dt>${esc(p.t)}</dt><dd>${esc(p.tipo === 'fixo' ? EU.nome : r[p.id] || '–')}</dd></div>`).join('')}${r.visita === 'Sim' ? `<div><dt>Fotos da visita</dt><dd>${FOTOS.length - sf.length} de ${FOTOS.length}</dd></div>` : ''}</dl>
    ${sf.length ? `<p class="nota2">Você pode enviar sem ${sf.length === 1 ? 'a foto que falta' : 'as fotos que faltam'}. A validação fica marcada no painel até você juntar as fotos depois da visita.</p>` : ''}
    <p class="leve">Depois de enviada, só dá para acrescentar fotos.</p><p class="msg" id="eEnv" role="alert"></p><button class="lk" id="desc">Descartar esta validação</button>`;
  $('#segue').disabled = !!falta.length;
  $$('[data-ir]').forEach(b => b.onclick = () => { F.tentou[b.dataset.ir] = true; location.hash = '#nova/' + b.dataset.ir; });
  $('#desc').onclick = async () => { if(!confirm('Descartar esta validação? As respostas e fotos serão apagadas deste aparelho.')) return; F = null; await salvando; await Rascunho.apagar(EU.uid); location.hash = '#painel'; };
}
const semRede = e => e.code === 'unavailable' || !navigator.onLine;
async function enviar(){
  const f = F, b = $('#segue'), resp = limpas(), fotos = {}; b.disabled = $('#volta').disabled = true; b.textContent = 'Enviando…'; $('#eEnv').textContent = '';
  if(resp.visita === 'Sim') FOTOS.forEach(p => { if(f.fotos[p.id]) fotos[p.id] = f.fotos[p.id]; });
  const v = { uid: EU.uid, coordenador: EU.nome, respostas: resp, fotos: Object.keys(fotos), envio: f.envio };
  try { await Acesso.lancar(v, fotos); } catch(e){
    const m = $('#eEnv'); if(!m) return; b.disabled = $('#volta').disabled = false; b.textContent = 'Enviar validação';
    m.textContent = semRede(e) ? 'Sem conexão. A validação ficou guardada neste aparelho; toque em Enviar quando a internet voltar.' : erroPt(e); return;
  }
  F = null; await salvando; await Rascunho.apagar(EU.uid);
  const id = EU.uid + '_' + f.envio, todas = [{ ...v, id, quando: new Date() }, ...VALS.filter(x => x.id !== id)], q = faltamFotos(v).length;
  passoAtual = -1; history.replaceState(null, '', '#painel'); telaAnt = 'fim'; $('#rodape').hidden = true;
  app.innerHTML = `<section class="palco fim">${PALCO}<div class="w"><h1>Validação enviada</h1><p class="fr"><b>${esc(resp.designador)}</b> entrou como a última barra.${q ? ` ${q === 1 ? 'Falta 1 foto' : `Faltam ${q} fotos`} da visita: junte pelo painel.` : ''}</p><div class="ac"><button class="bt" id="outra">Nova validação</button><button class="bt sec" id="ir">Ver meu painel</button></div></div></section>`;
  ligarBarras($('.palco'), todas, true); scrollTo(0, 0);
  $('#outra').onclick = () => { location.hash = '#nova/0'; }; $('#ir').onclick = desenhar;
}

/* ================= fotos depois da visita ================= */
async function telaFotos(id){
  const v = VALS.find(v => v.id === id), ch = EU.uid + '|' + id; if(!v || !faltamFotos(v).length){ location.hash = '#painel'; return; }
  const g = await Rascunho.ler(ch) || {}; if(location.hash !== '#fotos/' + id) return; telaAnt = 'fotos';
  app.innerHTML = `<div class="form"><h1>Fotos da visita</h1><p class="leve">Designador ${esc(v.respostas.designador)}</p><div id="qs"></div><p class="msg" id="eEnv" role="alert"></p><div class="barra"><button class="bt sec" id="volta">Fechar</button><button class="bt" id="segue">Salvar fotos</button></div></div>`;
  const b = $('#segue'), conf = () => { b.disabled = !Object.keys(g).length; };
  faltamFotos(v).forEach(p => { const c = caixa(p.id, p.t, '<div class="fx"></div>'); fotoUI(p, c, g, () => { conf(); Rascunho.gravar(ch, g); }); $('#qs').append(c); });
  conf(); scrollTo(0, 0); $('#volta').onclick = () => { location.hash = '#painel'; };
  b.onclick = async () => { b.disabled = true; b.textContent = 'Salvando…'; $('#eEnv').textContent = '';
    try { await Acesso.juntarFotos(v, g); } catch(e){ b.disabled = false; b.textContent = 'Salvar fotos'; $('#eEnv').textContent = semRede(e) ? 'Sem conexão. As fotos ficaram guardadas neste aparelho; toque em Salvar quando a internet voltar.' : erroPt(e); return; }
    await Rascunho.apagar(ch); telaAnt = ''; avisar('Fotos salvas.'); location.hash = '#painel'; };
}

/* ================= gestor ================= */
function filtradas(){ const t = filtro.txt.trim().toUpperCase(); return VALS.filter(v => (!filtro.co || v.uid === filtro.co) && (!filtro.motivo || v.respostas.motivo === filtro.motivo) && (!filtro.vis || (filtro.vis === 'pend' ? faltamFotos(v).length : v.respostas.visita === filtro.vis)) && (!t || [v.respostas.designador, v.respostas.sn, v.respostas.modelo, v.respostas.fabricante].some(x => x && x.toUpperCase().includes(t)))); }
function gLista(){
  const op = (l, s) => l.map(([v, n]) => `<option value="${esc(v)}" ${v === s ? 'selected' : ''}>${esc(n)}</option>`).join(''), cs = [...new Map(VALS.map(v => [v.uid, v.coordenador]))].sort((a, b) => a[1].localeCompare(b[1]));
  app.innerHTML = `<div class="w pag"><div class="cab"><h1>Validações</h1><button class="bt sec peq" id="csv">Baixar para Excel</button></div><div class="filtros"><input id="fTxt" type="search" placeholder="Designador, S/N ou modelo" aria-label="Buscar" value="${esc(filtro.txt)}"><select id="fCo" aria-label="Coordenador">${op([['', 'Todos os coordenadores'], ...cs], filtro.co)}</select><select id="fMo" aria-label="Motivo">${op([['', 'Todos os motivos'], ...MOTIVOS.map(m => [m.o, m.o])], filtro.motivo)}</select><select id="fVi" aria-label="Visita">${op([['', 'Com ou sem visita'], ['Sim', 'Com visita'], ['Não', 'Sem visita'], ['pend', 'Fotos faltando']], filtro.vis)}</select></div><p class="leve" id="qt"></p><div id="lr"></div></div>`;
  const lista = () => { const r = filtradas(); $('#qt').textContent = `${r.length} nos últimos ${DIAS_GESTOR} dias${r.length > 200 ? ', mostrando 200' : ''}`; $('#lr').innerHTML = tabVals(r.slice(0, 200), true); };
  lista(); $('#fTxt').oninput = e => { filtro.txt = e.target.value; lista(); };
  [['#fCo', 'co'], ['#fMo', 'motivo'], ['#fVi', 'vis']].forEach(([s, k]) => $(s).onchange = e => { filtro[k] = e.target.value; lista(); });
  $('#csv').onclick = () => baixarCsv(filtradas());
}
function baixarCsv(vs){
  const ps = TODAS.filter(p => p.tipo !== 'foto' && p.tipo !== 'fixo'), q = v => { let s = String(v ?? ''); if(/^[=+\-@\t\r]/.test(s) && !/^-?\d+(,\d+)?$/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const l = [['Data', 'Coordenador', ...ps.map(p => p.t), 'Fotos da visita'], ...vs.map(v => [dm(v.quando) + '/' + v.quando.getFullYear() + dmh(v.quando).slice(5), v.coordenador, ...ps.map(p => v.respostas[p.id]), v.respostas.visita === 'Sim' ? `${v.fotos.length} de ${FOTOS.length}` : ''])];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + l.map(x => x.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'validacoes.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function gAcessos(){
  const o = { pendente: 0, liberado: 1, recusado: 2 }, l = [...USERS].sort((a, b) => o[a.status] - o[b.status] || a.nome.localeCompare(b.nome));
  app.innerHTML = `<div class="w pag"><div class="cab"><h1>Acessos</h1><span class="leve">Libere só quem você reconhece.</span></div>${l.length ? `<div class="rol"><table><thead><tr><th>Nome</th><th class="cel">E-mail</th><th>Situação</th><th></th></tr></thead><tbody>${l.map(u => `<tr><td><b>${esc(u.nome)}</b><br><span class="leve">${u.emailConfirmado ? 'e-mail confirmado' : 'e-mail não confirmado'}</span></td><td class="cel">${esc(u.email)}</td><td><span class="tag ${{ pendente: 'pend', liberado: 'ok' }[u.status] || ''}">${{ pendente: 'Aguardando', liberado: 'Liberado', recusado: 'Bloqueado' }[u.status]}</span></td><td><div class="ac">${u.status !== 'liberado' ? `<button class="bt peq" data-dec="liberado" data-u="${esc(u.uid)}">Liberar</button>` : ''}${u.status !== 'recusado' ? `<button class="bt sec peq" data-dec="recusado" data-u="${esc(u.uid)}">${u.status === 'pendente' ? 'Recusar' : 'Bloquear'}</button>` : ''}</div></td></tr>`).join('')}</tbody></table></div>` : '<p class="vazio">Ninguém se cadastrou ainda.</p>'}</div>`;
  $$('[data-dec]').forEach(b => b.onclick = async () => { b.disabled = true; try { if(MODO === 'demo'){ USERS.find(u => u.uid === b.dataset.u).status = b.dataset.dec; desenhar(); } else await Acesso.decidir(b.dataset.u, b.dataset.dec); } catch(e){ avisar(erroPt(e)); b.disabled = false; } });
}

/* ================= detalhe ================= */
async function detalhe(v){
  const d = $('#det'), f = faltamFotos(v);
  d.innerHTML = `<h2>${esc(v.respostas.designador)}</h2><p class="leve">${esc(v.coordenador)}, em ${dmh(v.quando)}</p>
    <dl class="ficha">${TODAS.filter(p => p.id !== 'designador' && v.respostas[p.id] != null).map(p => `<div><dt>${esc(p.t)}</dt><dd>${esc(v.respostas[p.id])}</dd></div>`).join('')}</dl>
    ${v.fotos.length ? '<div class="fs">Carregando as fotos…</div>' : ''}${f.length ? `<p class="nota2">Faltam: ${f.map(p => esc(p.t.replace('Foto ', ''))).join(', ')}.</p>` : ''}
    <div class="ac">${S.gestor ? '<button class="bt sec" id="exc">Excluir</button>' : f.length ? `<a class="bt sec" href="#fotos/${esc(v.id)}" id="jf">Juntar fotos</a>` : ''}<button class="bt" id="fec">Fechar</button></div>`;
  if(!d.open) d.showModal(); d.scrollTop = 0; $('#fec').onclick = () => d.close(); d.onclick = e => { if(e.target === d) d.close(); }; if($('#jf')) $('#jf').onclick = () => d.close();
  if($('#exc')) $('#exc').onclick = async () => { if(!confirm(`Excluir a validação ${v.respostas.designador} com as fotos? Não dá para desfazer.`)) return; try { await Acesso.excluir(v); d.close(); avisar('Validação excluída.'); } catch(e){ avisar(erroPt(e)); } };
  const fs = $('.fs', d); if(!fs) return;
  try { const o = await Acesso.fotos(v); if(!fs.isConnected) return; fs.innerHTML = v.fotos.filter(k => o[k]).map(k => { const u = urlFoto(o[k]), t = esc((PORID[k] || { t: k }).t); return `<figure><a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${t}"></a><figcaption>${t}</figcaption></figure>`; }).join('') || (MODO === 'demo' ? 'Os dados de exemplo não têm fotos.' : ''); }
  catch(e){ fs.textContent = 'Não foi possível carregar as fotos. ' + erroPt(e); }
}
app.addEventListener('click', e => { const per = e.target.closest('[data-per]'), vl = e.target.closest('[data-val]');
  if(per){ periodo = +per.dataset.per; painel(); } else if(vl && !e.target.closest('a')){ const v = VALS.find(v => v.id === vl.dataset.val); if(v) detalhe(v); } });

/* ================= início ================= */
let chave = '';
desenhar();
Acesso.observar(s => {
  S = s; const ok = s.estado === 'liberado';
  EU = !ok || s.gestor ? null : s.demo ? { uid: 'demo0', nome: DEMO_USUARIOS[0].nome } : { uid: s.user.uid, nome: s.dados.nome };
  const k = ok ? (s.gestor ? 'g' : 's' + EU.uid) : '';
  if(k && k === chave && VALS && ['nova', 'fotos', 'fim'].includes(telaAnt)) return;   // mesma pessoa, no meio do preenchimento
  if(k !== chave){ chave = k; if(k) assinar(); else { offs.forEach(f => f && f()); offs = []; VALS = null; F = null; telaAnt = ''; } }
  desenhar();
});
