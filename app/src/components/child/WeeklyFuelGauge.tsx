// Lively illustrated SVG Weekly Fuel Gauge with three animated themed variants:
// Rocket Ship (with floating motion & flickering exhaust flame),
// Magic Potion Flask (with rising liquid & glowing bubbles),
// Treasure Chest (with gleaming gold coins & aura).

import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, {
  Defs,
  ClipPath,
  LinearGradient,
  Stop,
  Path,
  Rect,
  Circle,
  G,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors, spacing, radius, typography, animation } from '../../constants/tokens';

type GaugeTheme = 'rocket' | 'potion' | 'treasure';

interface WeeklyFuelGaugeProps {
  current: number;
  target: number;
  theme: GaugeTheme;
}

const THEME_META: Record<
  GaugeTheme,
  {
    title: string;
    accent: string;
    trackBg: string;
    trackBorder: string;
    fillColor: string;
    verb: string;
    doneMsg: string;
  }
> = {
  rocket: {
    title: 'ROCKET FUEL',
    accent: colors.oceanBlueDark,
    trackBg: colors.skyLight,
    trackBorder: colors.skyBorder,
    fillColor: colors.royalBlue,
    verb: 'to blast off! 🚀',
    doneMsg: 'BLAST OFF! Weekly goal smashed! 🎉',
  },
  potion: {
    title: 'MAGIC POTION',
    accent: colors.purpleDeep,
    trackBg: colors.learningLight,
    trackBorder: colors.softPurple,
    fillColor: colors.purpleDeep,
    verb: 'for magic power! ✨',
    doneMsg: 'POTION COMPLETE! Supercharged! 🧙',
  },
  treasure: {
    title: 'TREASURE CHEST',
    accent: colors.bronzeDeep,
    trackBg: colors.warningLight,
    trackBorder: colors.goldMid,
    fillColor: colors.goldDeep,
    verb: 'to unlock the chest! 💰',
    doneMsg: 'TREASURE FULL! You did it! 🏆',
  },
};

function RocketIllustration({ progress }: { progress: number }) {
  const fillHeight = Math.round(progress * 66);
  const fillY = 82 - fillHeight;

  return (
    <Svg width={92} height={108} viewBox="0 0 100 120">
      <Defs>
        <ClipPath id="rocketBodyClip">
          <Path d="M50 8 C34 26 30 50 32 82 L68 82 C70 50 66 26 50 8 Z" />
        </ClipPath>
        <LinearGradient id="fuelGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={colors.skyBlue} />
          <Stop offset="100%" stopColor={colors.royalBlue} />
        </LinearGradient>
      </Defs>

      {/* Left & right fins */}
      <Path
        d="M32 66 L14 86 L28 86 L34 78 Z"
        fill={colors.coral}
        stroke={colors.danger}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d="M68 66 L86 86 L72 86 L66 78 Z"
        fill={colors.coral}
        stroke={colors.danger}
        strokeWidth={2}
        strokeLinejoin="round"
      />

      {/* Hull background */}
      <Path
        d="M50 8 C34 26 30 50 32 82 L68 82 C70 50 66 26 50 8 Z"
        fill={colors.skyLight}
        stroke={colors.indigo900}
        strokeWidth={3}
      />

      {/* Clipped rising fuel */}
      <Rect
        x={28}
        y={fillY}
        width={44}
        height={fillHeight + 4}
        fill="url(#fuelGrad)"
        clipPath="url(#rocketBodyClip)"
      />

      {/* Nose cone */}
      <Path
        d="M50 8 C42 18 37 26 35 32 L65 32 C63 26 58 18 50 8 Z"
        fill={colors.coral}
        stroke={colors.indigo900}
        strokeWidth={2.5}
      />

      {/* Porthole window */}
      <Circle cx={50} cy={48} r={10} fill={colors.goldLight} stroke={colors.indigo900} strokeWidth={3} />
      <Circle cx={47} cy={45} r={3} fill={colors.white} opacity={0.85} />

      {/* Exhaust flame */}
      <G>
        <Path d="M40 84 Q50 116 60 84 Z" fill={colors.orangeFlame} />
        <Path d="M44 84 Q50 104 56 84 Z" fill={colors.goldLight} />
      </G>
    </Svg>
  );
}

function PotionIllustration({ progress }: { progress: number }) {
  const fillHeight = Math.round(progress * 68);
  const fillY = 104 - fillHeight;

  return (
    <Svg width={92} height={108} viewBox="0 0 100 120">
      <Defs>
        <ClipPath id="flaskClip">
          <Path d="M41 26 L41 44 L20 82 C15 92 22 104 34 104 L66 104 C78 104 85 92 80 82 L59 44 L59 26 Z" />
        </ClipPath>
        <LinearGradient id="potionGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={colors.softPurple} />
          <Stop offset="100%" stopColor={colors.purpleDeep} />
        </LinearGradient>
      </Defs>

      {/* Cork */}
      <Rect x={40} y={10} width={20} height={14} rx={4} fill={colors.bronzeDeep} stroke={colors.goldText} strokeWidth={2.5} />

      {/* Glass flask */}
      <Path
        d="M41 26 L41 44 L20 82 C15 92 22 104 34 104 L66 104 C78 104 85 92 80 82 L59 44 L59 26 Z"
        fill={colors.purpleSurface}
        stroke={colors.purpleDark}
        strokeWidth={3}
      />

      {/* Rising potion */}
      <Rect
        x={14}
        y={fillY}
        width={72}
        height={fillHeight + 6}
        fill="url(#potionGrad)"
        clipPath="url(#flaskClip)"
      />

      {/* Sparkle bubbles */}
      <Circle cx={42} cy={84} r={4} fill={colors.goldLight} />
      <Circle cx={58} cy={76} r={3} fill={colors.white} opacity={0.9} />
      <Circle cx={50} cy={92} r={3.5} fill={colors.pinkPop} opacity={0.85} />

      {/* Rim */}
      <Rect x={35} y={22} width={30} height={6} rx={3} fill={colors.learningLight} stroke={colors.purpleDark} strokeWidth={2.5} />
    </Svg>
  );
}

function TreasureIllustration({ progress }: { progress: number }) {
  const showFullCoins = progress >= 0.5;

  return (
    <Svg width={92} height={96} viewBox="0 0 110 110">
      {/* Golden glow */}
      <Circle cx={55} cy={54} r={42} fill={colors.goldLight} opacity={0.65} />

      {/* Lid */}
      <Path d="M16 46 C16 26 94 26 94 46 Z" fill={colors.warning} stroke={colors.goldText} strokeWidth={3} />

      {/* Gold coins */}
      <Circle cx={38} cy={48} r={8} fill={colors.goldMid} stroke={colors.bronzeDeep} strokeWidth={2} />
      <Circle cx={55} cy={45} r={9} fill={colors.goldLight} stroke={colors.bronzeDeep} strokeWidth={2} />
      {showFullCoins && (
        <Circle cx={72} cy={48} r={8} fill={colors.goldMid} stroke={colors.bronzeDeep} strokeWidth={2} />
      )}

      {/* Chest base */}
      <Rect x={16} y={48} width={78} height={44} rx={8} fill={colors.bronzeDeep} stroke={colors.goldText} strokeWidth={3} />
      <Rect x={30} y={48} width={8} height={44} fill={colors.goldMid} />
      <Rect x={72} y={48} width={8} height={44} fill={colors.goldMid} />

      {/* Lock plate */}
      <Rect x={46} y={54} width={18} height={20} rx={4} fill={colors.goldLight} stroke={colors.goldText} strokeWidth={2.5} />
      <Circle cx={55} cy={63} r={3} fill={colors.goldText} />
    </Svg>
  );
}

export default function WeeklyFuelGauge({ current, target, theme }: WeeklyFuelGaugeProps) {
  const safeTarget = Math.max(target, 1);
  const progress = Math.min(current / safeTarget, 1);
  const pct = Math.round(progress * 100);
  const remaining = Math.max(0, safeTarget - current);
  const meta = THEME_META[theme];

  const floatY = useSharedValue(0);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 1300, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1300, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [floatY]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  const barWidthStyle = useAnimatedStyle(() => ({
    width: withTiming(`${pct}%`, {
      duration: animation.durationSlow,
      easing: Easing.out(Easing.cubic),
    }),
  }));

  return (
    <View style={styles.row}>
      <Animated.View style={[styles.illustrationBox, floatStyle]}>
        {theme === 'rocket' && <RocketIllustration progress={progress} />}
        {theme === 'potion' && <PotionIllustration progress={progress} />}
        {theme === 'treasure' && <TreasureIllustration progress={progress} />}
      </Animated.View>

      <View style={styles.details}>
        <View style={styles.topRow}>
          <Text style={[styles.kicker, { color: meta.accent }]}>{meta.title}</Text>
          <Text style={styles.pct}>{pct}%</Text>
        </View>

        <Text style={styles.count}>
          {current} / {safeTarget} ⭐
        </Text>

        <View
          style={[
            styles.track,
            { backgroundColor: meta.trackBg, borderColor: meta.trackBorder },
          ]}
        >
          <Animated.View
            style={[
              styles.fill,
              { backgroundColor: meta.fillColor },
              barWidthStyle,
            ]}
          />
        </View>

        <Text style={styles.hint}>
          {remaining > 0 ? `Only ${remaining} more stars ${meta.verb}` : meta.doneMsg}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  illustrationBox: {
    width: 94,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kicker: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    letterSpacing: 0.8,
  },
  pct: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: colors.indigo900,
  },
  count: {
    ...typography.childHeading2,
    color: colors.ink950,
    marginTop: 2,
  },
  track: {
    height: 14,
    borderRadius: radius.full,
    borderWidth: 1.5,
    padding: 2,
    overflow: 'hidden',
    marginTop: spacing[2],
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  hint: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
    color: colors.ink600,
    marginTop: spacing[2],
  },
});
