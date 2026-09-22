import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useChatStream } from '../useChatStream';
import { StoreProvider, useStore } from '../../lib/store';

const REPO_ID_ERROR = "Repo id must use alphanumeric chars, '-', '_' or '.'.";

function useHarness() {
  return { chat: useChatStream(), store: useStore() };
}

async function sendAgainst(response: Response) {
  vi.stubGlobal('fetch', vi.fn(async () => response));
  const { result } = renderHook(useHarness, { wrapper: StoreProvider });
  const conv = result.current.store.state.conversations[0];
  await act(async () => {
    await result.current.chat.send(conv, 'hi');
  });
  const msgs = result.current.store.state.conversations[0].messages;
  return msgs[msgs.length - 1];
}

describe('useChatStream error reporting', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  // mlx_lm turns every model-load failure into a 404, so the status alone
  // tells the user nothing about what to fix.
  it('reports the server reason alongside a 404', async () => {
    const assistant = await sendAgainst(
      new Response(JSON.stringify({ error: REPO_ID_ERROR }), { status: 404 }),
    );
    expect(assistant.error).toContain('404');
    expect(assistant.error).toContain('Repo id must use alphanumeric');
  });

  // Guard for the branch above it: a 5xx comes from Vite's proxy when the
  // server is down, so its body is noise and must not replace the hint.
  it('keeps the unreachable hint for a 5xx', async () => {
    const assistant = await sendAgainst(
      new Response('<html>502 Bad Gateway</html>', { status: 502 }),
    );
    expect(assistant.error).toContain('./start.sh');
    expect(assistant.error).not.toContain('Bad Gateway');
  });
});
