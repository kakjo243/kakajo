export type AppTab = 'feed' | 'discover' | 'create' | 'messages' | 'profile' | 'project';

export type VideoCategory =
  | 'Tout'
  | 'Danse'
  | 'Cuisine'
  | 'Sport'
  | 'Musique'
  | 'Tech'
  | 'Style';

export interface Creator {
  id: string;
  name: string;
  handle: string;
  bio: string;
  avatarColor: string;
  avatarAccent: string;
  verified: boolean;
  followers: number;
  following: number;
  likes: number;
}

export interface VideoChapter {
  timeSec: number;
  label: string;
}

export interface VideoPost {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  hashtags: string[];
  category: Exclude<VideoCategory, 'Tout'>;
  durationSec: number;
  soundLabel: string;
  posterUrl: string;
  /** Optional real blob/data URL when the user imports or records a video. */
  videoUrl?: string;
  createdAt: string;
  views: number;
  likes: number;
  shares: number;
  bookmarks: number;
  isLongForm: boolean;
  visibility: 'public' | 'followers';
  allowComments: boolean;
  chapters?: VideoChapter[];
  /** Visual styling fallback if an image fails to load. */
  fallbackGradient: string;
  isUserCreated?: boolean;
}

export interface CommentItem {
  id: string;
  videoId: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  avatarColor: string;
  avatarAccent: string;
  text: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
  replyToName?: string;
  isMine?: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string; // 'me' or creatorId
  text: string;
  createdAt: string;
  sharedVideoId?: string;
}

export interface Conversation {
  id: string;
  participantId: string;
  unreadCount: number;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  bio: string;
  avatarColor: string;
  avatarAccent: string;
  avatarImageUrl?: string;
  followingCountBase: number;
  followersCount: number;
}

export type ActivityType = 'like' | 'comment' | 'follow' | 'share';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  actorName: string;
  actorHandle: string;
  actorId: string;
  avatarColor: string;
  avatarAccent: string;
  message: string;
  createdAt: string;
  read: boolean;
  videoId?: string;
}

export type BudgetScenarioId = 'lean' | 'standard' | 'premium';

export interface BudgetScenario {
  id: BudgetScenarioId;
  label: string;
  subtitle: string;
  costMultiplier: number;
  durationMultiplier: number;
  teamSummary: string;
  dailyRateRange: string;
  riskNote: string;
}

export interface KakajoState {
  profile: UserProfile;
  videos: VideoPost[];
  likedVideoIds: string[];
  bookmarkedVideoIds: string[];
  followedCreatorIds: string[];
  comments: CommentItem[];
  conversations: Conversation[];
  messages: ChatMessage[];
  activities: ActivityItem[];
  /** Tracks user affinity by category for progressive "Pour toi" ordering. */
  categoryAffinity: Record<string, number>;
  watchHistorySec: Record<string, number>;
}
