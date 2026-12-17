// NATIVE LEAF — React Native primitives, faithful switch. Shares the exact
// on/off state with the web leaf (switch.props); what is reimplemented here
// is the a11y surface and the visual: RN has no <button role="switch">, so
// Root is a Pressable with accessibilityRole="switch", and Thumb is an
// Animated.View whose translateX follows `checked` — the RN equivalent of the
// web leaf's data-state variant plus its `transition-transform`, over
// `motion.durationFast` on the standard curve and instant under reduce motion,
// which the web leaf's `motion-reduce:transition-none` matches.
// Checked/disabled are reported BOTH ways — see radio-group.native.tsx's
// header comment for why `aria-checked`/`aria-disabled` (not
// `accessibilityState` alone) are what the web build actually renders
// through react-native-web, which is the only target that ships today.
import * as React from 'react';
import { Animated, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { motion, radii } from '@insolvia-ai/tokens';

import { easingStandard, useReduceMotion } from '../lib/native-motion';
import { useNativeColors } from '../lib/native-theme';
import {
  SwitchContext,
  useSwitchContext,
  useSwitchState,
  type SwitchRootOwnProps,
} from './switch.props';

export interface SwitchRootProps
  extends Omit<PressableProps, 'onPress' | 'style' | 'disabled'>, SwitchRootOwnProps {
  style?: PressableProps['style'];
}

const SwitchRoot = ({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  style,
  children,
  ...props
}: SwitchRootProps) => {
  const state = useSwitchState(checked, defaultChecked, onCheckedChange, disabled);
  const c = useNativeColors();

  return (
    <SwitchContext.Provider value={{ checked: state.checked, disabled: state.disabled }}>
      <Pressable
        accessibilityRole="switch"
        // The track is 44 wide and 24 tall: only its height needs growing.
        hitSlop={{ top: 10, bottom: 10 }}
        accessibilityState={{ checked: state.checked, disabled: state.disabled }}
        aria-checked={state.checked}
        disabled={state.disabled}
        onPress={state.toggle}
        style={(pressState) => [
          styles.track,
          {
            // fieldLine, not line: the off track must meet 3:1 against its surface.
            backgroundColor: state.checked ? c.primary : c.fieldLine,
            opacity: state.disabled ? 0.5 : pressState.pressed ? 0.9 : 1,
          },
          typeof style === 'function' ? style(pressState) : style,
        ]}
        {...props}
      >
        {children}
      </Pressable>
    </SwitchContext.Provider>
  );
};

// The thumb's resting offsets inside the 44-wide track.
const THUMB_OFF = 2;
const THUMB_ON = 22;

const SwitchThumb = () => {
  const { checked } = useSwitchContext('Thumb');
  const c = useNativeColors();
  const reduceMotion = useReduceMotion();
  // Starts where `checked` says, so a switch mounting ON does not slide there.
  const offset = React.useRef(new Animated.Value(checked ? THUMB_ON : THUMB_OFF)).current;

  React.useEffect(() => {
    const toValue = checked ? THUMB_ON : THUMB_OFF;
    if (reduceMotion) {
      offset.setValue(toValue);
      return;
    }
    const slide = Animated.timing(offset, {
      toValue,
      duration: motion.durationFast,
      easing: easingStandard,
      useNativeDriver: true,
    });
    slide.start();
    // Stopping leaves the thumb wherever it got to, so a second press
    // mid-slide turns it around from there rather than jumping.
    return () => slide.stop();
  }, [checked, reduceMotion, offset]);

  return (
    <Animated.View
      style={[styles.thumb, { backgroundColor: c.card, transform: [{ translateX: offset }] }]}
    />
  );
};

export const Switch = {
  Root: SwitchRoot,
  Thumb: SwitchThumb,
};

const styles = StyleSheet.create({
  track: { width: 44, height: 24, borderRadius: radii.pill, justifyContent: 'center' },
  thumb: { width: 20, height: 20, borderRadius: radii.pill },
});
