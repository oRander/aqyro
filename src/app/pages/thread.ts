import { Component, effect, inject, input, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Api, errorMessage } from '../core/api.service';
import { Post, PostThread } from '../core/models';
import { Composer } from '../shared/composer';
import { PostCard } from '../shared/post-card';

@Component({
  selector: 'app-thread',
  imports: [PostCard, Composer],
  template: `
    <header class="page-head">
      <div class="title-row">
        <button class="btn ghost sm" (click)="back()" aria-label="Voltar">←</button>
        <h2>Post</h2>
      </div>
    </header>
    @if (thread(); as t) {
      <app-post-card [post]="t.post" [linked]="false" (changed)="updateMain($event)" (deleted)="back()" />
      <app-composer [parentId]="t.post.id"
                    [placeholder]="t.post.kind === 'LFG' ? 'Topa? Diga quando pode e onde joga (PC, console...)' : null"
                    (posted)="addReply($event)" />
      @for (r of t.replies; track r.id) {
        <app-post-card [post]="r" [reply]="true" [linked]="false" (changed)="updateReply($event)" (deleted)="removeReply($event)" />
      } @empty {
        <p class="empty small">Nenhuma resposta ainda.</p>
      }
    } @else if (error()) {
      <div class="empty"><h3>Post não encontrado</h3><p>{{ error() }}</p></div>
    } @else {
      <div class="spinner"></div>
    }
  `,
})
export class ThreadPage {
  private api = inject(Api);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private composer = viewChild(Composer);

  id = input.required<string>();
  thread = signal<PostThread | null>(null);
  error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const id = this.id();
      this.thread.set(null);
      this.api.thread(id).subscribe({
        next: (t) => {
          this.thread.set(t);
          if (this.route.snapshot.queryParamMap.get('responder')) setTimeout(() => this.composer()?.focus());
        },
        error: (e) => this.error.set(errorMessage(e)),
      });
    });
  }

  back() {
    if (history.length > 1) history.back();
    else this.router.navigateByUrl('/');
  }

  updateMain(p: Post) {
    this.thread.update((t) => (t ? { ...t, post: p } : t));
  }

  addReply(p: Post) {
    this.thread.update((t) => (t ? { post: { ...t.post, replyCount: t.post.replyCount + 1 }, replies: [...t.replies, p] } : t));
  }

  updateReply(p: Post) {
    this.thread.update((t) => (t ? { ...t, replies: t.replies.map((r) => (r.id === p.id ? p : r)) } : t));
  }

  removeReply(id: string) {
    this.thread.update((t) =>
      t ? { post: { ...t.post, replyCount: Math.max(0, t.post.replyCount - 1) }, replies: t.replies.filter((r) => r.id !== id) } : t,
    );
  }
}
