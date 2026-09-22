import { useRef, useState } from 'react';
import type { Conversation, Message } from '../types';
import { useStore } from '../lib/store';
import { uid } from '../lib/reducer';
import { buildRequestBody, postChat, readErrorMessage } from '../lib/api';
import { createSSEParser } from '../lib/sseParser';

const UNREACHABLE =
  "Can't reach the MLX server on :8080 — is it running? (start it with ./start.sh)";

export function useChatStream() {
  const { dispatch } = useStore();
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  function stop() {
    abortRef.current?.abort();
  }

  // Stream a completion into an existing (empty) assistant message. Shared by
  // send() and retry(). `history` is the messages to send to the model; the
  // system prompt is added by buildRequestBody.
  async function streamInto(
    conv: Conversation,
    history: Message[],
    assistantId: string,
  ) {
    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    let acc = '';
    try {
      const res = await postChat(buildRequestBody(conv, history), controller.signal);
      if (!res.ok || !res.body) {
        // The frontend talks to mlx_lm.server through Vite's /v1 proxy; when the
        // server is down the proxy answers 5xx (not a fetch TypeError), so treat
        // any 5xx as "server unreachable".
        if (res.status >= 500) throw new Error(UNREACHABLE);
        // Otherwise the body usually explains the status — notably mlx_lm's 404,
        // which is how it reports every model-load failure.
        const detail = await readErrorMessage(res);
        throw new Error(
          detail
            ? `Server responded ${res.status}: ${detail}`
            : `Server responded ${res.status}`,
        );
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
        // A fetch TypeError (e.g. direct, non-proxied use with no server) or the
        // 5xx case above both mean the server is unreachable.
        const msg = err instanceof TypeError ? UNREACHABLE : (err as Error).message;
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

  async function send(conv: Conversation, text: string) {
    const userMsg: Message = { id: uid(), role: 'user', content: text };
    dispatch({ type: 'APPEND_MESSAGE', convId: conv.id, message: userMsg });

    if (conv.messages.length === 0) {
      const title = text.length > 40 ? `${text.slice(0, 40)}…` : text;
      dispatch({ type: 'SET_TITLE', convId: conv.id, title });
    }

    const history = [...conv.messages, userMsg];
    const assistantId = uid();
    dispatch({
      type: 'APPEND_MESSAGE',
      convId: conv.id,
      message: { id: assistantId, role: 'assistant', content: '' },
    });

    await streamInto(conv, history, assistantId);
  }

  // Re-run the errored assistant turn: reset it and stream again using the
  // history up to (but not including) that message — i.e. the prior user turn.
  async function retry(conv: Conversation, assistantId: string) {
    const idx = conv.messages.findIndex((m) => m.id === assistantId);
    if (idx === -1) return;
    const history = conv.messages.slice(0, idx);
    dispatch({
      type: 'UPDATE_MESSAGE',
      convId: conv.id,
      messageId: assistantId,
      patch: { content: '', error: undefined },
    });
    await streamInto(conv, history, assistantId);
  }

  return { send, retry, stop, streaming };
}
