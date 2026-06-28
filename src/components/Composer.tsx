import { useRef, useState, type KeyboardEvent } from 'react';

interface Props {
  streaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

const MAX_HEIGHT = 200;

export function Composer({ streaming, onSend, onStop }: Props) {
  const [text, setText] = useState('');
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Grow the textarea with its content, up to MAX_HEIGHT (then scroll).
  function autoGrow() {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, MAX_HEIGHT)}px`;
  }

  function setValue(value: string) {
    setText(value);
    requestAnimationFrame(autoGrow);
  }

  function submit() {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    onSend(trimmed);
    setValue('');
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="composer">
      <textarea
        ref={taRef}
        value={text}
        placeholder="Message… (Enter to send, Shift+Enter for newline)"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
      />
      {streaming ? (
        <button onClick={onStop} className="btn-stop">Stop</button>
      ) : (
        <button onClick={submit} className="btn-send">Send</button>
      )}
    </div>
  );
}
