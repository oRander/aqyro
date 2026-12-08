import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api.service';
import { Auth } from '../core/auth.service';
import { Chat, Message, UserMini } from '../core/models';
import { MAX_GROUP, Social } from '../core/social.service';
import { Avatar } from '../shared/avatar';
import { PeoplePicker } from '../shared/people-picker';
import { UserTags } from '../shared/user-tags';

/** Uma conversa (individual ou em grupo), em tempo real. */
@Component({
  selector: 'app-chat',
  imports: [FormsModule, RouterLink, Avatar, UserTags, PeoplePicker],
  template: `
    @let c = chat();
    <header class="page-head">
      <div class="title-row">
        <a routerLink="/mensagens" class="btn ghost sm back" aria-label="Voltar">←</a>
        @if (c) {
          @if (c.type === 'DM' && c.others[0]; as o) {
            <a class="who" [routerLink]="['/u', o.handle]">
              <app-avatar [name]="o.name" [src]="o.avatarUrl" [size]="32" />
              <span><strong>{{ o.name }}</strong> <app-user-tags [user]="o" /><br /><span class="muted small mono">&#64;{{ o.handle }}</span></span>
            </a>
          } @else {
            <span class="who">
              <span class="group-icon">{{ (c.name ?? '#')[0] }}</span>
              <span><strong>{{ c.name }}</strong><br /><span class="muted small mono">{{ c.members.length }} pessoas</span></span>
            </span>
            <span class="spacer"></span>
            <button class="btn sm" (click)="managing.set(!managing())">{{ managing() ? 'Fechar' : 'Grupo' }}</button>
          }
        }
      </div>
    </header>

    @if (gone()) {
      <div class="empty"><h3>Conversa indisponível</h3><p>Ela não existe ou você não participa mais dela.</p></div>
    } @else if (c) {
      @if (managing() && c.type === 'GROUP') {
        <section class="section manage">
          <p class="label">Quem está no grupo</p>
          <div class="members">
            <div class="member"><app-avatar [name]="meName()" [size]="28" /> Você @if (isOwner()) { <span class="chip accent">dono</span> }</div>
            @for (u of c.others; track u.uid) {
              <div class="member">
                <a [routerLink]="['/u', u.handle]" class="row"><app-avatar [name]="u.name" [src]="u.avatarUrl" [size]="28" /> {{ u.name }}</a>
                @if (u.uid === c.createdBy) { <span class="chip accent">dono</span> }
                <span class="spacer"></span>
                @if (isOwner()) { <button class="btn ghost sm danger" (click)="removeMember(u)">Remover</button> }
              </div>
            }
          </div>

          @if (isOwner()) {
            <div class="field">
              <label for="gname">Nome do grupo</label>
              <div class="row">
                <input id="gname" class="input" [(ngModel)]="newName" maxlength="50" />
                <button class="btn" (click)="rename()" [disabled]="busy() || !newName.trim() || newName.trim() === c.name">Salvar</button>
              </div>
            </div>
            <app-people-picker [(selected)]="toAdd" [max]="maxGroup - c.members.length" [exclude]="c.members" />
            @if (toAdd().length) {
              <button class="btn primary" (click)="addMembers()" [disabled]="busy()">Adicionar {{ toAdd().length }} ao grupo</button>
            }
          }
          @if (error()) { <p class="error-text">{{ error() }}</p> }
          <div class="row"><span class="spacer"></span><button class="btn danger sm" (click)="leave()">Sair do grupo</button></div>
        </section>
      }

      <div class="messages" #list>
        @for (m of messages(); track m.id; let i = $index) {
          @let prev = messages()[i - 1];
          @if (!prev || day(prev.createdAt) !== day(m.createdAt)) {
            <p class="day mono">{{ dayLabel(m.createdAt) }}</p>
          }
          <div class="msg" [class.mine]="m.mine" [class.cont]="prev && prev.senderId === m.senderId && day(prev.createdAt) === day(m.createdAt)">
            @if (!m.mine && c.type === 'GROUP' && !(prev && prev.senderId === m.senderId)) {
              <a class="sender" [routerLink]="['/u', m.sender.handle]">{{ m.sender.name }}</a>
            }
            <p class="bubble">{{ m.text }}<time class="mono">{{ hour(m.createdAt) }}</time></p>
          </div>
        } @empty {
          <p class="empty small">Nenhuma mensagem ainda. Manda um oi!</p>
        }
      </div>

      <form class="composer" (ngSubmit)="send()">
        <textarea class="input" name="text" [(ngModel)]="text" rows="1" maxlength="1000" placeholder="Escreva uma mensagem"
                  (keydown.enter)="onEnter($event)" aria-label="Mensagem"></textarea>
        <button class="btn primary" type="submit" [disabled]="!text.trim() || sending()">Enviar</button>
      </form>
    } @else {
      <div class="spinner"></div>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100vh; }
    .back { font-size: 1.1rem; padding: 0 8px; }
    .who { display: flex; align-items: center; gap: 10px; line-height: 1.2; min-width: 0; }
    .group-icon { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; border-radius: 3px;
      background: var(--surface-3); border: 1px solid var(--border-strong); font: 800 1rem var(--font-display);
      text-transform: uppercase; color: var(--accent); }
    .manage { display: flex; flex-direction: column; gap: 14px; background: var(--surface); }
    .members { display: flex; flex-direction: column; gap: 6px; }
    .member { display: flex; align-items: center; gap: 8px; }
    .member a:hover { text-decoration: underline; }
    .messages { flex: 1; display: flex; flex-direction: column; gap: 2px; padding: 16px 18px; }
    .day { align-self: center; margin: 14px 0 8px; font-size: 0.7rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }
    .msg { display: flex; flex-direction: column; align-items: flex-start; max-width: 78%; margin-top: 8px; }
    .msg.cont { margin-top: 0; }
    .msg.mine { align-self: flex-end; align-items: flex-end; }
    .sender { font: 700 0.8rem var(--font-display); text-transform: uppercase; letter-spacing: 0.05em; color: var(--accent); margin-bottom: 2px; }
    .bubble { padding: 7px 10px; background: var(--surface-2); border: 1px solid var(--border); border-radius: 3px;
      white-space: pre-wrap; word-wrap: break-word; }
    .mine .bubble { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
    .bubble time { font-size: 0.64rem; margin-left: 10px; opacity: 0.6; float: right; margin-top: 6px; }
    .composer { position: sticky; bottom: 0; display: flex; gap: 8px; align-items: flex-end; padding: 12px 18px;
      background: var(--bg); border-top: 1px solid var(--border); }
    .composer textarea { resize: none; min-height: 40px; max-height: 140px; field-sizing: content; }
    @media (max-width: 640px) { .composer { bottom: 58px; } }
  `,
})
export class ChatPage {
  social = inject(Social);
  private auth = inject(Auth);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private list = viewChild<ElementRef<HTMLElement>>('list');

  id = input.required<string>();
  maxGroup = MAX_GROUP;
  chat = signal<Chat | null>(null);
  messages = signal<Message[]>([]);
  gone = signal(false);
  managing = signal(false);
  text = '';
  newName = '';
  toAdd = signal<UserMini[]>([]);
  sending = signal(false);
  busy = signal(false);
  error = signal<string | null>(null);

  meName = computed(() => this.auth.me()?.name ?? 'Você');
  isOwner = computed(() => this.chat()?.createdBy === this.auth.me()?.id);

  private stop: (() => void) | null = null;
  private markedFor: string | null = null;

  constructor() {
    effect(() => {
      const id = this.id();
      this.stop?.();
      this.chat.set(null);
      this.messages.set([]);
      this.gone.set(false);
      this.stop = this.social.watch(
        id,
        (c) => {
          if (!c) return this.gone.set(true);
          if (!this.chat()) this.newName = c.name ?? '';
          this.chat.set(c);
          // marca como lida uma vez por mensagem nova (evita repetir enquanto o horário do servidor não volta)
          if (c.unread && c.lastMessage && c.lastMessage.id !== this.markedFor) {
            this.markedFor = c.lastMessage.id;
            this.social.markRead(id);
          }
        },
        (m) => {
          this.messages.set(m);
          setTimeout(() => window.scrollTo({ top: document.body.scrollHeight }), 0);
        },
      );
    });
    this.destroyRef.onDestroy(() => this.stop?.());
  }

  onEnter(e: Event) {
    const k = e as KeyboardEvent;
    if (k.shiftKey) return; // Shift+Enter quebra linha
    k.preventDefault();
    this.send();
  }

  async send() {
    const body = this.text.trim();
    if (!body || this.sending()) return;
    this.sending.set(true);
    this.text = '';
    try {
      await this.social.send(this.id(), body);
    } catch (e) {
      this.text = body;
      this.error.set(errorMessage(e, 'Não foi possível enviar.'));
    } finally {
      this.sending.set(false);
    }
  }

  private async run(fn: () => Promise<void>) {
    this.busy.set(true);
    this.error.set(null);
    try {
      await fn();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }

  rename() {
    const c = this.chat()!;
    this.run(() => this.social.editGroup(c, this.newName, c.members));
  }

  addMembers() {
    const c = this.chat()!;
    this.run(async () => {
      await this.social.editGroup(c, c.name ?? '', [...c.members, ...this.toAdd().map((u) => u.uid)]);
      this.toAdd.set([]);
    });
  }

  removeMember(u: UserMini) {
    const c = this.chat()!;
    this.run(() => this.social.editGroup(c, c.name ?? '', c.members.filter((m) => m !== u.uid)));
  }

  leave() {
    const c = this.chat()!;
    this.run(async () => {
      await this.social.leaveGroup(c);
      this.router.navigateByUrl('/mensagens');
    });
  }

  day(iso: string) {
    return new Date(iso).toDateString();
  }

  dayLabel(iso: string) {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date(Date.now() - 86400000);
    if (d.toDateString() === today.toDateString()) return 'Hoje';
    if (d.toDateString() === yesterday.toDateString()) return 'Ontem';
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
  }

  hour(iso: string) {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
}
