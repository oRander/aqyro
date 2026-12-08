import { Component, input } from '@angular/core';

/** Marca: um "A" cortado em bloco laranja, com a palavra em condensada pesada. */
@Component({
  selector: 'app-logo',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M0 0h64v50L50 64H0z" fill="#ff5a1f"/>
      <path d="M14 50 28 12h8l14 38h-9l-3-9H26l-3 9zm14.5-17h7L32 22z" fill="#0d0d0c"/>
    </svg>
    @if (word()) { <span class="word">AQYRO</span> }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 10px; }
    .word { font: 800 1.7rem/1 var(--font-display); letter-spacing: 0.02em; }
  `,
})
export class Logo {
  size = input(32);
  word = input(true);
}
