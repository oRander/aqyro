import { Game } from './models';

/**
 * Jogos que já vêm no catálogo: dos mais populares aos coop e indies. Qualquer pessoa pode adicionar outro (coleção "games" no Firestore);
 * o app junta os dois na memória ao abrir, então o resto do código consulta tudo de forma síncrona.
 */
export const CURATED: Game[] = [
  { slug: 'apex', name: 'Apex Legends', shortName: 'APEX', genre: 'Battle royale', color: '#e84545' },
  { slug: 'cs2', name: 'Counter-Strike 2', shortName: 'CS2', genre: 'FPS tático', color: '#f0a830' },
  { slug: 'dota2', name: 'Dota 2', shortName: 'DOTA', genre: 'MOBA', color: '#e2412e' },
  { slug: 'ea-fc', name: 'EA Sports FC', shortName: 'FC', genre: 'Futebol', color: '#1ed760' },
  { slug: 'fortnite', name: 'Fortnite', shortName: 'FN', genre: 'Battle royale', color: '#a66cff' },
  { slug: 'free-fire', name: 'Free Fire', shortName: 'FF', genre: 'Battle royale', color: '#ff8a1f' },
  { slug: 'gta-v', name: 'GTA V / Online', shortName: 'GTA', genre: 'Mundo aberto', color: '#f2c14e' },
  { slug: 'lol', name: 'League of Legends', shortName: 'LoL', genre: 'MOBA', color: '#c8aa6e' },
  { slug: 'overwatch-2', name: 'Overwatch 2', shortName: 'OW2', genre: 'Hero shooter', color: '#fa9c1e' },
  { slug: 'pubg', name: 'PUBG', shortName: 'PUBG', genre: 'Battle royale', color: '#f2b705' },
  { slug: 'r6', name: 'Rainbow Six Siege', shortName: 'R6', genre: 'FPS tático', color: '#4a90e2' },
  { slug: 'roblox', name: 'Roblox', shortName: 'RBX', genre: 'Plataforma', color: '#e0e0e0' },
  { slug: 'rocket-league', name: 'Rocket League', shortName: 'RL', genre: 'Esporte', color: '#2b8cff' },
  { slug: 'valorant', name: 'Valorant', shortName: 'VAL', genre: 'FPS tático', color: '#ff4655' },
  { slug: 'fall-guys', name: 'Fall Guys', shortName: 'FG', genre: 'Party', color: '#ff7ac8' },
  { slug: 'among-us', name: 'Among Us', shortName: 'AU', genre: 'Party', color: '#c51111' },
  { slug: 'ranch-simulator', name: 'Ranch Simulator', shortName: 'RANCH', genre: 'Simulação', color: '#c98b4a' },
  { slug: 'stardew-valley', name: 'Stardew Valley', shortName: 'SDV', genre: 'Fazenda', color: '#7fbf5a' },
  { slug: 'valheim', name: 'Valheim', shortName: 'VALH', genre: 'Sobrevivência', color: '#6b8f9e' },
  { slug: 'raft', name: 'Raft', shortName: 'RAFT', genre: 'Sobrevivência', color: '#3fa7c9' },
  { slug: 'deep-rock-galactic', name: 'Deep Rock Galactic', shortName: 'DRG', genre: 'Coop', color: '#e8a33d' },
  { slug: 'lethal-company', name: 'Lethal Company', shortName: 'LC', genre: 'Terror coop', color: '#d94b3b' },
  { slug: 'phasmophobia', name: 'Phasmophobia', shortName: 'PHAS', genre: 'Terror coop', color: '#8fa3a8' },
  { slug: 'core-keeper', name: 'Core Keeper', shortName: 'CK', genre: 'Sandbox', color: '#d6b65a' },
  { slug: 'terraria', name: 'Terraria', shortName: 'TERR', genre: 'Sandbox', color: '#5aa85c' },
  { slug: 'dont-starve-together', name: "Don't Starve Together", shortName: 'DST', genre: 'Sobrevivência', color: '#b9a88a' },
  { slug: 'grounded', name: 'Grounded', shortName: 'GRND', genre: 'Sobrevivência', color: '#9ccf4e' },
  { slug: 'project-zomboid', name: 'Project Zomboid', shortName: 'PZ', genre: 'Sobrevivência', color: '#a63d3d' },
  { slug: 'satisfactory', name: 'Satisfactory', shortName: 'SATIS', genre: 'Automação', color: '#f29a2e' },
  { slug: 'it-takes-two', name: 'It Takes Two', shortName: 'ITT', genre: 'Coop em dupla', color: '#e86a8c' },
  { slug: 'barotrauma', name: 'Barotrauma', shortName: 'BARO', genre: 'Coop', color: '#4c7a8c' },
  { slug: 'sea-of-thieves', name: 'Sea of Thieves', shortName: 'SOT', genre: 'Aventura', color: '#3cb6a6' },
  { slug: 'euro-truck-simulator-2', name: 'Euro Truck Simulator 2', shortName: 'ETS2', genre: 'Simulação', color: '#4f86c6' },
  { slug: 'farming-simulator-25', name: 'Farming Simulator 25', shortName: 'FS25', genre: 'Simulação', color: '#6fae3c' },
  { slug: 'overcooked-2', name: 'Overcooked! 2', shortName: 'OC2', genre: 'Party coop', color: '#f2c14e' },
  { slug: 'astroneer', name: 'Astroneer', shortName: 'ASTR', genre: 'Exploração', color: '#7b8cf0' },
  { slug: 'minecraft', name: 'Minecraft', shortName: 'MC', genre: 'Sandbox', color: '#5fbf4a' },
];

/** Gêneros sugeridos ao adicionar um jogo. */
export const GENRES = [
  'Battle royale', 'FPS', 'MOBA', 'Simulação', 'Sobrevivência', 'Coop', 'Terror coop', 'Sandbox', 'Fazenda', 'Automação', 'Aventura',
  'Party coop', 'Exploração', 'RPG', 'Estratégia', 'Corrida', 'Esporte', 'Luta', 'Tiro', 'Outro',
];

/** Cores que um jogo adicionado pode receber (as mesmas que as regras do Firestore aceitam). */
export const GAME_COLORS = ['#c98b4a', '#7fbf5a', '#3fa7c9', '#e8a33d', '#d94b3b', '#d6b65a', '#e86a8c', '#7b8cf0', '#3cb6a6', '#a8a39a'];

const BY_SLUG = new Map(CURATED.map((g) => [g.slug, g]));

/** Junta ao catálogo jogos vindos do Firestore. Os curados têm prioridade. */
export function registerGames(list: Game[]) {
  for (const g of list) if (!BY_SLUG.has(g.slug)) BY_SLUG.set(g.slug, g);
}

export function allGames(): Game[] {
  return [...BY_SLUG.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export function gameBySlug(slug: string | null | undefined): Game | null {
  return (slug && BY_SLUG.get(slug)) || null;
}

export function gamesOf(slugs: string[] | undefined): Game[] {
  return (slugs ?? []).map(gameBySlug).filter((g): g is Game => g !== null);
}

/** "Ranch Simulator 2!" -> "ranch-simulator-2" */
export function slugify(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
}

/** Sigla curta para o quadradinho do jogo: "Ranch Simulator" -> "RS", "Raft" -> "RAFT". */
export function shortNameOf(name: string): string {
  const words = name.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 5).toUpperCase();
  return words.map((w) => (/^\d+$/.test(w) ? w : w[0])).join('').slice(0, 5).toUpperCase();
}
