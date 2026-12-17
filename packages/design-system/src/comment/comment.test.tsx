import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Comment } from './comment';

describe('Comment', () => {
  it('names each item as an article and marks edits', () => {
    render(
      <Comment.Thread>
        <Comment.Item author="Avery" time="2h ago" dateTime="2026-01-01T10:00" edited>
          Hello
        </Comment.Item>
        <Comment.Item author="Rowan" time="1h ago">
          Hi
        </Comment.Item>
      </Comment.Thread>,
    );
    expect(screen.getByRole('article', { name: 'Comment by Avery' })).toHaveTextContent('(edited)');
    expect(screen.getByRole('article', { name: 'Comment by Rowan' })).toBeInTheDocument();
  });

  it('disables Send when empty, then submits the text and clears', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<Comment.Composer onSubmit={onSubmit} />);
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Attach' })).toBeNull();
    const field = screen.getByRole('textbox', { name: 'Leave a comment…' });
    await user.type(field, 'Looks good');
    await user.click(send);
    expect(onSubmit).toHaveBeenCalledWith('Looks good');
    expect(field).toHaveValue('');
  });

  it('submits on Ctrl+Enter', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<Comment.Reply onSubmit={onSubmit} />);
    await user.type(
      screen.getByRole('textbox', { name: 'Leave a reply…' }),
      'Yes{Control>}{Enter}',
    );
    expect(onSubmit).toHaveBeenCalledWith('Yes');
  });
});
