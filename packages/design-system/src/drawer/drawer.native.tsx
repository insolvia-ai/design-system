// NATIVE LEAF — RN's Modal, exactly as Dialog's native leaf uses it: the Modal
// supplies portal-like hosting, focus containment and hardware dismissal
// (`onRequestClose` — the Android back button, which react-native-web maps to
// Escape). The scrim is rendered BY the panel inside the Modal, so the
// Backdrop part renders nothing and exists only so cross-platform call sites
// compose identically.
//
// What differs from Dialog is the panel's geometry: it fills one edge instead
// of floating in the middle, which is `edgeStyles` below — and so its motion.
// RN's Modal `slide` only ever rises from the bottom, and it carries the scrim
// with the panel, so a right-hand drawer would arrive from the wrong edge.
// The panel slides itself in from its own edge instead (`useSlideIn`), on
// every platform; the scrim fades as Dialog's does (`useModalMotion`).
//
// Every panel carries a × in its top corner (`closeButton`, on by default),
// and a bottom one a handle that drags it away: PanResponder on the handle
// strip only, so a scrolling body inside the panel keeps its own gesture.
import * as React from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ViewProps,
} from 'react-native';

import { shadows, spacing } from '@insolvia-ai/tokens';

import { Icon } from '../lib/icon/icon.native';
import { useEntrance, useModalMotion } from '../lib/native-motion';
import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import { useNativeColors, useNativeDensity, useNativeRadii } from '../lib/native-theme';
import { textScale, useNativeBodyFamily, useNativeHeadingFamily } from '../lib/native-typography';
import {
  canRound,
  DEFAULT_DRAWER_CLOSE_LABEL,
  DRAWER_ROUNDED_RADIUS,
  DrawerPanelContext,
  DrawerRootContext,
  hasDragHandle,
  shouldDismissDrag,
  useDrawerRootContext,
  useDrawerState,
  type DrawerPanelOwnProps,
  type DrawerRootOwnProps,
  type DrawerSide,
} from './drawer.props';

/** How much the scrim dims the page. Matches the web leaf's `/40`. */
const SCRIM_OPACITY = 0.4;

export interface DrawerRootProps extends DrawerRootOwnProps {
  children?: React.ReactNode;
}

const DrawerRoot = ({
  open,
  defaultOpen,
  onOpenChange,
  side = 'right',
  children,
}: DrawerRootProps) => {
  const state = useDrawerState(open, defaultOpen, onOpenChange);
  const ctx = React.useMemo(() => ({ ...state, side }), [state, side]);
  return <DrawerRootContext.Provider value={ctx}>{children}</DrawerRootContext.Provider>;
};

const DrawerTrigger = ({ children }: { children?: React.ReactNode }) => {
  const { open, setOpen } = useDrawerRootContext('Trigger');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const ring = useNativeFocusRing();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={() => setOpen(true)}
      onFocus={ring.focus}
      onBlur={ring.blur}
      style={[styles.trigger, ring.ringStyle ?? suppressPlatformFocusRing]}
    >
      <Text style={[styles.triggerLabel, { fontFamily: body }, { color: c.ink }]}>{children}</Text>
    </Pressable>
  );
};

// The Modal owns the overlay, so a standalone backdrop has nothing to render.
// Kept as a part so the same JSX composes on both leaves.
const DrawerBackdrop = (_props: { children?: React.ReactNode }) => null;

// Which way the panel travels to leave the screen, per side.
const edgeSign: Record<DrawerSide, 1 | -1> = { left: -1, right: 1, top: -1, bottom: 1 };

/**
 * The panel's entrance: a translate from just past its own edge to rest,
 * native-driven, at rest under reduce motion. Exit is the Modal's own close
 * (the OS fade on a device), which takes the panel with it.
 *
 * The distance is the panel's own maximum extent rather than a measurement: a
 * side panel is at most 320 wide and a top/bottom one at most 80% of the
 * window, so starting 320 (capped by the window width) or a full window height
 * away is always off-screen without waiting a frame for `onLayout`.
 */
function useSlideIn(open: boolean, side: DrawerSide) {
  const { width, height } = useWindowDimensions();
  const entrance = useEntrance(open);
  const horizontal = side === 'left' || side === 'right';
  const offset = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [edgeSign[side] * (horizontal ? Math.min(320, width) : height), 0],
  });
  return { transform: [horizontal ? { translateX: offset } : { translateY: offset }] };
}

/**
 * The handle's drag: follows the finger down (never up past rest), and on
 * release either closes the drawer or springs back. Native-driven, like the
 * slide it is added to — one view cannot mix drivers.
 */
function useDragToDismiss(open: boolean, close: () => void) {
  const drag = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (open) drag.setValue(0);
  }, [open, drag]);
  const settle = React.useCallback(
    () => Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(),
    [drag],
  );
  const responder = React.useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_event, g) => Math.abs(g.dy) > 2,
        // Once the handle has the finger it keeps it: a scroll view under the
        // finger would otherwise claim the move and strand the panel mid-drag.
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_event, g) => drag.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_event, g) => {
          if (shouldDismissDrag(g.dy, g.vy)) close();
          else settle();
        },
        onPanResponderTerminate: settle,
      }),
    [drag, close, settle],
  );
  return { drag, handlers: responder.panHandlers };
}

export interface DrawerPanelProps extends ViewProps, DrawerPanelOwnProps {
  children?: React.ReactNode;
}

const DrawerPanel = ({
  side: sideProp,
  closeButton = true,
  closeLabel = DEFAULT_DRAWER_CLOSE_LABEL,
  title,
  rounded = false,
  children,
  style,
  ...props
}: DrawerPanelProps) => {
  const { open, setOpen, titleId, descriptionId, side: rootSide } = useDrawerRootContext('Panel');
  const side = sideProp ?? rootSide;
  const c = useNativeColors();
  const r = useNativeRadii();
  const compact = useNativeDensity() === 'compact';
  const { animationType, entrance } = useModalMotion(open);
  const slide = useSlideIn(open, side);
  const close = React.useCallback(() => setOpen(false), [setOpen]);
  const { drag, handlers } = useDragToDismiss(open, close);
  const handle = hasDragHandle(side);
  const panelCtx = React.useMemo(() => ({ closeButton }), [closeButton]);

  let hasTitle = title != null;
  let hasDescription = false;
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === DrawerTitle) hasTitle = true;
    if (child.type === DrawerDescription) hasDescription = true;
  });

  // The Modal's own container IS the dialog element under react-native-web —
  // it renders with role="dialog" and aria-modal and forwards extra props onto
  // that element — so the labelling belongs on <Modal>, not on the inner
  // panel. `aria-describedby` is web-only and outside RN's types; omitted
  // rather than undefined when absent. Same shape as Dialog's native leaf.
  const modalAria = {
    ...(hasDescription ? { 'aria-describedby': descriptionId } : {}),
  } as Partial<React.ComponentProps<typeof Modal>>;

  return (
    <Modal
      transparent
      visible={open}
      animationType={animationType}
      onRequestClose={() => setOpen(false)}
      aria-labelledby={hasTitle ? titleId : undefined}
      {...modalAria}
    >
      <View style={[styles.overlay, edgeAlignment[side]]}>
        {/* The scrim is `overlayScrim` — near-black in BOTH schemes — at 40%.
            The strength is an opacity rather than an alpha suffix, so a themed
            value in any colour syntax still works. Its own layer, so it fades alone. */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: c.overlayScrim,
              opacity: Animated.multiply(entrance, SCRIM_OPACITY),
            },
          ]}
        />
        {/* A responder View, not a Pressable: react-native-web gives every
            Pressable a tabindex, so the Modal's focus trap landed initial focus
            on this scrim and Chrome ringed the whole screen. Without one, focus
            goes to the card's first control, as on web. */}
        <View
          accessible={false}
          testID="drawer-scrim"
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={() => true}
          onResponderRelease={() => setOpen(false)}
        />
        <Animated.View
          style={[
            styles.panel,
            edgeStyles[side],
            { backgroundColor: c.raised, boxShadow: shadows.dialog },
            edgeRadius(side, r.xl),
            compact && { padding: spacing.md },
            handle ? styles.panelWithHandle : null,
            rounded && canRound(side) ? roundedEdge[side] : null,
            handle ? { transform: [...slide.transform, { translateY: drag }] } : slide,
            style,
          ]}
          {...props}
        >
          {handle ? (
            // The strip is the grip, wider than the bar it draws: a 36×4 line
            // is what the eye finds, the whole top edge is what the thumb hits.
            // Decorative to assistive tech — the × is the accessible way out.
            <View
              {...handlers}
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              testID="drawer-handle"
              style={styles.handleStrip}
            >
              <View style={[styles.handleBar, { backgroundColor: c.line }]} />
            </View>
          ) : null}
          <DrawerPanelContext.Provider value={panelCtx}>
            {title != null ? <DrawerTitle>{title}</DrawerTitle> : null}
            {/* No title to share the top row with: hold the row open anyway,
                so the first content starts below the ×, not under it. */}
            {closeButton && !hasTitle ? <View style={styles.closeRow} /> : null}
            {children}
          </DrawerPanelContext.Provider>
          {closeButton ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={closeLabel}
              onPress={close}
              hitSlop={4}
              style={[
                styles.closeIcon,
                { backgroundColor: c.surfaceAlt, borderColor: c.line },
                handle ? styles.closeIconBelowHandle : null,
              ]}
            >
              <Icon name="close" size={18} color={c.ink} />
            </Pressable>
          ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
};

const DrawerTitle = ({ children }: { children?: React.ReactNode }) => {
  const { titleId } = useDrawerRootContext('Title');
  const { closeButton } = React.useContext(DrawerPanelContext);
  const c = useNativeColors();
  const heading = useNativeHeadingFamily();
  return (
    <Text
      nativeID={titleId}
      accessibilityRole="header"
      style={[
        styles.title,
        { fontFamily: heading },
        { color: c.ink },
        closeButton ? styles.titleBesideClose : null,
      ]}
    >
      {children}
    </Text>
  );
};

const DrawerDescription = ({ children }: { children?: React.ReactNode }) => {
  const { descriptionId } = useDrawerRootContext('Description');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  return (
    <Text
      nativeID={descriptionId}
      style={[styles.description, { fontFamily: body }, { color: c.muted }]}
    >
      {children}
    </Text>
  );
};

const DrawerClose = ({ children }: { children?: React.ReactNode }) => {
  const { setOpen } = useDrawerRootContext('Close');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const ring = useNativeFocusRing();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => setOpen(false)}
      onFocus={ring.focus}
      onBlur={ring.blur}
      style={[styles.close, ring.ringStyle ?? suppressPlatformFocusRing]}
    >
      <Text style={[styles.closeLabel, { fontFamily: body }, { color: c.ink }]}>{children}</Text>
    </Pressable>
  );
};

export const Drawer = {
  Root: DrawerRoot,
  Trigger: DrawerTrigger,
  Backdrop: DrawerBackdrop,
  Panel: DrawerPanel,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Close: DrawerClose,
};

// Which end of the overlay the panel sits at.
const edgeAlignment: Record<
  DrawerSide,
  { justifyContent: 'flex-start' | 'flex-end'; alignItems: 'flex-start' | 'flex-end' | 'stretch' }
> = {
  left: { justifyContent: 'flex-start', alignItems: 'flex-start' },
  right: { justifyContent: 'flex-start', alignItems: 'flex-end' },
  top: { justifyContent: 'flex-start', alignItems: 'stretch' },
  bottom: { justifyContent: 'flex-end', alignItems: 'stretch' },
};

// The corners facing the page, for `rounded`. Matches the web leaf's.
const roundedEdge: Partial<Record<DrawerSide, object>> = {
  bottom: {
    borderTopLeftRadius: DRAWER_ROUNDED_RADIUS,
    borderTopRightRadius: DRAWER_ROUNDED_RADIUS,
  },
  top: {
    borderBottomLeftRadius: DRAWER_ROUNDED_RADIUS,
    borderBottomRightRadius: DRAWER_ROUNDED_RADIUS,
  },
};

// Matches the web leaf's `sideStyles`: 20rem = 320 for the side panels, 80% of
// the screen for the horizontal ones.
const edgeStyles: Record<DrawerSide, object> = {
  left: { height: '100%', width: '100%', maxWidth: 320 },
  right: { height: '100%', width: '100%', maxWidth: 320 },
  top: { width: '100%', maxHeight: '80%' },
  bottom: { width: '100%', maxHeight: '80%' },
};

// Rounds only the inner edge, like the web leaf's `rounded-r-xl` and kin.
const edgeRadius = (side: DrawerSide, radius: number) =>
  ({
    left: { borderTopRightRadius: radius, borderBottomRightRadius: radius },
    right: { borderTopLeftRadius: radius, borderBottomLeftRadius: radius },
    top: { borderBottomLeftRadius: radius, borderBottomRightRadius: radius },
    bottom: { borderTopLeftRadius: radius, borderTopRightRadius: radius },
  })[side];

const styles = StyleSheet.create({
  trigger: { alignSelf: 'flex-start' },
  // Regular weight: the web trigger is a bare button and sets none.
  triggerLabel: { ...textScale.base },
  overlay: { flex: 1 },
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    // No radius on the edges that meet the screen — a drawer is flush with the
    // side it enters from, which is what distinguishes it from a Dialog card.
    borderRadius: 0,
  },
  // Room for the handle above the content.
  panelWithHandle: { paddingTop: spacing.lg + spacing.md },
  handleStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: spacing.lg + spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleBar: { width: 36, height: 4, borderRadius: 2 },
  // A 36 circle, plus 4 of hitSlop each way: 44. Centred on the title's first
  // line: the panel's padding plus half the 28 line, less half the circle.
  closeIcon: {
    position: 'absolute',
    top: spacing.lg - 4,
    right: spacing.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIconBelowHandle: { top: spacing.lg + spacing.md - 4 },
  // The row the × sits in when there is no title to share it: one title line.
  closeRow: { height: 28 },
  // Centred, always — the top of a sheet is its own header row.
  title: { ...textScale.lg, fontWeight: '600', textAlign: 'center' },
  // The same room on both sides as the × takes on one, so centred means centred.
  titleBesideClose: { marginHorizontal: 36 },
  description: { ...textScale.ui },
  close: { alignSelf: 'flex-start', paddingVertical: spacing.xs },
  closeLabel: { ...textScale.ui, fontWeight: '500' },
});
