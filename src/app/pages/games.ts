import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Auth } from '../core/auth.service';
import { Game } from '../core/models';
import { AddGame } from '../shared/add-game';

@Component({
  selector: 'app-games',
  imports: [RouterLink, AddGame],
  template: `
    <header class="page-head"><div class="title-row"><h1>Jogos</h1></div></header>
    <div class="section intro">
      <p class="muted">Do simulador de fazenda ao terror coop. Se o seu jogo não está aqui, adiciona e chama alguém.</p>
      <input class="input" placeholder="Buscar jogo (ex.: Ranch Simulator)" [value]="q()" (input)="q.set($any($event.target).value)" aria-label="Buscar jogo" />
    </div>
    <div class="grid">
      @for (g of filtered(); track g.slug) {
        <a class="game" [routerLink]="['/jogos', g.slug]" [style.--c]="g.color">
          <span class="badge">{{ g.shortName }}</span>
          <span class="info">
            <strong>{{ g.name }}</strong>
            <span class="muted small">{{ g.genre }}</span>
          </span>
          @if (mine().has(g.slug)) { <span class="chip accent">Seu jogo</span> }
        </a>
      }
    </div>
    @if (q().trim().length >= 2 && !exact()) {
      <div class="section"><app-add-game [initial]="q().trim()" (added)="open($event)" /></div>
    }
  `,
  styles: `
    .intro { display: flex; flex-direction: column; gap: 12px; }
    .grid:empty { display: none; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 16px 18px; }
    .game { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: var(--radius);
      background: var(--surface); border: 1px solid var(--border); transition: border-color 0.15s, transform 0.15s; }
    .game:hover { border-color: var(--c); transform: translateY(-1px); }
    .badge { width: 46px; height: 46px; border-radius: 3px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
      font: 800 0.95rem var(--font-display); text-transform: uppercase; color: #0d0d0c; background: var(--c); }
    .info { display: flex; flex-direction: column; flex: 1; min-width: 0; line-height: 1.3; }
    @media (max-width: 560px) { .grid { grid-template-columns: 1fr; } }
  `,
})
export class GamesPage {
  private api = inject(Api);
  private auth = inject(Auth);
  private router = inject(Router);
  games = signal<Game[]>([]);
  q = signal('');
  mine = computed(() => new Set((this.auth.me()?.games ?? []).map((g) => g.slug)));
  filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.games().filter((g) => !q || g.name.toLowerCase().includes(q) || g.shortName.toLowerCase().includes(q));
  });

  /** Já existe um jogo com exatamente esse nome? Aí não oferece adicionar. */
  exact = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.games().some((g) => g.name.toLowerCase() === q);
  });

  open(g: Game) {
    this.router.navigate(['/jogos', g.slug]);
  }

  constructor() {
    this.api.games().subscribe((g) => this.games.set(g));
  }
}
