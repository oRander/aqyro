import { Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Auth } from '../core/auth.service';
import { Community, GameDetail, PlayerCard, Post } from '../core/models';
import { Composer } from '../shared/composer';
import { FeedList, FeedLoader } from '../shared/feed-list';
import { PlayerCardView } from '../shared/player-card';

type Tab = 'posts' | 'lfg' | 'players' | 'communities';

@Component({
  selector: 'app-game',
  imports: [Composer, FeedList, RouterLink, PlayerCardView],
  template: `
    @if (detail(); as d) {
      <header class="hero" [style.--c]="d.game.color">
        <div class="hero-row">
          <span class="badge">{{ d.game.shortName }}</span>
          <div class="grow">
            <h1>{{ d.game.name }}</h1>
            <p class="muted small">{{ d.game.genre }} · {{ d.players }} jogadores · {{ d.posts }} posts</p>
          </div>
          @if (d.mine) { <span class="chip accent">Seu jogo</span> }
          @else { <a class="btn sm" routerLink="/configuracoes">Adicionar aos meus jogos</a> }
        </div>
      </header>
      <nav class="tabs page-tabs">
        <button class="tab" [class.on]="tab() === 'posts'" (click)="tab.set('posts')">Feed</button>
        <button class="tab" [class.on]="tab() === 'lfg'" (click)="tab.set('lfg')">Bora jogar</button>
        <button class="tab" [class.on]="tab() === 'players'" (click)="tab.set('players')">Jogadores</button>
        <button class="tab" [class.on]="tab() === 'communities'" (click)="tab.set('communities')">Comunidades</button>
      </nav>

      @switch (tab()) {
        @case ('players') {
          <div class="section row">
            <label class="row small"><input type="checkbox" [checked]="lftOnly()" (change)="lftOnly.set(!lftOnly())" /> Só quem procura parceiro</label>
          </div>
          @for (p of players(); track p.user.handle) { <app-player-card [player]="p" /> }
          @empty { <p class="empty">Ninguém encontrado com esse filtro.</p> }
        }
        @case ('communities') {
          <div class="section row">
            <span class="muted small">Comunidades de {{ d.game.name }}</span><span class="spacer"></span>
            <a class="btn sm" routerLink="/comunidades" [queryParams]="{ criar: 1, jogo: d.game.slug }">Criar comunidade</a>
          </div>
          @for (c of communities(); track c.slug) {
            <a class="community" [routerLink]="['/c', c.slug]">
              <strong>{{ c.name }}</strong>
              <span class="muted small">{{ c.memberCount }} membros @if (c.amMember) { · você participa }</span>
              @if (c.description) { <p class="small desc">{{ c.description }}</p> }
            </a>
          } @empty { <p class="empty">Ainda não há comunidades desse jogo.</p> }
        }
        @default {
          <app-composer [fixedGame]="slug()" (posted)="onPosted($event)" />
          <app-feed-list [loader]="loader()" emptyText="Ninguém postou sobre esse jogo ainda. Abra os trabalhos!" />
        }
      }
    } @else {
      <div class="spinner"></div>
    }
  `,
  styles: `
    .hero { padding: 22px 18px 16px; border-top: 4px solid var(--c); }
    .hero-row { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
    .grow { flex: 1; min-width: 0; }
    .badge { width: 60px; height: 60px; border-radius: 3px; display: inline-flex; align-items: center; justify-content: center;
      font: 800 1.15rem var(--font-display); text-transform: uppercase; color: #0d0d0c; background: var(--c); box-shadow: 4px 4px 0 #000; }
    .page-tabs { position: sticky; top: 0; z-index: 5; background: var(--bg); }
    .community { display: flex; flex-direction: column; gap: 2px; padding: 14px 18px; border-bottom: 1px solid var(--border); }
    .community:hover { background: var(--surface); }
    .desc { color: var(--text-2); margin-top: 4px; }
  `,
})
export class GamePage {
  private api = inject(Api);
  private title = inject(Title);
  auth = inject(Auth);
  private feed = viewChild(FeedList);

  slug = input.required<string>();
  detail = signal<GameDetail | null>(null);
  tab = signal<Tab>('posts');
  lftOnly = signal(false);
  players = signal<PlayerCard[]>([]);
  communities = signal<Community[]>([]);

  loader = computed<FeedLoader>(() => {
    const slug = this.slug();
    const kind = this.tab() === 'lfg' ? 'LFG' : undefined;
    return (before) => this.api.gamePosts(slug, before, kind);
  });

  constructor() {
    effect(() => {
      const slug = this.slug();
      this.detail.set(null);
      this.tab.set('posts');
      this.api.game(slug).subscribe((d) => {
        this.detail.set(d);
        this.title.setTitle(`${d.game.name} · AQYRO`);
      });
    });
    effect(() => {
      const slug = this.slug();
      if (this.tab() === 'players') this.api.players({ game: slug, lft: this.lftOnly() }).subscribe((p) => this.players.set(p));
      if (this.tab() === 'communities') this.api.gameCommunities(slug).subscribe((c) => this.communities.set(c));
    });
  }

  onPosted(p: Post) {
    this.feed()?.prepend(p);
  }
}
