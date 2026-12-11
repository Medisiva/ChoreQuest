// Enhanced Weekly Progress Bar widget with star milestone checkpoints.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors, spacing, radius, typography, animation } from '../../constants/tokens';

interface WeeklyProgressBarProps {
  current: number;
  target: number;
}

const MILESTONES = [0.25, 0.5, 0.75, 1];

export default function WeeklyProgressBar({ current, target }: WeeklyProgressBarProps) {
  const safeTarget = Math.max(target, 1);
  const progress = Math.min(current / safeTarget, 1);
  const pct = Math.round(progress * 100);
  const met = current >= safeTarget;
  const remaining = Math.max(0, safeTarget - current);

  const barColor = met
    ? colors.goldDeep
    : progress < 0.5
      ? colors.orangeFlame
      : colors.royalBlue;

  const animatedWidth = useAnimatedStyle(() => ({
    width: withTiming(`${pct}%`, {
      duration: animation.durationSlow,
      easing: Easing.out(Easing.cubic),
    }),
  }));

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>
          {met ? 'Weekly Goal Smashed! ✨' : `${current} / ${safeTarget} ⭐`}
        </Text>
        <View style={[styles.pctPill, met && styles.pctPillMet]}>
          <Text style={[styles.pctText, met && styles.pctTextMet]}>{pct}%</Text>
        </View>
      </View>

      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: barColor },
            animatedWidth,
          ]}
        />
      </View>

      {/* Star milestone checkpoints */}
      <View style={styles.milestoneRow}>
        {MILESTONES.map((ratio) => {
          const milestoneStars = Math.round(safeTarget * ratio);
          const reached = current >= milestoneStars;
          return (
            <View key={ratio} style={styles.milestoneItem}>
              <Text style={styles.milestoneStar}>{reached ? '⭐' : '☆'}</Text>
              <Text style={[styles.milestoneLabel, reached && styles.milestoneLabelReached]}>
                {milestoneStars}
              </Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.hint}>
        {remaining > 0 ? `Only ${remaining} more stars to reach your weekly goal!` : 'Amazing work this week! 🎉'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  label: {
    ...typography.childHeading2,
    color: colors.ink950,
  },
  pctPill: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.skyLight,
  },
  pctPillMet: {
    backgroundColor: colors.goldLight,
  },
  pctText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    color: colors.royalBlue,
  },
  pctTextMet: {
    color: colors.goldText,
  },
  track: {
    height: 16,
    backgroundColor: colors.skyLight,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.skyBorder,
    padding: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  milestoneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing[2],
    paddingHorizontal: spacing[1],
  },
  milestoneItem: {
    alignItems: 'center',
  },
  milestoneStar: {
    fontSize: 14,
  },
  milestoneLabel: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 11,
    color: colors.ink400,
  },
  milestoneLabelReached: {
    color: colors.goldText,
    fontFamily: 'Nunito_800ExtraBold',
  },
  hint: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
    color: colors.ink600,
    marginTop: spacing[2],
  },
});
