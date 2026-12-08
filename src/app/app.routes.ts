import { Routes } from '@angular/router';
import { appGuard, guestGuard, signedInGuard } from './core/guards';

export const routes: Routes = [
  { path: 'entrar', canActivate: [guestGuard], title: 'Entrar · AQYRO', loadComponent: () => import('./pages/login').then((m) => m.LoginPage) },
  { path: 'cadastro', canActivate: [signedInGuard], title: 'Criar perfil · AQYRO', loadComponent: () => import('./pages/onboarding').then((m) => m.OnboardingPage) },
  {
    path: '',
    canActivate: [appGuard],
    loadComponent: () => import('./shell/shell').then((m) => m.Shell),
    children: [
      { path: '', title: 'AQYRO', loadComponent: () => import('./pages/home').then((m) => m.HomePage) },
      { path: 'jogos', title: 'Jogos · AQYRO', loadComponent: () => import('./pages/games').then((m) => m.GamesPage) },
      { path: 'jogos/:slug', loadComponent: () => import('./pages/game').then((m) => m.GamePage) },
      { path: 'jogadores', title: 'Encontrar jogadores · AQYRO', loadComponent: () => import('./pages/players').then((m) => m.PlayersPage) },
      { path: 'comunidades', title: 'Comunidades · AQYRO', loadComponent: () => import('./pages/communities').then((m) => m.CommunitiesPage) },
      { path: 'c/:slug', loadComponent: () => import('./pages/community').then((m) => m.CommunityPage) },
      { path: 'u/:handle', loadComponent: () => import('./pages/profile').then((m) => m.ProfilePage) },
      { path: 'post/:id', title: 'Post · AQYRO', loadComponent: () => import('./pages/thread').then((m) => m.ThreadPage) },
      { path: 'notificacoes', title: 'Notificações · AQYRO', loadComponent: () => import('./pages/notifications').then((m) => m.NotificationsPage) },
      { path: 'mensagens', title: 'Mensagens · AQYRO', loadComponent: () => import('./pages/chats').then((m) => m.ChatsPage) },
      { path: 'mensagens/:id', title: 'Conversa · AQYRO', loadComponent: () => import('./pages/chat').then((m) => m.ChatPage) },
      { path: 'configuracoes', title: 'Editar perfil · AQYRO', data: { edit: true }, loadComponent: () => import('./pages/onboarding').then((m) => m.OnboardingPage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
