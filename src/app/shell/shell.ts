import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Api } from '../core/api.service';
import { Auth } from '../core/auth.service';
import { Community, PlayerCard } from '../core/models';
import { Social } from '../core/social.service';
import { Avatar } from '../shared/avatar';
import { UserTags } from '../shared/user-tags';
import { Logo } from './logo';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Avatar, UserTags, Logo],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  auth = inject(Auth);
  private api = inject(Api);
  social = inject(Social);

  suggestions = signal<PlayerCard[]>([]);
  myCommunities = signal<Community[]>([]);
  followed = signal<Set<string>>(new Set());

  nav = [
    { path: '/', label: 'Início', icon: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', exact: true },
    { path: '/jogos', label: 'Jogos', icon: 'M6 9h4M8 7v4m7-1h.01M18 12h.01M7.5 5h9A4.5 4.5 0 0 1 21 9.5v2.2a3.3 3.3 0 0 1-6 1.9L14 12h-4l-1 1.6a3.3 3.3 0 0 1-6-1.9V9.5A4.5 4.5 0 0 1 7.5 5z', exact: false },
    { path: '/jogadores', label: 'Jogadores', icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm10 17-4.3-4.3', exact: false },
    { path: '/notificacoes', label: 'Notificações', badge: 'notifications', icon: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0', exact: false },
    { path: '/mensagens', label: 'Mensagens', badge: 'chats', icon: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z', exact: false },
    { path: '/comunidades', label: 'Comunidades', icon: 'M17 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm11 9v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8', exact: false },
  ];

  constructor() {
    this.refreshSide();
    this.social.start();
    inject(DestroyRef).onDestroy(() => this.social.stop());
  }

  badge(kind?: string): number {
    if (kind === 'notifications') return this.social.unreadNotifications();
    if (kind === 'chats') return this.social.unreadChats();
    return 0;
  }

  refreshSide() {
    this.api.suggestions().subscribe((s) => this.suggestions.set(s));
    this.api.myCommunities().subscribe((c) => this.myCommunities.set(c));
  }

  follow(handle: string) {
    this.followed.update((s) => new Set(s).add(handle));
    this.api.follow(handle).subscribe();
  }
}
