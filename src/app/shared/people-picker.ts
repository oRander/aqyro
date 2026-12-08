import { Component, computed, inject, input, model, signal } from '@angular/core';
import { errorMessage } from '../core/api.service';
import { UserMini } from '../core/models';
import { Social } from '../core/social.service';
import { Avatar } from './avatar';

/** Escolher pessoas para um grupo: pelo @ ou entre quem você segue. */
@Component({
  selector: 'app-people-picker',
  imports: [Avatar],
  template: `
    <div class="field">
      <label for="pp-handle">Adicionar pessoas</label>
      <div class="row">
        <input id="pp-handle" class="input" placeholder="@usuario" [value]="handle()" (input)="handle.set($any($event.target).value)"
               (keydown.enter)="$event.preventDefault(); addByHandle()" [disabled]="full()" />
        <button type="button" class="btn" (click)="addByHandle()" [disabled]="busy() || !handle().trim() || full()">Adicionar</button>
      </div>
      @if (error()) { <p class="error-text">{{ error() }}</p> }
    </div>

    @if (selected().length) {
      <div class="chips">
        @for (u of selected(); track u.uid) {
          <button type="button" class="person on" (click)="remove(u)" [title]="'Tirar ' + u.name">
            <app-avatar [name]="u.name" [src]="u.avatarUrl" [size]="20" /> {{ u.name }} <span class="x">×</span>
          </button>
        }
      </div>
    }

    @if (suggestions().length) {
      <p class="label">Quem você segue</p>
      <div class="chips">
        @for (u of suggestions(); track u.uid) {
          <button type="button" class="person" (click)="add(u)" [disabled]="full()">
            <app-avatar [name]="u.name" [src]="u.avatarUrl" [size]="20" /> {{ u.name }}
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 10px; }
    .row { display: flex; gap: 8px; }
    .person { display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px 4px 4px; cursor: pointer;
      background: var(--bg); border: 1px solid var(--border-strong); border-radius: 3px; color: var(--text-2); font: 600 0.85rem var(--font); }
    .person:hover:not(:disabled) { border-color: var(--text-2); color: var(--text); }
    .person.on { border-color: var(--accent); color: var(--text); }
    .person:disabled { opacity: 0.4; cursor: not-allowed; }
    .x { color: var(--muted); margin-left: 2px; }
  `,
})
export class PeoplePicker {
  private social = inject(Social);
  selected = model<UserMini[]>([]);
  /** Quantas pessoas cabem (sem contar você). */
  max = input(19);
  /** uids que não devem aparecer (ex.: você). */
  exclude = input<string[]>([]);

  handle = signal('');
  busy = signal(false);
  error = signal<string | null>(null);
  private following = signal<UserMini[]>([]);

  full = computed(() => this.selected().length >= this.max());
  suggestions = computed(() => {
    const taken = new Set([...this.selected().map((u) => u.uid), ...this.exclude()]);
    return this.following().filter((u) => !taken.has(u.uid));
  });

  constructor() {
    this.social.following().then((l) => this.following.set(l)).catch(() => undefined);
  }

  add(u: UserMini) {
    if (this.full() || this.selected().some((x) => x.uid === u.uid) || this.exclude().includes(u.uid)) return;
    this.selected.update((l) => [...l, u]);
  }

  remove(u: UserMini) {
    this.selected.update((l) => l.filter((x) => x.uid !== u.uid));
  }

  async addByHandle() {
    const h = this.handle().trim();
    if (!h) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const u = await this.social.userByHandle(h);
      if (this.exclude().includes(u.uid)) throw { error: { message: 'Essa pessoa já está no grupo' } };
      this.add(u);
      this.handle.set('');
    } catch (e) {
      this.error.set(errorMessage(e, 'Perfil não encontrado'));
    } finally {
      this.busy.set(false);
    }
  }
}
