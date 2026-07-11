export type Tone = "friendly" | "funny" | "professional" | "savage";

export type CommentTag = "question" | "hate" | "praise" | "spam" | "suggestion" | "none";

export type Sentiment = "positive" | "negative" | "neutral";

export interface YouTubeComment {
  id: string;
  authorDisplayName: string;
  authorProfileImageUrl: string;
  textDisplay: string;
  publishedAt: string;
  likeCount: number;
  videoTitle: string;
  videoChannelId?: string;
  tag: CommentTag;
  sentiment?: Sentiment;
  isSpam?: boolean;
  isHighlighted: boolean;
  isSuperThanks?: boolean;
  superThanksAmount?: string;
  reply?: string;
  replyError?: string;
  replyStatus?: "idle" | "generating" | "generated" | "posting" | "posted" | "error";
  selected?: boolean;
}

export interface DashboardStats {
  totalComments: number;
  repliedComments: number;
  pendingComments: number;
  avgResponseTime: string;
}

export interface UserSettings {
  defaultTone: Tone;
  autoGenerate: boolean;
  autoPost: boolean;
  hideSpam: boolean;
}

export interface ReplyTemplate {
  id: string;
  user_id: string;
  name: string;
  content: string;
  category: string;
  created_at: string;
  updated_at: string;
}
