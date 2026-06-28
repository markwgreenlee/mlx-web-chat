import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MessageView } from '../Message';

describe('MessageView', () => {
  it('renders markdown bold text', () => {
    render(
      <MessageView message={{ id: '1', role: 'assistant', content: 'hello **world**' }} />,
    );
    const strong = screen.getByText('world');
    expect(strong.tagName).toBe('STRONG');
  });

  it('renders a fenced code block', () => {
    render(
      <MessageView
        message={{ id: '2', role: 'assistant', content: '```\nconst x = 1\n```' }}
      />,
    );
    expect(screen.getByText(/const x = 1/)).toBeInTheDocument();
  });

  it('shows an error note when the message errored', () => {
    render(
      <MessageView
        message={{ id: '3', role: 'assistant', content: '', error: 'boom' }}
      />,
    );
    expect(screen.getByText(/boom/)).toBeInTheDocument();
  });
});
