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
