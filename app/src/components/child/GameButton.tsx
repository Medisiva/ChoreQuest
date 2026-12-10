// Reusable Duolingo-style 3D tactile game button for Child Mode.
// Uses Reanimated spring press-down + chunky bottom bevel border.

import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { colors, radius, spacing, typography, animation } from '../../constants/tokens';

interface GameButtonProps {
  label: string;
  emoji?: string;
  onPress: () => void;
  backgroundColor?: string;
  shadowColor?: string;
  textColor?: string;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  compact?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function GameButton({
  label,
  emoji,
  onPress,
  backgroundColor = colors.emerald,
  shadowColor = colors.emeraldShadow,
  textColor = colors.white,
  disabled = false,
  style,
  textStyle,
  compact = false,
}: GameButtonProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressed.value * 3 }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => {
        pressed.value = withSpring(1, animation.springSnappy);
      }}
      onPressOut={() => {
        pressed.value = withSpring(0, animation.springBouncy);
      }}
      style={[
        styles.button,
        compact && styles.compact,
        {
          backgroundColor,
          borderBottomColor: shadowColor,
          opacity: disabled ? 0.55 : 1,
        },
        animatedStyle,
        style,
      ]}
    >
      {emoji ? <Text style={[styles.emoji, compact && styles.compactEmoji]}>{emoji}</Text> : null}
      <Text style={[styles.label, compact && styles.compactLabel, { color: textColor }, textStyle]}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: radius.lg,
    borderBottomWidth: 4,
    minHeight: 48,
  },
  compact: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: radius.md,
    borderBottomWidth: 3,
    minHeight: 36,
  },
  emoji: {
    fontSize: 18,
  },
  compactEmoji: {
    fontSize: 14,
  },
  label: {
    ...typography.childButton,
    textAlign: 'center',
  },
  compactLabel: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    lineHeight: 16,
  },
});
