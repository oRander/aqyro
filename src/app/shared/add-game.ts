import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api.service';
import { GENRES } from '../core/games';
import { Game } from '../core/models';

/**
 * "Não achou o jogo? Adiciona aí." Cria o jogo no catálogo e devolve ele.
 * Não usa <form> porque aparece dentro do formulário do cadastro.
 */
@Component({
  selector: 'app-add-game',
  imports: [FormsModule],
  template: `
    <div class="add">
      <p class="title">Não achou <strong>{{ name() || 'o jogo' }}</strong>? Adiciona aí, leva 2 segundos.</p>
      <div class="row">
        <input class="input" name="name" [ngModel]="name()" (ngModelChange)="name.set($event)" placeholder="Nome do jogo" maxlength="60" aria-label="Nome do jogo"
               [ngModelOptions]="{ standalone: true }" (keydown.enter)="$event.preventDefault(); submit()" />
        <select class="input genre" [(ngModel)]="genre" [ngModelOptions]="{ standalone: true }" aria-label="Gênero">
          @for (g of genres; track g) { <option [value]="g">{{ g }}</option> }
        </select>
        <button class="btn primary" type="button" (click)="submit()" [disabled]="busy() || name().trim().length < 2">Adicionar</button>
      </div>
      @if (error()) { <p class="error-text">{{ error() }}</p> }
    </div>
  `,
  styles: `
    .add { display: flex; flex-direction: column; gap: 10px; padding: 14px; border: 1px dashed var(--border-strong); }
    .title { color: var(--text-2); }
    .title strong { color: var(--text); }
    .row { display: flex; gap: 8px; flex-wrap: wrap; }
    .row .input { flex: 1; min-width: 180px; }
    .row .genre { flex: 0 0 150px; min-width: 0; }
  `,
})
export class AddGame {
  private api = inject(Api);
  /** Texto que a pessoa já digitou na busca. */
  initial = input('');
  added = output<Game>();

  name = signal('');
  genre = 'Coop';
  genres = GENRES;
  busy = signal(false);
  error = signal<string | null>(null);

  ngOnChanges() {
    this.name.set(this.initial());
  }

  submit() {
    if (this.busy() || this.name().trim().length < 2) return;
    this.busy.set(true);
    this.error.set(null);
    this.api.addGame(this.name(), this.genre).subscribe({
      next: (g) => {
        this.busy.set(false);
        this.added.emit(g);
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }
}
