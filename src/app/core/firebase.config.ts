/**
 * Configuração do app web do Firebase (Console > Configurações do projeto > Seus apps).
 * Esses valores não são segredo: quem protege os dados são as regras em firestore.rules.
 *
 * Com projectId "demo-..." o app usa os emuladores locais (npm run emulators) e não precisa de projeto real.
 */
export const firebaseConfig = {
  apiKey: 'demo-key',
  authDomain: 'demo-aqyro.firebaseapp.com',
  projectId: 'demo-aqyro',
  storageBucket: '',
  messagingSenderId: '',
  appId: 'demo-app',
};

/** Senha dos perfis de exemplo do emulador (scripts/seed.mjs). Só existe no emulador local. */
export const DEMO_PASSWORD = 'aqyro-demo-123';
