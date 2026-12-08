import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { badges, overall, styleLabel } from '../core/labels';
import { PlayerCard } from '../core/models';
import { Avatar } from './avatar';
import { GameChip } from './game-chip';
import { UserTags } from './user-tags';

/** Cartão de jogador na busca: estilo, se procura parceiro, jogos e reputação. */
@Component({
  selector: 'app-player-card',
  imports: [RouterLink, Avatar, UserTags, GameChip, DecimalPipe],
  template: `
    @let p = player();
    <a class="card-row" [routerLink]="['/u', p.user.handle]">
      <app-avatar [name]="p.user.name" [src]="p.user.avatarUrl" [size]="48" />
      <div class="body">
        <div class="top">
          <strong>{{ p.user.name }}</strong>
          <app-user-tags [user]="p.user" />
          <span class="muted small mono">&#64;{{ p.user.handle }}</span>
          <span class="spacer"></span>
          @if (score() !== null) {
            <span class="score" title="Média das avaliações">{{ score() | number: '1.1-1' }} <span class="muted small">({{ p.ratings.count }})</span></span>
          }
        </div>
        @if (p.bio) { <p class="bio">{{ p.bio }}</p> }
        <div class="chips">
          @if (p.lookingForTeam) { <span class="chip green">Procurando parceiro</span> }
          @if (p.user.accountType === 'PLAYER') { <span class="chip cyan">{{ style() }}</span> }
          @for (b of badges(); track b) { <span class="chip accent">{{ b }}</span> }
          @for (g of p.games.slice(0, 4); track g.slug) { <app-game-chip [game]="g" /> }
        </div>
      </div>
    </a>
  `,
  styles: `
    .card-row { display: flex; gap: 12px; padding: 16px 18px; border-bottom: 1px solid var(--border); }
    .card-row:hover { background: var(--surface); }
    .body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
    .top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .bio { color: var(--text-2); font-size: 0.9rem; }
    .score { font: 600 1rem var(--font-mono); color: var(--accent); }
  `,
})
export class PlayerCardView {
  player = input.required<PlayerCard>();
  score = computed(() => overall(this.player().ratings));
  badges = computed(() => badges(this.player().ratings));
  style = computed(() => styleLabel(this.player().playStyle));
}
