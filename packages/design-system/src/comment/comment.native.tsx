// NATIVE LEAF — React Native primitives over @insolvia-ai/tokens. The web
// leaf's `shadow-button` has no native counterpart, so the card is the fill,
// radius and hairline alone. Glyphs are drawn from Views and a text arrow so
// no icon dependency is needed; they are decorative.
import * as React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useNativeFocusRing } from '../lib/native-focus';
import { useNativeHover } from '../lib/native-hover';
import {
  useNativeBorderWidths,
  useNativeColors,
  useNativeDensity,
  useNativeRadii,
} from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
import {
  COMMENT_ACTIVITY_AVATAR_PX,
  COMMENT_AVATAR_PX,
  commentInitial,
  useCommentComposer,
  type CommentActivityOwnProps,
  type CommentComposerOwnProps,
  type CommentItemOwnProps,
} from './comment.props';

/** Applies a role react-native-web forwards but RN's own types do not admit. */
function webRole(role: string): Partial<ViewProps> {
  return { role } as unknown as Partial<ViewProps>;
}

const hidden = {
  accessible: false,
  importantForAccessibility: 'no-hide-descendants',
  'aria-hidden': true,
} as const;

function useCard(): ViewStyle {
  const c = useNativeColors();
  const r = useNativeRadii();
  const bw = useNativeBorderWidths();
  return {
    backgroundColor: c.raised,
    borderRadius: r.lg,
    borderWidth: bw.hairline,
    borderColor: c.line,
  };
}

function Initial({ name, px }: { name: string; px: number }) {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  return (
    <View
      {...hidden}
      style={{
        width: px,
        height: px,
        borderRadius: px / 2,
        backgroundColor: c.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Glyph in a fixed box: no line height. */}
      <Text style={{ color: c.muted, fontFamily: body, fontSize: px <= 14 ? 9 : 11 }}>
        {commentInitial(name)}
      </Text>
    </View>
  );
}

export interface CommentThreadProps extends ViewProps {
  children?: React.ReactNode;
}

const Thread = ({ style, children, ...props }: CommentThreadProps) => {
  const card = useCard();
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  return (
    <View style={[card, styles.clip, style]} {...props}>
      {React.Children.toArray(children).map((child, i) => (
        <React.Fragment key={i}>
          {i > 0 ? (
            <View {...hidden} style={{ borderTopWidth: bw.hairline, borderColor: c.line }} />
          ) : null}
          {child}
        </React.Fragment>
      ))}
    </View>
  );
};

export interface CommentItemProps extends Omit<ViewProps, 'children'>, CommentItemOwnProps {
  /** Accepted for parity with the web leaf's `<time dateTime>`; native has no such element. */
  dateTime?: string | undefined;
  children?: React.ReactNode;
}

const Item = ({
  author,
  avatar,
  time,
  dateTime: _dateTime,
  edited,
  style,
  children,
  ...props
}: CommentItemProps) => {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  return (
    <View
      {...webRole('article')}
      accessibilityLabel={`Comment by ${author}`}
      style={[styles.item, style]}
      {...props}
    >
      <View style={styles.header}>
        {avatar ?? <Initial name={author} px={COMMENT_AVATAR_PX} />}
        <Text style={[textScale.ui, { fontFamily: body, color: c.ink, fontWeight: '500' }]}>
          {author}
        </Text>
        <Text style={[textScale.ui, { fontFamily: body, color: c.muted }]}>
          {`${time}${edited ? ' (edited)' : ''}`}
        </Text>
      </View>
      <View style={styles.body}>
        {typeof children === 'string' ? (
          <Text style={[styles.bodyText, { fontFamily: body, color: c.ink }]}>{children}</Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
};

function Paperclip({ color }: { color: string }) {
  return (
    <View
      {...hidden}
      style={{
        width: 7,
        height: 14,
        borderRadius: 4,
        borderWidth: 1.3,
        borderColor: color,
        transform: [{ rotate: '40deg' }],
      }}
    />
  );
}

export interface CommentComposerProps extends Omit<ViewProps, 'children'>, CommentComposerOwnProps {
  /** Names the field; defaults to the placeholder. */
  'aria-label'?: string | undefined;
  /** Who is writing, for the default initial avatar. */
  author?: string | undefined;
}

function makeRow(defaultPlaceholder: string, withCard: boolean) {
  return ({
    value,
    defaultValue,
    onValueChange,
    onSubmit,
    onAttach,
    placeholder = defaultPlaceholder,
    avatar,
    author = 'You',
    style,
    'aria-label': ariaLabel,
    ...props
  }: CommentComposerProps) => {
    const { text, setText, canSend, submit } = useCommentComposer({
      value,
      defaultValue,
      onValueChange,
      onSubmit,
    });
    const card = useCard();
    const c = useNativeColors();
    const body = useNativeBodyFamily();
    const focus = useNativeFocusRing();
    const compact = useNativeDensity() === 'compact';
    const attachHover = useNativeHover();
    const sendHover = useNativeHover();
    const send = compact ? 24 : 32;
    const [inputHeight, setInputHeight] = React.useState(LINE);
    return (
      <View style={[styles.row, withCard && card, style]} {...props}>
        {avatar ?? <Initial name={author} px={COMMENT_AVATAR_PX} />}
        <TextInput
          multiline
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          aria-label={ariaLabel ?? placeholder}
          // Starts at one line and grows with its text, as the web leaf's
          // field-sizing does; a bare multiline input opens two rows tall.
          onContentSizeChange={(e) =>
            setInputHeight(Math.max(LINE, e.nativeEvent.contentSize.height))
          }
          style={[styles.input, { height: inputHeight, color: c.ink, fontFamily: body }]}
        />
        {onAttach ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Attach"
            onPress={onAttach}
            {...attachHover.hoverProps}
            onFocus={focus.focus}
            onBlur={focus.blur}
            style={({ pressed }) => [
              styles.attach,
              { backgroundColor: pressed ? c.surfaceAlt : 'transparent' },
              focus.ringStyle,
            ]}
          >
            <Paperclip color={attachHover.hovered ? c.ink : c.muted} />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send"
          accessibilityState={{ disabled: !canSend }}
          disabled={!canSend}
          onPress={submit}
          {...sendHover.hoverProps}
          style={({ pressed }) => [
            {
              width: send,
              height: send,
              borderRadius: send / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: sendHover.hovered ? c.control : c.surfaceAlt,
              opacity: !canSend ? 0.5 : pressed ? 0.8 : 1,
            },
          ]}
        >
          {/* Glyph in a fixed box: no line height. */}
          <Text {...hidden} style={{ color: c.ink, fontSize: 14, fontWeight: '600' }}>
            ↑
          </Text>
        </Pressable>
      </View>
    );
  };
}

const Reply = makeRow('Leave a reply…', false);
const Composer = makeRow('Leave a comment…', true);

export interface CommentActivityProps extends Omit<ViewProps, 'children'>, CommentActivityOwnProps {
  children?: React.ReactNode;
}

const Activity = ({ actor, avatar, style, children, ...props }: CommentActivityProps) => {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  return (
    <View style={[styles.activity, style]} {...props}>
      {avatar ?? <Initial name={actor ?? ''} px={COMMENT_ACTIVITY_AVATAR_PX} />}
      <Text style={[textScale.ui, { fontFamily: body, color: c.muted, flexShrink: 1 }]}>
        {actor ? <Text style={{ color: c.ink, fontWeight: '500' }}>{`${actor} `}</Text> : null}
        {children}
      </Text>
    </View>
  );
};

export const Comment = { Thread, Item, Reply, Composer, Activity };

const LINE = 24;

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  item: { paddingVertical: 14, paddingHorizontal: 16, gap: 6 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  body: { paddingLeft: 27 },
  bodyText: { fontSize: 15, lineHeight: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    fontSize: 15,
    lineHeight: 24,
    alignSelf: 'center',
    textAlignVertical: 'center',
  },
  attach: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activity: { flexDirection: 'row', alignItems: 'center', gap: 9 },
});

export type CommentReplyProps = CommentComposerProps;
