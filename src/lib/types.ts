export type ModelId = 'hi-4o' | 'hi-think' | 'hi-study';

export interface ModelInfo {
  id: ModelId;
  name: string;
  tagline: string;
  badge?: string;
}

export const MODELS: ModelInfo[] = [
  { id: 'hi-4o', name: 'Hi-4o', tagline: '빠르고 균형 잡힌 기본 모드' },
  { id: 'hi-think', name: 'Hi-Think', tagline: '차근차근 따져보는 추론 모드' },
  { id: 'hi-study', name: 'Hi-Study', tagline: '개념 정리와 시험 대비' },
];

export function modelInfo(id: ModelId): ModelInfo {
  return MODELS.find((m) => m.id === id) ?? MODELS[0];
}

export type Role = 'user' | 'assistant';

export interface Message {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  model?: ModelId;
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
}

export interface Settings {
  theme: 'dark' | 'light';
  model: ModelId;
}

export interface Store {
  version: 1;
  conversations: Conversation[];
  activeId: string | null;
  settings: Settings;
}

export const STORAGE_KEY = 'hi:v1';

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
