import { describe, it, expect } from 'vitest';
import { buildRequestBody, readErrorMessage } from '../api';
import { newConversation } from '../reducer';
import type { Conversation } from '../../types';

function convWithModel(model: string): Conversation {
  const conv = newConversation();
  return { ...conv, settings: { ...conv.settings, model } };
}

describe('buildRequestBody', () => {
  // mlx_lm rejects a repo id with stray whitespace, and the id reaches the
  // store by paste, so an id persisted before the panel trimmed must still
  // go out clean.
  it('trims whitespace from the model id', () => {
    const body = buildRequestBody(
      convWithModel(' mlx-community/Llama-3.1-8B-Instruct-4bit \n'),
      [],
    );
    expect(body.model).toBe('mlx-community/Llama-3.1-8B-Instruct-4bit');
  });
});

describe('readErrorMessage', () => {
  // mlx_lm wraps any model-load failure into a 404 whose body carries the real
  // reason; without this the UI can only say "Server responded 404".
  it('pulls the reason out of an mlx_lm error body', async () => {
    const res = new Response(
      JSON.stringify({ error: "Repo id must use alphanumeric chars, '-', '_' or '.'." }),
      { status: 404 },
    );
    expect(await readErrorMessage(res)).toBe(
      "Repo id must use alphanumeric chars, '-', '_' or '.'.",
    );
  });

  it('pulls the reason out of an OpenAI-shaped error body', async () => {
    const res = new Response(JSON.stringify({ error: { message: 'model not found' } }), {
      status: 404,
    });
    expect(await readErrorMessage(res)).toBe('model not found');
  });

  it('falls back to the raw body when it is not JSON', async () => {
    const res = new Response('  Not Found\n', { status: 404 });
    expect(await readErrorMessage(res)).toBe('Not Found');
  });

  it('returns null for an empty body', async () => {
    const res = new Response('', { status: 404 });
    expect(await readErrorMessage(res)).toBeNull();
  });

  it('caps a long body so it stays readable in a chat bubble', async () => {
    const res = new Response('x'.repeat(500), { status: 404 });
    const msg = (await readErrorMessage(res))!;
    expect(msg.length).toBeLessThanOrEqual(300);
    expect(msg.endsWith('…')).toBe(true);
  });
});
