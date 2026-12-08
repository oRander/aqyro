import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, switchMap } from 'rxjs';
import { Api, errorMessage } from '../core/api.service';
import { Community, CommunityKind, Game, Privacy } from '../core/models';

@Component({
  selector: 'app-communities',
  imports: [FormsModule, RouterLink],
  template: `
    <header class="page-head">
      <div class="title-row">
        <h1>Comunidades</h1><span class="spacer"></span>
        <button class="btn primary sm" (click)="creating.set(!creating())">{{ creating() ? 'Fechar' : 'Criar' }}</button>
      </div>
    </header>

    @if (creating()) {
      <form class="section create" (ngSubmit)="create()">
        <h2>Nova comunidade</h2>
        <div class="row choices">
          <button type="button" class="pick" [class.on]="newKind() === 'GAME'" (click)="newKind.set('GAME')">Comunidade de jogo</button>
          <button type="button" class="pick" [class.on]="newKind() === 'GROUP'" (click)="newKind.set('GROUP')">Grupo de amigos / clã</button>
        </div>
        <div class="field"><label for="cn">Nome</label><input id="cn" class="input" name="name" [(ngModel)]="newName" maxlength="60" /></div>
        <div class="field"><label for="cd">Descrição</label><textarea id="cd" class="input" name="desc" [(ngModel)]="newDesc" maxlength="400" rows="2"></textarea></div>
        <div class="grid-2">
          <div class="field">
            <label for="cg">Jogo {{ newKind() === 'GROUP' ? '(opcional)' : '' }}</label>
            <select id="cg" class="input" name="game" [(ngModel)]="newGame">
              <option [ngValue]="null">{{ newKind() === 'GROUP' ? 'Vários jogos' : 'Escolha o jogo' }}</option>
              @for (g of games(); track g.slug) { <option [ngValue]="g.slug">{{ g.name }}</option> }
            </select>
          </div>
          <div class="field">
            <label for="cp">Quem pode ver</label>
            <select id="cp" class="input" name="privacy" [(ngModel)]="newPrivacy">
              <option value="PUBLIC">Pública: qualquer um entra</option>
              <option value="PRIVATE">Privada: só com o link de convite</option>
            </select>
          </div>
        </div>
        @if (createError()) { <p class="error-text">{{ createError() }}</p> }
        <div class="row"><span class="spacer"></span>
          <button class="btn primary" [disabled]="newName().trim().length < 3 || (newKind() === 'GAME' && !newGame())">Criar comunidade</button>
        </div>
      </form>
    }

    <nav class="tabs">
      <button class="tab" [class.on]="filter() === 'mine'" (click)="filter.set('mine')">Minhas</button>
      <button class="tab" [class.on]="filter() === ''" (click)="filter.set('')">Explorar</button>
      <button class="tab" [class.on]="filter() === 'GAME'" (click)="filter.set('GAME')">De jogos</button>
      <button class="tab" [class.on]="filter() === 'GROUP'" (click)="filter.set('GROUP')">Grupos</button>
    </nav>
    @if (filter() !== 'mine') {
      <div class="section"><input class="input" placeholder="Buscar comunidade" [ngModel]="q()" (ngModelChange)="q.set($event)" aria-label="Buscar comunidade" /></div>
    }

    @for (c of list(); track c.slug) {
      <a class="item" [routerLink]="['/c', c.slug]">
        <span class="icon" [style.background]="c.game?.color ?? '#ff5a1f'">{{ c.name[0] }}</span>
        <span class="body">
          <span class="row-top">
            <strong>{{ c.name }}</strong>
            <span class="chip">{{ c.kind === 'GAME' ? 'Jogo' : 'Grupo' }}</span>
            @if (c.privacy === 'PRIVATE') { <span class="chip warn">Privada</span> }
            @if (c.amMember) { <span class="chip accent">Membro</span> }
          </span>
          <span class="muted small">{{ c.memberCount }} {{ c.memberCount === 1 ? 'membro' : 'membros' }}@if (c.game) { · {{ c.game.name }} }</span>
          @if (c.description) { <span class="desc small">{{ c.description }}</span> }
        </span>
      </a>
    } @empty {
      <div class="empty">
        <h3>{{ filter() === 'mine' ? 'Você ainda não entrou em nenhuma' : 'Nada encontrado' }}</h3>
        <p>{{ filter() === 'mine' ? 'Explore as comunidades ou crie a sua.' : 'Tente outro termo.' }}</p>
      </div>
    }
  `,
  styles: `
    .create { display: flex; flex-direction: column; gap: 14px; background: var(--surface); }
    .choices { flex-wrap: wrap; }
    .item { display: flex; gap: 14px; padding: 16px 18px; border-bottom: 1px solid var(--border); }
    .item:hover { background: rgba(255, 255, 255, 0.015); }
    .icon { width: 48px; height: 48px; border-radius: 3px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
      font: 800 1.4rem var(--font-display); text-transform: uppercase; color: #0d0d0c; }
    .body { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .row-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .desc { color: var(--text-2); }
  `,
})
export class CommunitiesPage {
  private api = inject(Api);
  private router = inject(Router);

  games = signal<Game[]>([]);
  filter = signal<'mine' | '' | CommunityKind>('');
  q = signal('');
  list = signal<Community[]>([]);

  creating = signal(false);
  newKind = signal<CommunityKind>('GAME');
  newName = signal('');
  newDesc = signal('');
  newGame = signal<string | null>(null);
  newPrivacy = signal<Privacy>('PUBLIC');
  createError = signal<string | null>(null);

  private search = new Subject<{ filter: string; q: string }>();

  constructor() {
    const qp = inject(ActivatedRoute).snapshot.queryParamMap;
    if (qp.get('criar')) {
      this.creating.set(true);
      this.newGame.set(qp.get('jogo'));
    }
    this.api.games().subscribe((g) => this.games.set(g));
    this.search
      .pipe(
        debounceTime(200),
        switchMap(({ filter, q }) =>
          filter === 'mine' ? this.api.myCommunities() : this.api.communities({ kind: filter as CommunityKind | '', q }),
        ),
      )
      .subscribe((l) => this.list.set(l));
    effect(() => this.search.next({ filter: this.filter(), q: this.q() }));
  }

  create() {
    this.createError.set(null);
    this.api
      .createCommunity({
        name: this.newName().trim(),
        description: this.newDesc().trim() || null,
        kind: this.newKind(),
        privacy: this.newPrivacy(),
        gameSlug: this.newGame(),
      })
      .subscribe({
        next: (c) => this.router.navigate(['/c', c.slug]),
        error: (e) => this.createError.set(errorMessage(e)),
      });
  }
}
