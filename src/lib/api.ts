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
    model: conv.settings.model.trim(),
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

const MAX_ERROR_CHARS = 300;

// mlx_lm.server wraps any exception raised while loading a model into a 404
// whose body holds the real reason (a malformed repo id, a missing repo, no
// disk space). Recover that text so the UI can show something actionable.
// Returns null when the body says nothing useful.
export async function readErrorMessage(res: Response): Promise<string | null> {
  let raw: string;
  try {
    raw = (await res.text()).trim();
  } catch {
    return null;
  }
  if (!raw) return null;

  let detail = raw;
  try {
    const parsed = JSON.parse(raw);
    const err = parsed?.error ?? parsed?.detail;
    if (typeof err === 'string') detail = err;
    else if (typeof err?.message === 'string') detail = err.message;
  } catch {
    // not JSON; fall back to the raw body
  }

  detail = detail.trim();
  if (!detail) return null;
  return detail.length > MAX_ERROR_CHARS
    ? `${detail.slice(0, MAX_ERROR_CHARS - 1)}…`
    : detail;
}
