import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Game } from '../core/models';

@Component({
  selector: 'app-game-chip',
  imports: [RouterLink],
  template: `
    <a class="chip" [routerLink]="['/jogos', game().slug]" [title]="game().name" (click)="$event.stopPropagation()">
      <span class="dot" [style.background]="game().color"></span>{{ full() ? game().name : game().shortName }}
    </a>
  `,
  styles: `a.chip:hover { border-color: var(--text-2); color: var(--text); }`,
})
export class GameChip {
  game = input.required<Game>();
  full = input(false);
}
