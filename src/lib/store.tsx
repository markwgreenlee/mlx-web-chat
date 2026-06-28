import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from 'react';
import type { AppState } from '../types';
import { reducer, newConversation, type Action } from './reducer';
import { loadState, saveState } from './storage';

interface StoreValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  // Initialize once: load persisted state, or start with a single empty
  // conversation. Doing this in the lazy initializer (rather than a mount
  // effect) guarantees exactly one conversation even under StrictMode's
  // double-invoked effects in development.
  const [state, dispatch] = useReducer(reducer, undefined, () => {
    const loaded = loadState();
    if (loaded && loaded.conversations.length > 0) return loaded;
    const conv = newConversation();
    return { conversations: [conv], activeId: conv.id };
  });

  // Debounce persistence: streaming dispatches one state update per token, so
  // saving on every change would re-serialize the whole store per token.
  useEffect(() => {
    const id = setTimeout(() => saveState(state), 300);
    return () => clearTimeout(id);
  }, [state]);

  return (
    <StoreContext.Provider value={{ state, dispatch }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
