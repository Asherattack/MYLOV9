export type JournalType = "stream" | "gratitude" | "bullet" | "dream" | "travel" | "food" | "art" | "sketch" | "scrapbook";

export interface JournalEntry {
  id: string;
  title: string;
  type: JournalType;
  content: string;
  created: number;
  updated: number;
  archived: boolean;
  pinned: boolean;
  tags: string[];
  meta: Record<string, any>;
}

export interface Mood {
  id: string;
  label: string;
  color: string;
}

export interface AmbientSound {
  id: string;
  label: string;
  emoji: string;
  freq?: number;
  type?: string;
}

export type ThemeId = "light" | "dark" | "forest" | "beach" | "ink";

export interface Reflection {
  id: string;
  date: string;
  content: string;
  themes: string[];
  encouragement: string;
}

export type AiMode = "companion" | "reflect" | "unstuck" | "analyse";
