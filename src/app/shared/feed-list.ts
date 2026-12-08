import { Component, effect, input, signal, untracked } from '@angular/core';
import { Observable } from 'rxjs';
import { Post } from '../core/models';
import { PostCard } from './post-card';

export type FeedLoader = (before?: Post) => Observable<Post[]>;

/** Lista de posts com "carregar mais" por cursor. Recarrega quando o loader muda. */
@Component({
  selector: 'app-feed-list',
  imports: [PostCard],
  template: `
    @for (p of posts(); track p.id) {
      <app-post-card [post]="p" (changed)="replace($event)" (deleted)="remove($event)" />
    } @empty {
      @if (!loading()) {
        <div class="empty">
          <h3>{{ emptyTitle() }}</h3>
          <p>{{ emptyText() }}</p>
        </div>
      }
    }
    @if (loading()) { <div class="spinner"></div> }
    @if (error()) { <p class="empty error-text">{{ error() }}</p> }
    @if (hasMore() && !loading() && posts().length) {
      <div class="more"><button class="btn" (click)="loadMore()">Carregar mais</button></div>
    }
  `,
  styles: `.more { display: flex; justify-content: center; padding: 18px; }`,
})
export class FeedList {
  loader = input.required<FeedLoader>();
  emptyTitle = input('Nada por aqui ainda');
  emptyText = input('Seja o primeiro a postar.');

  posts = signal<Post[]>([]);
  loading = signal(false);
  hasMore = signal(true);
  error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const load = this.loader();
      untracked(() => this.reset(load));
    });
  }

  private reset(load: FeedLoader) {
    this.posts.set([]);
    this.hasMore.set(true);
    this.fetch(load);
  }

  loadMore() {
    const last = this.posts().at(-1);
    this.fetch(this.loader(), last);
  }

  private fetch(load: FeedLoader, before?: Post) {
    this.loading.set(true);
    this.error.set(null);
    load(before).subscribe({
      next: (page) => {
        // ignora respostas de um loader antigo (troca rápida de aba)
        if (load !== this.loader()) return;
        this.posts.update((cur) => [...cur, ...page]);
        this.hasMore.set(page.length >= 20);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Não foi possível carregar os posts.');
      },
    });
  }

  prepend(p: Post) {
    this.posts.update((cur) => [p, ...cur]);
  }

  replace(p: Post) {
    this.posts.update((cur) => cur.map((x) => (x.id === p.id ? p : x)));
  }

  remove(id: string) {
    this.posts.update((cur) => cur.filter((x) => x.id !== id));
  }
}
