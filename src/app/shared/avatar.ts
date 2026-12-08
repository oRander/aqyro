import { Component, computed, input } from '@angular/core';

const COLORS = ['#ff5a1f', '#b8f03c', '#ffc21a', '#4fb6c9', '#e8e4d8', '#ff3b4e', '#9a8cff', '#3ddc97'];

/** Foto do Google ou, sem foto, as iniciais numa cor fixa por pessoa. */
@Component({
  selector: 'app-avatar',
  template: `
    @if (src()) {
      <img [src]="src()" [alt]="name()" [style.width.px]="size()" [style.height.px]="size()" referrerpolicy="no-referrer" />
    } @else {
      <span class="initials" [style.width.px]="size()" [style.height.px]="size()"
            [style.font-size.px]="size() * 0.4" [style.background]="bg()">{{ initials() }}</span>
    }
  `,
  styles: `
    :host { display: inline-flex; flex-shrink: 0; }
    img, .initials { border-radius: 3px; object-fit: cover; }
    .initials { display: inline-flex; align-items: center; justify-content: center;
      color: #0d0d0c; font-weight: 800; font-family: var(--font-display); text-transform: uppercase; }
  `,
})
export class Avatar {
  name = input.required<string>();
  src = input<string | null>(null);
  size = input(40);

  initials = computed(() =>
    this.name().replace(/["']/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?',
  );

  bg = computed(() => {
    let h = 0;
    for (const c of this.name()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return COLORS[h % COLORS.length];
  });
}
