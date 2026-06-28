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
