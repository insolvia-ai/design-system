// NATIVE-leaf tests — './comment' resolves to comment.native.tsx in the
// `native` vitest project, rendered through react-native-web.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Comment } from './comment';

describe('Comment (native leaf)', () => {
  it('names each item as an article', () => {
    render(
      <Comment.Thread>
        <Comment.Item author="Avery" time="2h ago" edited>
          Hello
        </Comment.Item>
      </Comment.Thread>,
    );
    expect(screen.getByRole('article', { name: 'Comment by Avery' })).toHaveTextContent('(edited)');
  });

  it('disables Send when empty, then submits the text and clears', async () => {
    const onSubmit = vi.fn();
    const onAttach = vi.fn();
    const user = userEvent.setup();
    render(<Comment.Composer onSubmit={onSubmit} onAttach={onAttach} />);
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();
    const field = screen.getByRole('textbox', { name: 'Leave a comment…' });
    await user.type(field, 'Looks good');
    await user.click(send);
    expect(onSubmit).toHaveBeenCalledWith('Looks good');
    expect(field).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Attach' }));
    expect(onAttach).toHaveBeenCalledTimes(1);
  });
});
