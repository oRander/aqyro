import { Injectable, computed, inject, signal } from '@angular/core';
import {
  DocumentData, Timestamp, Unsubscribe, collection, doc, getDoc, getDocs, limit, onSnapshot, orderBy,
  query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { Api } from './api.service';
import { auth, db } from './firebase';
import { AppNotification, Chat, Message, UserMini } from './models';

function iso(v: unknown): string {
  return v instanceof Timestamp ? v.toDate().toISOString() : new Date().toISOString();
}

class SocialError extends Error {
  error: { message: string };
  constructor(message: string) {
    super(message);
    this.error = { message };
  }
}

export const MAX_GROUP = 20;

/**
 * Notificações e chat em tempo real (onSnapshot). Liga quando o app abre logado (Shell) e desliga ao sair.
 * As permissões ficam em firestore.rules: só membros leem a conversa, só o dono lê as próprias notificações.
 */
@Injectable({ providedIn: 'root' })
export class Social {
  private api = inject(Api);
  private subs: Unsubscribe[] = [];
  private users = new Map<string, Promise<UserMini | null>>();

  chats = signal<Chat[]>([]);
  notifications = signal<AppNotification[]>([]);
  chatsLoaded = signal(false);
  unreadNotifications = computed(() => this.notifications().filter((n) => !n.read).length);
  unreadChats = computed(() => this.chats().filter((c) => c.unread).length);

  start() {
    const me = auth.currentUser?.uid;
    if (!me || this.subs.length) return;

    this.subs.push(
      onSnapshot(query(collection(db, 'users', me, 'notifications'), orderBy('createdAt', 'desc'), limit(50)), (snap) =>
        this.notifications.set(snap.docs.map((d) => this.toNotification(d.id, d.data({ serverTimestamps: 'estimate' })))),
      () => undefined),
    );

    this.subs.push(
      onSnapshot(
        query(collection(db, 'chats'), where('members', 'array-contains', me), orderBy('updatedAt', 'desc'), limit(50)),
        async (snap) => {
          const list = await Promise.all(snap.docs.map((d) => this.toChat(d.id, d.data({ serverTimestamps: 'estimate' }), me)));
          // conversa individual que outra pessoa abriu mas ainda não escreveu nada não aparece
          this.chats.set(list.filter((c) => c.lastMessage || c.createdBy === me || c.type === 'GROUP'));
          this.chatsLoaded.set(true);
        },
        () => this.chatsLoaded.set(true),
      ),
    );
  }

  stop() {
    this.subs.forEach((u) => u());
    this.subs = [];
    this.chats.set([]);
    this.notifications.set([]);
    this.chatsLoaded.set(false);
  }

  // ======================= pessoas =======================

  user(uid: string): Promise<UserMini | null> {
    if (!this.users.has(uid)) {
      this.users.set(uid, getDoc(doc(db, 'users', uid))
        .then((s) => (s.exists() && s.data()['handle'] ? this.api.mini(s.id, s.data()) : null))
        .catch(() => null));
    }
    return this.users.get(uid)!;
  }

  /** Acha alguém pelo @ (para adicionar em grupo). */
  async userByHandle(handle: string): Promise<UserMini> {
    const uid = await this.api.uidOf(handle.replace(/^@/, '').trim());
    const u = await this.user(uid);
    if (!u) throw new SocialError('Perfil não encontrado');
    return u;
  }

  /** Quem você segue: sugestões para montar um grupo. */
  async following(): Promise<UserMini[]> {
    const me = this.api.uid();
    const snap = await getDocs(query(collection(db, 'follows'), where('followerId', '==', me), limit(30)));
    const list = await Promise.all(snap.docs.map((d) => this.user(d.data()['followedId'])));
    return list.filter((u): u is UserMini => !!u);
  }

  // ======================= notificações =======================

  private toNotification(id: string, d: DocumentData): AppNotification {
    return {
      id, type: d['type'], actor: d['actor'], postId: d['postId'] ?? null, communityId: d['communityId'] ?? null,
      communityName: d['communityName'] ?? null, text: d['text'] ?? null, read: !!d['read'], createdAt: iso(d['createdAt']),
    };
  }

  async markAllRead() {
    const me = auth.currentUser?.uid;
    const unread = this.notifications().filter((n) => !n.read);
    if (!me || !unread.length) return;
    const batch = writeBatch(db);
    unread.forEach((n) => batch.update(doc(db, 'users', me, 'notifications', n.id), { read: true }));
    await batch.commit().catch(() => undefined);
  }

  // ======================= chat =======================

  private async toChat(id: string, d: DocumentData, me: string): Promise<Chat> {
    const members: string[] = d['members'] ?? [];
    const others = (await Promise.all(members.filter((m) => m !== me).map((m) => this.user(m))))
      .filter((u): u is UserMini => !!u);
    const last = d['lastMessage'];
    const readAt = d['readAt']?.[me];
    const unread = !!last && last.senderId !== me
      && (!(readAt instanceof Timestamp) || (last.at instanceof Timestamp && last.at.toMillis() > readAt.toMillis()));
    return {
      id, type: d['type'], name: d['name'] ?? null, members, createdBy: d['createdBy'],
      lastMessage: last ? { id: last.id, text: last.text, senderId: last.senderId, senderName: last.senderName, at: iso(last.at) } : null,
      updatedAt: iso(d['updatedAt']), unread, others,
    };
  }

  /** Abre (ou cria) a conversa individual com alguém e devolve o id. */
  async openDm(otherUid: string): Promise<string> {
    const me = this.api.uid();
    if (otherUid === me) throw new SocialError('Você não pode conversar consigo mesmo');
    const [a, b] = [me, otherUid].sort();
    const id = `dm_${a}_${b}`;
    const ref = doc(db, 'chats', id);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, {
        type: 'DM', name: null, members: [a, b], createdBy: me, createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(), lastMessage: null, readAt: {},
      });
    }
    return id;
  }

  async createGroup(name: string, memberUids: string[]): Promise<string> {
    const me = this.api.uid();
    const members = [...new Set([me, ...memberUids])];
    const clean = name.trim();
    if (!clean) throw new SocialError('Dê um nome ao grupo');
    if (members.length < 2) throw new SocialError('Adicione pelo menos uma pessoa');
    if (members.length > MAX_GROUP) throw new SocialError(`Máximo de ${MAX_GROUP} pessoas por grupo`);
    const ref = doc(collection(db, 'chats'));
    await setDoc(ref, {
      type: 'GROUP', name: clean.slice(0, 50), members, createdBy: me, createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(), lastMessage: null, readAt: {},
    });
    return ref.id;
  }

  async chat(id: string): Promise<Chat> {
    const me = this.api.uid();
    const snap = await getDoc(doc(db, 'chats', id)).catch(() => null);
    if (!snap?.exists()) throw new SocialError('Conversa não encontrada');
    return this.toChat(snap.id, snap.data(), me);
  }

  /** Escuta a conversa (dados do grupo) e as últimas mensagens. Devolve a função que para de escutar. */
  watch(id: string, onChat: (c: Chat | null) => void, onMessages: (m: Message[]) => void): () => void {
    const me = this.api.uid();
    const a = onSnapshot(doc(db, 'chats', id), async (s) => onChat(s.exists() ? await this.toChat(s.id, s.data({ serverTimestamps: 'estimate' }), me) : null),
      () => onChat(null));
    const b = onSnapshot(query(collection(db, 'chats', id, 'messages'), orderBy('createdAt', 'desc'), limit(100)), (snap) =>
      onMessages(snap.docs.map((d) => {
        const m = d.data({ serverTimestamps: 'estimate' });
        return { id: d.id, senderId: m['senderId'], sender: m['sender'], text: m['text'], createdAt: iso(m['createdAt']), mine: m['senderId'] === me };
      }).reverse()),
    () => onMessages([]));
    return () => { a(); b(); };
  }

  async send(chatId: string, text: string) {
    const me = this.api.uid();
    const sender = this.api.snapshot();
    const body = text.trim();
    if (!body) return;
    if (body.length > 1000) throw new SocialError('Máximo de 1000 caracteres');
    const msg = doc(collection(db, 'chats', chatId, 'messages'));
    const batch = writeBatch(db);
    batch.set(msg, { senderId: me, sender, text: body, createdAt: serverTimestamp() });
    batch.update(doc(db, 'chats', chatId), {
      lastMessage: { id: msg.id, text: body.slice(0, 140), senderId: me, senderName: sender.name.slice(0, 60), at: serverTimestamp() },
      updatedAt: serverTimestamp(),
      [`readAt.${me}`]: serverTimestamp(),
    });
    await batch.commit();
  }

  async markRead(chatId: string) {
    const me = auth.currentUser?.uid;
    if (!me) return;
    await updateDoc(doc(db, 'chats', chatId), { [`readAt.${me}`]: serverTimestamp() }).catch(() => undefined);
  }

  /** Dono do grupo: renomear e mudar quem participa. */
  async editGroup(chat: Chat, name: string, members: string[]) {
    const me = this.api.uid();
    const list = [...new Set([me, ...members])];
    if (list.length > MAX_GROUP) throw new SocialError(`Máximo de ${MAX_GROUP} pessoas por grupo`);
    if (!name.trim()) throw new SocialError('Dê um nome ao grupo');
    await updateDoc(doc(db, 'chats', chat.id), { name: name.trim().slice(0, 50), members: list });
  }

  async leaveGroup(chat: Chat) {
    const me = this.api.uid();
    await updateDoc(doc(db, 'chats', chat.id), { members: chat.members.filter((m) => m !== me) });
  }
}

