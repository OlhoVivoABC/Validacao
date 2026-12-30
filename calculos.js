const TODAS = GRUPOS.flatMap(g => g.perguntas);
const PORID = Object.fromEntries(TODAS.map(p => [p.id, p]));
const FOTOS = TODAS.filter(p => p.tipo === 'foto');
const visivel = (p, r) => (!p.se || r[p.se.id] === p.se.v) && (!p.so || (EU && EU.papel === p.so));
// só entra na base o que o coordenador lançou ou aprovou
const situ = v => v.situacao || 'aprovada';
const naBase = v => situ(v) === 'aprovada', aguarda = v => situ(v) === 'aguardando', devolvida = v => situ(v) === 'devolvida';
const corDe = v => (MOTIVOS.find(m => m.o === v.respostas.motivo) || MOTIVOS[0]).cor;
// a potência é campo aberto: aproveita o número, se houver ("-24,5 dBm" vira -24.5)
function dbm(t){ const m = String(t || '').replace(',', '.').replace(/[−–]/g, '-').match(/-?\d+(\.\d+)?/); if(!m) return null; const n = -Math.abs(+m[0]); return n >= -60 ? n : null; }
// força do sinal na escala do medidor: -40 dBm = 0, -10 dBm = 1
const forca = n => n == null ? 0 : Math.min(1, Math.max(.04, (n + 40) / 30));
const faltamFotos = v => v.respostas.visita === 'Sim' ? FOTOS.filter(p => !v.fotos.includes(p.id)) : [];
function inicioSemana(d){ const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
const conta = (vs, k, o) => vs.filter(v => v.respostas[k] === o).length;
