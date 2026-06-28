import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import type { Message } from '../types';
import 'highlight.js/styles/github-dark.css';

export function MessageView({
  message,
  onRetry,
}: {
  message: Message;
  onRetry?: () => void;
}) {
  return (
    <div className={`msg msg-${message.role}`}>
      <div className="msg-role">{message.role}</div>
      <div className="msg-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
          {message.content}
        </ReactMarkdown>
        {message.error && (
          <div className="msg-error">
            ⚠ {message.error}
            {onRetry && (
              <button className="btn-retry" onClick={onRetry}>
                Retry
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
