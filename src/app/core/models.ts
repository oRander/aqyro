export type AccountType = 'PLAYER' | 'INFLUENCER' | 'COMMERCIAL';
export type ProfileCategory =
  | 'PRO_PLAYER' | 'STREAMER' | 'CONTENT_CREATOR'
  | 'NEWS' | 'SKIN_STORE' | 'BETTING' | 'ESPORTS_TEAM' | 'STORE';
export type PlayStyle = 'CASUAL' | 'COMPETITIVE' | 'BOTH';
export type CommunityKind = 'GAME' | 'GROUP';
export type Privacy = 'PUBLIC' | 'PRIVATE';
export type PostKind = 'POST' | 'LFG';

export interface UserMini {
  uid: string;
  handle: string;
  name: string;
  avatarUrl: string | null;
  accountType: AccountType;
  category: ProfileCategory | null;
  verified: boolean;
}

export interface Game {
  slug: string;
  name: string;
  shortName: string;
  genre: string;
  color: string;
}

export interface CommunityMini {
  slug: string;
  name: string;
  privacy: Privacy;
}

export interface Post {
  id: string;
  author: UserMini;
  content: string;
  game: Game | null;
  community: CommunityMini | null;
  kind: PostKind;
  lfgSlots: number | null;
  lfgMode: string | null;
  createdAt: string;
  likeCount: number;
  replyCount: number;
  likedByMe: boolean;
  parentId: string | null;
  mine: boolean;
}

export interface PostThread {
  post: Post;
  replies: Post[];
}

export interface Me {
  id: string;
  email: string;
  handle: string | null;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  accountType: AccountType;
  category: ProfileCategory | null;
  playStyle: PlayStyle;
  lookingForTeam: boolean;
  website: string | null;
  twitch: string | null;
  youtube: string | null;
  verified: boolean;
  onboarded: boolean;
  games: Game[];
}

export interface RatingSummary {
  chill: number | null;
  teaching: number | null;
  skill: number | null;
  communication: number | null;
  count: number;
}

export interface Rating {
  rater: UserMini;
  chill: number;
  teaching: number;
  skill: number;
  communication: number;
  comment: string | null;
  updatedAt: string;
}

export interface Profile {
  user: UserMini;
  bio: string | null;
  playStyle: PlayStyle;
  lookingForTeam: boolean;
  website: string | null;
  twitch: string | null;
  youtube: string | null;
  createdAt: string;
  games: Game[];
  followers: number;
  following: number;
  posts: number;
  ratings: RatingSummary;
  myRating: Rating | null;
  followedByMe: boolean;
  me: boolean;
}

export interface PlayerCard {
  user: UserMini;
  bio: string | null;
  playStyle: PlayStyle;
  lookingForTeam: boolean;
  games: Game[];
  ratings: RatingSummary;
}

export interface GameDetail {
  game: Game;
  players: number;
  posts: number;
  mine: boolean;
}

export interface Community {
  slug: string;
  name: string;
  description: string | null;
  kind: CommunityKind;
  privacy: Privacy;
  game: Game | null;
  owner: UserMini;
  memberCount: number;
  amMember: boolean;
  amOwner: boolean;
  createdAt: string;
}

export interface Member {
  user: UserMini;
  role: 'OWNER' | 'MEMBER';
  joinedAt: string;
}


export interface UpdateProfile {
  handle: string;
  name: string;
  bio: string | null;
  accountType: AccountType;
  category: ProfileCategory | null;
  playStyle: PlayStyle;
  lookingForTeam: boolean;
  website: string | null;
  twitch: string | null;
  youtube: string | null;
  gameSlugs: string[];
}

export interface NewPost {
  content: string;
  gameSlug?: string | null;
  communitySlug?: string | null;
  parentId?: string | null;
  kind?: PostKind;
  lfgSlots?: number | null;
  lfgMode?: string | null;
}

export interface RateInput {
  chill: number;
  teaching: number;
  skill: number;
  communication: number;
  comment: string | null;
}

// ---------- notificações ----------
export type NotificationType = 'FOLLOW' | 'LIKE' | 'REPLY' | 'RATE' | 'JOIN';

export interface AppNotification {
  id: string;
  type: NotificationType;
  actor: UserMini;
  postId: string | null;
  communityId: string | null;
  communityName: string | null;
  text: string | null;
  read: boolean;
  createdAt: string;
}

// ---------- chat ----------
export type ChatType = 'DM' | 'GROUP';

export interface Chat {
  id: string;
  type: ChatType;
  name: string | null;
  members: string[];
  createdBy: string;
  lastMessage: { id: string; text: string; senderId: string; senderName: string; at: string } | null;
  updatedAt: string;
  unread: boolean;
  /** Os outros participantes (sem você). */
  others: UserMini[];
}

export interface Message {
  id: string;
  senderId: string;
  sender: UserMini;
  text: string;
  createdAt: string;
  mine: boolean;
}
