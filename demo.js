/* Dados inventados, usados só no endereço terminado em ?exemplo. */
const DEMO_USUARIOS = ['A','B','C'].map((l,i)=>({uid:'demo'+i,nome:'Coordenador Exemplo '+l,email:`exemplo${i+1}@teste.com`,status:'liberado',emailConfirmado:true}));
DEMO_USUARIOS.push({uid:'demo9',nome:'Cadastro Exemplo',email:'novo@teste.com',status:'pendente',emailConfirmado:false});
const DEMO_VALS = [], DEMO_FOTOS = {};
if(MODO==='demo') (()=>{
  let s=23; const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<64;i++){
    const u=Math.floor(r()*3), x=r(), motivo=MOTIVOS[x<.4?1:x<.75?0:2].o, acs=r()<.7, visita=r()<.4, p=motivo===MOTIVOS[1].o?-27-r()*8:-17-r()*9;
    const resp={designador:'EXEMPLO-'+(1000+i*7),motivo,potencia:r()<.06?'sem sinal':p.toFixed(1).replace('.',','),autenticacao:motivo===MOTIVOS[0].o||r()<.3?'Aberta':'Fechada',acs:acs?'Sim':'Não',visita:visita?'Sim':'Não'};
    if(acs) Object.assign(resp,{fabricante:'Fabricante '+'XYZ'[Math.floor(r()*3)],modelo:'Modelo '+(1+Math.floor(r()*4)),sn:'SN'+(500000+i*331)});
    DEMO_VALS.push({id:'demo'+i,uid:'demo'+u,coordenador:DEMO_USUARIOS[u].nome,respostas:resp,fotos:visita&&r()<.7?FOTOS.map(p=>p.id):[],envio:'d'+i,quando:new Date(Date.now()-i*i*18e5-i*2e7-36e5)});
  }
})();
