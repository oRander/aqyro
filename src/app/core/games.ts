import { Game } from './models';

/** Catálogo de jogos. Fica no código (não no banco) para economizar leituras do Firestore. */
export const GAMES: Game[] = [
  { slug: 'apex', name: 'Apex Legends', shortName: 'APEX', genre: 'Battle royale', color: '#e84545' },
  { slug: 'cs2', name: 'Counter-Strike 2', shortName: 'CS2', genre: 'FPS tático', color: '#f0a830' },
  { slug: 'dota2', name: 'Dota 2', shortName: 'DOTA', genre: 'MOBA', color: '#e2412e' },
  { slug: 'ea-fc', name: 'EA Sports FC', shortName: 'FC', genre: 'Futebol', color: '#1ed760' },
  { slug: 'fortnite', name: 'Fortnite', shortName: 'FN', genre: 'Battle royale', color: '#a66cff' },
  { slug: 'free-fire', name: 'Free Fire', shortName: 'FF', genre: 'Battle royale', color: '#ff8a1f' },
  { slug: 'gta-v', name: 'GTA V / Online', shortName: 'GTA', genre: 'Mundo aberto', color: '#f2c14e' },
  { slug: 'lol', name: 'League of Legends', shortName: 'LoL', genre: 'MOBA', color: '#c8aa6e' },
  { slug: 'wild-rift', name: 'LoL: Wild Rift', shortName: 'WR', genre: 'MOBA mobile', color: '#31c4f3' },
  { slug: 'minecraft', name: 'Minecraft', shortName: 'MC', genre: 'Sandbox', color: '#5fbf4a' },
  { slug: 'overwatch-2', name: 'Overwatch 2', shortName: 'OW2', genre: 'Hero shooter', color: '#fa9c1e' },
  { slug: 'pubg', name: 'PUBG', shortName: 'PUBG', genre: 'Battle royale', color: '#f2b705' },
  { slug: 'r6', name: 'Rainbow Six Siege', shortName: 'R6', genre: 'FPS tático', color: '#4a90e2' },
  { slug: 'roblox', name: 'Roblox', shortName: 'RBX', genre: 'Plataforma', color: '#e0e0e0' },
  { slug: 'rocket-league', name: 'Rocket League', shortName: 'RL', genre: 'Esporte', color: '#2b8cff' },
  { slug: 'valorant', name: 'Valorant', shortName: 'VAL', genre: 'FPS tático', color: '#ff4655' },
];

const BY_SLUG = new Map(GAMES.map((g) => [g.slug, g]));

export function gameBySlug(slug: string | null | undefined): Game | null {
  return (slug && BY_SLUG.get(slug)) || null;
}

export function gamesOf(slugs: string[] | undefined): Game[] {
  return (slugs ?? []).map(gameBySlug).filter((g): g is Game => g !== null);
}
