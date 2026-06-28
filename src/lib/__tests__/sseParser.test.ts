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
