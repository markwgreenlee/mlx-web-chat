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
