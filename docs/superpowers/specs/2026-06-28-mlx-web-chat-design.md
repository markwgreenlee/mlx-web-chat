# MLX Web Chat — Design

**Date:** 2026-06-28
**Status:** Approved

A local, single-user web chat interface for running MLX language models on Apple
Silicon. A React + Vite frontend talks directly to `mlx_lm.server`'s
OpenAI-compatible streaming endpoint. No custom backend.

## Goals

- Custom, owned React UI for chatting with local MLX models.
- Streaming responses with markdown + code syntax highlighting.
- Persisted conversation history with a sidebar to switch chats.
- Editable system prompt and adjustable model settings, including model selection.

## Non-Goals (YAGNI)

No auth, no multi-user, no server-side database, no image/file input, no RAG, no
custom backend. Single-machine local developer tool.

## Architecture

Two processes, no custom backend:

```
┌─────────────────┐   POST /v1/chat/completions   ┌──────────────────────┐
│ React + Vite    │  (stream:true, SSE)           │ mlx_lm.server :8080  │
│ browser app     │ ───────────────────────────▶  │ (OpenAI-compatible,  │
│ (localhost:5173)│ ◀───────────────────────────  │  loads MLX models)   │
└─────────────────┘   token deltas (text/event-…) └──────────────────────┘
        │
   localStorage (conversations)
```

- **`mlx_lm.server`** runs in the `mlx` conda env
  (`/opt/anaconda3/envs/mlx`, Python 3.12, mlx-lm 0.31). Exposes the
  OpenAI-compatible API on `127.0.0.1:8080`. Loads the MLX model named in each
  request's `model` field on demand (downloads from Hugging Face on first use).
- **React app** owns all chat logic and state and talks straight to the server.
- **Vite dev proxy** forwards `/v1/*` → `http://127.0.0.1:8080`, avoiding CORS.
- **`start.sh`** activates the conda env and launches the server; `npm run dev`
  runs the frontend. Both documented in the README.

## Components (frontend)

| Component | Responsibility | Depends on |
|-----------|----------------|------------|
| `App` | Layout; holds active-conversation id; wires store + settings | store, all views |
| `Sidebar` | List conversations; new chat; delete chat | store |
| `ChatView` | Scrolling message list + composer for active conversation | store, `useChatStream` |
| `Message` | Render one turn: markdown + code syntax highlighting | markdown lib |
| `Composer` | Auto-growing textarea; Send / Stop buttons | — |
| `SettingsPanel` | System prompt, model dropdown + custom HF id, temperature, max tokens | store |
| `useChatStream` (hook) | POST chat request, parse SSE deltas, Stop via `AbortController` | `sseParser`, api client |
| `store` (context + reducer) | Conversation CRUD + localStorage persistence | `sseParser` n/a |

### Unit boundaries

- **`sseParser`** — pure function: a stream of decoded chunk strings → an
  iterator/array of content deltas (and a done signal). No DOM, no fetch. Easy to
  unit test in isolation.
- **`store` reducer** — pure `(state, action) => state` for: new chat, delete
  chat, select chat, append/replace message, set conversation settings. Persistence
  is a thin `localStorage` load/save layer around it.
- **`api` client** — thin wrapper that builds the request body and returns the
  `fetch` Response; isolates the endpoint shape from the hook.

## Data model

```ts
type Role = 'system' | 'user' | 'assistant';
type Message = {
  id: string;
  role: Role;
  content: string;
  error?: string;        // set if this turn failed; partial content preserved
};
type Settings = {
  model: string;         // HF MLX id, e.g. "mlx-community/Qwen2.5-7B-Instruct-4bit"
  systemPrompt: string;
  temperature: number;   // default 0.7
  maxTokens: number;     // default 1024
};
type Conversation = {
  id: string;
  title: string;         // derived from first user message
  messages: Message[];   // does NOT include the system message
  settings: Settings;
  createdAt: number;
  updatedAt: number;
};
type AppState = {
  conversations: Conversation[];
  activeId: string | null;
};
```

Persisted to `localStorage` under a single versioned key (e.g. `mlx-web-chat:v1`).

## Data flow (send a message)

1. User submits text in `Composer`.
2. Reducer appends a `user` message to the active conversation.
3. `useChatStream` builds the request body:
   `{ model, messages: [{role:'system',content:systemPrompt}, ...history], temperature, max_tokens, stream: true }`
   (system message included only if `systemPrompt` is non-empty).
4. `fetch('/v1/chat/completions', …)` with the body and an `AbortController` signal.
5. A placeholder `assistant` message is appended; SSE deltas from `sseParser`
   are appended to its `content` as they arrive (live re-render).
6. On `[DONE]`, the final state is persisted to localStorage; conversation
   `title` is set from the first user message if still untitled.
7. **Stop** aborts the fetch; partial assistant text is kept.

## Models

Curated dropdown in `SettingsPanel`, plus a free-text field for any HF MLX id:

- `mlx-community/Qwen2.5-7B-Instruct-4bit` — **default**
- `mlx-community/Llama-3.2-3B-Instruct-4bit` — smaller/faster
- `mlx-community/Qwen2.5-1.5B-Instruct-4bit` — tiny/fast

First request to a not-yet-downloaded model shows a "loading model…" state; the
streaming request simply takes longer while the model downloads/loads.

## Error handling

- **Server unreachable** (fetch rejects / connection refused): inline banner
  "Can't reach MLX server on :8080 — is it running?"; the user message is kept and
  a **Retry** action re-sends the last turn.
- **Mid-stream error / HTTP error status**: mark the assistant message
  `error`, keep any partial text already streamed.
- **No artificial request timeout** — model loads can legitimately take minutes.

## Testing

Vitest + React Testing Library, focused on high-value pure units:

- **`sseParser`** — chunk strings (including split-across-chunk SSE events and
  the `[DONE]` sentinel) → expected deltas.
- **store reducer** — new chat, append message, replace streaming message,
  delete, select; plus persist → load round-trip.
- **`Message`** — renders markdown and a highlighted code block.
- Manual smoke test against a live `mlx_lm.server`.

## Run ergonomics

- `start.sh`: `conda run -n mlx python -m mlx_lm.server --host 127.0.0.1 --port 8080`
  (or `conda activate mlx && python -m mlx_lm.server …`).
- `npm run dev`: Vite dev server on 5173 with `/v1` proxied to `:8080`.
- README documents the two-terminal workflow and prerequisites.

## Project layout

```
mlx-web-chat/
  start.sh
  README.md
  index.html
  vite.config.ts          # dev proxy /v1 -> 127.0.0.1:8080
  package.json
  src/
    main.tsx
    App.tsx
    components/  Sidebar, ChatView, Message, Composer, SettingsPanel
    hooks/       useChatStream.ts
    lib/         sseParser.ts, api.ts, store.tsx (context+reducer), storage.ts, models.ts
    styles/
  src/lib/__tests__/  sseParser.test.ts, store.test.ts
  src/components/__tests__/  Message.test.tsx
  docs/superpowers/specs/2026-06-28-mlx-web-chat-design.md
```
