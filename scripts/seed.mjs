// Popula os emuladores do Firebase com dados de exemplo (perfis fictícios, comunidades, posts, avaliações).
// Uso: com "npm run emulators" rodando, execute "npm run seed".
// Só funciona no emulador: nunca escreve num projeto real.

process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';

const { initializeApp } = await import('firebase-admin/app');
const { getAuth } = await import('firebase-admin/auth');
const { getFirestore, Timestamp } = await import('firebase-admin/firestore');

const PROJECT = 'demo-aqyro';
const PASSWORD = 'aqyro-demo-123'; // igual a DEMO_PASSWORD em src/app/core/firebase.config.ts

initializeApp({ projectId: PROJECT });
const auth = getAuth();
const db = getFirestore();

const existing = await db.collection('users').limit(1).get();
if (!existing.empty) {
  console.log('O emulador já tem dados. Para recomeçar, reinicie "npm run emulators" e rode o seed de novo.');
  process.exit(0);
}

const users = {};
const now = Date.now();
let clock = now - 3 * 24 * 3600 * 1000;
const ts = (ms) => Timestamp.fromMillis(ms);

async function user(handle, name, accountType, category, playStyle, lft, bio, games, extra = {}) {
  const email = `${handle}@exemplo.local`;
  const rec = await auth.createUser({ email, password: PASSWORD, displayName: name });
  const data = {
    handle, handleLower: handle.toLowerCase(), name, email, avatarUrl: null, bio, accountType, category,
    playStyle, lookingForTeam: lft, website: null, twitch: null, youtube: null, verified: false,
    onboarded: true, games, createdAt: ts(now - 30 * 24 * 3600 * 1000), ...extra,
  };
  await db.doc(`users/${rec.uid}`).set(data);
  await db.doc(`handles/${data.handleLower}`).set({ uid: rec.uid });
  users[handle] = { uid: rec.uid, ...data };
}

const snap = (h) => {
  const u = users[h];
  return { uid: u.uid, handle: u.handle, name: u.name, avatarUrl: u.avatarUrl, accountType: u.accountType, category: u.category, verified: u.verified };
};

await user('bia_snipes', 'Bia Snipes', 'PLAYER', null, 'COMPETITIVE', true,
  'Duelista main. Ascendente buscando dupla fixa pra subir pra Imortal. Mic sempre ligado.', ['valorant', 'apex']);
await user('duducasual', 'Dudu', 'PLAYER', null, 'CASUAL', false,
  'Jogo pra relaxar depois do trampo. Bora construir umas coisas no Minecraft?', ['minecraft', 'fortnite', 'rocket-league']);
await user('mari_sup', 'Mari', 'PLAYER', null, 'BOTH', false,
  'Suporte de coração. Adoro ensinar quem tá começando no LoL.', ['lol', 'wild-rift']);
await user('guiferraz', 'Gui Ferraz', 'PLAYER', null, 'COMPETITIVE', true,
  'Jungle/mid. Procurando time pra campeonato amador.', ['lol', 'dota2', 'cs2']);
await user('thai_rush', 'Thaís', 'PLAYER', null, 'BOTH', true,
  'Entry fragger no CS, igl nas horas vagas. Sem tilt.', ['cs2', 'r6', 'valorant']);
await user('lunavex', 'Luna Vex', 'INFLUENCER', 'STREAMER', 'COMPETITIVE', false,
  'Streamer de Valorant. Live de seg a sex, 20h. Bora pro rank!', ['valorant', 'overwatch-2'], { twitch: 'lunavex', verified: true });
await user('kaio_trem', 'Kaio "Trem" Ramos', 'INFLUENCER', 'PRO_PLAYER', 'COMPETITIVE', false,
  'Rifler profissional. Dicas de mira e posicionamento toda semana.', ['cs2'], { verified: true });
await user('nandaplays', 'Nanda Plays', 'INFLUENCER', 'CONTENT_CREATOR', 'CASUAL', false,
  'Vídeo novo toda quinta: Free Fire, Roblox e desafios com os inscritos.', ['free-fire', 'roblox', 'minecraft'], { youtube: '@nandaplays' });
await user('pixelnews', 'Pixel News', 'COMMERCIAL', 'NEWS', 'CASUAL', false,
  'Notícias, patches e cenário competitivo. Tudo sobre games, sem enrolação.', ['valorant', 'cs2', 'lol', 'free-fire'],
  { website: 'https://example.com/pixelnews', verified: true });
await user('skinvault', 'SkinVault', 'COMMERCIAL', 'SKIN_STORE', 'CASUAL', false,
  'Loja de skins com entrega automática. Promoções toda sexta.', ['cs2', 'valorant'], { website: 'https://example.com/skinvault' });
await user('arenabet', 'Arena Bet', 'COMMERCIAL', 'BETTING', 'CASUAL', false,
  'Odds dos principais campeonatos. Proibido para menores de 18 anos. Jogue com responsabilidade.', ['cs2', 'lol', 'valorant'],
  { website: 'https://example.com/arenabet' });

// quem segue quem
const follows = {
  bia_snipes: ['lunavex', 'thai_rush', 'pixelnews', 'kaio_trem'],
  duducasual: ['nandaplays', 'mari_sup'],
  mari_sup: ['guiferraz', 'duducasual', 'pixelnews'],
  guiferraz: ['mari_sup', 'thai_rush', 'kaio_trem'],
  thai_rush: ['kaio_trem', 'bia_snipes', 'skinvault'],
  lunavex: ['bia_snipes', 'pixelnews'],
};
for (const [from, list] of Object.entries(follows)) {
  for (const to of list) {
    const a = users[from].uid, b = users[to].uid;
    await db.doc(`follows/${a}_${b}`).set({ followerId: a, followedId: b, createdAt: ts(now - 20 * 24 * 3600 * 1000) });
  }
}

// comunidades
const communities = {};
async function community(slug, name, gameSlug, kind, privacy, owner, description, members) {
  const all = [owner, ...members];
  await db.doc(`communities/${slug}`).set({
    name, description, kind, privacy, gameSlug, ownerId: users[owner].uid, owner: snap(owner),
    memberCount: all.length, createdAt: ts(now - 25 * 24 * 3600 * 1000),
  });
  for (const h of all) {
    await db.doc(`communities/${slug}/members/${users[h].uid}`).set({
      uid: users[h].uid, communityId: slug, role: h === owner ? 'OWNER' : 'MEMBER', user: snap(h),
      joinedAt: ts(now - 24 * 24 * 3600 * 1000),
    });
  }
  communities[slug] = { slug, name, privacy };
  return communities[slug];
}

const valBr = await community('valorant-brasil', 'Valorant Brasil', 'valorant', 'GAME', 'PUBLIC', 'lunavex',
  'Comunidade BR de Valorant: dicas, clipes, montagem de time e memes.', ['bia_snipes', 'thai_rush', 'pixelnews']);
const csComp = await community('cs2-competitivo', 'CS2 Competitivo BR', 'cs2', 'GAME', 'PUBLIC', 'kaio_trem',
  'Pra quem leva o CS a sério: táticas, utilitárias e scrims.', ['thai_rush', 'guiferraz', 'skinvault']);
const mine = await community('construtores', 'Construtores de Minecraft', 'minecraft', 'GAME', 'PUBLIC', 'duducasual',
  'Mostre suas construções e chame a galera pro servidor.', ['nandaplays']);
const lolLearn = await community('aprendendo-lol', 'Aprendendo LoL', 'lol', 'GROUP', 'PUBLIC', 'mari_sup',
  'Grupo para quem está começando. Pergunta sem medo, aqui ninguém xinga.', ['guiferraz', 'duducasual']);
const squad = await community('squad-da-madrugada-x7k2pq9m', 'Squad da Madrugada', 'valorant', 'GROUP', 'PRIVATE', 'bia_snipes',
  'Grupo fechado dos amigos. Ranked depois da meia-noite.', ['thai_rush', 'lunavex']);

// posts
async function post(author, content, gameSlug, c, lfg = null) {
  clock += 170 * 60 * 1000;
  const ref = db.collection('posts').doc();
  const data = {
    authorId: users[author].uid, author: snap(author), content, gameSlug,
    communityId: c?.slug ?? null, communityName: c?.name ?? null,
    visibility: c?.privacy === 'PRIVATE' ? 'private' : 'public',
    isReply: false, parentId: null,
    kind: lfg ? 'LFG' : 'POST', lfgSlots: lfg?.slots ?? null, lfgMode: lfg?.mode ?? null,
    likedBy: [], replyCount: 0, createdAt: ts(clock),
  };
  await ref.set(data);
  return { id: ref.id, ...data };
}

async function reply(parent, author, content, minutes) {
  await db.collection('posts').doc().set({
    authorId: users[author].uid, author: snap(author), content, gameSlug: parent.gameSlug,
    communityId: parent.communityId, communityName: parent.communityName, visibility: parent.visibility,
    isReply: true, parentId: parent.id, kind: 'POST', lfgSlots: null, lfgMode: null,
    likedBy: [], replyCount: 0, createdAt: ts(parent.createdAt.toMillis() + minutes * 60 * 1000),
  });
  parent.replyCount++;
  await db.doc(`posts/${parent.id}`).update({ replyCount: parent.replyCount });
}

async function likes(p, handles) {
  await db.doc(`posts/${p.id}`).update({ likedBy: handles.map((h) => users[h].uid) });
}

const p1 = await post('pixelnews', 'Patch novo de Valorant: ajustes nos controladores e mudanças no mapa Bind. Resumo completo no nosso site.', 'valorant', null);
await post('lunavex', 'Live hoje às 20h subindo ranqueada com inscritos! Quem quiser entrar na fila, comenta aqui.', 'valorant', valBr);
const lfg1 = await post('bia_snipes', 'Procurando duo pra ranked agora, sou Ascendente 2. Preciso de alguém que jogue de iniciador ou controlador.', 'valorant', null, { slots: 1, mode: 'Ranqueada' });
await post('duducasual', 'Terminei meu castelo medieval no survival depois de 3 semanas. Vale o print?', 'minecraft', mine);
const p2 = await post('mari_sup', 'Dica pra quem tá começando de suporte: compre sentinela sempre que voltar pra base. Visão ganha jogo!', 'lol', lolLearn);
await post('kaio_trem', 'Treino de mira de 15 min antes de jogar muda tudo. Deathmatch só de headshot e pronto.', 'cs2', csComp);
await post('guiferraz', 'Time amador fechando line pro campeonato de dezembro. Falta um ADC e um suporte, de Ouro pra cima.', 'lol', null, { slots: 2, mode: 'Campeonato' });
await post('skinvault', 'Sexta da skin: 20% de desconto em facas até domingo.', 'cs2', null);
await post('arenabet', 'Final do campeonato nacional de CS2 no sábado. Proibido para menores de 18. Aposte com responsabilidade.', 'cs2', null);
await post('thai_rush', 'Montando 5-stack pra Premier hoje à noite. Precisa ter mic e paciência.', 'cs2', csComp, { slots: 3, mode: 'Premier' });
await post('nandaplays', 'Vídeo novo no canal: desafio de 24h no Roblox só com itens grátis!', 'roblox', null);
await post('bia_snipes', 'Alguém mais tá achando o Sova muito forte nesse patch?', 'valorant', valBr);
await post('thai_rush', 'Hoje tem treino 23h, não esqueçam.', 'valorant', squad);
await post('duducasual', 'Dia de sofrer no Rocket League. Alguém pra jogar casual sem compromisso?', 'rocket-league', null);

await reply(p1, 'bia_snipes', 'Finalmente mexeram na Bind!', 12);
await reply(p1, 'thai_rush', 'Curti o nerf, tava muito forte.', 19);
await reply(lfg1, 'thai_rush', 'Jogo de controladora, te chamo!', 8);
await reply(p2, 'duducasual', 'Valeu pela dica, vou testar hoje.', 30);

await likes(p1, ['bia_snipes', 'thai_rush', 'lunavex', 'guiferraz']);
await likes(p2, ['duducasual', 'guiferraz']);
await likes(lfg1, ['thai_rush', 'lunavex']);

// avaliações
async function rate(rater, rated, chill, teaching, skill, communication, comment = null) {
  const a = users[rater].uid, b = users[rated].uid;
  await db.doc(`ratings/${a}_${b}`).set({
    raterId: a, ratedId: b, rater: snap(rater), chill, teaching, skill, communication, comment,
    updatedAt: ts(now - 2 * 24 * 3600 * 1000),
  });
}
await rate('thai_rush', 'bia_snipes', 5, 3, 5, 5, 'Mira absurda e sempre dá call.');
await rate('lunavex', 'bia_snipes', 4, 4, 5, 4);
await rate('duducasual', 'mari_sup', 5, 5, 4, 5, 'Me ensinou a jogar de suporte com muita paciência.');
await rate('guiferraz', 'mari_sup', 5, 5, 4, 4);
await rate('bia_snipes', 'thai_rush', 4, 3, 5, 5, 'Entry insano.');
await rate('mari_sup', 'guiferraz', 3, 3, 5, 3, 'Joga muito, mas tilta às vezes kkk');
await rate('mari_sup', 'duducasual', 5, 3, 2, 4, 'Gente boa demais.');
await rate('bia_snipes', 'lunavex', 5, 5, 5, 5);

console.log(`Pronto: ${Object.keys(users).length} perfis, ${Object.keys(communities).length} comunidades, posts e avaliações.`);
console.log(`Senha dos perfis de exemplo (só no emulador): ${PASSWORD}`);
process.exit(0);
