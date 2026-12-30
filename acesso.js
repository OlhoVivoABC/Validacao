/* Login, liberação de acesso e guarda das validações.
   nuvem     = Firebase configurado (uso normal)
   demo      = endereço terminado em ?exemplo: dados inventados, sem login e sem tocar no banco
   semconfig = publicado sem configurar: não abre nada */
const MODO = new URLSearchParams(location.search).has('exemplo') ? 'demo' : firebaseConfig.apiKey && firebaseConfig.projectId ? 'nuvem'
  : (window.DEMO || location.protocol==='file:' || ['localhost','127.0.0.1'].includes(location.hostname)) ? 'demo' : 'semconfig';
let auth=null, db=null;
if(MODO==='nuvem'){ firebase.initializeApp(firebaseConfig); auth=firebase.auth(); db=firebase.firestore(); auth.languageCode='pt-BR'; }

const Acesso = {
  nome:'', _offs:[], _solta(){ this._offs.forEach(f=>f()); this._offs=[]; },
  // chama cb({estado, user, gestor}) sempre que a situação muda
  // estados: fora, verificar, pendente, recusado, semequipe, liberado, semconfig, erro
  observar(cb){
    if(MODO==='demo') return cb({estado:'liberado',gestor:false,demo:true,pessoa:DEMO_PESSOA.coo});
    if(MODO==='semconfig') return cb({estado:'semconfig'});
    auth.onAuthStateChanged(u=>this._situacao(u,cb));
    this._cb=cb;
  },
  async _situacao(u,cb){
    this._solta();
    if(!u) return cb({estado:'fora'});
    if(u.email.toLowerCase()===EMAIL_GESTOR.toLowerCase()){
      if(!u.emailVerified) return cb({estado:'verificar',user:u});
      await u.getIdToken(true).catch(()=>{});
      return cb({estado:'liberado',gestor:true,user:u});
    }
    const ref=db.collection('usuarios').doc(u.uid);
    try{
      if(u.emailVerified) await u.getIdToken(true);
      const d=await ref.get();
      if(!d.exists) await ref.set({nome:(this.nome||u.email.split('@')[0]).slice(0,80),email:u.email,status:'pendente',emailConfirmado:!!u.emailVerified,criadoEm:firebase.firestore.FieldValue.serverTimestamp()});
      else if(u.emailVerified && !d.data().emailConfirmado) await ref.update({emailConfirmado:true});
    }catch(e){ return cb({estado:'erro',user:u,erro:e}); }
    if(auth.currentUser!==u) return;
    const erro=e=>cb({estado:'erro',user:u,erro:e}), eq=db.collection('equipe'), email=u.email.toLowerCase();
    let status='', eu, chefe, offChefe=null, deQuem='';
    const conta=()=>{ // o papel vem da lista da equipe; o coordenador do supervisor também
      if(status!=='liberado') return cb({estado:status==='pendente'?status:'recusado',gestor:false,user:u});
      if(eu===undefined) return;
      if(!eu) return cb({estado:'semequipe',user:u});
      if(eu.papel==='leitor') return cb({estado:'leitor',user:u});
      const sup=eu.papel==='supervisor'; if(sup && chefe===undefined) return;
      cb({estado:'liberado',gestor:false,user:u,pessoa:{uid:u.uid,email,nome:eu.nome,papel:eu.papel,coord:sup?eu.coord:email,coordNome:sup?chefe:eu.nome}});
    };
    this._offs=[()=>offChefe&&offChefe(), ref.onSnapshot(d=>{
      const antes=status; status=d.exists?d.data().status:'recusado';
      if(status==='liberado' && antes!=='liberado') this._offs.push(eq.doc(email).onSnapshot(d=>{
        eu=d.exists?d.data():null; const c=eu&&eu.papel==='supervisor'?eu.coord:'';
        if(c!==deQuem){ deQuem=c; chefe=undefined; if(offChefe){offChefe();offChefe=null}
          if(c) offChefe=eq.doc(c).onSnapshot(x=>{ chefe=x.exists?x.data().nome:''; conta(); },erro); }
        conta();
      },erro));
      conta();
    },erro)];
  },
  entrar:(email,senha)=>auth.signInWithEmailAndPassword(email,senha),
  async cadastrar(nome,email,senha){ this.nome=nome; const c=await auth.createUserWithEmailAndPassword(email,senha); await c.user.sendEmailVerification().catch(()=>{}); },
  async conferirEmail(){ const u=auth.currentUser; await u.reload(); if(auth.currentUser.emailVerified){await this._situacao(auth.currentUser,this._cb);return true} return false },
  reenviar:()=>auth.currentUser.sendEmailVerification(),
  esqueci:email=>auth.sendPasswordResetEmail(email),
  sair:()=>MODO==='nuvem'?auth.signOut():Promise.resolve(),

  /* ---------- gestor ---------- */
  usuarios:(cb,err)=>db.collection('usuarios').onSnapshot(s=>cb(s.docs.map(d=>({uid:d.id,...d.data()}))),err),
  decidir:(uid,status)=>db.collection('usuarios').doc(uid).update({status,decididoEm:firebase.firestore.FieldValue.serverTimestamp()}),

  // a lista da equipe fica no banco, nunca nos arquivos do site, que são públicos
  equipe(cb,err){ if(MODO==='demo'){ cb(DEMO_EQUIPE); return ()=>{}; } return db.collection('equipe').onSnapshot(s=>cb(s.docs.map(d=>({email:d.id,...d.data()}))),err); },
  async salvarPessoa({email,nome,papel,gerencia,coord},abertas=[],coordNome=''){
    const p={nome,papel,gerencia,coord};
    if(MODO==='demo'){ const e=DEMO_EQUIPE.find(x=>x.email===email); e?Object.assign(e,p):DEMO_EQUIPE.push({email,...p}); abertas.forEach(v=>Object.assign(v,{coordEmail:coord,coordenador:coordNome})); return; }
    const b=db.batch(); b.set(db.collection('equipe').doc(email),p);
    abertas.forEach(v=>b.update(db.collection('validacoes').doc(v.id),{coordEmail:coord,coordenador:coordNome})); await b.commit();
  },
  async tirarPessoa(email){ if(MODO==='demo'){ DEMO_EQUIPE.splice(DEMO_EQUIPE.findIndex(x=>x.email===email),1); return; } await db.collection('equipe').doc(email).delete(); },

  /* ---------- validações ---------- */
  // supervisor recebe as suas, coordenador as da equipe dele, gestor todas dos últimos DIAS_GESTOR dias
  observarVals(eu,cb,err){
    const [campo,valor]=!eu?[]:eu.papel==='supervisor'?['uid',eu.uid]:['coordEmail',eu.email];
    if(MODO==='demo'){ this._demo=()=>cb(DEMO_VALS.filter(v=>!eu||v[campo]===valor)); this._demo(); return ()=>{}; }
    const c=db.collection('validacoes'), q=eu ? c.where(campo,'==',valor) : c.where('criadoEm','>=',new Date(Date.now()-DIAS_GESTOR*864e5));
    return q.onSnapshot(s=>cb(s.docs.map(d=>{const x=d.data({serverTimestamps:'estimate'});return {...x,id:d.id,quando:x.criadoEm.toDate()}})),err);
  },
  // tudo ou nada: a validação e as fotos entram juntas. Ao corrigir, a devolvida (antiga) sai no mesmo passo
  async lancar(v,fotos,antiga){
    const id=v.uid+'_'+v.envio;
    if(MODO==='demo'){ if(antiga) DEMO_VALS.splice(DEMO_VALS.findIndex(x=>x.id===antiga.id),1); DEMO_VALS.push({...v,id,quando:new Date()}); DEMO_FOTOS[id]=fotos; this._demo&&this._demo(); return; }
    if(!navigator.onLine) throw Object.assign(new Error('offline'),{code:'unavailable'});
    const ref=db.collection('validacoes').doc(id);
    await db.runTransaction(async t=>{
      if((await t.get(ref)).exists) return; // mesmo envio: já tinha chegado
      t.set(ref,{...v,criadoEm:firebase.firestore.FieldValue.serverTimestamp()});
      for(const k of v.fotos) t.set(ref.collection('fotos').doc(k),{b:firebase.firestore.Blob.fromUint8Array(fotos[k])});
      if(antiga){ const a=db.collection('validacoes').doc(antiga.id); antiga.fotos.forEach(k=>t.delete(a.collection('fotos').doc(k))); t.delete(a); }
    });
  },
  // o coordenador confere: sem motivo, aprova; com motivo, devolve ao supervisor
  async conferir(v,motivo){
    const m={situacao:motivo?'devolvida':'aprovada',devolucao:motivo};
    if(MODO==='demo'){ Object.assign(DEMO_VALS.find(x=>x.id===v.id),m,{decididoEm:new Date()}); return this._demo(); }
    if(!navigator.onLine) throw Object.assign(new Error('offline'),{code:'unavailable'});
    await db.collection('validacoes').doc(v.id).update({...m,decididoEm:firebase.firestore.FieldValue.serverTimestamp()});
  },
  // fotos da visita que ficaram para depois
  async juntarFotos(v,fotos){
    if(MODO==='demo'){ const d=DEMO_VALS.find(x=>x.id===v.id); d.fotos=[...new Set([...d.fotos,...Object.keys(fotos)])]; DEMO_FOTOS[v.id]={...DEMO_FOTOS[v.id],...fotos}; return this._demo(); }
    if(!navigator.onLine) throw Object.assign(new Error('offline'),{code:'unavailable'});
    const ref=db.collection('validacoes').doc(v.id);
    await db.runTransaction(async t=>{
      const tem=(await t.get(ref)).data().fotos, novas=Object.keys(fotos).filter(k=>!tem.includes(k)); if(!novas.length) return;
      t.update(ref,{fotos:[...tem,...novas]});
      for(const k of novas) t.set(ref.collection('fotos').doc(k),{b:firebase.firestore.Blob.fromUint8Array(fotos[k])});
    });
  },
  async fotos(v){ // {chave: Uint8Array}
    if(MODO==='demo') return DEMO_FOTOS[v.id]||{};
    const s=await db.collection('validacoes').doc(v.id).collection('fotos').get(), o={};
    s.docs.forEach(d=>o[d.id]=d.data().b.toUint8Array()); return o;
  },
  async excluir(v){
    if(MODO==='demo'){ DEMO_VALS.splice(DEMO_VALS.findIndex(x=>x.id===v.id),1); return this._demo(); }
    const ref=db.collection('validacoes').doc(v.id), b=db.batch();
    v.fotos.forEach(k=>b.delete(ref.collection('fotos').doc(k))); b.delete(ref); await b.commit();
  }
};
const DIAS_GESTOR=90;

/* Rascunho guardado no próprio aparelho: se cair a conexão ou fechar a página, nada se perde */
const Rascunho = {
  _m:{},
  _op(op,k,v){ return new Promise((ok,er)=>{ const q=indexedDB.open('validacao-certificacao',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('r'); q.onerror=()=>er(q.error);
    q.onsuccess=()=>{ const s=q.result.transaction('r',op==='get'?'readonly':'readwrite').objectStore('r'), r=op==='put'?s.put(v,k):s[op](k);
      r.onsuccess=()=>{ok(r.result);q.result.close()}; r.onerror=()=>er(r.error); }; }); },
  async ler(k){ try{ return await this._op('get',k) }catch(e){ return this._m[k] } },
  async gravar(k,v){ try{ await this._op('put',k,v) }catch(e){ this._m[k]=v } },
  async apagar(k){ delete this._m[k]; try{ await this._op('delete',k) }catch(e){} }
};

function erroPt(e){
  return ({'auth/invalid-email':'E-mail inválido.','auth/email-already-in-use':'Este e-mail já tem cadastro. Use "Entrar".','auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.',
    'auth/password-does-not-meet-requirements':'A senha não atende às regras de segurança do site.',
    'auth/invalid-credential':'E-mail ou senha incorretos.','auth/invalid-login-credentials':'E-mail ou senha incorretos.','auth/wrong-password':'E-mail ou senha incorretos.','auth/user-not-found':'E-mail ou senha incorretos.',
    'auth/too-many-requests':'Muitas tentativas. Aguarde alguns minutos.','auth/network-request-failed':'Sem conexão com o servidor de login.','auth/operation-not-allowed':'O login por e-mail e senha ainda não foi ativado no Firebase.',
    'auth/user-disabled':'Este acesso foi desativado.','unavailable':'Sem conexão com o servidor.','permission-denied':'Sem permissão. Confira se as regras do firestore.rules foram publicadas.','resource-exhausted':'Limite diário gratuito do Firebase atingido.'})[e&&e.code] || (e&&e.message) || 'Algo deu errado.';
}
