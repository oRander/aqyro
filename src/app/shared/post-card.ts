import { Component, inject, input, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api.service';
import { Post } from '../core/models';
import { TimeAgoPipe } from '../core/time-ago.pipe';
import { Toast } from '../core/toast.service';
import { Avatar } from './avatar';
import { GameChip } from './game-chip';
import { UserTags } from './user-tags';

@Component({
  selector: 'app-post-card',
  imports: [RouterLink, Avatar, UserTags, GameChip, TimeAgoPipe],
  template: `
    @let p = post();
    <article class="post" [class.reply]="reply()" (click)="open()">
      <a [routerLink]="['/u', p.author.handle]" (click)="$event.stopPropagation()">
        <app-avatar [name]="p.author.name" [src]="p.author.avatarUrl" [size]="reply() ? 36 : 44" />
      </a>
      <div class="body">
        <header>
          <a class="name" [routerLink]="['/u', p.author.handle]" (click)="$event.stopPropagation()">{{ p.author.name }}</a>
          <app-user-tags [user]="p.author" />
          <span class="muted handle mono">&#64;{{ p.author.handle }}</span>
          <time class="muted mono" [attr.datetime]="p.createdAt" [title]="p.createdAt">{{ p.createdAt | timeAgo }}</time>
        </header>

        @if (!reply() && (p.community || p.game)) {
          <div class="context">
            @if (p.game) { <app-game-chip [game]="p.game" /> }
            @if (p.community) {
              <a class="chip" [routerLink]="['/c', p.community.slug]" (click)="$event.stopPropagation()">
                @if (p.community.privacy === 'PRIVATE') { <span class="lock">privado ·</span> } {{ p.community.name }}
              </a>
            }
          </div>
        }

        @if (p.kind === 'LFG') {
          <div class="lfg">
            <span class="lfg-tag">LFG</span>
            <span class="lfg-title">Procurando grupo</span>
            @if (p.lfgMode) { <span class="lfg-mode">{{ p.lfgMode }}</span> }
            <span class="slots"><b>{{ p.lfgSlots }}</b> {{ p.lfgSlots === 1 ? 'vaga' : 'vagas' }}</span>
          </div>
        }

        <p class="content">{{ p.content }}</p>

        <footer>
          <button class="act" (click)="open(true); $event.stopPropagation()" [attr.aria-label]="'Responder'">
            <svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></svg>
            {{ p.replyCount || '' }}
          </button>
          <button class="act like" [class.on]="p.likedByMe" (click)="toggleLike(); $event.stopPropagation()"
                  [attr.aria-label]="p.likedByMe ? 'Descurtir' : 'Curtir'" [attr.aria-pressed]="p.likedByMe">
            <svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>
            {{ p.likeCount || '' }}
          </button>
          @if (p.kind === 'LFG' && !p.mine) {
            <button class="btn sm primary join" (click)="open(true); $event.stopPropagation()">Quero entrar</button>
          }
          <span class="spacer"></span>
          @if (p.mine) {
            @if (confirming()) {
              <button class="btn sm danger" (click)="remove(); $event.stopPropagation()">Apagar mesmo</button>
              <button class="btn sm ghost" (click)="confirming.set(false); $event.stopPropagation()">Cancelar</button>
            } @else {
              <button class="act" (click)="confirming.set(true); $event.stopPropagation()" aria-label="Apagar post">
                <svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"/></svg>
              </button>
            }
          }
        </footer>
      </div>
    </article>
  `,
  styles: `
    .post { display: flex; gap: 12px; padding: 16px 18px; border-bottom: 1px solid var(--border); cursor: pointer; transition: background 0.15s; }
    .post:hover { background: var(--surface); }
    .post.reply { padding-left: 32px; }
    .body { flex: 1; min-width: 0; }
    header { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.92rem; }
    .name { font-weight: 700; font-size: 0.98rem; }
    time::before { content: '/'; margin-right: 6px; color: var(--border-strong); }
    .lock { color: var(--warn); }
    .name:hover { text-decoration: underline; }
    .handle { overflow: hidden; text-overflow: ellipsis; }
    .context { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
    .context a.chip:hover { color: var(--text); border-color: var(--border-strong); }
    .lfg { display: flex; align-items: stretch; flex-wrap: wrap; margin-top: 10px; border: 1px solid var(--success);
      font: 700 0.95rem var(--font-display); text-transform: uppercase; letter-spacing: 0.05em; }
    .lfg > * { padding: 5px 10px; display: inline-flex; align-items: center; }
    .lfg-tag { background: var(--success); color: #0d0d0c; font-weight: 800; }
    .lfg-title { color: var(--success); }
    .lfg-mode { color: var(--text-2); border-left: 1px solid var(--border-strong); }
    .slots { margin-left: auto; color: var(--text-2); border-left: 1px solid var(--border-strong); gap: 5px; }
    .slots b { font: 600 1rem var(--font-mono); color: var(--success); }
    .content { margin-top: 8px; white-space: pre-wrap; word-wrap: break-word; }
    footer { display: flex; align-items: center; gap: 18px; margin-top: 10px; margin-left: -8px; }
    .act { display: inline-flex; align-items: center; gap: 6px; background: none; border: 0; cursor: pointer;
      color: var(--muted); font: 600 0.8rem var(--font-mono); padding: 6px 8px; border-radius: 3px; min-width: 36px; }
    .act svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; }
    .act:hover { color: var(--accent); background: var(--accent-soft); }
    .like:hover, .like.on { color: var(--like); }
    .like:hover { background: rgba(255, 59, 78, 0.1); }
    .like.on svg { fill: var(--like); stroke: var(--like); }
    .join { height: 28px; }
  `,
})
export class PostCard {
  private api = inject(Api);
  private router = inject(Router);
  private toast = inject(Toast);

  post = input.required<Post>();
  reply = input(false);
  /** Na página do próprio post, clicar não navega. */
  linked = input(true);
  changed = output<Post>();
  deleted = output<string>();

  confirming = signal(false);

  open(focusReply = false) {
    if (!this.linked() && !focusReply) return;
    const id = this.post().parentId ?? this.post().id;
    this.router.navigate(['/post', id], { queryParams: focusReply ? { responder: 1 } : {} });
  }

  toggleLike() {
    const p = this.post();
    // atualização otimista: muda na hora e corrige se a API falhar
    const optimistic = { ...p, likedByMe: !p.likedByMe, likeCount: p.likeCount + (p.likedByMe ? -1 : 1) };
    this.changed.emit(optimistic);
    (p.likedByMe ? this.api.unlike(p.id) : this.api.like(p.id)).subscribe({
      next: (fresh) => this.changed.emit(fresh),
      error: (e) => {
        this.changed.emit(p);
        this.toast.show(errorMessage(e));
      },
    });
  }

  remove() {
    this.api.deletePost(this.post().id).subscribe({
      next: () => {
        this.deleted.emit(this.post().id);
        this.toast.show('Post apagado');
      },
      error: (e) => this.toast.show(errorMessage(e)),
    });
  }
}
