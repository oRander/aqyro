import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, switchMap } from 'rxjs';
import { Api, errorMessage } from '../core/api.service';
import { Auth } from '../core/auth.service';
import { ACCOUNT_TYPES, CATEGORIES, PLAY_STYLES } from '../core/labels';
import { AccountType, Game, PlayStyle, ProfileCategory } from '../core/models';
import { Toast } from '../core/toast.service';
import { AddGame } from '../shared/add-game';
import { Avatar } from '../shared/avatar';
import { Logo } from '../shell/logo';

/** Primeiro cadastro (depois do Google) e também a tela de editar perfil. */
@Component({
  selector: 'app-onboarding',
  imports: [FormsModule, RouterLink, Avatar, Logo, AddGame],
  template: `
    <div [class.standalone]="!edit" class="page">
      @if (edit) {
        <header class="page-head"><div class="title-row"><h1>Editar perfil</h1></div></header>
      } @else {
        <div class="top"><app-logo /><h1>Monte seu perfil</h1><p class="muted">É assim que a galera vai te achar para jogar junto.</p></div>
      }

      <form class="form" (ngSubmit)="save()">
        <div class="identity">
          <app-avatar [name]="name() || '?'" [src]="auth.me()?.avatarUrl ?? null" [size]="64" />
          <div class="grid-2 grow">
            <div class="field">
              <label for="name">Nome</label>
              <input id="name" class="input" name="name" [(ngModel)]="name" maxlength="60" required />
            </div>
            <div class="field">
              <label for="handle">Seu &#64;</label>
              <input id="handle" class="input" name="handle" [ngModel]="handle()" (ngModelChange)="onHandle($event)"
                     maxlength="20" autocomplete="off" required />
              @if (handleState() === 'ok') { <span class="ok-text">Disponível</span> }
              @if (handleState() === 'taken') { <span class="error-text">Já está em uso ou não é permitido</span> }
              @if (handleState() === 'invalid') { <span class="hint">3 a 20 letras, números ou _</span> }
            </div>
          </div>
        </div>

        <fieldset>
          <legend>Tipo de perfil</legend>
          <div class="types">
            @for (t of types; track t.value) {
              <button type="button" class="type" [class.on]="accountType() === t.value" (click)="setType(t.value)">
                <strong>{{ t.label }}</strong><span class="muted small">{{ t.hint }}</span>
              </button>
            }
          </div>
          @if (accountType() !== 'PLAYER') {
            <div class="chips cats">
              @for (c of categoryOptions(); track c.value) {
                <button type="button" class="pick" [class.on]="category() === c.value" (click)="category.set(c.value)">{{ c.label }}</button>
              }
            </div>
            @if (category() === 'BETTING') {
              <p class="hint warn">Perfis de apostas aparecem com o selo +18. Divulgue com responsabilidade.</p>
            }
          }
        </fieldset>

        <fieldset>
          <legend>Seus jogos <span class="muted small">({{ selectedGames().size }}/12)</span></legend>
          <p class="hint">Cada jogo vira uma aba no seu feed. Qualquer jogo: se não estiver na lista, é só adicionar.</p>
          <input class="input" placeholder="Buscar jogo" [value]="gameQuery()" (input)="gameQuery.set($any($event.target).value)" aria-label="Buscar jogo" />
          <div class="chips">
            @for (g of shownGames(); track g.slug) {
              <button type="button" class="pick" [class.on]="selectedGames().has(g.slug)" (click)="toggleGame(g)">
                <span class="dot" [style.background]="g.color"></span>{{ g.name }}
              </button>
            }
          </div>
          @if (gameQuery().trim().length >= 2 && !exactGame()) {
            <app-add-game [initial]="gameQuery().trim()" (added)="onAdded($event)" />
          }
        </fieldset>

        <fieldset>
          <legend>Como você joga?</legend>
          <div class="chips">
            @for (s of styles; track s.value) {
              <button type="button" class="pick" [class.on]="playStyle() === s.value" (click)="playStyle.set(s.value)">{{ s.label }}</button>
            }
          </div>
          @if (accountType() === 'PLAYER') {
            <label class="switch">
              <input type="checkbox" name="lft" [(ngModel)]="lookingForTeam" />
              <span><strong>Procurando parceiro de jogo</strong><span class="muted small"> · aparece em destaque na busca de jogadores</span></span>
            </label>
          }
        </fieldset>

        <div class="field">
          <label for="bio">Bio</label>
          <textarea id="bio" class="input" name="bio" [(ngModel)]="bio" maxlength="300" rows="3"
                    placeholder="O que você joga, em que plataforma, que horas costuma jogar..."></textarea>
        </div>

        @if (accountType() !== 'PLAYER') {
          <div class="grid-2">
            <div class="field"><label for="site">Site</label><input id="site" class="input" name="site" [(ngModel)]="website" placeholder="https://" /></div>
            <div class="field"><label for="tw">Twitch</label><input id="tw" class="input" name="tw" [(ngModel)]="twitch" placeholder="usuario" /></div>
            <div class="field"><label for="yt">YouTube</label><input id="yt" class="input" name="yt" [(ngModel)]="youtube" placeholder="@canal" /></div>
          </div>
        }

        @if (error()) { <p class="error-text">{{ error() }}</p> }
        <div class="actions">
          @if (edit) { <a class="btn ghost" [routerLink]="['/u', auth.me()?.handle]">Cancelar</a> }
          <button class="btn primary lg" type="submit" [disabled]="!valid() || saving()">
            {{ saving() ? 'Salvando...' : edit ? 'Salvar' : 'Entrar no AQYRO' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: `
    .page.standalone { max-width: 720px; margin: 0 auto; padding: 40px 22px 60px; }
    .top { display: flex; flex-direction: column; gap: 8px; margin-bottom: 26px; }
    .top h1 { font-size: 2rem; margin-top: 18px; }
    .form { display: flex; flex-direction: column; gap: 22px; }
    .page:not(.standalone) .form { padding: 18px; }
    .identity { display: flex; gap: 16px; align-items: flex-start; }
    .grow { flex: 1; }
    fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
    legend { font: 700 1rem var(--font-display); margin-bottom: 8px; }
    .types { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .type { text-align: left; display: flex; flex-direction: column; gap: 4px; padding: 14px; cursor: pointer;
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); color: var(--text); font: inherit; }
    .type:hover { border-color: var(--border-strong); }
    .type.on { border-color: var(--accent); background: var(--accent-soft); }
    .cats { margin-top: 4px; }
    .warn { color: var(--warn); }
    .switch { display: flex; align-items: center; gap: 10px; cursor: pointer; margin-top: 4px; }
    .switch input { width: 18px; height: 18px; accent-color: var(--accent); }
    .actions { display: flex; justify-content: flex-end; gap: 10px; }
    @media (max-width: 640px) { .types { grid-template-columns: 1fr; } .identity { flex-direction: column; } }
  `,
})
export class OnboardingPage {
  private api = inject(Api);
  auth = inject(Auth);
  private router = inject(Router);
  private toast = inject(Toast);
  edit = !!inject(ActivatedRoute).snapshot.data['edit'];

  types = ACCOUNT_TYPES;
  styles = PLAY_STYLES;
  games = signal<Game[]>([]);

  name = signal('');
  handle = signal('');
  handleState = signal<'ok' | 'taken' | 'invalid' | null>(null);
  accountType = signal<AccountType>('PLAYER');
  category = signal<ProfileCategory | null>(null);
  playStyle = signal<PlayStyle>('CASUAL');
  lookingForTeam = signal(false);
  bio = signal('');
  website = signal('');
  twitch = signal('');
  youtube = signal('');
  selectedGames = signal<Set<string>>(new Set());
  gameQuery = signal('');
  /** Selecionados primeiro; com busca, só o que bate. */
  shownGames = computed(() => {
    const q = this.gameQuery().trim().toLowerCase();
    const sel = this.selectedGames();
    const list = this.games().filter((g) => !q || sel.has(g.slug) || g.name.toLowerCase().includes(q));
    return [...list.filter((g) => sel.has(g.slug)), ...list.filter((g) => !sel.has(g.slug))];
  });
  exactGame = computed(() => this.games().some((g) => g.name.toLowerCase() === this.gameQuery().trim().toLowerCase()));
  saving = signal(false);
  error = signal<string | null>(null);

  categoryOptions = computed(() => CATEGORIES.filter((c) => c.type === this.accountType()));
  valid = computed(
    () =>
      this.name().trim().length > 0 &&
      this.handleState() !== 'taken' &&
      /^[a-zA-Z0-9_]{3,20}$/.test(this.handle()) &&
      (this.accountType() === 'PLAYER' || this.category() !== null),
  );

  private handleCheck = new Subject<string>();

  constructor() {
    this.api.games().subscribe((g) => this.games.set(g));
    const me = this.auth.me();
    if (me) {
      this.name.set(me.name);
      this.handle.set(me.handle ?? this.suggestHandle(me.name));
      this.accountType.set(me.accountType);
      this.category.set(me.category);
      this.playStyle.set(me.playStyle);
      this.lookingForTeam.set(me.lookingForTeam);
      this.bio.set(me.bio ?? '');
      this.website.set(me.website ?? '');
      this.twitch.set(me.twitch ?? '');
      this.youtube.set(me.youtube ?? '');
      this.selectedGames.set(new Set(me.games.map((g) => g.slug)));
    }
    this.handleCheck
      .pipe(debounceTime(350), switchMap((h) => this.api.handleAvailable(h)))
      .subscribe((r) => this.handleState.set(r.available ? 'ok' : 'taken'));
    if (this.handle()) this.onHandle(this.handle());
  }

  private suggestHandle(name: string) {
    return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
  }

  onHandle(v: string) {
    const h = v.replace(/^@/, '').trim();
    this.handle.set(h);
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(h)) {
      this.handleState.set('invalid');
      return;
    }
    this.handleState.set(null);
    this.handleCheck.next(h);
  }

  setType(t: AccountType) {
    this.accountType.set(t);
    if (!CATEGORIES.some((c) => c.value === this.category() && c.type === t)) this.category.set(null);
  }

  onAdded(g: Game) {
    this.games.update((list) => (list.some((x) => x.slug === g.slug) ? list : [...list, g]));
    if (!this.selectedGames().has(g.slug)) this.toggleGame(g);
    this.gameQuery.set('');
  }

  toggleGame(g: Game) {
    this.selectedGames.update((s) => {
      const n = new Set(s);
      if (n.has(g.slug)) n.delete(g.slug);
      else if (n.size < 12) n.add(g.slug);
      return n;
    });
  }

  save() {
    if (!this.valid()) return;
    this.saving.set(true);
    this.error.set(null);
    this.api
      .updateMe({
        handle: this.handle(),
        name: this.name().trim(),
        bio: this.bio() || null,
        accountType: this.accountType(),
        category: this.accountType() === 'PLAYER' ? null : this.category(),
        playStyle: this.playStyle(),
        lookingForTeam: this.lookingForTeam(),
        website: this.website() || null,
        twitch: this.twitch() || null,
        youtube: this.youtube() || null,
        gameSlugs: [...this.selectedGames()],
      })
      .subscribe({
        next: (me) => {
          this.auth.set(me);
          this.toast.show(this.edit ? 'Perfil atualizado' : 'Bem-vindo ao AQYRO!');
          this.router.navigateByUrl(this.edit ? `/u/${me.handle}` : '/');
        },
        error: (e) => {
          this.saving.set(false);
          this.error.set(errorMessage(e));
        },
      });
  }
}
