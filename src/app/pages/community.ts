import { Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api.service';
import { Community, Member, Post } from '../core/models';
import { Toast } from '../core/toast.service';
import { Avatar } from '../shared/avatar';
import { Composer } from '../shared/composer';
import { FeedList, FeedLoader } from '../shared/feed-list';
import { GameChip } from '../shared/game-chip';
import { UserTags } from '../shared/user-tags';

@Component({
  selector: 'app-community',
  imports: [RouterLink, Avatar, Composer, FeedList, GameChip, UserTags],
  template: `
    @if (community(); as c) {
      <header class="hero" [style.--c]="c.game?.color ?? '#ff5a1f'">
        <div class="banner"></div>
        <div class="hero-body">
          <span class="icon">{{ c.name[0] }}</span>
          <div class="row title">
            <div class="grow">
              <h1>{{ c.name }}</h1>
              <div class="chips meta">
                <span class="chip">{{ c.kind === 'GAME' ? 'Comunidade de jogo' : 'Grupo' }}</span>
                @if (c.privacy === 'PRIVATE') { <span class="chip warn">Privada</span> }
                @if (c.game) { <app-game-chip [game]="c.game" [full]="true" /> }
                <span class="muted small">{{ c.memberCount }} {{ c.memberCount === 1 ? 'membro' : 'membros' }}</span>
              </div>
            </div>
            @if (c.amOwner) {
              <button class="btn sm" (click)="copyInvite()">Copiar convite</button>
            } @else if (c.amMember) {
              <button class="btn sm following" (click)="leave()">Sair</button>
            } @else {
              <button class="btn primary sm" (click)="join()">Entrar</button>
            }
          </div>
          @if (c.description) { <p class="desc">{{ c.description }}</p> }
          <p class="muted small">Criada por <a class="link" [routerLink]="['/u', c.owner.handle]">&#64;{{ c.owner.handle }}</a></p>
        </div>
      </header>

      @if (canRead()) {
        <nav class="tabs">
          <button class="tab" [class.on]="tab() === 'posts'" (click)="tab.set('posts')">Posts</button>
          <button class="tab" [class.on]="tab() === 'members'" (click)="tab.set('members')">Membros</button>
        </nav>
        @if (tab() === 'members') {
          @for (m of members(); track m.user.handle) {
            <a class="member" [routerLink]="['/u', m.user.handle]">
              <app-avatar [name]="m.user.name" [src]="m.user.avatarUrl" [size]="40" />
              <span class="grow"><strong>{{ m.user.name }}</strong> <app-user-tags [user]="m.user" /><br />
                <span class="muted small">&#64;{{ m.user.handle }}</span></span>
              @if (m.role === 'OWNER') { <span class="chip accent">Dono</span> }
            </a>
          }
        } @else {
          @if (c.amMember) {
            <app-composer [communitySlug]="c.slug" [fixedGame]="c.game?.slug ?? null" (posted)="onPosted($event)"
                          [placeholder]="'Escreva para ' + c.name" />
          } @else {
            <div class="section join-cta"><span class="muted">Entre na comunidade para postar.</span>
              <button class="btn primary sm" (click)="join()">Entrar</button></div>
          }
          <app-feed-list [loader]="loader()" emptyText="Ninguém postou aqui ainda. Puxe o assunto!" />
        }
      } @else {
        <div class="empty">
          <h3>Grupo privado</h3>
          <p>Você recebeu o convite. Entre para ver os posts e os membros.</p>
        </div>
      }
    } @else if (error()) {
      <div class="empty"><h3>Comunidade não encontrada</h3><p>{{ error() }}</p></div>
    } @else {
      <div class="spinner"></div>
    }
  `,
  styles: `
    .banner { height: 110px; background: repeating-linear-gradient(-45deg, transparent 0 14px, rgba(0,0,0,.22) 14px 28px), var(--c); }
    .hero-body { padding: 0 18px 16px; display: flex; flex-direction: column; gap: 10px; border-bottom: 1px solid var(--border); }
    .icon { width: 76px; height: 76px; margin-top: -38px; border-radius: 4px; border: 4px solid var(--bg); display: inline-flex;
      align-items: center; justify-content: center; font: 800 2.2rem var(--font-display); text-transform: uppercase; color: #0d0d0c; background: var(--c); }
    .title { align-items: flex-start; }
    .grow { flex: 1; min-width: 0; }
    .meta { margin-top: 6px; align-items: center; }
    .desc { color: var(--text-2); }
    .member { display: flex; align-items: center; gap: 12px; padding: 12px 18px; border-bottom: 1px solid var(--border); }
    .member:hover { background: var(--surface); }
    .join-cta { display: flex; align-items: center; justify-content: space-between; }
  `,
})
export class CommunityPage {
  private api = inject(Api);
  private toast = inject(Toast);
  private title = inject(Title);
  private feed = viewChild(FeedList);

  slug = input.required<string>();
  community = signal<Community | null>(null);
  members = signal<Member[]>([]);
  error = signal<string | null>(null);
  tab = signal<'posts' | 'members'>('posts');

  canRead = computed(() => {
    const c = this.community();
    return !!c && (c.privacy === 'PUBLIC' || c.amMember);
  });

  loader = computed<FeedLoader>(() => {
    const slug = this.slug();
    this.canRead(); // recarrega o feed quando a pessoa entra
    return (before) => this.api.communityPosts(slug, before);
  });

  constructor() {
    effect(() => {
      const slug = this.slug();
      this.community.set(null);
      this.error.set(null);
      this.api.community(slug).subscribe({
        next: (c) => {
          this.community.set(c);
          this.title.setTitle(`${c.name} · AQYRO`);
        },
        error: (e) => this.error.set(errorMessage(e)),
      });
    });
    effect(() => {
      if (this.tab() === 'members' && this.canRead()) this.api.members(this.slug()).subscribe((m) => this.members.set(m));
    });
  }

  join() {
    this.api.join(this.slug()).subscribe({
      next: (c) => {
        this.community.set(c);
        this.toast.show(`Você entrou em ${c.name}`);
      },
      error: (e) => this.toast.show(errorMessage(e)),
    });
  }

  leave() {
    this.api.leave(this.slug()).subscribe({
      next: (c) => this.community.set(c),
      error: (e) => this.toast.show(errorMessage(e)),
    });
  }

  copyInvite() {
    navigator.clipboard.writeText(`${location.origin}/c/${this.slug()}`).then(
      () => this.toast.show('Link de convite copiado'),
      () => this.toast.show(`${location.origin}/c/${this.slug()}`),
    );
  }

  onPosted(p: Post) {
    this.feed()?.prepend(p);
  }
}
