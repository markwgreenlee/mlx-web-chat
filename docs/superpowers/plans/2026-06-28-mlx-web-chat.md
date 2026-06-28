# MLX Web Chat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A local React + Vite web chat UI that streams from `mlx_lm.server`'s OpenAI-compatible endpoint, with persisted conversations, editable system prompt, and model settings.

**Architecture:** Browser-only app (no custom backend). React owns chat state; `fetch` streams SSE from `/v1/chat/completions`, which Vite's dev proxy forwards to `mlx_lm.server` on `127.0.0.1:8080`. Conversations persist to `localStorage`.

**Tech Stack:** Vite, React 18, TypeScript, Vitest + React Testing Library (jsdom), react-markdown + remark-gfm + rehype-highlight.

---

## File Structure

```
mlx-web-chat/
  start.sh                       # launch mlx_lm.server in conda env
  README.md
  index.html
  package.json
  tsconfig.json
  vite.config.ts                 # react plugin, vitest config, /v1 proxy
  src/
    main.tsx                     # React root
    App.tsx                      # layout, active conversation, wiring
    types.ts                     # shared types
    lib/
      models.ts                  # curated model list + default
      sseParser.ts               # pure: chunk strings -> content deltas
      storage.ts                 # localStorage load/save
      store.tsx                  # context + reducer over AppState
      api.ts                     # build request + fetch wrapper
    hooks/
      useChatStream.ts           # send + stream + abort
    components/
      Sidebar.tsx
      ChatView.tsx
      Message.tsx
      Composer.tsx
      SettingsPanel.tsx
    styles/
      app.css
    lib/__tests__/
      sseParser.test.ts
      store.test.ts
    components/__tests__/
      Message.test.tsx
```

---

## Task 1: Scaffold project (Vite + React + TS + Vitest)

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/app.css`, `src/vitest.setup.ts`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "mlx-web-chat",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-markdown": "^9.0.1",
    "remark-gfm": "^4.0.0",
    "rehype-highlight": "^7.0.0",
    "highlight.js": "^11.10.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.6",
    "@testing-library/react": "^16.0.0",
    "@testing-library/user-event": "^14.5.2",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "jsdom": "^24.1.0",
    "typescript": "^5.5.3",
    "vite": "^5.3.4",
    "vitest": "^2.0.4"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2021",
    "useDefineForClassFields": true,
    "lib": ["ES2021", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 3: Create `tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 4: Create `vite.config.ts`** (react plugin + proxy + vitest)

```ts
/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/v1': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/vitest.setup.ts'],
  },
});
```

- [ ] **Step 5: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MLX Web Chat</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Create `src/vitest.setup.ts`**

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 7: Create `src/styles/app.css`** (minimal placeholder; expanded in Task 8)

```css
:root { color-scheme: light dark; }
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; }
```

- [ ] **Step 8: Create `src/App.tsx`** (temporary placeholder, replaced in Task 8)

```tsx
export default function App() {
  return <div>MLX Web Chat</div>;
}
```

- [ ] **Step 9: Create `src/main.tsx`**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/app.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 10: Install dependencies**

Run: `cd /Users/mark_macbookair/mlx-web-chat && npm install`
Expected: completes, creates `node_modules` and `package-lock.json`.

- [ ] **Step 11: Verify the test runner boots**

Run: `npm test`
Expected: Vitest runs and reports "No test files found" (exit 0) — runner is wired up.

- [ ] **Step 12: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite + React + TS + Vitest project"
```

---

## Task 2: Shared types and model list

**Files:**
- Create: `src/types.ts`, `src/lib/models.ts`

- [ ] **Step 1: Create `src/types.ts`**

```ts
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
```

- [ ] **Step 2: Create `src/lib/models.ts`**

```ts
import type { Settings } from '../types';

export const MODELS: string[] = [
  'mlx-community/Qwen2.5-7B-Instruct-4bit',
  'mlx-community/Llama-3.2-3B-Instruct-4bit',
  'mlx-community/Qwen2.5-1.5B-Instruct-4bit',
];

export const DEFAULT_SETTINGS: Settings = {
  model: MODELS[0],
  systemPrompt: '',
  temperature: 0.7,
  maxTokens: 1024,
};
```

- [ ] **Step 3: Verify it type-checks**

Run: `npx tsc -b`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add shared types and curated model list"
```

---

## Task 3: SSE parser (pure, TDD)

The parser is fed decoded text chunks (as they arrive from the fetch stream). It
buffers partial lines, extracts `data:` payloads, parses the OpenAI delta JSON,
and yields content strings. It signals completion on the `[DONE]` sentinel.

**Files:**
- Create: `src/lib/sseParser.ts`
- Test: `src/lib/__tests__/sseParser.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { createSSEParser } from '../sseParser';

function collect(chunks: string[]) {
  const parser = createSSEParser();
  const deltas: string[] = [];
  let done = false;
  for (const chunk of chunks) {
    for (const ev of parser.push(chunk)) {
      if (ev.done) done = true;
      else if (ev.delta) deltas.push(ev.delta);
    }
  }
  return { deltas, done };
}

describe('createSSEParser', () => {
  it('parses one complete event', () => {
    const { deltas } = collect([
      'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n',
    ]);
    expect(deltas).toEqual(['Hello']);
  });

  it('joins an event split across chunks', () => {
    const { deltas } = collect([
      'data: {"choices":[{"delta":{"content":"Hel',
      'lo"}}]}\n\n',
    ]);
    expect(deltas).toEqual(['Hello']);
  });

  it('handles multiple events in one chunk', () => {
    const { deltas } = collect([
      'data: {"choices":[{"delta":{"content":"a"}}]}\n\n' +
        'data: {"choices":[{"delta":{"content":"b"}}]}\n\n',
    ]);
    expect(deltas).toEqual(['a', 'b']);
  });

  it('signals done on [DONE] and ignores empty deltas', () => {
    const { deltas, done } = collect([
      'data: {"choices":[{"delta":{}}]}\n\n',
      'data: [DONE]\n\n',
    ]);
    expect(deltas).toEqual([]);
    expect(done).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/__tests__/sseParser.test.ts`
Expected: FAIL — cannot find module `../sseParser`.

- [ ] **Step 3: Write minimal implementation**

```ts
export interface SSEEvent {
  delta?: string;
  done?: boolean;
}

export function createSSEParser() {
  let buffer = '';

  return {
    push(chunk: string): SSEEvent[] {
      buffer += chunk;
      const events: SSEEvent[] = [];
      let sep: number;
      // SSE events are separated by a blank line ("\n\n").
      while ((sep = buffer.indexOf('\n\n')) !== -1) {
        const raw = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);
        for (const line of raw.split('\n')) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === '[DONE]') {
            events.push({ done: true });
            continue;
          }
          try {
            const json = JSON.parse(payload);
            const content: string | undefined =
              json?.choices?.[0]?.delta?.content;
            if (content) events.push({ delta: content });
          } catch {
            // ignore non-JSON keepalive lines
          }
        }
      }
      return events;
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/__tests__/sseParser.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add SSE parser with split-chunk handling"
```

---

## Task 4: Store reducer + localStorage persistence (TDD)

**Files:**
- Create: `src/lib/storage.ts`, `src/lib/reducer.ts`
- Test: `src/lib/__tests__/store.test.ts`

(The React context wrapper comes in Task 5; the reducer is split out so it is a
pure, testable unit.)

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/__tests__/store.test.ts`
Expected: FAIL — cannot find module `../reducer`.

- [ ] **Step 3: Create `src/lib/reducer.ts`**

```ts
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
```

Note: `DELETE_CHAT` clears `activeId` to `null` only when no conversations remain;
the test deletes the sole conversation, so `conversations[0]?.id ?? null` yields `null`.

- [ ] **Step 4: Create `src/lib/storage.ts`**

```ts
import type { AppState } from '../types';

export const STORAGE_KEY = 'mlx-web-chat:v1';

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppState;
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota / serialization errors
  }
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/lib/__tests__/store.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add conversation reducer and localStorage persistence"
```

---

## Task 5: Store context provider

Wraps the reducer in React context, hydrates from localStorage on mount, and
persists on every change.

**Files:**
- Create: `src/lib/store.tsx`

- [ ] **Step 1: Create `src/lib/store.tsx`**

```tsx
import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from 'react';
import type { AppState } from '../types';
import { reducer, initialState, type Action } from './reducer';
import { loadState, saveState } from './storage';

interface StoreValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => {
    return loadState() ?? initialState();
  });

  useEffect(() => {
    saveState(state);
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
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc -b`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add store context provider with hydration + persistence"
```

---

## Task 6: API client + streaming hook

**Files:**
- Create: `src/lib/api.ts`, `src/hooks/useChatStream.ts`

- [ ] **Step 1: Create `src/lib/api.ts`**

```ts
import type { Conversation, Message } from '../types';

export interface ChatRequest {
  model: string;
  messages: { role: string; content: string }[];
  temperature: number;
  max_tokens: number;
  stream: true;
}

export function buildRequestBody(
  conv: Conversation,
  history: Message[],
): ChatRequest {
  const messages: { role: string; content: string }[] = [];
  if (conv.settings.systemPrompt.trim()) {
    messages.push({ role: 'system', content: conv.settings.systemPrompt });
  }
  for (const m of history) {
    messages.push({ role: m.role, content: m.content });
  }
  return {
    model: conv.settings.model,
    messages,
    temperature: conv.settings.temperature,
    max_tokens: conv.settings.maxTokens,
    stream: true,
  };
}

export function postChat(
  body: ChatRequest,
  signal: AbortSignal,
): Promise<Response> {
  return fetch('/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
}
```

- [ ] **Step 2: Create `src/hooks/useChatStream.ts`**

```ts
import { useRef, useState } from 'react';
import type { Conversation, Message } from '../types';
import { useStore } from '../lib/store';
import { uid } from '../lib/reducer';
import { buildRequestBody, postChat } from '../lib/api';
import { createSSEParser } from '../lib/sseParser';

export function useChatStream() {
  const { dispatch } = useStore();
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  function stop() {
    abortRef.current?.abort();
  }

  async function send(conv: Conversation, text: string) {
    const userMsg: Message = { id: uid(), role: 'user', content: text };
    dispatch({ type: 'APPEND_MESSAGE', convId: conv.id, message: userMsg });

    if (conv.messages.length === 0) {
      dispatch({ type: 'SET_TITLE', convId: conv.id, title: text.slice(0, 40) });
    }

    const history = [...conv.messages, userMsg];
    const assistantId = uid();
    dispatch({
      type: 'APPEND_MESSAGE',
      convId: conv.id,
      message: { id: assistantId, role: 'assistant', content: '' },
    });

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    let acc = '';
    try {
      const res = await postChat(buildRequestBody(conv, history), controller.signal);
      if (!res.ok || !res.body) {
        throw new Error(`Server responded ${res.status}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      const parser = createSSEParser();
      let done = false;
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        if (readerDone) break;
        for (const ev of parser.push(decoder.decode(value, { stream: true }))) {
          if (ev.done) {
            done = true;
          } else if (ev.delta) {
            acc += ev.delta;
            dispatch({
              type: 'UPDATE_MESSAGE',
              convId: conv.id,
              messageId: assistantId,
              patch: { content: acc },
            });
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        // user pressed Stop; keep partial content
      } else {
        const msg =
          err instanceof TypeError
            ? "Can't reach MLX server on :8080 — is it running?"
            : (err as Error).message;
        dispatch({
          type: 'UPDATE_MESSAGE',
          convId: conv.id,
          messageId: assistantId,
          patch: { content: acc, error: msg },
        });
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  return { send, stop, streaming };
}
```

- [ ] **Step 3: Verify it type-checks**

Run: `npx tsc -b`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add api client and streaming chat hook with abort"
```

---

## Task 7: Message component (TDD) + Composer

**Files:**
- Create: `src/components/Message.tsx`, `src/components/Composer.tsx`
- Test: `src/components/__tests__/Message.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MessageView } from '../Message';

describe('MessageView', () => {
  it('renders markdown bold text', () => {
    render(
      <MessageView message={{ id: '1', role: 'assistant', content: 'hello **world**' }} />,
    );
    const strong = screen.getByText('world');
    expect(strong.tagName).toBe('STRONG');
  });

  it('renders a fenced code block', () => {
    render(
      <MessageView
        message={{ id: '2', role: 'assistant', content: '```\nconst x = 1\n```' }}
      />,
    );
    expect(screen.getByText(/const x = 1/)).toBeInTheDocument();
  });

  it('shows an error note when the message errored', () => {
    render(
      <MessageView
        message={{ id: '3', role: 'assistant', content: '', error: 'boom' }}
      />,
    );
    expect(screen.getByText(/boom/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/__tests__/Message.test.tsx`
Expected: FAIL — cannot find module `../Message`.

- [ ] **Step 3: Create `src/components/Message.tsx`**

```tsx
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import type { Message } from '../types';
import 'highlight.js/styles/github-dark.css';

export function MessageView({ message }: { message: Message }) {
  return (
    <div className={`msg msg-${message.role}`}>
      <div className="msg-role">{message.role}</div>
      <div className="msg-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
          {message.content}
        </ReactMarkdown>
        {message.error && <div className="msg-error">⚠ {message.error}</div>}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/__tests__/Message.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 5: Create `src/components/Composer.tsx`**

```tsx
import { useState, type KeyboardEvent } from 'react';

interface Props {
  streaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

export function Composer({ streaming, onSend, onStop }: Props) {
  const [text, setText] = useState('');

  function submit() {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    onSend(trimmed);
    setText('');
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="composer">
      <textarea
        value={text}
        placeholder="Message… (Enter to send, Shift+Enter for newline)"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
      />
      {streaming ? (
        <button onClick={onStop} className="btn-stop">Stop</button>
      ) : (
        <button onClick={submit} className="btn-send">Send</button>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Run the full test suite**

Run: `npm test`
Expected: PASS — all suites (sseParser, store, Message).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add Message (markdown+highlight) and Composer components"
```

---

## Task 8: Sidebar, SettingsPanel, ChatView, App wiring, styles

**Files:**
- Create: `src/components/Sidebar.tsx`, `src/components/SettingsPanel.tsx`, `src/components/ChatView.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`, `src/styles/app.css`

- [ ] **Step 1: Create `src/components/Sidebar.tsx`**

```tsx
import { useStore } from '../lib/store';
import { newConversation } from '../lib/reducer';

export function Sidebar() {
  const { state, dispatch } = useStore();
  return (
    <aside className="sidebar">
      <button
        className="btn-new"
        onClick={() => dispatch({ type: 'NEW_CHAT', conversation: newConversation() })}
      >
        + New chat
      </button>
      <ul className="conv-list">
        {state.conversations.map((c) => (
          <li
            key={c.id}
            className={c.id === state.activeId ? 'conv active' : 'conv'}
            onClick={() => dispatch({ type: 'SELECT_CHAT', convId: c.id })}
          >
            <span className="conv-title">{c.title}</span>
            <button
              className="conv-del"
              onClick={(e) => {
                e.stopPropagation();
                dispatch({ type: 'DELETE_CHAT', convId: c.id });
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
```

- [ ] **Step 2: Create `src/components/SettingsPanel.tsx`**

```tsx
import type { Conversation } from '../types';
import { useStore } from '../lib/store';
import { MODELS } from '../lib/models';

export function SettingsPanel({ conv }: { conv: Conversation }) {
  const { dispatch } = useStore();
  const s = conv.settings;

  function update(patch: Partial<Conversation['settings']>) {
    dispatch({ type: 'SET_SETTINGS', convId: conv.id, settings: { ...s, ...patch } });
  }

  const knownModel = MODELS.includes(s.model);

  return (
    <div className="settings">
      <label>
        Model
        <select
          value={knownModel ? s.model : '__custom__'}
          onChange={(e) =>
            update({ model: e.target.value === '__custom__' ? '' : e.target.value })
          }
        >
          {MODELS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
          <option value="__custom__">Custom…</option>
        </select>
      </label>
      {!knownModel && (
        <label>
          Custom HF id
          <input
            type="text"
            value={s.model}
            placeholder="org/model-mlx-4bit"
            onChange={(e) => update({ model: e.target.value })}
          />
        </label>
      )}
      <label>
        System prompt
        <textarea
          value={s.systemPrompt}
          rows={3}
          onChange={(e) => update({ systemPrompt: e.target.value })}
        />
      </label>
      <label>
        Temperature: {s.temperature.toFixed(2)}
        <input
          type="range"
          min={0}
          max={2}
          step={0.05}
          value={s.temperature}
          onChange={(e) => update({ temperature: Number(e.target.value) })}
        />
      </label>
      <label>
        Max tokens
        <input
          type="number"
          min={16}
          max={8192}
          value={s.maxTokens}
          onChange={(e) => update({ maxTokens: Number(e.target.value) })}
        />
      </label>
    </div>
  );
}
```

- [ ] **Step 3: Create `src/components/ChatView.tsx`**

```tsx
import { useEffect, useRef } from 'react';
import type { Conversation } from '../types';
import { MessageView } from './Message';
import { Composer } from './Composer';
import { useChatStream } from '../hooks/useChatStream';

export function ChatView({ conv }: { conv: Conversation }) {
  const { send, stop, streaming } = useChatStream();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conv.messages]);

  return (
    <main className="chat">
      <div className="messages">
        {conv.messages.length === 0 && (
          <div className="empty">Start the conversation below.</div>
        )}
        {conv.messages.map((m) => (
          <MessageView key={m.id} message={m} />
        ))}
        <div ref={endRef} />
      </div>
      <Composer
        streaming={streaming}
        onSend={(text) => send(conv, text)}
        onStop={stop}
      />
    </main>
  );
}
```

- [ ] **Step 4: Replace `src/App.tsx`**

```tsx
import { useEffect } from 'react';
import { useStore } from './lib/store';
import { newConversation } from './lib/reducer';
import { Sidebar } from './components/Sidebar';
import { ChatView } from './components/ChatView';
import { SettingsPanel } from './components/SettingsPanel';

export default function App() {
  const { state, dispatch } = useStore();

  // Ensure there is always an active conversation.
  useEffect(() => {
    if (!state.activeId) {
      dispatch({ type: 'NEW_CHAT', conversation: newConversation() });
    }
  }, [state.activeId, dispatch]);

  const active = state.conversations.find((c) => c.id === state.activeId) ?? null;

  return (
    <div className="layout">
      <Sidebar />
      {active ? (
        <>
          <ChatView conv={active} />
          <SettingsPanel conv={active} />
        </>
      ) : (
        <main className="chat" />
      )}
    </div>
  );
}
```

- [ ] **Step 5: Wrap the app in `StoreProvider` — replace `src/main.tsx`**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { StoreProvider } from './lib/store';
import './styles/app.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
);
```

- [ ] **Step 6: Replace `src/styles/app.css`**

```css
:root { color-scheme: light dark; --border: #8883; }
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; }

.layout { display: grid; grid-template-columns: 220px 1fr 280px; height: 100vh; }
.sidebar { border-right: 1px solid var(--border); padding: 12px; overflow-y: auto; }
.btn-new { width: 100%; padding: 8px; margin-bottom: 12px; cursor: pointer; }
.conv-list { list-style: none; margin: 0; padding: 0; }
.conv { display: flex; align-items: center; justify-content: space-between;
  padding: 8px; border-radius: 6px; cursor: pointer; gap: 6px; }
.conv.active { background: #8882; }
.conv-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.conv-del { border: none; background: none; cursor: pointer; font-size: 16px; }

.chat { display: flex; flex-direction: column; min-width: 0; height: 100vh; }
.messages { flex: 1; overflow-y: auto; padding: 16px; }
.empty { opacity: 0.5; text-align: center; margin-top: 40px; }
.msg { margin-bottom: 16px; }
.msg-role { font-size: 11px; text-transform: uppercase; opacity: 0.5; margin-bottom: 2px; }
.msg-user .msg-body { background: #8881; border-radius: 8px; padding: 4px 12px; }
.msg-body pre { overflow-x: auto; padding: 12px; border-radius: 8px; }
.msg-error { color: #c33; font-size: 13px; margin-top: 4px; }

.composer { display: flex; gap: 8px; padding: 12px; border-top: 1px solid var(--border); }
.composer textarea { flex: 1; resize: vertical; min-height: 38px; padding: 8px;
  font: inherit; border-radius: 8px; border: 1px solid var(--border); }
.composer button { padding: 0 18px; cursor: pointer; border-radius: 8px; }

.settings { border-left: 1px solid var(--border); padding: 12px; overflow-y: auto;
  display: flex; flex-direction: column; gap: 14px; }
.settings label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
.settings select, .settings input, .settings textarea { font: inherit; padding: 6px; }
```

- [ ] **Step 7: Verify build + tests**

Run: `npm run build && npm test`
Expected: `tsc -b` + `vite build` succeed; all tests pass.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add sidebar, settings, chat view, and app layout"
```

---

## Task 9: Run scripts + README

**Files:**
- Create: `start.sh`, `README.md`

- [ ] **Step 1: Create `start.sh`**

```bash
#!/usr/bin/env bash
# Launch the MLX OpenAI-compatible server in the `mlx` conda env.
set -euo pipefail
exec conda run --no-capture-output -n mlx \
  python -m mlx_lm.server --host 127.0.0.1 --port 8080
```

- [ ] **Step 2: Make it executable**

Run: `chmod +x start.sh`
Expected: no output.

- [ ] **Step 3: Create `README.md`**

````markdown
# MLX Web Chat

A local web chat UI for MLX language models on Apple Silicon. React + Vite
frontend talking directly to `mlx_lm.server`'s OpenAI-compatible streaming API.

## Prerequisites

- Apple Silicon Mac
- Conda env `mlx` with `mlx-lm` installed (Python 3.12)
- Node.js 18+

## Run

Two terminals:

**1. MLX server**

```bash
./start.sh
```

Serves the OpenAI-compatible API on `http://127.0.0.1:8080`. The model named in
the UI is downloaded from Hugging Face on first use (the first request to a new
model can take a while).

**2. Frontend**

```bash
npm install   # first time only
npm run dev
```

Open http://localhost:5173. Vite proxies `/v1/*` to the MLX server.

## Features

- Streaming responses with markdown + code highlighting
- Conversations saved to `localStorage` (sidebar to switch / delete)
- Editable system prompt
- Model selection (curated list + custom HF id), temperature, max tokens

## Tests

```bash
npm test
```

## Default model

`mlx-community/Qwen2.5-7B-Instruct-4bit` (~4 GB download on first use).
````

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "docs: add start script and README"
```

---

## Task 10: Manual smoke test against live server

**Files:** none (verification only)

- [ ] **Step 1: Start the MLX server**

Run: `./start.sh`
Expected: logs "Starting httpd at 127.0.0.1:8080" (or similar). Leave running.

- [ ] **Step 2: Start the frontend in another terminal**

Run: `npm run dev`
Expected: Vite prints the local URL (http://localhost:5173).

- [ ] **Step 3: Send a message**

In the browser: type "Say hi in one short sentence" and Send.
Expected: status shows model loading on first request, then tokens stream into an
assistant bubble; markdown renders. Refresh the page — the conversation persists.

- [ ] **Step 4: Verify error handling**

Stop the MLX server (Ctrl-C), then send another message.
Expected: the assistant bubble shows "Can't reach MLX server on :8080 — is it running?"

- [ ] **Step 5: Note results**

If everything passes, the feature is complete. If anything fails, capture the
error and use the systematic-debugging skill.

---

## Self-Review notes

- **Spec coverage:** streaming+markdown (Tasks 3,6,7), save history/sidebar
  (Tasks 4,5,8), editable system prompt (Task 8 SettingsPanel + Task 6 body build),
  model settings/selection (Task 8), error handling (Task 6), testing (Tasks 3,4,7),
  run ergonomics (Task 9), architecture/proxy (Task 1). All covered.
- **Type consistency:** `uid`, `newConversation`, `initialState`, `reducer`,
  `Action`, `createSSEParser`, `buildRequestBody`, `postChat`, `MessageView`,
  `useChatStream` are defined once and referenced consistently.
- **No placeholders:** every code step contains complete code; placeholder
  `App.tsx`/`app.css` from Task 1 are explicitly replaced in Task 8.
