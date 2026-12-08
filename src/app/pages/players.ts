import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, switchMap } from 'rxjs';
import { Api } from '../core/api.service';
import { PLAY_STYLES } from '../core/labels';
import { AccountType, Game, PlayerCard, PlayStyle } from '../core/models';
import { PlayerCardView } from '../shared/player-card';

@Component({
  selector: 'app-players',
  imports: [FormsModule, PlayerCardView],
  template: `
    <header class="page-head">
      <div class="title-row"><h1>Encontrar jogadores</h1></div>
    </header>
    <div class="section filters">
      <input class="input" placeholder="Buscar por nome ou @" [ngModel]="q()" (ngModelChange)="q.set($event)" aria-label="Buscar" />
      <div class="row wrap">
        <select class="input" [ngModel]="game()" (ngModelChange)="game.set($event)" aria-label="Jogo">
          <option value="">Todos os jogos</option>
          @for (g of games(); track g.slug) { <option [value]="g.slug">{{ g.name }}</option> }
        </select>
        <select class="input" [ngModel]="style()" (ngModelChange)="style.set($event)" aria-label="Estilo">
          <option value="">Qualquer estilo</option>
          @for (s of styles; track s.value) { @if (s.value !== 'BOTH') { <option [value]="s.value">{{ s.label }}</option> } }
        </select>
        <select class="input" [ngModel]="type()" (ngModelChange)="type.set($event)" aria-label="Tipo de perfil">
          <option value="">Todos os perfis</option>
          <option value="PLAYER">Jogadores</option>
          <option value="INFLUENCER">Influenciadores</option>
          <option value="COMMERCIAL">Comerciais</option>
        </select>
      </div>
      <label class="row small"><input type="checkbox" [ngModel]="lft()" (ngModelChange)="lft.set($event)" /> Só quem está procurando parceiro</label>
    </div>

    @if (loading()) { <div class="spinner"></div> }
    @for (p of results(); track p.user.handle) {
      <app-player-card [player]="p" />
    } @empty {
      @if (!loading()) { <div class="empty"><h3>Ninguém encontrado</h3><p>Tente tirar algum filtro.</p></div> }
    }
  `,
  styles: `
    .filters { display: flex; flex-direction: column; gap: 10px; }
    .wrap { flex-wrap: wrap; }
    .wrap .input { flex: 1; min-width: 150px; }
  `,
})
export class PlayersPage {
  private api = inject(Api);
  styles = PLAY_STYLES;
  games = signal<Game[]>([]);
  q = signal('');
  game = signal('');
  style = signal<PlayStyle | ''>('');
  type = signal<AccountType | ''>('');
  lft = signal(false);
  results = signal<PlayerCard[]>([]);
  loading = signal(true);

  private search = new Subject<Parameters<Api['players']>[0]>();

  constructor() {
    this.api.games().subscribe((g) => this.games.set(g));
    this.search.pipe(debounceTime(250), switchMap((f) => this.api.players(f))).subscribe((r) => {
      this.results.set(r);
      this.loading.set(false);
    });
    effect(() => {
      this.loading.set(true);
      this.search.next({ q: this.q(), game: this.game(), style: this.style(), type: this.type(), lft: this.lft() });
    });
  }
}
