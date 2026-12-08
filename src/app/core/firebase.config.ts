/**
 * Configuração do app web do Firebase (Console > Configurações do projeto > Seus apps).
 * Esses valores não são segredo: quem protege os dados são as regras em firestore.rules.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyBy5mQLcVdaRmPm5aq0G4Xxj8YhV-M44S4',
  authDomain: 'aqyro-2c8fb.firebaseapp.com',
  projectId: 'aqyro-2c8fb',
  storageBucket: 'aqyro-2c8fb.firebasestorage.app',
  messagingSenderId: '1056626027817',
  appId: '1:1056626027817:web:97f8fab9fec0109ff25b38',
};

/** Em localhost o app usa os emuladores (npm run emulators), com este projeto de mentira. */
export const demoConfig = {
  apiKey: 'demo-key',
  authDomain: 'demo-aqyro.firebaseapp.com',
  projectId: 'demo-aqyro',
  appId: 'demo-app',
};

/** Senha dos perfis de exemplo do emulador (scripts/seed.mjs). Só existe no emulador local. */
export const DEMO_PASSWORD = 'aqyro-demo-123';
