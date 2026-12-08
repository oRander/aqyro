import { Component, effect, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AppNotification } from '../core/models';
import { Social } from '../core/social.service';
import { TimeAgoPipe } from '../core/time-ago.pipe';
import { Avatar } from '../shared/avatar';
import { UserTags } from '../shared/user-tags';

const VERB: Record<AppNotification['type'], string> = {
  FOLLOW: 'começou a te seguir',
  LIKE: 'curtiu seu post',
  REPLY: 'respondeu seu post',
  RATE: 'avaliou você',
  JOIN: 'entrou na sua comunidade',
};

@Component({
  selector: 'app-notifications',
  imports: [RouterLink, Avatar, UserTags, TimeAgoPipe],
  template: `
    <header class="page-head"><div class="title-row"><h1>Notificações</h1></div></header>
    @for (n of social.notifications(); track n.id) {
      <div class="item" role="link" tabindex="0" [class.unread]="!n.read" (click)="open(n)" (keydown.enter)="open(n)" [attr.data-type]="n.type">
        <span class="mark">{{ icon[n.type] }}</span>
        <app-avatar [name]="n.actor.name" [src]="n.actor.avatarUrl" [size]="38" />
        <span class="body">
          <span class="line">
            <a class="who" [routerLink]="['/u', n.actor.handle]" (click)="$event.stopPropagation()">{{ n.actor.name }}</a>
            <app-user-tags [user]="n.actor" />
            {{ verb[n.type] }}@if (n.type === 'JOIN' && n.communityName) { <strong>&nbsp;{{ n.communityName }}</strong> }
          </span>
          @if (n.text) { <span class="excerpt">{{ n.text }}</span> }
        </span>
        <time class="mono muted">{{ n.createdAt | timeAgo }}</time>
      </div>
    } @empty {
      <div class="empty"><h3>Nada novo por aqui</h3><p>Quando alguém te seguir, curtir, responder ou avaliar você, aparece aqui.</p></div>
    }
  `,
  styles: `
    .item { display: flex; align-items: flex-start; gap: 12px; padding: 14px 18px; border-bottom: 1px solid var(--border);
      cursor: pointer; border-left: 3px solid transparent; }
    .item:hover { background: var(--surface); }
    .item.unread { border-left-color: var(--accent); background: var(--accent-soft); }
    .mark { width: 22px; flex-shrink: 0; text-align: center; font: 800 1rem/38px var(--font-display); color: var(--muted); }
    .item[data-type='LIKE'] .mark { color: var(--like); }
    .item[data-type='FOLLOW'] .mark, .item[data-type='JOIN'] .mark { color: var(--accent); }
    .item[data-type='REPLY'] .mark { color: var(--success); }
    .item[data-type='RATE'] .mark { color: var(--warn); }
    .body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; padding-top: 2px; }
    .line { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
    .who { font-weight: 700; }
    .who:hover { text-decoration: underline; }
    .excerpt { color: var(--text-2); font-size: 0.92rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    time { font-size: 0.72rem; padding-top: 4px; white-space: nowrap; }
  `,
})
export class NotificationsPage {
  social = inject(Social);
  private router = inject(Router);
  verb = VERB;
  icon: Record<AppNotification['type'], string> = { FOLLOW: '+', LIKE: '♥', REPLY: '↩', RATE: '★', JOIN: '#' };

  constructor() {
    // ao abrir a página (e quando chega algo novo com ela aberta), marca tudo como lido
    effect(() => {
      if (this.social.unreadNotifications() > 0) setTimeout(() => this.social.markAllRead(), 1500);
    });
  }

  open(n: AppNotification) {
    if (n.postId) this.router.navigate(['/post', n.postId]);
    else if (n.communityId) this.router.navigate(['/c', n.communityId]);
    else this.router.navigate(['/u', n.actor.handle]);
  }
}
