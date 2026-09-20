export type Team = 'pro' | 'con';

export interface Participant {
  name: string;
  team: Team | null;
  isHost: boolean;
  isAI?: boolean;
}

export interface Message {
  id?: string;
  clientId?: string;
  senderName?: string;
  team?: Team | 'sys' | null;
  text: string;
  ts: number;
  sys?: boolean;
}

export type RoomPhase = 'lobby' | 'topic-input' | 'team-select' | 'prep' | 'debate' | 'judging' | 'ended';

export interface DebatePhaseDef {
  label: string;
  team: Team;
  duration: number; // in seconds
}

export interface NewsArticle {
  title: string;
  source: string;
  date?: string;
  snippet: string;
  url?: string;
  stance: 'pro' | 'con' | 'neutral';
  content?: string; // full news article body for reading page-by-page
}

export interface RoomData {
  code: string;
  host: string;
  createdAt: number;
  phase: RoomPhase;
  topic: string;
  participants: Record<string, Participant>;
  prepEndAt: number | null;
  debateIndex: number;
  debatePhaseEndAt: number | null;
  warnings: { pro: number; con: number };
  messages: Message[];
  winner: Team | null;
  verdict: string | null;
  brief: string | null;
  proBrief?: string | null;
  conBrief?: string | null;
  newsArticles?: NewsArticle[];
  articlesPool?: NewsArticle[]; // pool of 100 articles
  totalPoolCount?: number;
  aiThinking?: boolean;
}

export interface JudgeVerdictResponse {
  winner: Team;
  reason: string;
  proScore?: number;
  conScore?: number;
  proPoints?: string[];
  conPoints?: string[];
}
