/* ============================================================
   AS PERGUNTAS
   t     texto da pergunta          op    opções de resposta
   tipo  'texto', 'foto' ou 'fixo' (nome do cadastro)
   so    só aparece para esse papel
   se    só aparece quando outra pergunta tem aquela resposta
   lista opções longas, uma embaixo da outra
   Pode mudar os textos. Não mude o "id" de uma pergunta que já
   tem validação lançada: é ele que liga a pergunta ao histórico.
   ============================================================ */
const MOTIVOS = [ // nome e cor nos gráficos
  { o: 'Não Autenticado', cor: '#ffffff' },
  { o: 'Potência OLT Atenuada', cor: '#ffc83d' },
  { o: 'Equipamento Não Aprovisionado', cor: '#ff86cb' }
];
const SN = ['Sim', 'Não'];
const NA_ACS = { id: 'acs', v: 'Sim' }, NA_VISITA = { id: 'visita', v: 'Sim' };

const GRUPOS = [
  { id: 'info', nome: 'Informações da certificação', perguntas: [
    { id: 'designador',   t: 'Designador', tipo: 'texto', max: 60, maiuscula: true },
    { id: 'supervisor',   t: 'Supervisor', tipo: 'fixo', so: 'supervisor' },
    { id: 'coordenador',  t: 'Coordenador', tipo: 'fixo' },
    { id: 'motivo',       t: 'Motivo', op: MOTIVOS.map(m => m.o), lista: true },
    { id: 'potencia',     t: 'Potência atual', tipo: 'texto', max: 30, medidor: true, dica: 'Exemplo: -24,5' },
    { id: 'autenticacao', t: 'Autenticação', op: ['Aberta', 'Fechada'] },
    { id: 'acs',          t: 'Equipamento na ACS?', op: SN },
    { id: 'fabricante',   t: 'Fabricante', tipo: 'texto', max: 40, sugere: true, se: NA_ACS },
    { id: 'modelo',       t: 'Modelo',     tipo: 'texto', max: 40, sugere: true, se: NA_ACS },
    { id: 'sn',           t: 'S/N',        tipo: 'texto', max: 40, maiuscula: true, se: NA_ACS }
  ]},
  { id: 'visita', nome: 'Visita', perguntas: [
    { id: 'visita',       t: 'Necessário visita no local?', op: SN },
    { id: 'f_frente',     t: 'Foto HGU frente',           tipo: 'foto', se: NA_VISITA },
    { id: 'f_conector',   t: 'Foto HGU conector',         tipo: 'foto', se: NA_VISITA },
    { id: 'f_sn',         t: 'Foto HGU S/N',              tipo: 'foto', se: NA_VISITA },
    { id: 'f_powermeter', t: 'Foto Power Meter sinal',    tipo: 'foto', se: NA_VISITA },
    { id: 'f_magictool',  t: 'Foto sinal Magictool WEB',  tipo: 'foto', se: NA_VISITA }
  ]}
];
