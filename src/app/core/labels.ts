import { AccountType, PlayStyle, ProfileCategory, RatingSummary } from './models';

export const ACCOUNT_TYPES: { value: AccountType; label: string; hint: string }[] = [
  { value: 'PLAYER', label: 'Jogador', hint: 'Quero achar gente pra jogar e fazer amigos' },
  { value: 'INFLUENCER', label: 'Influenciador', hint: 'Pro player, streamer ou criador de conteúdo' },
  { value: 'COMMERCIAL', label: 'Comercial', hint: 'Portal de notícias, loja, time de e-sports, apostas' },
];

export const CATEGORIES: { value: ProfileCategory; type: AccountType; label: string }[] = [
  { value: 'PRO_PLAYER', type: 'INFLUENCER', label: 'Pro player' },
  { value: 'STREAMER', type: 'INFLUENCER', label: 'Streamer' },
  { value: 'CONTENT_CREATOR', type: 'INFLUENCER', label: 'Criador de conteúdo' },
  { value: 'NEWS', type: 'COMMERCIAL', label: 'Notícias' },
  { value: 'SKIN_STORE', type: 'COMMERCIAL', label: 'Loja de skins' },
  { value: 'STORE', type: 'COMMERCIAL', label: 'Loja' },
  { value: 'ESPORTS_TEAM', type: 'COMMERCIAL', label: 'Time de e-sports' },
  { value: 'BETTING', type: 'COMMERCIAL', label: 'Apostas (+18)' },
];

export const PLAY_STYLES: { value: PlayStyle; label: string }[] = [
  { value: 'CASUAL', label: 'Sem pressa' },
  { value: 'COMPETITIVE', label: 'Gosto de desafio' },
  { value: 'BOTH', label: 'Depende do dia' },
];

export const RATING_CRITERIA: { key: 'chill' | 'teaching' | 'skill' | 'communication'; label: string; badge: string }[] = [
  { key: 'chill', label: 'É de boa', badge: 'De boa' },
  { key: 'teaching', label: 'Ensina bem', badge: 'Ensina bem' },
  { key: 'skill', label: 'Joga bem', badge: 'Joga bem' },
  { key: 'communication', label: 'Comunicativo', badge: 'Comunicativo' },
];

export function categoryLabel(c: ProfileCategory | null): string {
  return CATEGORIES.find((x) => x.value === c)?.label ?? '';
}

export function styleLabel(s: PlayStyle): string {
  return PLAY_STYLES.find((x) => x.value === s)?.label ?? s;
}

/** Média geral das avaliações (ou null se ninguém avaliou ainda). */
export function overall(r: RatingSummary | null | undefined): number | null {
  if (!r || !r.count) return null;
  const v = [r.chill, r.teaching, r.skill, r.communication].filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Selos que o perfil ganha quando a média de um critério passa de 4. */
export function badges(r: RatingSummary | null | undefined): string[] {
  if (!r || !r.count) return [];
  return RATING_CRITERIA.filter((c) => (r[c.key] ?? 0) >= 4).map((c) => c.badge);
}
