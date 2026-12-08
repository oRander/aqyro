import { Component, input, model } from '@angular/core';

/** Seletor de 1 a 5 em forma de pontos clicáveis. */
@Component({
  selector: 'app-stars-input',
  template: `
    <div class="row-stars" role="radiogroup" [attr.aria-label]="label()">
      @for (n of [1, 2, 3, 4, 5]; track n) {
        <button type="button" class="star" [class.on]="n <= value()" (click)="value.set(n)"
                [attr.aria-checked]="n === value()" role="radio" [attr.aria-label]="n + ' de 5'">
          <svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z"/></svg>
        </button>
      }
    </div>
  `,
  styles: `
    .row-stars { display: inline-flex; gap: 2px; }
    .star { background: none; border: 0; padding: 2px; cursor: pointer; line-height: 0; }
    .star svg { width: 24px; height: 24px; fill: var(--surface-3); transition: fill 0.1s, transform 0.1s; }
    .star.on svg { fill: #fbbf24; }
    .star:hover svg { transform: scale(1.12); }
  `,
})
export class StarsInput {
  value = model(0);
  label = input('');
}
