/* Login, liberação de acesso e guarda das validações.
   nuvem     = Firebase configurado (uso normal)
   demo      = endereço terminado em ?exemplo: dados inventados, sem login e sem tocar no banco
   semconfig = publicado sem configurar: não abre nada */
const MODO = new URLSearchParams(location.search).has('exemplo') ? 'demo' : firebaseConfig.apiKey && firebaseConfig.projectId ? 'nuvem'
  : (window.DEMO || location.protocol==='file:' || ['localhost','127.0.0.1'].includes(location.hostname)) ? 'demo' : 'semconfig';
let auth=null, db=null;
if(MODO==='nuvem'){ firebase.initializeApp(firebaseConfig); auth=firebase.auth(); db=firebase.firestore(); auth.languageCode='pt-BR'; }

const Acesso = {
  nome:'', _off:null,
  // chama cb({estado, user, gestor}) sempre que a situação muda
  // estados: fora, verificar, pendente, recusado, liberado, semconfig, erro
  observar(cb){
    if(MODO==='demo') return cb({estado:'liberado',gestor:false,demo:true,user:null});
    if(MODO==='semconfig') return cb({estado:'semconfig'});
    auth.onAuthStateChanged(u=>this._situacao(u,cb));
    this._cb=cb;
  },
  async _situacao(u,cb){
    if(this._off){this._off();this._off=null}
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
    this._off=ref.onSnapshot(d=>{
      const s=d.exists?d.data().status:'recusado';
      cb({estado:['liberado','pendente'].includes(s)?s:'recusado',gestor:false,user:u,dados:d.data()});
    },e=>cb({estado:'erro',user:u,erro:e}));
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

  /* ---------- validações ---------- */
  // coordenador recebe as suas; gestor recebe todas dos últimos DIAS_GESTOR dias
  observarVals(uid,cb,err){
    if(MODO==='demo'){ this._demo=()=>cb(DEMO_VALS.filter(v=>!uid||v.uid===uid)); this._demo(); return ()=>{}; }
    const c=db.collection('validacoes'), q=uid ? c.where('uid','==',uid) : c.where('criadoEm','>=',new Date(Date.now()-DIAS_GESTOR*864e5));
    return q.onSnapshot(s=>cb(s.docs.map(d=>{const x=d.data({serverTimestamps:'estimate'});return {...x,id:d.id,quando:x.criadoEm.toDate()}})),err);
  },
  // tudo ou nada: a validação e as fotos entram juntas
  async lancar(v,fotos){
    const id=v.uid+'_'+v.envio;
    if(MODO==='demo'){ DEMO_VALS.push({...v,id,quando:new Date()}); DEMO_FOTOS[id]=fotos; this._demo&&this._demo(); return; }
    if(!navigator.onLine) throw Object.assign(new Error('offline'),{code:'unavailable'});
    const ref=db.collection('validacoes').doc(id);
    await db.runTransaction(async t=>{
      if((await t.get(ref)).exists) return; // mesmo envio: já tinha chegado
      t.set(ref,{...v,criadoEm:firebase.firestore.FieldValue.serverTimestamp()});
      for(const k of v.fotos) t.set(ref.collection('fotos').doc(k),{b:firebase.firestore.Blob.fromUint8Array(fotos[k])});
    });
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
