import { Component, computed, input } from '@angular/core';
import { categoryLabel } from '../core/labels';
import { UserMini } from '../core/models';

/** Selo de verificado e etiqueta do tipo de perfil (Streamer, Notícias, Apostas +18...). */
@Component({
  selector: 'app-user-tags',
  template: `
    @if (user().verified) {
      <svg class="verified" viewBox="0 0 24 24" aria-label="Verificado"><title>Verificado</title>
        <path d="M12 2l2.4 2.1 3.2-.3.9 3.1 2.8 1.6-1.1 3 1.1 3-2.8 1.6-.9 3.1-3.2-.3L12 22l-2.4-2.1-3.2.3-.9-3.1-2.8-1.6 1.1-3-1.1-3 2.8-1.6.9-3.1 3.2.3z"/>
        <path d="M8 12.2l2.6 2.6L16.2 9" fill="none" stroke="#0d0d0c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    }
    @if (label()) {
      <span class="tag" [class.inf]="user().accountType === 'INFLUENCER'" [class.bet]="user().category === 'BETTING'">{{ label() }}</span>
    }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 5px; vertical-align: middle; }
    .verified { width: 16px; height: 16px; fill: var(--accent); }
    .tag { font: 600 0.64rem var(--font-mono); text-transform: uppercase; letter-spacing: 0.04em;
      padding: 1px 5px; border-radius: 2px; border: 1px solid var(--border-strong); color: var(--text-2); }
    .tag.inf { border-color: var(--accent); color: var(--accent); }
    .tag.bet { border-color: var(--danger); color: #ff7b88; }
  `,
})
export class UserTags {
  user = input.required<UserMini>();
  label = computed(() => categoryLabel(this.user().category));
}
