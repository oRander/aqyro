// Testa as regras do Firestore contra o emulador, logando como perfis de exemplo de verdade.
// Uso: com "npm run emulators" rodando e "npm run seed" feito, rode "npm run test:rules".
import { initializeApp, setLogLevel } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import {
  arrayUnion, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, increment, query,
  serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';

const app = initializeApp({ projectId: 'demo-aqyro', apiKey: 'demo-key' });
setLogLevel('silent');
const auth = getAuth(app);
const db = getFirestore(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
connectFirestoreEmulator(db, '127.0.0.1', 8080);

let failures = 0;
const created = [];
const newPost = () => { const r = doc(collection(db, 'posts')); created.push(r); return r; };
async function expect(name, shouldPass, fn) {
  let ok;
  try { await fn(); ok = true; } catch (e) { ok = false; if (shouldPass) console.log('   ', e.code ?? e.message); }
  const good = ok === shouldPass;
  if (!good) failures++;
  console.log(`${good ? 'OK  ' : 'FAIL'} ${shouldPass ? 'permite' : 'bloqueia'}: ${name}`);
}

async function login(handle) {
  await signInWithEmailAndPassword(auth, `${handle}@exemplo.local`, 'aqyro-demo-123');
  const uid = auth.currentUser.uid;
  const me = (await getDoc(doc(db, 'users', uid))).data();
  const snap = { uid, handle: me.handle, name: me.name, avatarUrl: me.avatarUrl, accountType: me.accountType, category: me.category, verified: me.verified };
  return { uid, snap };
}
const uidOf = async (h) => (await getDoc(doc(db, 'handles', h))).data().uid;
const basePost = (uid, snap, extra = {}) => ({
  authorId: uid, author: snap, content: 'teste', gameSlug: null, communityId: null, communityName: null,
  visibility: 'public', isReply: false, parentId: null, kind: 'POST', lfgSlots: null, lfgMode: null,
  likedBy: [], replyCount: 0, createdAt: serverTimestamp(), ...extra,
});

// ---- Dudu: não é membro do Squad da Madrugada (privado) ----
let { uid, snap } = await login('duducasual');
const squad = 'squad-da-madrugada-x7k2pq9m';

await expect('feed público', true, () => getDocs(query(collection(db, 'posts'), where('visibility', '==', 'public'), where('isReply', '==', false))));
await expect('ler posts do grupo privado sem ser membro', false, () =>
  getDocs(query(collection(db, 'posts'), where('communityId', '==', squad), where('visibility', '==', 'private'), where('isReply', '==', false))));
await expect('listar membros do grupo privado sem ser membro', false, () => getDocs(collection(db, 'communities', squad, 'members')));
await expect('postar no grupo privado sem ser membro', false, () =>
  setDoc(newPost(), basePost(uid, snap, { communityId: squad, communityName: 'Squad da Madrugada', visibility: 'private' })));
await expect('postar normal', true, () => setDoc(newPost(), basePost(uid, snap)));
await expect('postar se passando por outra pessoa', false, () =>
  setDoc(newPost(), basePost(uid, { ...snap, name: 'Luna Vex', verified: true })));
await expect('postar com autorId de outra pessoa', false, async () =>
  setDoc(newPost(), basePost(await uidOf('lunavex'), snap)));
await expect('se marcar como verificado', false, () => updateDoc(doc(db, 'users', uid), { verified: true }));
await expect('roubar o @ de outra pessoa', false, () => updateDoc(doc(db, 'users', uid), { handle: 'lunavex', handleLower: 'lunavex' }));
await expect('mudar a própria bio', true, () => updateDoc(doc(db, 'users', uid), { bio: 'bio nova' }));

const mari = await uidOf('mari_coop');
const rating = { raterId: uid, ratedId: mari, rater: snap, chill: 5, teaching: 5, skill: 5, communication: 5, comment: null, updatedAt: serverTimestamp() };
await expect('avaliar outra pessoa (nota 1 a 5)', true, () => setDoc(doc(db, 'ratings', `${uid}_${mari}`), rating));
await expect('avaliar com nota 10', false, () => setDoc(doc(db, 'ratings', `${uid}_${mari}`), { ...rating, skill: 10 }));
await expect('avaliar a si mesmo', false, () => setDoc(doc(db, 'ratings', `${uid}_${uid}`), { ...rating, ratedId: uid }));
const arena = await uidOf('arenabet');
await expect('avaliar perfil comercial', false, () => setDoc(doc(db, 'ratings', `${uid}_${arena}`), { ...rating, ratedId: arena }));
await expect('avaliar em nome de outra pessoa', false, () => setDoc(doc(db, 'ratings', `${mari}_${uid}`), { ...rating, raterId: mari, ratedId: uid }));

const feed = await getDocs(query(collection(db, 'posts'), where('visibility', '==', 'public'), where('isReply', '==', false)));
const target = feed.docs.find((d) => !d.data().likedBy.includes(uid));
await expect('curtir um post', true, () => updateDoc(target.ref, { likedBy: arrayUnion(uid) }));
await expect('curtir em nome de outra pessoa', false, () => updateDoc(target.ref, { likedBy: arrayUnion(mari) }));
await expect('editar o texto do post dos outros', false, () => updateDoc(target.ref, { content: 'hackeado' }));
const luna = await uidOf('lunavex');
if ((await getDoc(doc(db, 'follows', `${uid}_${luna}`))).exists()) {
  await expect('deixar de seguir', true, () => deleteDoc(doc(db, 'follows', `${uid}_${luna}`)));
}
await expect('seguir alguém', true, () => setDoc(doc(db, 'follows', `${uid}_${luna}`), { followerId: uid, followedId: luna, createdAt: serverTimestamp() }));
await expect('criar "segue" em nome de outra pessoa', false, () =>
  setDoc(doc(db, 'follows', `${mari}_${uid}`), { followerId: mari, followedId: uid, createdAt: serverTimestamp() }));

await expect('inflar o contador de membros sem entrar', false, () => updateDoc(doc(db, 'communities', 'terror-coop'), { memberCount: increment(1) }));
if ((await getDoc(doc(db, 'communities', 'deep-rock-br', 'members', uid))).exists()) {
  await expect('sair de uma comunidade', true, async () => {
    const b = writeBatch(db);
    b.delete(doc(db, 'communities', 'deep-rock-br', 'members', uid));
    b.update(doc(db, 'communities', 'deep-rock-br'), { memberCount: increment(-1) });
    await b.commit();
  });
}
await expect('entrar numa comunidade', true, async () => {
  const b = writeBatch(db);
  b.set(doc(db, 'communities', 'deep-rock-br', 'members', uid), { uid, communityId: 'deep-rock-br', role: 'MEMBER', user: snap, joinedAt: serverTimestamp() });
  b.update(doc(db, 'communities', 'deep-rock-br'), { memberCount: increment(1) });
  await b.commit();
});
await expect('entrar como dono de comunidade dos outros', false, async () => {
  const b = writeBatch(db);
  b.set(doc(db, 'communities', 'terror-coop', 'members', uid), { uid, communityId: 'terror-coop', role: 'OWNER', user: snap, joinedAt: serverTimestamp() });
  b.update(doc(db, 'communities', 'terror-coop'), { memberCount: increment(1) });
  await b.commit();
});

// ---- catálogo de jogos aberto ----
const newGame = (uid, extra = {}) => ({
  name: 'Jogo Teste', shortName: 'JT', genre: 'Coop', color: '#3fa7c9', createdBy: uid, createdAt: serverTimestamp(), ...extra,
});
// slug fixo: no emulador o jogo de teste fica criado uma vez só (ninguém pode apagar jogo)
const testSlug = 'jogo-teste';
if (!(await getDoc(doc(db, 'games', testSlug))).exists()) {
  await expect('adicionar um jogo que falta no catálogo', true, () => setDoc(doc(db, 'games', testSlug), newGame(uid)));
}
await expect('editar um jogo já adicionado', false, () => setDoc(doc(db, 'games', testSlug), newGame(uid, { name: 'Outro nome' })));
await expect('apagar um jogo do catálogo', false, () => deleteDoc(doc(db, 'games', testSlug)));
await expect('adicionar jogo em nome de outra pessoa', false, () => setDoc(doc(db, 'games', `${testSlug}-b`), newGame(mari)));
await expect('adicionar jogo com cor fora da paleta', false, () => setDoc(doc(db, 'games', `${testSlug}-c`), newGame(uid, { color: '#ff00ff' })));
await expect('adicionar jogo com slug inválido', false, () => setDoc(doc(db, 'games', 'Jogo Teste!'), newGame(uid)));

// ---- Thaís: é membro do grupo privado ----
({ uid, snap } = await login('thai_noturna'));
await expect('membro lê posts do grupo privado', true, () =>
  getDocs(query(collection(db, 'posts'), where('communityId', '==', squad), where('visibility', '==', 'private'), where('isReply', '==', false))));
await expect('membro posta no grupo privado', true, () =>
  setDoc(newPost(), basePost(uid, snap, { communityId: squad, communityName: 'Squad da Madrugada', visibility: 'private', gameSlug: 'lethal-company' })));
await expect('marcar post de grupo privado como público', false, () =>
  setDoc(newPost(), basePost(uid, snap, { communityId: squad, communityName: 'Squad da Madrugada', visibility: 'public' })));

// limpeza: apaga os posts que o teste conseguiu criar (cada autor apaga o seu)
for (const h of ['duducasual', 'thai_noturna']) {
  await login(h);
  for (const r of created) {
    const d = await getDoc(r).catch(() => null);
    if (d?.exists() && d.data().authorId === auth.currentUser.uid) await deleteDoc(r);
  }
}

console.log(failures ? `\n${failures} teste(s) falharam` : '\nTodas as regras se comportaram como esperado.');
process.exit(failures ? 1 : 0);
