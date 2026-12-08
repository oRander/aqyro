import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../core/auth.service';
import { usingEmulators } from '../core/firebase';
import { Me, UserMini } from '../core/models';
import { Avatar } from '../shared/avatar';
import { UserTags } from '../shared/user-tags';
import { Logo } from '../shell/logo';

/** Perfis criados por scripts/seed.mjs no emulador (e-mail = handle@exemplo.local). */
const DEMO_USERS: UserMini[] = [
  { uid: '', handle: 'bia_fazenda', name: 'Bia', avatarUrl: null, accountType: 'PLAYER', category: null, verified: false },
  { uid: '', handle: 'duducasual', name: 'Dudu', avatarUrl: null, accountType: 'PLAYER', category: null, verified: false },
  { uid: '', handle: 'mari_coop', name: 'Mari', avatarUrl: null, accountType: 'PLAYER', category: null, verified: false },
  { uid: '', handle: 'guiferraz', name: 'Gui Ferraz', avatarUrl: null, accountType: 'PLAYER', category: null, verified: false },
  { uid: '', handle: 'thai_noturna', name: 'Thaís', avatarUrl: null, accountType: 'PLAYER', category: null, verified: false },
  { uid: '', handle: 'lunavex', name: 'Luna Vex', avatarUrl: null, accountType: 'INFLUENCER', category: 'STREAMER', verified: true },
  { uid: '', handle: 'kaio_trem', name: 'Kaio "Trem" Ramos', avatarUrl: null, accountType: 'INFLUENCER', category: 'PRO_PLAYER', verified: true },
  { uid: '', handle: 'nandaplays', name: 'Nanda Plays', avatarUrl: null, accountType: 'INFLUENCER', category: 'CONTENT_CREATOR', verified: false },
  { uid: '', handle: 'pixelnews', name: 'Pixel News', avatarUrl: null, accountType: 'COMMERCIAL', category: 'NEWS', verified: true },
  { uid: '', handle: 'cantinhoindie', name: 'Cantinho Indie', avatarUrl: null, accountType: 'COMMERCIAL', category: 'STORE', verified: false },
  { uid: '', handle: 'arenabet', name: 'Arena Bet', avatarUrl: null, accountType: 'COMMERCIAL', category: 'BETTING', verified: false },
];

@Component({
  selector: 'app-login',
  imports: [Logo, Avatar, UserTags],
  template: `
    <div class="wrap">
      <header class="top"><app-logo [size]="34" /></header>

      <section class="hero">
        <p class="kicker mono">// pra quem joga o que ninguém joga</p>
        <h1>Comprou <span class="hl">Ranch Simulator</span><br />e ninguém pra jogar?</h1>
        <p class="lead">
          Seus amigos só jogam os mesmos três jogos de sempre. Aqui você acha gente
          pro coop de fazenda, pro terror de madrugada ou pro simulador de caminhão, sem pressão nenhuma.
        </p>
        <div class="board" aria-hidden="true">
          @for (r of sample; track r.game) {
            <div class="board-row">
              <span class="bar" [style.background]="r.color"></span>
              <span class="b-game">{{ r.game }}</span>
              <span class="b-mode">{{ r.mode }}</span>
              <span class="b-slots mono">{{ r.slots }}</span>
            </div>
          }
        </div>
      </section>

      <section class="box">
        <h2>Entrar</h2>
        <button class="btn lg block google" (click)="google()" [disabled]="busy()">
          <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
          </svg>
          Entrar com Google
        </button>
        @if (error()) { <p class="error-text">{{ error() }}</p> }

        @if (demo) {
          <div class="dev">
            <p class="label">Emulador local · entrar como</p>
            <div class="dev-users">
              @for (u of demoUsers; track u.handle) {
                <button class="dev-user" (click)="demoLogin(u.handle)" [disabled]="busy()">
                  <app-avatar [name]="u.name" [size]="26" />
                  <span class="dev-name">{{ u.name }} <app-user-tags [user]="u" /></span>
                </button>
              }
            </div>
            <p class="hint">No emulador, o botão do Google abre uma tela de teste onde dá pra criar uma conta falsa.</p>
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .wrap { min-height: 100vh; display: grid; grid-template-columns: 1.25fr 1fr; grid-template-rows: auto 1fr; column-gap: 64px;
      max-width: 1120px; margin: 0 auto; padding: 28px 28px 48px; align-items: center; }
    .top { grid-column: 1 / -1; padding-bottom: 28px; border-bottom: 1px solid var(--border); align-self: start; }
    .kicker { color: var(--accent); margin-bottom: 14px; }
    .hero h1 { font-size: clamp(2.6rem, 5.6vw, 4.6rem); font-weight: 800; line-height: 0.92; letter-spacing: -0.01em; }
    .lead { margin: 22px 0 30px; max-width: 460px; color: var(--text-2); font-size: 1.08rem; }
    .board { border: 1px solid var(--border); max-width: 480px; }
    .board-row { display: grid; grid-template-columns: 4px 1fr auto 40px; align-items: center; gap: 12px; padding: 0 12px 0 0;
      height: 40px; border-bottom: 1px solid var(--border); }
    .board-row:last-child { border-bottom: 0; }
    .bar { align-self: stretch; }
    .b-game { font: 700 1.05rem var(--font-display); text-transform: uppercase; letter-spacing: 0.04em; }
    .b-mode { color: var(--muted); font-size: 0.88rem; }
    .b-slots { text-align: right; color: var(--success); }
    .box { display: flex; flex-direction: column; gap: 14px; padding: 28px; background: var(--surface); border: 1px solid var(--border);
      box-shadow: 8px 8px 0 var(--accent); }
    .box h2 { font-size: 2rem; }
    .google { background: var(--text); color: #111; border-color: var(--text); text-transform: none; letter-spacing: 0.01em; font-size: 1.05rem; }
    .google:hover:not(:disabled) { background: #fff; }
    .dev { margin-top: 8px; padding-top: 16px; border-top: 1px dashed var(--border-strong); display: flex; flex-direction: column; gap: 10px; }
    .dev-users { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
    .dev-user { display: flex; align-items: center; gap: 8px; padding: 5px 6px; border-radius: 3px; cursor: pointer;
      background: transparent; border: 1px solid var(--border); color: var(--text); font: 600 0.82rem var(--font); text-align: left; }
    .dev-user:hover { border-color: var(--accent); }
    .dev-name { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; min-width: 0; }
    @media (max-width: 860px) {
      .wrap { grid-template-columns: 1fr; row-gap: 36px; }
      .top { padding-bottom: 18px; }
    }
  `,
})
export class LoginPage {
  private auth = inject(Auth);
  private router = inject(Router);

  demo = usingEmulators;
  demoUsers = DEMO_USERS;
  /** Só ilustração na tela de entrada. */
  sample = [
    { game: 'Ranch Simulator', mode: 'PC · hoje à noite', slots: '+1', color: '#c98b4a' },
    { game: 'Deep Rock Galactic', mode: 'Iniciantes bem-vindos', slots: '+3', color: '#e8a33d' },
    { game: 'Raft', mode: 'Começar do zero', slots: '+2', color: '#3fa7c9' },
    { game: 'Euro Truck Simulator 2', mode: 'Comboio no domingo', slots: '+5', color: '#4f86c6' },
  ];
  busy = signal(false);
  error = signal<string | null>(null);

  google() {
    this.run(() => this.auth.loginWithGoogle());
  }

  demoLogin(handle: string) {
    this.run(() => this.auth.loginDemo(`${handle}@exemplo.local`));
  }

  private async run(fn: () => Promise<Me | null>) {
    this.busy.set(true);
    this.error.set(null);
    try {
      const me = await fn();
      this.router.navigateByUrl(me?.onboarded ? '/' : '/cadastro');
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        this.error.set(
          code === 'auth/invalid-credential' || code === 'auth/user-not-found'
            ? 'Perfil de exemplo não encontrado. Rode "npm run seed" com o emulador ligado.'
            : 'Não foi possível entrar. Tente de novo.',
        );
      }
    } finally {
      this.busy.set(false);
    }
  }
}
