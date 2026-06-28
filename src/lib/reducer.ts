import type { AppState, Conversation, Message } from '../types';
import { DEFAULT_SETTINGS } from './models';

export function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function initialState(): AppState {
  return { conversations: [], activeId: null };
}

export function newConversation(): Conversation {
  const now = Date.now();
  return {
    id: uid(),
    title: 'New chat',
    messages: [],
    settings: { ...DEFAULT_SETTINGS },
    createdAt: now,
    updatedAt: now,
  };
}

export type Action =
  | { type: 'NEW_CHAT'; conversation: Conversation }
  | { type: 'SELECT_CHAT'; convId: string }
  | { type: 'DELETE_CHAT'; convId: string }
  | { type: 'APPEND_MESSAGE'; convId: string; message: Message }
  | { type: 'UPDATE_MESSAGE'; convId: string; messageId: string; patch: Partial<Message> }
  | { type: 'SET_TITLE'; convId: string; title: string }
  | { type: 'SET_SETTINGS'; convId: string; settings: Conversation['settings'] }
  | { type: 'LOAD'; state: AppState };

function mapConv(
  state: AppState,
  convId: string,
  fn: (c: Conversation) => Conversation,
): AppState {
  return {
    ...state,
    conversations: state.conversations.map((c) =>
      c.id === convId ? { ...fn(c), updatedAt: Date.now() } : c,
    ),
  };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOAD':
      return action.state;
    case 'NEW_CHAT':
      return {
        conversations: [action.conversation, ...state.conversations],
        activeId: action.conversation.id,
      };
    case 'SELECT_CHAT':
      return { ...state, activeId: action.convId };
    case 'DELETE_CHAT': {
      const conversations = state.conversations.filter((c) => c.id !== action.convId);
      const activeId =
        state.activeId === action.convId
          ? conversations[0]?.id ?? null
          : state.activeId;
      return { conversations, activeId };
    }
    case 'APPEND_MESSAGE':
      return mapConv(state, action.convId, (c) => ({
        ...c,
        messages: [...c.messages, action.message],
      }));
    case 'UPDATE_MESSAGE':
      return mapConv(state, action.convId, (c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === action.messageId ? { ...m, ...action.patch } : m,
        ),
      }));
    case 'SET_TITLE':
      return mapConv(state, action.convId, (c) => ({ ...c, title: action.title }));
    case 'SET_SETTINGS':
      return mapConv(state, action.convId, (c) => ({ ...c, settings: action.settings }));
    default:
      return state;
  }
}
