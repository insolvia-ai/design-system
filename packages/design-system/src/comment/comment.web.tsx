// WEB LEAF — plain React DOM + Tailwind. Thread inserts the hairlines between
// its children itself, so an Item never needs to know whether it is last.
import * as React from 'react';

import { cn } from '../lib/cn';
import { focusRing } from '../lib/styles';
import {
  COMMENT_ACTIVITY_AVATAR_PX,
  COMMENT_AVATAR_PX,
  commentInitial,
  useCommentComposer,
  type CommentActivityOwnProps,
  type CommentComposerOwnProps,
  type CommentItemOwnProps,
} from './comment.props';

const card = 'rounded-lg border-hairline border-line bg-raised shadow-button';

function Initial({ name, px }: { name: string; px: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-pill bg-surface-alt font-body font-medium text-muted"
      style={{ width: px, height: px, fontSize: px <= 14 ? 9 : 11 }}
    >
      {commentInitial(name)}
    </span>
  );
}

export type CommentThreadProps = React.ComponentPropsWithoutRef<'div'>;

const Thread = React.forwardRef<HTMLDivElement, CommentThreadProps>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cn('overflow-hidden', card, className)} {...props}>
      {React.Children.toArray(children).map((child, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <div aria-hidden="true" className="border-t-hairline border-line" /> : null}
          {child}
        </React.Fragment>
      ))}
    </div>
  ),
);
Thread.displayName = 'Comment.Thread';

export interface CommentItemProps
  extends Omit<React.ComponentPropsWithoutRef<'article'>, 'children'>, CommentItemOwnProps {
  /** ISO timestamp for the `<time>` element. */
  dateTime?: string | undefined;
  children?: React.ReactNode;
}

const Item = React.forwardRef<HTMLElement, CommentItemProps>(
  ({ author, avatar, time, dateTime, edited, className, children, ...props }, ref) => (
    <article
      ref={ref}
      aria-label={`Comment by ${author}`}
      className={cn('flex flex-col gap-[6px] px-4 py-[14px] font-body', className)}
      {...props}
    >
      <header className="flex items-center gap-[9px] text-[13px]/[18px]">
        {avatar ?? <Initial name={author} px={COMMENT_AVATAR_PX} />}
        <span className="font-medium text-ink">{author}</span>
        <span className="text-muted">
          <time dateTime={dateTime}>{time}</time>
          {edited ? ' (edited)' : null}
        </span>
      </header>
      <div className="pl-[27px] text-[15px]/[24px] text-ink">{children}</div>
    </article>
  ),
);
Item.displayName = 'Comment.Item';

function GlyphPaperclip() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M13 7.5 8.2 12.3a3 3 0 0 1-4.2-4.2L9 3.2a2 2 0 0 1 2.8 2.8L6.9 10.9a1 1 0 0 1-1.4-1.4L10 5" />
    </svg>
  );
}

function GlyphUp() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 11V3M3.5 6.5 7 3l3.5 3.5" />
    </svg>
  );
}

export interface CommentComposerProps
  extends
    Omit<
      React.ComponentPropsWithoutRef<'div'>,
      'defaultValue' | 'onSubmit' | 'children' | 'placeholder'
    >,
    CommentComposerOwnProps {
  /** Names the field; defaults to the placeholder. */
  'aria-label'?: string | undefined;
  /** Who is writing, for the default initial avatar. */
  author?: string | undefined;
}

function useRow(defaultPlaceholder: string) {
  return React.forwardRef<HTMLDivElement, CommentComposerProps>(
    (
      {
        value,
        defaultValue,
        onValueChange,
        onSubmit,
        onAttach,
        placeholder = defaultPlaceholder,
        avatar,
        author = 'You',
        className,
        'aria-label': ariaLabel,
        ...props
      },
      ref,
    ) => {
      const { text, setText, canSend, submit } = useCommentComposer({
        value,
        defaultValue,
        onValueChange,
        onSubmit,
      });
      return (
        <div
          ref={ref}
          className={cn('flex items-start gap-[9px] px-4 py-[14px] font-body', className)}
          {...props}
        >
          {avatar ?? <Initial name={author} px={COMMENT_AVATAR_PX} />}
          <textarea
            rows={1}
            value={text}
            placeholder={placeholder}
            aria-label={ariaLabel ?? placeholder}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                submit();
              }
            }}
            // `field-sizing-content` grows the box with its text, no script.
            className="min-w-0 flex-1 resize-none self-center border-0 bg-transparent p-0 text-[15px]/[24px] text-ink outline-none [field-sizing:content] placeholder:text-muted"
          />
          {onAttach ? (
            <button
              type="button"
              aria-label="Attach"
              onClick={onAttach}
              className={cn(
                'inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted hover:text-ink active:bg-surface-alt',
                focusRing,
              )}
            >
              <GlyphPaperclip />
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Send"
            disabled={!canSend}
            onClick={submit}
            className={cn(
              'inline-flex size-8 shrink-0 items-center justify-center rounded-pill bg-surface-alt text-ink hover:bg-control active:opacity-80 compact:size-6 disabled:cursor-not-allowed disabled:opacity-50',
              focusRing,
            )}
          >
            <GlyphUp />
          </button>
        </div>
      );
    },
  );
}

const Reply = useRow('Leave a reply…');
Reply.displayName = 'Comment.Reply';

const ComposerRow = useRow('Leave a comment…');
const Composer = React.forwardRef<HTMLDivElement, CommentComposerProps>(
  ({ className, ...props }, ref) => (
    <ComposerRow ref={ref} className={cn(card, className)} {...props} />
  ),
);
Composer.displayName = 'Comment.Composer';

export interface CommentActivityProps
  extends React.ComponentPropsWithoutRef<'div'>, CommentActivityOwnProps {}

const Activity = React.forwardRef<HTMLDivElement, CommentActivityProps>(
  ({ actor, avatar, className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'flex items-center gap-[9px] font-body text-[13px]/[18px] text-muted',
        className,
      )}
      {...props}
    >
      {avatar ?? <Initial name={actor ?? ''} px={COMMENT_ACTIVITY_AVATAR_PX} />}
      <span>
        {actor ? <span className="font-medium text-ink">{actor} </span> : null}
        {children}
      </span>
    </div>
  ),
);
Activity.displayName = 'Comment.Activity';

export const Comment = { Thread, Item, Reply, Composer, Activity };

export type CommentReplyProps = CommentComposerProps;
