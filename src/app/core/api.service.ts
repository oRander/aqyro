import { Injectable } from '@angular/core';
import { signOut } from 'firebase/auth';
import {
  DocumentData, DocumentSnapshot, QueryConstraint, QueryDocumentSnapshot, Timestamp,
  arrayRemove, arrayUnion, average, collection, collectionGroup, count, deleteDoc, doc,
  getAggregateFromServer, getCountFromServer, getDoc, getDocs, increment, limit, orderBy, query,
  runTransaction, serverTimestamp, setDoc, startAfter, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { Observable, defer, from } from 'rxjs';
import { auth, db } from './firebase';
import { GAME_COLORS, allGames, gameBySlug, gamesOf, registerGames, shortNameOf, slugify as gameSlugOf } from './games';
import {
  AccountType, Community, CommunityKind, Game, GameDetail, Me, Member, NewPost, PlayStyle, PlayerCard, Post, PostKind,
  PostThread, Privacy, Profile, RateInput, Rating, RatingSummary, UpdateProfile, UserMini,
} from './models';

const PAGE = 20;
const RESERVED = ['admin', 'aqyro', 'api', 'suporte', 'support', 'login', 'root'];
const HANDLE_RE = /^[a-zA-Z0-9_]{3,20}$/;
const EMPTY_SUMMARY: RatingSummary = { chill: null, teaching: null, skill: null, communication: null, count: 0 };

/** Erro com mensagem amigável, no formato que as telas já esperam ({ error: { message } }). */
class AppError extends Error {
  error: { message: string };
  constructor(message: string) {
    super(message);
    this.error = { message };
  }
}

/**
 * Jogos adicionados pela comunidade: lidos uma vez por sessão e juntados ao catálogo em memória.
 * Se falhar (ex.: ainda sem login), tenta de novo na próxima chamada.
 */
let catalog: Promise<void> | null = null;
function loadCatalog(): Promise<void> {
  if (!auth.currentUser) return Promise.resolve();
  catalog ??= getDocs(collection(db, 'games'))
    .then((snap) => registerGames(snap.docs.map((d) => toGame(d.id, d.data()))))
    .catch(() => { catalog = null; });
  return catalog;
}

/** Aceita também documentos incompletos (ex.: criados à mão no console), preenchendo o que falta. */
function toGame(slug: string, d: DocumentData): Game {
  const name = typeof d['name'] === 'string' && d['name'].trim() ? d['name'].trim() : slug;
  return {
    slug, name,
    shortName: typeof d['shortName'] === 'string' && d['shortName'] ? d['shortName'] : shortNameOf(name),
    genre: typeof d['genre'] === 'string' ? d['genre'] : 'Outro',
    color: typeof d['color'] === 'string' && /^#[0-9a-f]{6}$/i.test(d['color']) ? d['color'] : GAME_COLORS[GAME_COLORS.length - 1],
  };
}

/** Promessa vira Observable "preguiçoso" (só executa no subscribe), com o catálogo de jogos já carregado. */
function rx<T>(fn: () => Promise<T>): Observable<T> {
  return defer(() => from(loadCatalog().then(fn)));
}

function iso(v: unknown): string {
  return v instanceof Timestamp ? v.toDate().toISOString() : new Date().toISOString();
}

function communitySlug(name: string): string {
  const base = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 32).replace(/-$/, '');
  return base.length >= 3 ? base : `comunidade-${base}`.replace(/-$/, '');
}

function randomSuffix(n = 8): string {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join('');
}

/**
 * Toda a conversa com o Firestore. Não há backend próprio (plano gratuito, sem Cloud Functions):
 * as regras em firestore.rules garantem as permissões; aqui só montamos consultas e convertemos documentos.
 */
@Injectable({ providedIn: 'root' })
export class Api {
  /** Documento de cada post já carregado, para paginar com startAfter. */
  private cursors = new Map<string, DocumentSnapshot>();
  /** Perfil atual (preenchido pelo Auth), usado como "retrato" do autor em posts e avaliações. */
  private current: Me | null = null;

  setCurrent(me: Me | null) {
    this.current = me;
  }

  uid(): string {
    const u = auth.currentUser;
    if (!u) throw new AppError('Faça login para continuar');
    return u.uid;
  }

  snapshot(): UserMini {
    const me = this.current;
    if (!me?.handle) throw new AppError('Complete seu perfil primeiro');
    return {
      uid: me.id, handle: me.handle, name: me.name, avatarUrl: me.avatarUrl,
      accountType: me.accountType, category: me.category, verified: me.verified,
    };
  }

  /**
   * Avisa alguém de uma ação sua (seguir, curtir...). Vai depois da ação, separado, e erros são ignorados:
   * se a notificação já existe (curtiu, descurtiu, curtiu de novo) a regra recusa e tudo bem.
   */
  private notify(to: string, id: string, data: Record<string, unknown>) {
    const me = auth.currentUser?.uid;
    if (!me || to === me || !this.current?.handle) return;
    setDoc(doc(db, 'users', to, 'notifications', id), {
      type: data['type'], actorId: me, actor: this.snapshot(), postId: null, replyId: null,
      communityId: null, communityName: null, text: null, ...data, read: false, createdAt: serverTimestamp(),
    }).catch(() => undefined);
  }

  // ======================= perfil próprio =======================

  async loadMe(): Promise<Me | null> {
    const user = auth.currentUser;
    if (!user) return null;
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) {
      return {
        id: user.uid, email: user.email ?? '', handle: null, name: user.displayName ?? 'Jogador',
        avatarUrl: user.photoURL, bio: null, accountType: 'PLAYER', category: null, playStyle: 'CASUAL',
        lookingForTeam: false, website: null, twitch: null, youtube: null, verified: false, onboarded: false, games: [],
      };
    }
    const d = snap.data();
    return {
      id: snap.id, email: d['email'] ?? '', handle: d['handle'], name: d['name'], avatarUrl: d['avatarUrl'] ?? null,
      bio: d['bio'] ?? null, accountType: d['accountType'], category: d['category'] ?? null, playStyle: d['playStyle'],
      lookingForTeam: !!d['lookingForTeam'], website: d['website'] ?? null, twitch: d['twitch'] ?? null,
      youtube: d['youtube'] ?? null, verified: !!d['verified'], onboarded: !!d['onboarded'], games: gamesOf(d['games']),
    };
  }

  updateMe(body: UpdateProfile) {
    return rx(async () => {
      const uid = this.uid();
      if (!HANDLE_RE.test(body.handle)) throw new AppError('O @ deve ter de 3 a 20 letras, números ou _');
      const lower = body.handle.toLowerCase();
      if (RESERVED.includes(lower)) throw new AppError('Esse @ não é permitido');
      if (body.accountType !== 'PLAYER' && !body.category) throw new AppError('Escolha uma categoria para esse tipo de perfil');

      await runTransaction(db, async (tx) => {
        const userRef = doc(db, 'users', uid);
        const handleRef = doc(db, 'handles', lower);
        const userSnap = await tx.get(userRef);
        const handleSnap = await tx.get(handleRef);
        if (handleSnap.exists() && handleSnap.data()['uid'] !== uid) throw new AppError('Esse @ já está em uso');

        const old = userSnap.exists() ? userSnap.data() : null;
        if (old && old['handleLower'] !== lower) tx.delete(doc(db, 'handles', old['handleLower']));
        if (!handleSnap.exists()) tx.set(handleRef, { uid });

        const typeChanged = !!old && old['accountType'] !== body.accountType;
        tx.set(userRef, {
          handle: body.handle,
          handleLower: lower,
          name: body.name.trim(),
          email: auth.currentUser?.email ?? null,
          avatarUrl: old ? (old['avatarUrl'] ?? null) : (auth.currentUser?.photoURL ?? null),
          bio: body.bio?.trim() || null,
          accountType: body.accountType,
          category: body.accountType === 'PLAYER' ? null : body.category,
          playStyle: body.playStyle,
          lookingForTeam: body.accountType === 'PLAYER' && body.lookingForTeam,
          website: body.website?.trim() || null,
          twitch: body.twitch?.trim() || null,
          youtube: body.youtube?.trim() || null,
          verified: old && !typeChanged ? !!old['verified'] : false,
          onboarded: true,
          games: body.gameSlugs.filter((s) => gameBySlug(s)).slice(0, 12),
          createdAt: old ? old['createdAt'] : Timestamp.now(),
        });
      });
      return (await this.loadMe())!;
    });
  }

  handleAvailable(handle: string) {
    return rx(async () => {
      if (!HANDLE_RE.test(handle) || RESERVED.includes(handle.toLowerCase())) return { available: false };
      const snap = await getDoc(doc(db, 'handles', handle.toLowerCase()));
      return { available: !snap.exists() || snap.data()['uid'] === auth.currentUser?.uid };
    });
  }

  logout() {
    return rx(() => signOut(auth));
  }

  // ======================= posts =======================

  private toPost(snap: DocumentSnapshot): Post {
    const d = snap.data()!;
    const me = auth.currentUser?.uid;
    const likedBy: string[] = d['likedBy'] ?? [];
    this.cursors.set(snap.id, snap);
    return {
      id: snap.id,
      author: d['author'],
      content: d['content'],
      game: gameBySlug(d['gameSlug']),
      community: d['communityId']
        ? { slug: d['communityId'], name: d['communityName'], privacy: d['visibility'] === 'private' ? 'PRIVATE' : 'PUBLIC' }
        : null,
      kind: d['kind'],
      lfgSlots: d['lfgSlots'] ?? null,
      lfgMode: d['lfgMode'] ?? null,
      createdAt: iso(d['createdAt']),
      likeCount: likedBy.length,
      replyCount: d['replyCount'] ?? 0,
      likedByMe: !!me && likedBy.includes(me),
      parentId: d['parentId'] ?? null,
      mine: d['authorId'] === me,
    };
  }

  private async page(constraints: QueryConstraint[], before?: Post): Promise<Post[]> {
    const c = [...constraints, orderBy('createdAt', 'desc')];
    const cursor = before && this.cursors.get(before.id);
    if (cursor) c.push(startAfter(cursor));
    c.push(limit(PAGE));
    const snap = await getDocs(query(collection(db, 'posts'), ...c));
    return snap.docs.map((d) => this.toPost(d));
  }

  /** As regras só liberam consultas que provem a visibilidade, por isso o filtro vai sempre explícito. */
  private publicTop(): QueryConstraint[] {
    return [where('visibility', '==', 'public'), where('isReply', '==', false)];
  }

  feed(tab: 'foryou' | 'following', before?: Post, kind?: PostKind) {
    return rx(async () => {
      if (tab === 'following') {
        const me = this.uid();
        const follows = await getDocs(query(collection(db, 'follows'), where('followerId', '==', me), limit(29)));
        const authors = [me, ...follows.docs.map((f) => f.data()['followedId'] as string)];
        return this.page([where('authorId', 'in', authors), ...this.publicTop()], before);
      }
      return this.page([...this.publicTop(), ...(kind ? [where('kind', '==', kind)] : [])], before);
    });
  }

  createPost(body: NewPost) {
    return rx(async () => {
      const uid = this.uid();
      const author = this.snapshot();
      const content = body.content.trim();
      if (!content) throw new AppError('O post não pode ficar vazio');
      if (content.length > 500) throw new AppError('Máximo de 500 caracteres');

      const ref = doc(collection(db, 'posts'));
      const data: Record<string, unknown> = {
        authorId: uid, author, content, gameSlug: null, communityId: null, communityName: null,
        visibility: 'public', isReply: false, parentId: null, kind: 'POST', lfgSlots: null, lfgMode: null,
        likedBy: [], replyCount: 0, createdAt: serverTimestamp(),
      };
      const batch = writeBatch(db);

      if (body.parentId) {
        const parentSnap = await getDoc(doc(db, 'posts', body.parentId)).catch(() => null);
        if (!parentSnap?.exists()) throw new AppError('Post não encontrado');
        const p = parentSnap.data();
        const rootId: string = p['isReply'] ? p['parentId'] : parentSnap.id; // respostas ficam em um nível só
        Object.assign(data, {
          isReply: true, parentId: rootId, gameSlug: p['gameSlug'], communityId: p['communityId'],
          communityName: p['communityName'], visibility: p['visibility'],
        });
        batch.update(doc(db, 'posts', rootId), { replyCount: increment(1) });
      } else {
        if (body.communitySlug) {
          const c = await getDoc(doc(db, 'communities', body.communitySlug));
          if (!c.exists()) throw new AppError('Comunidade não encontrada');
          const member = await getDoc(doc(db, 'communities', c.id, 'members', uid));
          if (!member.exists()) throw new AppError('Entre na comunidade para publicar nela');
          Object.assign(data, {
            communityId: c.id, communityName: c.data()['name'], gameSlug: c.data()['gameSlug'] ?? null,
            visibility: c.data()['privacy'] === 'PRIVATE' ? 'private' : 'public',
          });
        }
        if (body.gameSlug) {
          if (!gameBySlug(body.gameSlug)) throw new AppError('Jogo não encontrado');
          data['gameSlug'] = body.gameSlug;
        }
        if (body.kind === 'LFG') {
          if (!data['gameSlug']) throw new AppError('Escolha o jogo pra chamar alguém');
          Object.assign(data, { kind: 'LFG', lfgSlots: body.lfgSlots ?? 1, lfgMode: body.lfgMode?.trim() || null });
        }
      }

      batch.set(ref, data);
      await batch.commit();
      if (data['isReply']) {
        const root = await getDoc(doc(db, 'posts', data['parentId'] as string)).catch(() => null);
        if (root?.exists()) {
          this.notify(root.data()['authorId'], `reply_${ref.id}`, {
            type: 'REPLY', postId: root.id, replyId: ref.id, text: content.slice(0, 140),
          });
        }
      }
      return this.toPost(await getDoc(ref));
    });
  }

  private replyQuery(rootId: string, d: DocumentData) {
    const c: QueryConstraint[] = [where('parentId', '==', rootId), where('visibility', '==', d['visibility'])];
    if (d['communityId']) c.push(where('communityId', '==', d['communityId']));
    return query(collection(db, 'posts'), ...c);
  }

  thread(id: string) {
    return rx(async () => {
      let snap = await getDoc(doc(db, 'posts', id)).catch(() => null);
      if (snap?.exists() && snap.data()['isReply']) {
        snap = await getDoc(doc(db, 'posts', snap.data()['parentId'])).catch(() => null);
      }
      if (!snap?.exists()) throw new AppError('Post não encontrado');
      const replies = await getDocs(this.replyQuery(snap.id, snap.data()));
      const list = replies.docs.map((r) => this.toPost(r)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return { post: this.toPost(snap), replies: list } satisfies PostThread;
    });
  }

  deletePost(id: string) {
    return rx(async () => {
      const ref = doc(db, 'posts', id);
      const snap = await getDoc(ref);
      if (!snap.exists()) return;
      const d = snap.data();
      const batch = writeBatch(db);
      if (d['isReply']) {
        batch.update(doc(db, 'posts', d['parentId']), { replyCount: increment(-1) });
      } else {
        (await getDocs(this.replyQuery(id, d))).forEach((r) => batch.delete(r.ref));
      }
      batch.delete(ref);
      await batch.commit();
    });
  }

  like(id: string) {
    return rx(async () => {
      await updateDoc(doc(db, 'posts', id), { likedBy: arrayUnion(this.uid()) });
      const snap = await getDoc(doc(db, 'posts', id));
      this.notify(snap.data()?.['authorId'], `like_${id}_${this.uid()}`, {
        type: 'LIKE', postId: id, text: String(snap.data()?.['content'] ?? '').slice(0, 140),
      });
      return this.toPost(snap);
    });
  }

  unlike(id: string) {
    return rx(async () => {
      await updateDoc(doc(db, 'posts', id), { likedBy: arrayRemove(this.uid()) });
      return this.toPost(await getDoc(doc(db, 'posts', id)));
    });
  }

  // ======================= jogos =======================

  games() {
    return rx(async () => allGames());
  }

  /** Adiciona um jogo ao catálogo (ou devolve o que já existe com o mesmo nome). */
  addGame(name: string, genre: string) {
    return rx(async () => {
      const clean = name.trim().replace(/\s+/g, ' ');
      const slug = gameSlugOf(clean);
      if (clean.length < 2 || slug.length < 2) throw new AppError('Nome do jogo muito curto');
      const known = gameBySlug(slug);
      if (known) return known;
      const ref = doc(db, 'games', slug);
      const game = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists()) return toGame(slug, snap.data());
        let h = 0;
        for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        const data = {
          name: clean.slice(0, 60), shortName: shortNameOf(clean), genre: genre.slice(0, 30),
          color: GAME_COLORS[h % GAME_COLORS.length], createdBy: this.uid(), createdAt: serverTimestamp(),
        };
        tx.set(ref, data);
        return toGame(slug, data);
      });
      registerGames([game]);
      return game;
    });
  }

  game(slug: string) {
    return rx(async () => {
      const g = gameBySlug(slug);
      if (!g) throw new AppError('Jogo não encontrado');
      const [players, posts] = await Promise.all([
        getCountFromServer(query(collection(db, 'users'), where('games', 'array-contains', slug), where('onboarded', '==', true))),
        getCountFromServer(query(collection(db, 'posts'), where('gameSlug', '==', slug), ...this.publicTop())),
      ]);
      const mine = !!this.current?.games.some((x) => x.slug === slug);
      return { game: g, players: players.data().count, posts: posts.data().count, mine } satisfies GameDetail;
    });
  }

  gamePosts(slug: string, before?: Post, kind?: PostKind) {
    return rx(() =>
      this.page([where('gameSlug', '==', slug), ...this.publicTop(), ...(kind ? [where('kind', '==', kind)] : [])], before),
    );
  }

  gameCommunities(slug: string) {
    return this.communities({ kind: 'GAME', game: slug });
  }

  // ======================= perfis =======================

  async uidOf(handle: string): Promise<string> {
    const snap = await getDoc(doc(db, 'handles', handle.toLowerCase()));
    if (!snap.exists()) throw new AppError('Perfil não encontrado');
    return snap.data()['uid'];
  }

  mini(id: string, d: DocumentData): UserMini {
    return {
      uid: id, handle: d['handle'], name: d['name'], avatarUrl: d['avatarUrl'] ?? null,
      accountType: d['accountType'], category: d['category'] ?? null, verified: !!d['verified'],
    };
  }

  /** Médias das avaliações calculadas pelo próprio Firestore (agregação), sem guardar contadores. */
  private async summary(uid: string): Promise<RatingSummary> {
    const agg = await getAggregateFromServer(query(collection(db, 'ratings'), where('ratedId', '==', uid)), {
      count: count(), chill: average('chill'), teaching: average('teaching'),
      skill: average('skill'), communication: average('communication'),
    });
    const a = agg.data();
    return { count: a.count, chill: a.chill, teaching: a.teaching, skill: a.skill, communication: a.communication };
  }

  private toRating(d: DocumentData): Rating {
    return {
      rater: d['rater'], chill: d['chill'], teaching: d['teaching'], skill: d['skill'],
      communication: d['communication'], comment: d['comment'] ?? null, updatedAt: iso(d['updatedAt']),
    };
  }

  profile(handle: string) {
    return rx(async () => {
      const me = this.uid();
      const uid = await this.uidOf(handle);
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (!userSnap.exists()) throw new AppError('Perfil não encontrado');
      const d = userSnap.data();
      const follows = collection(db, 'follows');
      const [followers, following, posts, ratings, myRating, followed] = await Promise.all([
        getCountFromServer(query(follows, where('followedId', '==', uid))),
        getCountFromServer(query(follows, where('followerId', '==', uid))),
        getCountFromServer(query(collection(db, 'posts'), where('authorId', '==', uid), ...this.publicTop())),
        d['accountType'] === 'COMMERCIAL' ? Promise.resolve(EMPTY_SUMMARY) : this.summary(uid),
        getDoc(doc(db, 'ratings', `${me}_${uid}`)),
        getDoc(doc(db, 'follows', `${me}_${uid}`)),
      ]);
      return {
        user: this.mini(uid, d), bio: d['bio'] ?? null, playStyle: d['playStyle'], lookingForTeam: !!d['lookingForTeam'],
        website: d['website'] ?? null, twitch: d['twitch'] ?? null, youtube: d['youtube'] ?? null,
        createdAt: iso(d['createdAt']), games: gamesOf(d['games']),
        followers: followers.data().count, following: following.data().count, posts: posts.data().count,
        ratings, myRating: myRating.exists() ? this.toRating(myRating.data()) : null,
        followedByMe: followed.exists(), me: uid === me,
      } satisfies Profile;
    });
  }

  userPosts(handle: string, before?: Post) {
    return rx(async () => this.page([where('authorId', '==', await this.uidOf(handle)), ...this.publicTop()], before));
  }

  follow(handle: string) {
    return rx(async () => {
      const me = this.uid();
      const uid = await this.uidOf(handle);
      if (uid === me) throw new AppError('Você não pode seguir a si mesmo');
      await setDoc(doc(db, 'follows', `${me}_${uid}`), { followerId: me, followedId: uid, createdAt: serverTimestamp() });
      this.notify(uid, `follow_${me}`, { type: 'FOLLOW' });
    });
  }

  unfollow(handle: string) {
    return rx(async () => deleteDoc(doc(db, 'follows', `${this.uid()}_${await this.uidOf(handle)}`)));
  }

  ratings(handle: string) {
    return rx(async () => {
      const snap = await getDocs(query(collection(db, 'ratings'), where('ratedId', '==', await this.uidOf(handle))));
      return snap.docs.map((r) => this.toRating(r.data())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  }

  rate(handle: string, body: RateInput) {
    return rx(async () => {
      const me = this.uid();
      const uid = await this.uidOf(handle);
      if (uid === me) throw new AppError('Você não pode avaliar a si mesmo');
      const ref = doc(db, 'ratings', `${me}_${uid}`);
      await setDoc(ref, {
        raterId: me, ratedId: uid, rater: this.snapshot(),
        chill: body.chill, teaching: body.teaching, skill: body.skill, communication: body.communication,
        comment: body.comment?.trim() || null, updatedAt: serverTimestamp(),
      });
      this.notify(uid, `rate_${me}`, { type: 'RATE' });
      return this.toRating((await getDoc(ref)).data()!);
    });
  }

  unrate(handle: string) {
    return rx(async () => deleteDoc(doc(db, 'ratings', `${this.uid()}_${await this.uidOf(handle)}`)));
  }

  /**
   * Busca de jogadores. O Firestore filtra por jogo; estilo, tipo e nome são filtrados aqui,
   * o que evita um índice para cada combinação de filtros.
   */
  players(f: { game?: string; type?: AccountType | ''; style?: PlayStyle | ''; lft?: boolean; q?: string }) {
    return rx(async () => {
      const c: QueryConstraint[] = [where('onboarded', '==', true)];
      if (f.game) c.push(where('games', 'array-contains', f.game));
      const snap = await getDocs(query(collection(db, 'users'), ...c, limit(200)));
      const q = f.q?.trim().toLowerCase();
      const users = snap.docs.filter((u) => {
        const d = u.data();
        return (!f.type || d['accountType'] === f.type)
          && (!f.style || d['playStyle'] === f.style || d['playStyle'] === 'BOTH')
          && (!f.lft || d['lookingForTeam'])
          && (!q || d['name'].toLowerCase().includes(q) || d['handleLower'].includes(q));
      }).slice(0, 30);
      return Promise.all(users.map((u) => this.card(u, true)));
    });
  }

  private async card(u: QueryDocumentSnapshot, withRatings: boolean): Promise<PlayerCard> {
    const d = u.data();
    return {
      user: this.mini(u.id, d), bio: d['bio'] ?? null, playStyle: d['playStyle'], lookingForTeam: !!d['lookingForTeam'],
      games: gamesOf(d['games']),
      ratings: withRatings && d['accountType'] !== 'COMMERCIAL' ? await this.summary(u.id) : EMPTY_SUMMARY,
    };
  }

  suggestions() {
    return rx(async () => {
      const me = this.uid();
      const [users, follows] = await Promise.all([
        getDocs(query(collection(db, 'users'), where('onboarded', '==', true), limit(40))),
        getDocs(query(collection(db, 'follows'), where('followerId', '==', me))),
      ]);
      const following = new Set(follows.docs.map((f) => f.data()['followedId']));
      const rank = (d: DocumentData) => (d['accountType'] === 'PLAYER' ? 1 : 0) - (d['verified'] ? 0.5 : 0);
      const list = users.docs
        .filter((u) => u.id !== me && !following.has(u.id))
        .sort((a, b) => rank(a.data()) - rank(b.data()))
        .slice(0, 5);
      return Promise.all(list.map((u) => this.card(u, false)));
    });
  }

  // ======================= comunidades =======================

  private async myCommunityIds(): Promise<Set<string>> {
    const snap = await getDocs(query(collectionGroup(db, 'members'), where('uid', '==', this.uid())));
    return new Set(snap.docs.map((m) => m.data()['communityId'] as string));
  }

  private toCommunity(id: string, d: DocumentData, mine: Set<string>): Community {
    return {
      slug: id, name: d['name'], description: d['description'] ?? null, kind: d['kind'], privacy: d['privacy'],
      game: gameBySlug(d['gameSlug']), owner: d['owner'], memberCount: d['memberCount'] ?? 0,
      amMember: mine.has(id), amOwner: d['ownerId'] === auth.currentUser?.uid, createdAt: iso(d['createdAt']),
    };
  }

  communities(f: { kind?: CommunityKind | ''; game?: string; q?: string }) {
    return rx(async () => {
      const c: QueryConstraint[] = [where('privacy', '==', 'PUBLIC')];
      if (f.kind) c.push(where('kind', '==', f.kind));
      if (f.game) c.push(where('gameSlug', '==', f.game));
      const [snap, mine] = await Promise.all([
        getDocs(query(collection(db, 'communities'), ...c, limit(100))),
        this.myCommunityIds(),
      ]);
      const q = f.q?.trim().toLowerCase();
      return snap.docs
        .map((s) => this.toCommunity(s.id, s.data(), mine))
        .filter((x) => !q || x.name.toLowerCase().includes(q) || (x.description ?? '').toLowerCase().includes(q))
        .sort((a, b) => b.memberCount - a.memberCount);
    });
  }

  myCommunities() {
    return rx(async () => {
      const mine = await this.myCommunityIds();
      const snaps = await Promise.all([...mine].map((id) => getDoc(doc(db, 'communities', id))));
      return snaps
        .filter((s) => s.exists())
        .map((s) => this.toCommunity(s.id, s.data()!, mine))
        .sort((a, b) => a.name.localeCompare(b.name));
    });
  }

  private async getCommunity(slug: string): Promise<Community> {
    const snap = await getDoc(doc(db, 'communities', slug)).catch(() => null);
    if (!snap?.exists()) throw new AppError('Comunidade não encontrada');
    const member = await getDoc(doc(db, 'communities', slug, 'members', this.uid()));
    return this.toCommunity(slug, snap.data(), new Set(member.exists() ? [slug] : []));
  }

  community(slug: string) {
    return rx(() => this.getCommunity(slug));
  }

  createCommunity(body: { name: string; description: string | null; kind: CommunityKind; privacy: Privacy; gameSlug: string | null }) {
    return rx(async () => {
      const uid = this.uid();
      const name = body.name.trim();
      if (name.length < 3) throw new AppError('O nome deve ter de 3 a 60 caracteres');
      if (body.kind === 'GAME' && !body.gameSlug) throw new AppError('Comunidade de jogo precisa de um jogo');

      // Grupo privado ganha sufixo aleatório: o link vira o convite e não dá para adivinhar.
      const base = communitySlug(name) + (body.privacy === 'PRIVATE' ? '-' + randomSuffix() : '');
      let slug = base;
      for (let i = 2; (await getDoc(doc(db, 'communities', slug))).exists(); i++) slug = `${base}-${i}`;

      const owner = this.snapshot();
      const batch = writeBatch(db);
      batch.set(doc(db, 'communities', slug), {
        name, description: body.description?.trim() || null, kind: body.kind, privacy: body.privacy,
        gameSlug: body.gameSlug || null, ownerId: uid, owner, memberCount: 1, createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'communities', slug, 'members', uid), {
        uid, communityId: slug, role: 'OWNER', user: owner, joinedAt: serverTimestamp(),
      });
      await batch.commit();
      return this.getCommunity(slug);
    });
  }

  join(slug: string) {
    return rx(async () => {
      const uid = this.uid();
      const memberRef = doc(db, 'communities', slug, 'members', uid);
      if (!(await getDoc(memberRef)).exists()) {
        const batch = writeBatch(db);
        batch.set(memberRef, { uid, communityId: slug, role: 'MEMBER', user: this.snapshot(), joinedAt: serverTimestamp() });
        batch.update(doc(db, 'communities', slug), { memberCount: increment(1) });
        await batch.commit();
        const c = await getDoc(doc(db, 'communities', slug));
        this.notify(c.data()?.['ownerId'], `join_${slug}_${uid}`, {
          type: 'JOIN', communityId: slug, communityName: c.data()?.['name'] ?? null,
        });
      }
      return this.getCommunity(slug);
    });
  }

  leave(slug: string) {
    return rx(async () => {
      const uid = this.uid();
      const c = await getDoc(doc(db, 'communities', slug));
      if (c.data()?.['ownerId'] === uid) throw new AppError('Quem criou a comunidade não pode sair dela');
      const memberRef = doc(db, 'communities', slug, 'members', uid);
      if ((await getDoc(memberRef)).exists()) {
        const batch = writeBatch(db);
        batch.delete(memberRef);
        batch.update(doc(db, 'communities', slug), { memberCount: increment(-1) });
        await batch.commit();
      }
      return this.getCommunity(slug);
    });
  }

  members(slug: string) {
    return rx(async () => {
      const snap = await getDocs(collection(db, 'communities', slug, 'members'));
      return snap.docs
        .map((m) => ({ user: m.data()['user'], role: m.data()['role'], joinedAt: iso(m.data()['joinedAt']) }) as Member)
        .sort((a, b) => (a.role === b.role ? a.joinedAt.localeCompare(b.joinedAt) : a.role === 'OWNER' ? -1 : 1));
    });
  }

  communityPosts(slug: string, before?: Post) {
    return rx(async () => {
      const c = await getDoc(doc(db, 'communities', slug));
      const visibility = c.data()?.['privacy'] === 'PRIVATE' ? 'private' : 'public';
      return this.page(
        [where('communityId', '==', slug), where('visibility', '==', visibility), where('isReply', '==', false)],
        before,
      );
    });
  }
}

/** Mensagem amigável para mostrar na tela. Erro de permissão do Firestore vira mensagem genérica. */
export function errorMessage(err: unknown, fallback = 'Algo deu errado. Tente de novo.'): string {
  const e = err as { error?: { message?: string }; code?: string };
  if (e?.error?.message) return e.error.message;
  if (e?.code === 'permission-denied') return 'Você não tem permissão para isso.';
  return fallback;
}
