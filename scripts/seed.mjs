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

await user('bia_play', 'Bia', 'PLAYER', null, 'CASUAL', true,
  'Jogo de tudo um pouco: da ranqueada à fazendinha. Me chama!',
  ['valorant', 'ranch-simulator', 'stardew-valley']);
await user('duducasual', 'Dudu', 'PLAYER', null, 'CASUAL', false,
  'Jogo pra relaxar depois do trampo. Construção, sobrevivência e jangada.', ['minecraft', 'raft', 'ea-fc']);
await user('mari_coop', 'Mari', 'PLAYER', null, 'BOTH', false,
  'Adoro ensinar quem tá começando. Deep Rock é meu lugar feliz. Rock and Stone!', ['deep-rock-galactic', 'it-takes-two', 'overcooked-2']);
await user('guiferraz', 'Gui Ferraz', 'PLAYER', null, 'COMPETITIVE', true,
  'Gosto de jogo difícil e longo. Procurando gente paciente pra Project Zomboid e Barotrauma.',
  ['lol', 'project-zomboid', 'barotrauma']);
await user('thai_noturna', 'Thaís', 'PLAYER', null, 'BOTH', true,
  'Terror coop depois da meia-noite. Grito muito, mas sou boa de equipe.', ['phasmophobia', 'lethal-company', 'fortnite']);
await user('lunavex', 'Luna Vex', 'INFLUENCER', 'STREAMER', 'CASUAL', false,
  'Live de jogo coop esquisito com os inscritos. Seg a sex, 21h.', ['lethal-company', 'phasmophobia', 'core-keeper'],
  { twitch: 'lunavex', verified: true });
await user('kaio_trem', 'Kaio "Trem" Ramos', 'INFLUENCER', 'PRO_PLAYER', 'COMPETITIVE', false,
  'Speedrunner de Terraria e Satisfactory. Rotas e dicas toda semana.', ['terraria', 'satisfactory'], { verified: true });
await user('nandaplays', 'Nanda Plays', 'INFLUENCER', 'CONTENT_CREATOR', 'CASUAL', false,
  'Vídeo novo toda quinta: simuladores e comboios com os inscritos.', ['euro-truck-simulator-2', 'farming-simulator-25', 'ranch-simulator'],
  { youtube: '@nandaplays' });
await user('pixelnews', 'Pixel News', 'COMMERCIAL', 'NEWS', 'CASUAL', false,
  'Notícias de indies, coop e simuladores. Os jogos que os portais grandes esquecem.', ['core-keeper', 'raft', 'valheim'],
  { website: 'https://example.com/pixelnews', verified: true });
await user('cantinhoindie', 'Cantinho Indie', 'COMMERCIAL', 'STORE', 'CASUAL', false,
  'Loja de chaves de jogos indie. Promoção de coop toda sexta.', ['stardew-valley', 'terraria'], { website: 'https://example.com/cantinho' });
await user('arenabet', 'Arena Bet', 'COMMERCIAL', 'BETTING', 'CASUAL', false,
  'Odds de torneios comunitários. Proibido para menores de 18 anos. Jogue com responsabilidade.', ['terraria'],
  { website: 'https://example.com/arenabet' });

// quem segue quem
const follows = {
  bia_play: ['nandaplays', 'duducasual', 'pixelnews', 'thai_noturna'],
  duducasual: ['nandaplays', 'mari_coop', 'bia_play'],
  mari_coop: ['guiferraz', 'duducasual', 'pixelnews'],
  guiferraz: ['mari_coop', 'kaio_trem'],
  thai_noturna: ['lunavex', 'bia_play', 'cantinhoindie'],
  lunavex: ['thai_noturna', 'pixelnews'],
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

const fazenda = await community('fazendeiros-virtuais', 'Fazendeiros Virtuais', 'ranch-simulator', 'GAME', 'PUBLIC', 'bia_play',
  'Ranch Simulator, Stardew, Farming Sim: quem curte uma fazendinha, chega mais.', ['duducasual', 'nandaplays']);
const terror = await community('terror-coop', 'Terror Coop de Madrugada', 'phasmophobia', 'GAME', 'PUBLIC', 'lunavex',
  'Phasmophobia, Lethal Company e qualquer jogo que dê medo em grupo.', ['thai_noturna', 'bia_play', 'pixelnews']);
const drg = await community('deep-rock-br', 'Deep Rock Galactic BR', 'deep-rock-galactic', 'GAME', 'PUBLIC', 'mari_coop',
  'Anões, cavernas e cerveja espacial. Iniciante é sempre bem-vindo.', ['guiferraz', 'thai_noturna', 'cantinhoindie']);
const comboio = await community('comboio-br', 'Comboio BR', 'euro-truck-simulator-2', 'GAME', 'PUBLIC', 'nandaplays',
  'Comboios de Euro Truck aos domingos. Respeita a faixa, motorista.', ['duducasual']);
const squad = await community('squad-da-madrugada-x7k2pq9m', 'Squad da Madrugada', 'lethal-company', 'GROUP', 'PRIVATE', 'bia_play',
  'Grupo fechado dos amigos. Terror coop depois da meia-noite.', ['thai_noturna', 'lunavex']);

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

const p1 = await post('pixelnews', 'Lista da semana: 7 jogos coop baratinhos pra jogar em dupla sem precisar de reflexo nenhum. Link no perfil.', null, null);
await post('lunavex', 'Live hoje 21h de Lethal Company com inscritos! Quem quiser entrar na nave, comenta aqui.', 'lethal-company', terror);
await post('duducasual', 'Nossa jangada no Raft já tem 3 andares e uma horta. Alguém aí curte começar um save do zero?', 'raft', null);
const p2 = await post('mari_coop', 'Dica pra quem tá começando em Deep Rock: joga de Scout e leva flare pra todo lado. O time inteiro agradece.', 'deep-rock-galactic', drg);
await post('kaio_trem', 'Rota nova de speedrun de Terraria saindo do forno. Vídeo explicando cada passo no sábado.', 'terraria', null);
const lfg2 = await post('mari_coop', 'Alguém pra jogar Deep Rock hoje? Missões tranquilas, eu ensino tudo. Não precisa saber nada.', 'deep-rock-galactic', null, { slots: 3, mode: 'Iniciantes bem-vindos' });
await post('cantinhoindie', 'Sexta do coop: jogos de fazenda e sobrevivência com desconto até domingo.', null, null);
await post('guiferraz', 'Dia 34 no Project Zomboid e ainda vivo. Procuro gente paciente pra um save longo, sem pressa nenhuma.', 'project-zomboid', null, { slots: 2, mode: 'PC · save longo' });
await post('arenabet', 'Bolão do torneio comunitário de speedrun de Terraria. Proibido para menores de 18. Aposte com responsabilidade.', 'terraria', null);
await post('thai_noturna', 'Grupo pra Phasmophobia de madrugada, só precisa ter mic e coragem (ou não).', 'phasmophobia', terror, { slots: 2, mode: 'PC · depois da 0h' });
await post('nandaplays', 'Comboio de Euro Truck no domingo às 15h! Saída de Lisboa, chegada em Berlim. Bora?', 'euro-truck-simulator-2', comboio, { slots: 5, mode: 'Domingo · 15h' });
await post('bia_play', 'Como vocês organizam o rancho no começo? Sempre me perco com tanta cerca.', 'ranch-simulator', fazenda);
await post('thai_noturna', 'Hoje meia-noite tem Lethal Company, não esquece o mic.', 'lethal-company', squad);
await post('guiferraz', 'Alguém pra duo no LoL à noite? Prata, sem tilt, só quero subir na paz.', 'lol', null, { slots: 1, mode: 'Ranqueada · noite' });
await post('duducasual', 'Fechando time pra pelada de EA FC no sábado, quem chega?', 'ea-fc', null, { slots: 3, mode: 'Console · sábado' });
await post('thai_noturna', 'Fortnite no modo criativo com a galera hoje, sem pressão nenhuma.', 'fortnite', null);
await post('bia_play', 'Subi de elo no Valorant ontem com um duo que achei aqui. Valeu, AQYRO!', 'valorant', null);
await post('duducasual', 'Alguém joga Grounded? Comecei sozinho e a primeira aranha me traumatizou.', 'grounded', null);
const lfg1 = await post('bia_play', 'Comprei Ranch Simulator e ninguém do meu grupo tem. Alguém pra começar um rancho do zero comigo? Sou bem iniciante, joga quem quiser.', 'ranch-simulator', null, { slots: 1, mode: 'PC · à noite' });

await reply(p1, 'duducasual', 'Salvou meu fim de semana, valeu!', 12);
await reply(p1, 'mari_coop', 'Faltou Deep Rock nessa lista hein', 19);
await reply(lfg1, 'nandaplays', 'Eu topo! Tenho o jogo parado na biblioteca faz meses.', 8);
await reply(lfg1, 'duducasual', 'Nunca joguei, mas se tiver paciência comigo eu compro.', 25);
await reply(p2, 'guiferraz', 'Anotado. Vou estrear hoje.', 30);
await reply(lfg2, 'thai_noturna', 'Me chama! Só joguei uma vez.', 14);

await likes(p1, ['duducasual', 'mari_coop', 'lunavex', 'guiferraz']);
await likes(p2, ['duducasual', 'guiferraz', 'thai_noturna']);
await likes(lfg1, ['nandaplays', 'thai_noturna', 'duducasual']);

// avaliações
async function rate(rater, rated, chill, teaching, skill, communication, comment = null) {
  const a = users[rater].uid, b = users[rated].uid;
  await db.doc(`ratings/${a}_${b}`).set({
    raterId: a, ratedId: b, rater: snap(rater), chill, teaching, skill, communication, comment,
    updatedAt: ts(now - 2 * 24 * 3600 * 1000),
  });
}
await rate('thai_noturna', 'bia_play', 5, 4, 3, 5, 'Paciência infinita, jogamos 4h e nem vi passar.');
await rate('nandaplays', 'bia_play', 5, 4, 4, 4);
await rate('guiferraz', 'mari_coop', 5, 5, 5, 5, 'Me ensinou Deep Rock do zero sem perder a paciência.');
await rate('thai_noturna', 'mari_coop', 5, 5, 4, 4);
await rate('bia_play', 'thai_noturna', 4, 3, 4, 5, 'Grita mais que o fantasma kkk');
await rate('mari_coop', 'guiferraz', 4, 3, 5, 3, 'Joga muito, só fala pouco.');
await rate('mari_coop', 'duducasual', 5, 3, 2, 4, 'Gente boa demais.');
await rate('thai_noturna', 'lunavex', 5, 5, 4, 5);

console.log(`Pronto: ${Object.keys(users).length} perfis, ${Object.keys(communities).length} comunidades, posts e avaliações.`);
console.log(`Senha dos perfis de exemplo (só no emulador): ${PASSWORD}`);
process.exit(0);
