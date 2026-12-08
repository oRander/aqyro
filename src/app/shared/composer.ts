import { Component, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api.service';
import { Auth } from '../core/auth.service';
import { Game, Post } from '../core/models';
import { Avatar } from './avatar';

const MAX = 500;

/** Caixa de publicar: post normal, "bora jogar" (chamado pra jogar junto, kind LFG no banco) ou resposta. */
@Component({
  selector: 'app-composer',
  imports: [FormsModule, Avatar],
  template: `
    @let me = auth.me();
    <form class="composer" (ngSubmit)="submit()">
      @if (me) { <app-avatar [name]="me.name" [src]="me.avatarUrl" [size]="parentId() ? 36 : 44" /> }
      <div class="main">
        <textarea #box class="text" name="content" [(ngModel)]="content" [placeholder]="placeholderText()"
                  [rows]="parentId() ? 2 : 3" maxlength="500" (keydown.control.enter)="submit()"></textarea>

        @if (lfg()) {
          <div class="lfg">
            <span class="lfg-tag">BORA JOGAR</span>
            <label class="mini">Pessoas
              <select class="input" name="slots" [(ngModel)]="slots">
                @for (n of [1, 2, 3, 4, 5]; track n) { <option [ngValue]="n">{{ n }}</option> }
              </select>
            </label>
            <label class="mini">Quando / como
              <input class="input" name="mode" [(ngModel)]="mode" placeholder="PC, sábado à noite..." maxlength="40" />
            </label>
          </div>
        }

        <div class="bar">
          @if (!parentId()) {
            @if (!fixedGame()) {
              <select class="input game-select" name="game" [(ngModel)]="gameSlug" aria-label="Jogo do post">
                <option [ngValue]="null">Sem jogo</option>
                @for (g of gameOptions(); track g.slug) { <option [ngValue]="g.slug">{{ g.name }}</option> }
              </select>
            }
            <button type="button" class="btn sm" [class.lfg-on]="lfg()" (click)="lfg.set(!lfg())"
                    [attr.aria-pressed]="lfg()" title="Chamar gente pra jogar junto">
              {{ lfg() ? 'Chamando gente' : '+ Bora jogar' }}
            </button>
          }
          <span class="spacer"></span>
          <span class="count" [class.warn]="remaining() < 40">{{ remaining() }}</span>
          <button class="btn primary sm" type="submit" [disabled]="!canPost()">
            {{ sending() ? 'Enviando...' : parentId() ? 'Responder' : 'Publicar' }}
          </button>
        </div>
        @if (error()) { <p class="error-text">{{ error() }}</p> }
      </div>
    </form>
  `,
  styles: `
    .composer { display: flex; gap: 12px; padding: 16px 18px; border-bottom: 1px solid var(--border); }
    .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
    .text { width: 100%; background: transparent; border: 0; outline: 0; resize: none; color: var(--text);
      font: 1.05rem var(--font); padding: 8px 0; }
    .text::placeholder { color: var(--muted); }
    .bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; border-top: 1px solid var(--border); padding-top: 10px; }
    .game-select { width: auto; height: 32px; padding: 0 10px; font-size: 0.85rem; }
    .lfg-on { background: var(--success); border-color: var(--success); color: #0d0d0c; }
    .lfg { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 0 12px 0 0; border: 1px solid var(--success); }
    .lfg-tag { align-self: stretch; display: inline-flex; align-items: center; padding: 0 10px; background: var(--success); color: #0d0d0c; font: 800 0.95rem var(--font-display); letter-spacing: 0.06em; }
    .lfg .mini { padding: 8px 0; }
    .mini { display: flex; align-items: center; gap: 6px; font: 600 0.7rem var(--font-mono); text-transform: uppercase; color: var(--muted); }
    .mini .input { height: 32px; padding: 0 8px; width: auto; }
    .mini input.input { width: 150px; }
    .count { font: 500 0.78rem var(--font-mono); color: var(--muted); }
    .count.warn { color: var(--warn); }
  `,
})
export class Composer {
  private api = inject(Api);
  auth = inject(Auth);
  private box = viewChild<ElementRef<HTMLTextAreaElement>>('box');

  /** Lista de jogos para o seletor; sem ela, usa os jogos da pessoa. */
  games = input<Game[] | null>(null);
  fixedGame = input<string | null>(null);
  communitySlug = input<string | null>(null);
  parentId = input<string | null>(null);
  placeholder = input<string | null>(null);
  posted = output<Post>();

  content = signal('');
  gameSlug = signal<string | null>(null);
  lfg = signal(false);
  slots = signal(1);
  mode = signal('');
  sending = signal(false);
  error = signal<string | null>(null);

  gameOptions = computed(() => this.games() ?? this.auth.me()?.games ?? []);
  remaining = computed(() => MAX - this.content().length);
  canPost = computed(() => this.content().trim().length > 0 && this.remaining() >= 0 && !this.sending());
  placeholderText = computed(() => {
    if (this.placeholder()) return this.placeholder()!;
    if (this.parentId()) return 'Escreva sua resposta';
    return this.lfg() ? 'Conte o que você quer jogar: plataforma, horário, se tem mic...' : 'Jogando o quê hoje?';
  });

  focus() {
    this.box()?.nativeElement.focus();
  }

  submit() {
    if (!this.canPost()) return;
    this.sending.set(true);
    this.error.set(null);
    this.api
      .createPost({
        content: this.content().trim(),
        gameSlug: this.fixedGame() ?? this.gameSlug(),
        communitySlug: this.communitySlug(),
        parentId: this.parentId(),
        kind: this.lfg() ? 'LFG' : 'POST',
        lfgSlots: this.lfg() ? this.slots() : null,
        lfgMode: this.lfg() ? this.mode() : null,
      })
      .subscribe({
        next: (p) => {
          this.content.set('');
          this.lfg.set(false);
          this.mode.set('');
          this.sending.set(false);
          this.posted.emit(p);
        },
        error: (e) => {
          this.sending.set(false);
          this.error.set(errorMessage(e));
        },
      });
  }
}
