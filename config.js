/* Cole aqui os dados do seu projeto Firebase (passo 4 do LEIA-ME).
   Estes valores são públicos por natureza: quem protege os dados
   são as regras do arquivo firestore.rules. */
const firebaseConfig = {
  apiKey: "AIzaSyBM3WI0pCC90Ty7249l9_6QB2Un5iXRM38",
  authDomain: "validacao-certificacao.firebaseapp.com",
  projectId: "validacao-certificacao",
  storageBucket: "validacao-certificacao.firebasestorage.app",
  messagingSenderId: "800298376713",
  appId: "1:800298376713:web:dfad6fa0eaa2bf307a62d8"
};

// E-mail do gestor: vê tudo e libera os acessos.
// Se trocar aqui, troque também no firestore.rules.
const EMAIL_GESTOR = "olhovivoabcmogi@gmail.com";
const NOME_SITE = "Validação Certificação Vivo";
