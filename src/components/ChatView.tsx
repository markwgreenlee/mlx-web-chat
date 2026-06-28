import { useEffect, useRef } from 'react';
import type { Conversation } from '../types';
import { MessageView } from './Message';
import { Composer } from './Composer';
import { useChatStream } from '../hooks/useChatStream';

export function ChatView({ conv }: { conv: Conversation }) {
  const { send, retry, stop, streaming } = useChatStream();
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
          <MessageView
            key={m.id}
            message={m}
            onRetry={
              m.error && !streaming ? () => retry(conv, m.id) : undefined
            }
          />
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
