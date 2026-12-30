/* Dados inventados, usados só no endereço terminado em ?exemplo. */
const DEMO_EQUIPE = [], DEMO_USUARIOS = [], DEMO_VALS = [], DEMO_FOTOS = {}, DEMO_PESSOA = {};
if(MODO==='demo') (()=>{
  const co=['A','B','C'].map((l,i)=>({email:`coord${i+1}@teste.com`,nome:'Coordenador Exemplo '+l,papel:'coordenador',gerencia:'Exemplo '+(i<2?1:2),coord:''}));
  const su=[1,2,3,4,5,6,7].map(n=>({email:`sup${n}@teste.com`,nome:'Supervisor Exemplo '+n,papel:'supervisor',gerencia:'',coord:co[(n-1)%3].email}));
  DEMO_EQUIPE.push(...co,...su);
  [...co,...su].slice(0,9).forEach((e,i)=>DEMO_USUARIOS.push({uid:'d'+i,nome:e.nome,email:e.email,status:i<8?'liberado':'pendente',emailConfirmado:i<8}));
  DEMO_USUARIOS.push({uid:'d99',nome:'Cadastro Exemplo',email:'novo@teste.com',status:'pendente',emailConfirmado:false});
  const pes=e=>{const c=e.coord?co.find(c=>c.email===e.coord):e; return {uid:DEMO_USUARIOS.find(u=>u.email===e.email).uid,email:e.email,nome:e.nome,papel:e.papel,coord:c.email,coordNome:c.nome}};
  DEMO_PESSOA.sup=pes(su[0]); DEMO_PESSOA.coo=pes(co[0]);
  let s=23, volta=0; const r=()=>(s=(s*16807)%2147483647)/2147483647, quem=[co[0],co[1],co[2],su[0],su[1],su[2],su[3],su[0]].map(pes);
  for(let i=0;i<64;i++){
    const p0=quem[Math.floor(r()*8)], sup=p0.papel==='supervisor', x=r(), motivo=MOTIVOS[x<.4?1:x<.75?0:2].o, acs=r()<.7, visita=r()<.4, p=motivo===MOTIVOS[1].o?-27-r()*8:-17-r()*9;
    const resp={designador:'EXEMPLO-'+(1000+i*7),motivo,potencia:r()<.06?'sem sinal':p.toFixed(1).replace('.',','),autenticacao:motivo===MOTIVOS[0].o||r()<.3?'Aberta':'Fechada',acs:acs?'Sim':'Não',visita:visita?'Sim':'Não'};
    if(acs) Object.assign(resp,{fabricante:'Fabricante '+'XYZ'[Math.floor(r()*3)],modelo:'Modelo '+(1+Math.floor(r()*4)),sn:'SN'+(500000+i*331)});
    const situacao=!sup||i>16?'aprovada':p0.email===su[0].email&&!volta++?'devolvida':'aguardando';
    DEMO_VALS.push({id:'demo'+i,uid:p0.uid,coordenador:p0.coordNome,coordEmail:p0.coord,supervisor:sup?p0.nome:'',situacao,devolucao:situacao==='devolvida'?'Potência não confere com a medição do Power Meter.':'',respostas:resp,fotos:visita&&r()<.7?FOTOS.map(p=>p.id):[],envio:'d'+i,quando:new Date(Date.now()-i*i*18e5-i*2e7-36e5)});
  }
})();
