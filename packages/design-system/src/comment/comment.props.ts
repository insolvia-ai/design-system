// SHARED — `react` only. The composer's state and submit rule live here so
// both leaves agree on when Send is enabled and when the field clears.
import type * as React from 'react';

import { useControllableState } from '../lib/controllable';

export interface CommentItemOwnProps {
  author: string;
  /** Replaces the default initial circle. */
  avatar?: React.ReactNode;
  /** Preformatted, e.g. "2h ago". */
  time: string;
  edited?: boolean | undefined;
}

export interface CommentActivityOwnProps {
  /** Rendered in ink, medium weight, before the children. */
  actor?: string | undefined;
  avatar?: React.ReactNode;
}

export interface CommentComposerOwnProps {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((next: string) => void) | undefined;
  /** Fired by Send and, on web, Cmd/Ctrl+Enter, with the field's text. */
  onSubmit?: ((value: string) => void) | undefined;
  /** The attach button is omitted without a handler. */
  onAttach?: (() => void) | undefined;
  placeholder?: string | undefined;
  avatar?: React.ReactNode;
}

export const COMMENT_AVATAR_PX = 18;
export const COMMENT_ACTIVITY_AVATAR_PX = 14;

export function commentInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}

/** Send is disabled while the field is blank; an uncontrolled field clears after submit. */
export function useCommentComposer({
  value,
  defaultValue,
  onValueChange,
  onSubmit,
}: Pick<CommentComposerOwnProps, 'value' | 'defaultValue' | 'onValueChange' | 'onSubmit'>) {
  const [text, setText] = useControllableState(value, defaultValue ?? '', onValueChange);
  const canSend = text.trim().length > 0;
  const submit = () => {
    if (!canSend) return;
    onSubmit?.(text);
    if (value === undefined) setText('');
  };
  return { text, setText, canSend, submit };
}
