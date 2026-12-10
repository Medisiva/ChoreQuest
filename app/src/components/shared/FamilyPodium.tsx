// Reusable Top-3 Family Podium component (kids + parents compete on the same podium).
// Features animated bouncing crown on 1st place and Gold / Silver / Bronze pedestals.

import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors, radius, spacing, shadows } from '../../constants/tokens';

export interface PodiumEntry {
  id: string;
  name: string;
  avatarEmoji: string;
  stars: number;
  role: 'parent' | 'child';
}

interface FamilyPodiumProps {
  entries: PodiumEntry[];
  currentUserId: string | null;
}

export default function FamilyPodium({ entries, currentUserId }: FamilyPodiumProps) {
  const crownY = useSharedValue(0);

  useEffect(() => {
    crownY.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [crownY]);

  const crownStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: crownY.value }],
  }));

  if (entries.length === 0) return null;

  const first = entries[0];
  const second = entries[1];
  const third = entries[2];

  return (
    <View style={styles.podiumRow}>
      {/* 2nd Place (Left) */}
      <View style={styles.slot}>
        {second ? (
          <>
            <View style={[styles.avatarBox, styles.silverBorder]}>
              <Text style={styles.avatarEmoji}>{second.avatarEmoji}</Text>
            </View>
            <Text style={styles.memberName} numberOfLines={1}>
              {second.name}
            </Text>
            <Text style={styles.memberRole}>
              {second.id === currentUserId ? 'YOU' : second.role === 'parent' ? 'Parent' : 'Kid'}
            </Text>
            <View style={[styles.pedestal, styles.silverPedestal]}>
              <Text style={styles.medalText}>🥈 #2</Text>
              <Text style={[styles.starsText, styles.silverText]}>⭐ {second.stars}</Text>
            </View>
          </>
        ) : (
          <View style={styles.emptySlot} />
        )}
      </View>

      {/* 1st Place (Center, Tallest) */}
      <View style={styles.slot}>
        <Animated.Text style={[styles.crown, crownStyle]}>👑</Animated.Text>
        <View style={[styles.avatarBox, styles.firstAvatarBox, styles.goldBorder]}>
          <Text style={styles.firstAvatarEmoji}>{first.avatarEmoji}</Text>
        </View>
        <Text style={[styles.memberName, styles.firstName]} numberOfLines={1}>
          {first.name}
        </Text>
        <Text style={styles.firstRole}>
          {first.id === currentUserId ? 'YOU' : first.role === 'parent' ? 'Parent' : 'Kid'}
        </Text>
        <View style={[styles.pedestal, styles.goldPedestal]}>
          <Text style={[styles.medalText, styles.goldText]}>🥇 #1</Text>
          <Text style={[styles.starsText, styles.goldText]}>⭐ {first.stars}</Text>
        </View>
      </View>

      {/* 3rd Place (Right) */}
      <View style={styles.slot}>
        {third ? (
          <>
            <View style={[styles.avatarBox, styles.bronzeBorder]}>
              <Text style={styles.avatarEmoji}>{third.avatarEmoji}</Text>
            </View>
            <Text style={styles.memberName} numberOfLines={1}>
              {third.name}
            </Text>
            <Text style={styles.memberRole}>
              {third.id === currentUserId ? 'YOU' : third.role === 'parent' ? 'Parent' : 'Kid'}
            </Text>
            <View style={[styles.pedestal, styles.bronzePedestal]}>
              <Text style={[styles.medalText, styles.bronzeText]}>🥉 #3</Text>
              <Text style={[styles.starsText, styles.bronzeText]}>⭐ {third.stars}</Text>
            </View>
          </>
        ) : (
          <View style={styles.emptySlot} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  podiumRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: spacing[2],
    marginTop: spacing[4],
    paddingHorizontal: spacing[1],
  },
  slot: {
    flex: 1,
    alignItems: 'center',
  },
  emptySlot: {
    height: 60,
  },
  crown: {
    fontSize: 26,
    marginBottom: -4,
  },
  avatarBox: {
    width: 50,
    height: 50,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    ...shadows.elevation2,
  },
  firstAvatarBox: {
    width: 60,
    height: 60,
    backgroundColor: colors.cream,
    borderWidth: 3,
  },
  goldBorder: {
    borderColor: colors.goldMid,
  },
  silverBorder: {
    borderColor: colors.silverLight,
  },
  bronzeBorder: {
    borderColor: colors.bronzeLight,
  },
  avatarEmoji: {
    fontSize: 26,
  },
  firstAvatarEmoji: {
    fontSize: 32,
  },
  memberName: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    color: colors.white,
    marginTop: spacing[1],
  },
  firstName: {
    fontSize: 15,
  },
  memberRole: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    color: colors.skyLight,
    opacity: 0.9,
    marginBottom: spacing[1],
  },
  firstRole: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    color: colors.goldLight,
    marginBottom: spacing[1],
  },
  pedestal: {
    width: '100%',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[2],
    ...shadows.elevation2,
  },
  goldPedestal: {
    height: 92,
    backgroundColor: colors.goldMid,
    borderTopWidth: 3,
    borderTopColor: colors.goldLight,
  },
  silverPedestal: {
    height: 68,
    backgroundColor: colors.silverLight,
    borderTopWidth: 3,
    borderTopColor: colors.white,
  },
  bronzePedestal: {
    height: 54,
    backgroundColor: colors.bronzeLight,
    borderTopWidth: 3,
    borderTopColor: colors.orangeLight,
  },
  medalText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    color: colors.ink950,
  },
  starsText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    marginTop: 2,
  },
  goldText: {
    color: colors.goldText,
  },
  silverText: {
    color: colors.ink950,
  },
  bronzeText: {
    color: colors.bronzeText,
  },
});
