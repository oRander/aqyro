import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api.service';
import { Auth } from '../core/auth.service';
import { UserMini } from '../core/models';
import { MAX_GROUP, Social } from '../core/social.service';
import { TimeAgoPipe } from '../core/time-ago.pipe';
import { Avatar } from '../shared/avatar';
import { PeoplePicker } from '../shared/people-picker';

/** Lista de conversas (individuais e grupos) e criação de grupo. */
@Component({
  selector: 'app-chats',
  imports: [FormsModule, RouterLink, Avatar, TimeAgoPipe, PeoplePicker],
  template: `
    <header class="page-head">
      <div class="title-row">
        <h1>Mensagens</h1>
        <span class="spacer"></span>
        <button class="btn sm" [class.primary]="!creating()" (click)="creating.set(!creating())">
          {{ creating() ? 'Cancelar' : '+ Novo grupo' }}
        </button>
      </div>
    </header>

    @if (creating()) {
      <section class="section new-group">
        <div class="field">
          <label for="gname">Nome do grupo</label>
          <input id="gname" class="input" [(ngModel)]="name" maxlength="50" placeholder="Ex.: Galera de sexta" />
        </div>
        <app-people-picker [(selected)]="picked" [max]="maxGroup - 1" [exclude]="myId()" />
        @if (error()) { <p class="error-text">{{ error() }}</p> }
        <div class="row">
          <span class="muted small mono">{{ picked().length + 1 }}/{{ maxGroup }} pessoas</span>
          <span class="spacer"></span>
          <button class="btn primary" (click)="create()" [disabled]="busy() || !name.trim() || !picked().length">Criar grupo</button>
        </div>
      </section>
    }

    @for (c of social.chats(); track c.id) {
      <a class="chat" [routerLink]="['/mensagens', c.id]" [class.unread]="c.unread">
        @if (c.type === 'GROUP') {
          <span class="group-icon">{{ (c.name ?? '#')[0] }}</span>
        } @else if (c.others[0]; as o) {
          <app-avatar [name]="o.name" [src]="o.avatarUrl" [size]="44" />
        }
        <span class="info">
          <span class="top">
            <strong>{{ title(c) }}</strong>
            @if (c.type === 'GROUP') { <span class="chip">{{ c.members.length }} pessoas</span> }
            <span class="spacer"></span>
            @if (c.lastMessage) { <time class="mono muted">{{ c.lastMessage.at | timeAgo }}</time> }
          </span>
          <span class="preview">
            @if (c.lastMessage) {
              @if (c.type === 'GROUP') { <b>{{ c.lastMessage.senderName.split(' ')[0] }}:</b> }
              {{ c.lastMessage.text }}
            } @else {
              <em>Nenhuma mensagem ainda</em>
            }
          </span>
        </span>
        @if (c.unread) { <span class="dot-unread" aria-label="Não lida"></span> }
      </a>
    } @empty {
      @if (social.chatsLoaded()) {
        <div class="empty">
          <h3>Nenhuma conversa ainda</h3>
          <p>Abra o perfil de alguém e clique em "Mensagem", ou crie um grupo com a galera.</p>
        </div>
      } @else {
        <div class="spinner"></div>
      }
    }
  `,
  styles: `
    .new-group { display: flex; flex-direction: column; gap: 14px; background: var(--surface); }
    .chat { display: flex; align-items: center; gap: 12px; padding: 14px 18px; border-bottom: 1px solid var(--border);
      border-left: 3px solid transparent; }
    .chat:hover { background: var(--surface); }
    .chat.unread { border-left-color: var(--accent); }
    .chat.unread strong, .chat.unread .preview { color: var(--text); }
    .group-icon { width: 44px; height: 44px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
      border-radius: 3px; background: var(--surface-3); border: 1px solid var(--border-strong);
      font: 800 1.3rem var(--font-display); text-transform: uppercase; color: var(--accent); }
    .info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .top { display: flex; align-items: center; gap: 8px; }
    .top strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    time { font-size: 0.72rem; white-space: nowrap; }
    .preview { color: var(--muted); font-size: 0.92rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .preview b { color: var(--text-2); font-weight: 600; }
    .dot-unread { width: 9px; height: 9px; background: var(--accent); flex-shrink: 0; }
  `,
})
export class ChatsPage {
  social = inject(Social);
  private router = inject(Router);
  private auth = inject(Auth);

  myId = computed(() => (this.auth.me() ? [this.auth.me()!.id] : []));
  maxGroup = MAX_GROUP;
  creating = signal(false);
  name = '';
  picked = signal<UserMini[]>([]);
  busy = signal(false);
  error = signal<string | null>(null);

  title(c: { type: string; name: string | null; others: UserMini[] }) {
    if (c.type === 'GROUP') return c.name ?? 'Grupo';
    return c.others[0]?.name ?? 'Conversa';
  }

  async create() {
    this.busy.set(true);
    this.error.set(null);
    try {
      const id = await this.social.createGroup(this.name, this.picked().map((u) => u.uid));
      this.router.navigate(['/mensagens', id]);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
