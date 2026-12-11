// P-07: Child Detail Screen (Parent View)
// Navigated to from Parent Dashboard child cards.
// Shows child stats, bonus/deduct star actions, weekly/monthly target adjustments, and PIN unlock.

import { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFamilyStore } from '../../../src/stores/familyStore';
import { awardBonusStars, deductStars } from '../../../src/services/stars';
import { updateChildTargets } from '../../../src/services/families';
import { getAvatarEmoji } from '../../../src/constants/badges';
import { colors, spacing, radius, typography, layout, shadows } from '../../../src/constants/tokens';

export default function ChildDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { family, children } = useFamilyStore();
  const [busy, setBusy] = useState(false);

  const child = useMemo(() => children.find((c) => c.id === id), [children, id]);

  const handleBonusStars = useCallback(
    async (amount: number) => {
      if (!family || !child) return;
      setBusy(true);
      try {
        await awardBonusStars(family.id, child.id, amount, 'Parent bonus stars');
        Alert.alert('Stars Awarded', `Added ${amount} bonus stars to ${child.nickname}.`);
      } catch {
        Alert.alert('Error', 'Could not award bonus stars.');
      } finally {
        setBusy(false);
      }
    },
    [family, child]
  );

  const handleDeductStars = useCallback(
    async (amount: number) => {
      if (!family || !child) return;
      setBusy(true);
      try {
        await deductStars(family.id, child.id, amount, 'Parent adjustment');
        Alert.alert('Stars Adjusted', `Deducted up to ${amount} stars from ${child.nickname}.`);
      } catch {
        Alert.alert('Error', 'Could not deduct stars.');
      } finally {
        setBusy(false);
      }
    },
    [family, child]
  );

  const handleUnlockPin = useCallback(async () => {
    if (!family || !child) return;
    setBusy(true);
    try {
      await updateChildTargets(family.id, child.id, {
        failedPinAttempts: 0,
        lockedUntil: null,
      });
      Alert.alert('PIN Unlocked', `${child.nickname} can try entering their PIN again.`);
    } catch {
      Alert.alert('Error', 'Could not unlock PIN.');
    } finally {
      setBusy(false);
    }
  }, [family, child]);

  const handleAdjustWeeklyTarget = useCallback(
    async (delta: number) => {
      if (!family || !child) return;
      const next = Math.max(5, child.weeklyTargetStars + delta);
      setBusy(true);
      try {
        await updateChildTargets(family.id, child.id, {
          weeklyTargetStars: next,
          monthlyTargetStars: next * 4,
        });
      } catch {
        Alert.alert('Error', 'Could not update target.');
      } finally {
        setBusy(false);
      }
    },
    [family, child]
  );

  if (!child) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.empty}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>{'← Back'}</Text>
          </TouchableOpacity>
          <Text style={styles.notFound}>Child profile not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>{'← Back'}</Text>
        </TouchableOpacity>

        <View style={styles.hero}>
          <Text style={styles.avatar}>{getAvatarEmoji(child.avatarId)}</Text>
          <Text style={styles.name}>{child.nickname}</Text>
          <Text style={styles.sub}>Age {child.ageGroup}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>⭐ {child.starBalance}</Text>
            <Text style={styles.statLabel}>Balance</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{child.totalStarsEarned}</Text>
            <Text style={styles.statLabel}>Earned</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>🔥 {child.currentStreakWeeks}</Text>
            <Text style={styles.statLabel}>Streak</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Weekly Star Target</Text>
          <View style={styles.targetRow}>
            <TouchableOpacity
              style={styles.stepBtn}
              disabled={busy}
              onPress={() => handleAdjustWeeklyTarget(-5)}
            >
              <Text style={styles.stepBtnText}>-5</Text>
            </TouchableOpacity>
            <Text style={styles.targetValue}>⭐ {child.weeklyTargetStars} / week</Text>
            <TouchableOpacity
              style={styles.stepBtn}
              disabled={busy}
              onPress={() => handleAdjustWeeklyTarget(5)}
            >
              <Text style={styles.stepBtnText}>+5</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.targetSub}>Monthly target: ⭐ {child.monthlyTargetStars}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Quick Star Adjustments</Text>
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.bonusBtn]}
              disabled={busy}
              onPress={() => handleBonusStars(5)}
            >
              <Text style={styles.bonusText}>+5 Bonus</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.deductBtn]}
              disabled={busy}
              onPress={() => handleDeductStars(5)}
            >
              <Text style={styles.deductText}>-5 Deduct</Text>
            </TouchableOpacity>
          </View>
        </View>

        {(child.failedPinAttempts > 0 || child.lockedUntil) && (
          <TouchableOpacity
            style={styles.unlockBtn}
            disabled={busy}
            onPress={handleUnlockPin}
          >
            <Text style={styles.unlockText}>Unlock Child PIN</Text>
          </TouchableOpacity>
        )}

        {busy && <ActivityIndicator color={colors.navy900} style={styles.spinner} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink50 },
  content: { padding: layout.screenPadding, gap: spacing[4] },
  empty: { padding: layout.screenPadding },
  backBtn: { minHeight: layout.minTapTargetParent, justifyContent: 'center' },
  backText: { ...typography.label, color: colors.navy500 },
  notFound: { ...typography.body1, color: colors.ink600, marginTop: spacing[4] },
  hero: { alignItems: 'center', paddingVertical: spacing[3] },
  avatar: { fontSize: 56, marginBottom: spacing[2] },
  name: { ...typography.heading1, color: colors.navy900 },
  sub: { ...typography.caption, color: colors.ink600, marginTop: spacing[1] },
  statsRow: { flexDirection: 'row', gap: spacing[3] },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    alignItems: 'center',
    ...shadows.elevation1,
  },
  statValue: { ...typography.heading2, color: colors.navy900 },
  statLabel: { ...typography.caption, color: colors.ink600, marginTop: spacing[1] },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    ...shadows.elevation1,
  },
  cardTitle: { ...typography.heading3, color: colors.navy900, marginBottom: spacing[3] },
  targetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepBtn: {
    width: 48,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.navy50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { ...typography.label, color: colors.navy900 },
  targetValue: { ...typography.heading3, color: colors.ink950 },
  targetSub: { ...typography.caption, color: colors.ink600, marginTop: spacing[2], textAlign: 'center' },
  actionsRow: { flexDirection: 'row', gap: spacing[3] },
  actionBtn: {
    flex: 1,
    height: layout.minTapTargetParent,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bonusBtn: { backgroundColor: colors.successLight },
  bonusText: { ...typography.label, color: colors.success },
  deductBtn: { backgroundColor: colors.dangerLight },
  deductText: { ...typography.label, color: colors.danger },
  unlockBtn: {
    height: layout.minTapTargetParent,
    borderRadius: radius.md,
    backgroundColor: colors.navy900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockText: { ...typography.label, color: colors.white },
  spinner: { marginTop: spacing[2] },
});
