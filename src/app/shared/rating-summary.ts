import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { overall, RATING_CRITERIA } from '../core/labels';
import { RatingSummary as Summary } from '../core/models';

/** Barras com a média de cada critério de avaliação. */
@Component({
  selector: 'app-rating-summary',
  imports: [DecimalPipe],
  template: `
    @if (summary().count) {
      <div class="head">
        <span class="score">{{ total() | number: '1.1-1' }}</span>
        <span class="muted small">média de {{ summary().count }} {{ summary().count === 1 ? 'avaliação' : 'avaliações' }}</span>
      </div>
      <div class="bars">
        @for (c of criteria; track c.key) {
          <div class="bar-row">
            <span class="name">{{ c.label }}</span>
            <span class="track"><span class="fill" [style.width.%]="((summary()[c.key] ?? 0) / 5) * 100"></span></span>
            <span class="val">{{ summary()[c.key] | number: '1.1-1' }}</span>
          </div>
        }
      </div>
    } @else {
      <p class="muted small">Ainda sem avaliações. Jogou com essa pessoa? Seja o primeiro a avaliar.</p>
    }
  `,
  styles: `
    .head { display: flex; align-items: baseline; gap: 8px; margin-bottom: 10px; }
    .score { font: 600 2.4rem/1 var(--font-mono); color: var(--accent); letter-spacing: -0.04em; }
    .bars { display: flex; flex-direction: column; gap: 8px; }
    .bar-row { display: grid; grid-template-columns: 116px 1fr 32px; align-items: center; gap: 10px; font-size: 0.85rem; }
    .name { font: 700 0.9rem var(--font-display); text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-2); }
    .track { height: 10px; background: repeating-linear-gradient(90deg, var(--surface-3) 0 calc(20% - 2px), transparent calc(20% - 2px) 20%); overflow: hidden; }
    .fill { display: block; height: 100%; background: var(--accent); }
    .val { text-align: right; font: 600 0.82rem var(--font-mono); }
  `,
})
export class RatingSummaryView {
  summary = input.required<Summary>();
  criteria = RATING_CRITERIA;
  total = computed(() => overall(this.summary()));
}
