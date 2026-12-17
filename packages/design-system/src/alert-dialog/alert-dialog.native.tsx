// NATIVE LEAF — React Native primitives, faithful alert dialog. Shares the
// dialog's state machine and ids (via alert-dialog.props); the rendered markup
// deliberately DUPLICATES dialog.native.tsx rather than sharing a helper: the
// leaves differ exactly where the alert contract lives — role="alertdialog"
// and NO tap-outside dismissal (the scrim here has no Pressable).
//
// One documented exception to "no implicit dismissal": Modal.onRequestClose
// still closes, because it is the Android hardware back button (Escape on
// on web via react-native-web) and the platform requires that back never
// trap the user. Treat it as the user declining — a caller needing a
// confirmed choice must handle onOpenChange(false) accordingly.
import * as React from 'react';
import { Modal, Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { spacing } from '@insolvia-ai/tokens';

import { useNativeColors, useNativeDensity, useNativeRadii } from '../lib/native-theme';
import { textScale, useNativeBodyFamily, useNativeHeadingFamily } from '../lib/native-typography';
import {
  AlertDialogRootContext,
  useAlertDialogRootContext,
  useAlertDialogState,
  type AlertDialogRootOwnProps,
} from './alert-dialog.props';

export interface AlertDialogRootProps extends AlertDialogRootOwnProps {
  children?: React.ReactNode;
}

// Renders no element of its own — it is the state owner and context provider.
const AlertDialogRoot = ({ open, defaultOpen, onOpenChange, children }: AlertDialogRootProps) => {
  const ctx = useAlertDialogState(open, defaultOpen, onOpenChange);
  return <AlertDialogRootContext.Provider value={ctx}>{children}</AlertDialogRootContext.Provider>;
};

const AlertDialogTrigger = ({ children }: { children?: React.ReactNode }) => {
  const { open, setOpen } = useAlertDialogRootContext('Trigger');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={() => setOpen(true)}
      style={styles.trigger}
    >
      <Text style={[styles.triggerLabel, { fontFamily: body }, { color: c.ink }]}>{children}</Text>
    </Pressable>
  );
};

// The Modal owns the overlay on native; the popup draws the scrim inside it.
// Kept as a part so the same JSX composes on both leaves (see dialog.native).
const AlertDialogBackdrop = (_props: { children?: React.ReactNode }) => null;

export type AlertDialogPopupProps = ViewProps;

const AlertDialogPopup = ({ children, style, ...props }: AlertDialogPopupProps) => {
  const { open, setOpen, titleId, descriptionId } = useAlertDialogRootContext('Popup');
  const c = useNativeColors();
  const r = useNativeRadii();
  const density = useNativeDensity();

  // Same child-presence scan as Field.Root — point only at rendered parts.
  let hasTitle = false;
  let hasDescription = false;
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === AlertDialogTitle) hasTitle = true;
    if (child.type === AlertDialogDescription) hasDescription = true;
  });

  // `aria-describedby` is web-only (not in RN's types); react-native-web
  // forwards it to the DOM. OMITTED, not undefined, when absent — the same
  // contained, documented cast Field's native leaf uses.
  //
  // Unlike dialog.native, the role and labels sit on the CARD, not the Modal:
  // react-native-web hard-codes role="dialog" on the Modal container and
  // ignores a role passed in, so "alertdialog" can only live on the card.
  const webAria = {
    ...(hasDescription ? { 'aria-describedby': descriptionId } : {}),
  } as ViewProps;

  return (
    // onRequestClose still closes — Android back must not trap the user; see
    // the header comment. There is deliberately NO Pressable on the scrim.
    // `aria-labelledby` goes on the Modal AS WELL AS the card below, and both
    // are load-bearing. react-native-web's ModalContent renders its container
    // as `role={active ? 'dialog' : null}` AFTER spreading the props it was
    // given, so a `role` passed in is discarded (which is why "alertdialog"
    // can only live on the card) but a label passed in still lands. Without
    // this line the browser sees an UNNAMED role="dialog" wrapping the named
    // role="alertdialog" — axe's `aria-dialog-name`, which the a11y gate
    // fails. dialog.native.tsx never had the bug because it labels the Modal
    // and leaves its card roleless. Found by workbench/alert-dialog.stories.tsx's
    // open-native-leaf story — the tests here could always have reached that
    // container (react-native-web's Modal portals into the document) but none
    // of them asserted a name on it, because it is a wrapper this leaf never
    // writes. alert-dialog.native.test.tsx now does. Fixed in 0.8.3.
    <Modal
      transparent
      visible={open}
      onRequestClose={() => setOpen(false)}
      aria-labelledby={hasTitle ? titleId : undefined}
    >
      <View style={styles.overlay}>
        {/* The scrim colour at 40%, painted as its own layer with `opacity` so any
          colour format a theme gives `overlayScrim` works. Appending a hex
          alpha suffix broke for anything but a 6-digit hex. */}
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: c.overlayScrim, opacity: 0.4 }]}
        />
        <View
          role="alertdialog"
          aria-modal
          aria-labelledby={hasTitle ? titleId : undefined}
          {...webAria}
          style={[
            styles.card,
            { borderRadius: r.xl },
            { backgroundColor: c.raised },
            density === 'compact' && { padding: spacing.md },
            style,
          ]}
          {...props}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
};

const AlertDialogTitle = ({ children }: { children?: React.ReactNode }) => {
  const { titleId } = useAlertDialogRootContext('Title');
  const c = useNativeColors();
  const heading = useNativeHeadingFamily();
  return (
    <Text
      nativeID={titleId}
      accessibilityRole="header"
      style={[styles.title, { fontFamily: heading }, { color: c.ink }]}
    >
      {children}
    </Text>
  );
};

const AlertDialogDescription = ({ children }: { children?: React.ReactNode }) => {
  const { descriptionId } = useAlertDialogRootContext('Description');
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

const AlertDialogClose = ({ children }: { children?: React.ReactNode }) => {
  const { setOpen } = useAlertDialogRootContext('Close');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  return (
    <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.close}>
      <Text style={[styles.closeLabel, { fontFamily: body }, { color: c.ink }]}>{children}</Text>
    </Pressable>
  );
};

export const AlertDialog = {
  Root: AlertDialogRoot,
  Trigger: AlertDialogTrigger,
  Backdrop: AlertDialogBackdrop,
  Popup: AlertDialogPopup,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Close: AlertDialogClose,
};

const styles = StyleSheet.create({
  trigger: { alignSelf: 'flex-start' },
  triggerLabel: { ...textScale.base, fontWeight: '500' },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 448, // matches the web leaf's max-w-md (28rem)
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: { ...textScale.lg, fontWeight: '600' },
  description: { ...textScale.ui },
  close: { alignSelf: 'flex-start', paddingVertical: spacing.xs },
  closeLabel: { ...textScale.ui, fontWeight: '500' },
});
