import { describe, it, expect, beforeEach } from 'vitest';
import { reducer, newConversation, initialState } from '../reducer';
import { loadState, saveState, STORAGE_KEY } from '../storage';

describe('reducer', () => {
  it('NEW_CHAT adds a conversation and makes it active', () => {
    const conv = newConversation();
    const s = reducer(initialState(), { type: 'NEW_CHAT', conversation: conv });
    expect(s.conversations).toHaveLength(1);
    expect(s.activeId).toBe(conv.id);
  });

  it('APPEND_MESSAGE adds a message to the active conversation', () => {
    const conv = newConversation();
    let s = reducer(initialState(), { type: 'NEW_CHAT', conversation: conv });
    s = reducer(s, {
      type: 'APPEND_MESSAGE',
      convId: conv.id,
      message: { id: 'm1', role: 'user', content: 'hi' },
    });
    expect(s.conversations[0].messages).toHaveLength(1);
    expect(s.conversations[0].messages[0].content).toBe('hi');
  });

  it('UPDATE_MESSAGE replaces content of a streaming message', () => {
    const conv = newConversation();
    let s = reducer(initialState(), { type: 'NEW_CHAT', conversation: conv });
    s = reducer(s, {
      type: 'APPEND_MESSAGE',
      convId: conv.id,
      message: { id: 'a1', role: 'assistant', content: '' },
    });
    s = reducer(s, {
      type: 'UPDATE_MESSAGE',
      convId: conv.id,
      messageId: 'a1',
      patch: { content: 'streamed' },
    });
    expect(s.conversations[0].messages[0].content).toBe('streamed');
  });

  it('DELETE_CHAT removes it and clears activeId when it was active', () => {
    const conv = newConversation();
    let s = reducer(initialState(), { type: 'NEW_CHAT', conversation: conv });
    s = reducer(s, { type: 'DELETE_CHAT', convId: conv.id });
    expect(s.conversations).toHaveLength(0);
    expect(s.activeId).toBeNull();
  });

  it('SET_TITLE sets the conversation title', () => {
    const conv = newConversation();
    let s = reducer(initialState(), { type: 'NEW_CHAT', conversation: conv });
    s = reducer(s, { type: 'SET_TITLE', convId: conv.id, title: 'My chat' });
    expect(s.conversations[0].title).toBe('My chat');
  });
});

describe('storage round-trip', () => {
  beforeEach(() => localStorage.clear());

  it('saves and loads state under the versioned key', () => {
    const conv = newConversation();
    const state = reducer(initialState(), { type: 'NEW_CHAT', conversation: conv });
    saveState(state);
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    const loaded = loadState();
    expect(loaded?.conversations[0].id).toBe(conv.id);
  });

  it('returns null when nothing stored', () => {
    expect(loadState()).toBeNull();
  });
});
