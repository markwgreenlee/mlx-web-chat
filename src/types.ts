export type Role = 'system' | 'user' | 'assistant';

export interface Message {
  id: string;
  role: Role;
  content: string;
  error?: string;
}

export interface Settings {
  model: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  settings: Settings;
  createdAt: number;
  updatedAt: number;
}

export interface AppState {
  conversations: Conversation[];
  activeId: string | null;
}
