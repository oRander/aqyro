import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Auth } from '../core/auth.service';
import { Post } from '../core/models';
import { Composer } from '../shared/composer';
import { FeedList, FeedLoader } from '../shared/feed-list';

type Tab = { id: string; label: string; color?: string };

@Component({
  selector: 'app-home',
  imports: [Composer, FeedList, RouterLink],
  template: `
    <header class="page-head">
      <nav class="tabs" aria-label="Abas do feed">
        @for (t of tabs(); track t.id) {
          <button class="tab" [class.on]="tab() === t.id" (click)="tab.set(t.id)">
            @if (t.color) { <span class="dot" [style.background]="t.color"></span> }
            {{ t.label }}
          </button>
        }
        <a class="tab add" routerLink="/configuracoes" title="Escolher meus jogos">+</a>
      </nav>
    </header>

    <app-composer [fixedGame]="gameTab()" (posted)="onPosted($event)"
                  [placeholder]="tab() === 'lfg' ? 'Clique em + Bora jogar e diga o que quer jogar' : null" />

    <app-feed-list [loader]="loader()" [emptyTitle]="emptyTitle()" [emptyText]="emptyText()" />
  `,
  styles: `.add { font-size: 1.2rem; padding: 10px 16px; color: var(--muted); }`,
})
export class HomePage {
  private api = inject(Api);
  private auth = inject(Auth);
  private feed = viewChild.required(FeedList);

  tab = signal('foryou');

  tabs = computed<Tab[]>(() => [
    { id: 'foryou', label: 'Para você' },
    { id: 'following', label: 'Seguindo' },
    { id: 'lfg', label: 'Bora jogar' },
    ...(this.auth.me()?.games ?? []).map((g) => ({ id: 'game:' + g.slug, label: g.name, color: g.color })),
  ]);

  gameTab = computed(() => (this.tab().startsWith('game:') ? this.tab().slice(5) : null));

  loader = computed<FeedLoader>(() => {
    const t = this.tab();
    const game = this.gameTab();
    if (game) return (before) => this.api.gamePosts(game, before);
    if (t === 'following') return (before) => this.api.feed('following', before);
    if (t === 'lfg') return (before) => this.api.feed('foryou', before, 'LFG');
    return (before) => this.api.feed('foryou', before);
  });

  emptyTitle = computed(() => (this.tab() === 'following' ? 'Seu feed está quieto' : 'Nada por aqui ainda'));
  emptyText = computed(() =>
    this.tab() === 'following'
      ? 'Siga jogadores e entre em comunidades para ver os posts deles aqui.'
      : 'Seja o primeiro a postar.',
  );

  onPosted(p: Post) {
    this.feed().prepend(p);
  }
}
