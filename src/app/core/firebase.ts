import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { demoConfig, firebaseConfig } from './firebase.config';

/**
 * Rodando em localhost = desenvolvimento com os emuladores do Firebase (dados de exemplo, sem tocar no projeto real).
 * Para testar localhost contra o Firebase de verdade, abra com ?real=1.
 */
const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !new URLSearchParams(location.search).has('real');
export const usingEmulators = local;

export const app = initializeApp(local ? demoConfig : firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

if (usingEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
