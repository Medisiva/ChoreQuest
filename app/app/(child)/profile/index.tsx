// S10: Child Profile Screen (C-09) — Lively Adventurer Profile
// Curved ocean-blue hero with Level & Rank, star stats,
// Weekly Gauge theme picker (Rocket / Potion / Treasure), Progress style picker,
// Trophy Shelf badges, and 3D Switch Profile button.

import { useMemo, useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useChildSessionStore } from '../../../src/stores/childSessionStore';
import { useFamilyStore } from '../../../src/stores/familyStore';
import {
  updateChildProgressDisplayStyle,
  updateChildFuelGaugeTheme,
  updateChildUiTheme,
} from '../../../src/services/families';
import { getChildAchievements } from '../../../src/services/stars';
import {
  BADGE_CATALOG,
  getAvatarEmoji,
  getChildRank,
} from '../../../src/constants/badges';
import GameButton from '../../../src/components/child/GameButton';
import {
  colors,
  spacing,
  radius,
  layout,
  shadows,
} from '../../../src/constants/tokens';
import type {
  ProgressDisplayStyle,
  FuelGaugeTheme,
  ChildUiTheme,
  Achievement,
} from '../../../src/types';

const PROGRESS_OPTIONS: { value: ProgressDisplayStyle; label: string; emoji: string }[] = [
  { value: 'FuelGauge', label: 'Fuel Gauge', emoji: '🚀' },
  { value: 'ProgressBar', label: 'Star Bar', emoji: '⭐' },
  { value: 'Countdown', label: 'Countdown', emoji: '🔢' },
];

const GAUGE_THEMES: { value: FuelGaugeTheme; label: string; emoji: string }[] = [
  { value: 'rocket', label: 'Rocket', emoji: '🚀' },
  { value: 'potion', label: 'Potion', emoji: '🧪' },
  { value: 'treasure', label: 'Treasure', emoji: '💰' },
];

const UI_THEMES: { value: ChildUiTheme; label: string; emoji: string; hint: string }[] = [
  { value: 'playful', label: 'Playful Quest', emoji: '🎨', hint: 'Bright & lively' },
  { value: 'sleek', label: 'Sleek Pro', emoji: '⚡', hint: 'Clean & teen-friendly' },
];

export default function ChildProfileScreen() {
  const router = useRouter();
  const { activeChildId, endSession } = useChildSessionStore();
  const { family, children } = useFamilyStore();
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  const child = useMemo(
    () => children.find((c) => c.id === activeChildId),
    [children, activeChildId]
  );

  useEffect(() => {
    if (!family?.id || !activeChildId) return;
    let cancelled = false;
    void (async () => {
      try {
        const list = await getChildAchievements(family.id, activeChildId);
        if (!cancelled) setAchievements(list);
      } catch (err) {
        console.warn('[ChildProfile] Failed to load badges:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [family?.id, activeChildId]);

  const handleSelectProgressStyle = useCallback(
    async (style: ProgressDisplayStyle) => {
      if (!family?.id || !child) return;
      try {
        await updateChildProgressDisplayStyle(family.id, child.id, style);
      } catch {
        Alert.alert('Error', 'Could not save display preference.');
      }
    },
    [family?.id, child]
  );

  const handleSelectGaugeTheme = useCallback(
    async (theme: FuelGaugeTheme) => {
      if (!family?.id || !child) return;
      try {
        await updateChildFuelGaugeTheme(family.id, child.id, theme);
        if (child.progressDisplayStyle !== 'FuelGauge') {
          await updateChildProgressDisplayStyle(family.id, child.id, 'FuelGauge');
        }
      } catch {
        Alert.alert('Error', 'Could not save gauge theme.');
      }
    },
    [family?.id, child]
  );

  const handleSelectUiTheme = useCallback(
    async (theme: ChildUiTheme) => {
      if (!family?.id || !child) return;
      try {
        await updateChildUiTheme(family.id, child.id, theme);
      } catch {
        Alert.alert('Error', 'Could not save app style.');
      }
    },
    [family?.id, child]
  );

  const handleSwitchProfile = useCallback(() => {
    endSession();
    router.replace('/profiles');
  }, [endSession, router]);

  if (!child) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.notFoundBox}>
          <Text style={styles.notFound}>Profile not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const rank = getChildRank(child.totalStarsEarned);
  const currentGauge = child.fuelGaugeTheme ?? 'rocket';
  const isTeenAge = child.ageGroup === '12-14' || child.ageGroup === '15-17';
  const currentUiTheme: ChildUiTheme = child.uiTheme ?? (isTeenAge ? 'sleek' : 'playful');
  const isSleek = currentUiTheme === 'sleek';

  return (
    <SafeAreaView style={[styles.safe, isSleek && { backgroundColor: colors.ink950 }]} edges={['top']}>
      <ScrollView
        style={[styles.scroll, isSleek && { backgroundColor: colors.ink50 }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Curved Hero */}
        <View style={[styles.hero, isSleek && { backgroundColor: colors.ink950 }]}>
          <View style={styles.avatarRing}>
            <View style={styles.avatarInner}>
              <Text style={styles.avatarEmoji}>{getAvatarEmoji(child.avatarId)}</Text>
            </View>
          </View>
          <Text style={styles.name}>{child.nickname}</Text>
          <View style={styles.rankBadge}>
            <Text style={styles.rankBadgeText}>
              ⚡ LVL {rank.level} · {rank.title.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.ageSub}>Age {child.ageGroup} Adventurer</Text>
        </View>

        <View style={styles.body}>
          {/* Star Stats */}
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

          {/* App Theme Style Picker (Playful vs Teen Sleek Pro) */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>App Style</Text>
            <View style={styles.optionsRow}>
              {UI_THEMES.map((opt) => {
                const selected = currentUiTheme === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => void handleSelectUiTheme(opt.value)}
                    activeOpacity={0.8}
                    style={[styles.optionChip, selected && styles.optionChipSelected]}
                  >
                    <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                    <Text
                      style={[
                        styles.optionLabel,
                        selected && styles.optionLabelSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Animated Gauge Theme Picker */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Choose Your Weekly Gauge</Text>
            <View style={styles.optionsRow}>
              {GAUGE_THEMES.map((opt) => {
                const selected = currentGauge === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => void handleSelectGaugeTheme(opt.value)}
                    activeOpacity={0.8}
                    style={[styles.optionChip, selected && styles.optionChipSelected]}
                  >
                    <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                    <Text
                      style={[
                        styles.optionLabel,
                        selected && styles.optionLabelSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Progress Style Picker */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Progress Style</Text>
            <View style={styles.optionsRow}>
              {PROGRESS_OPTIONS.map((opt) => {
                const selected = child.progressDisplayStyle === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => void handleSelectProgressStyle(opt.value)}
                    activeOpacity={0.8}
                    style={[styles.optionChip, selected && styles.optionChipSelected]}
                  >
                    <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                    <Text
                      style={[
                        styles.optionLabel,
                        selected && styles.optionLabelSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Trophy Showcase */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              My Trophies ({achievements.length} / 15)
            </Text>
            {achievements.length > 0 ? (
              <View style={styles.trophyGrid}>
                {achievements.map((ach) => {
                  const meta = BADGE_CATALOG[ach.badgeId];
                  return (
                    <View key={ach.id} style={styles.trophyTile}>
                      <Text style={styles.trophyEmoji}>{meta?.emoji ?? '🏆'}</Text>
                      <Text style={styles.trophyName} numberOfLines={2}>
                        {meta?.name ?? ach.badgeId}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.emptyTrophy}>
                🏆 Complete quests to unlock shiny trophies!
              </Text>
            )}
          </View>

          <GameButton
            emoji="🔄"
            label="Switch Profile"
            backgroundColor={colors.royalBlue}
            shadowColor={colors.royalBlueDark}
            onPress={handleSwitchProfile}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.oceanBlueDark,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.cloud,
  },
  content: {
    paddingBottom: layout.tabBarHeight + spacing[6],
  },
  notFoundBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.cloud,
  },
  notFound: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 16,
    color: colors.ink600,
  },
  hero: {
    backgroundColor: colors.oceanBlueDark,
    paddingTop: spacing[4],
    paddingBottom: spacing[8],
    paddingHorizontal: layout.screenPadding,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    alignItems: 'center',
  },
  avatarRing: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: colors.goldMid,
    padding: 4,
    ...shadows.elevation2,
  },
  avatarInner: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: colors.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 44,
  },
  name: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 28,
    color: colors.white,
    marginTop: spacing[2],
  },
  rankBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing[3],
    paddingVertical: 4,
    borderRadius: radius.full,
    marginTop: spacing[1],
  },
  rankBadgeText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    color: colors.goldLight,
    letterSpacing: 0.6,
  },
  ageSub: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 13,
    color: colors.skyLight,
    marginTop: spacing[1],
  },
  body: {
    paddingHorizontal: layout.screenPadding,
    marginTop: -spacing[5],
    gap: layout.cardGap,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.skyLight,
    paddingVertical: spacing[3],
    alignItems: 'center',
    ...shadows.elevation2,
  },
  statValue: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 18,
    color: colors.indigo900,
  },
  statLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: colors.ink600,
    marginTop: 2,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.skyLight,
    padding: spacing[4],
    ...shadows.elevation1,
  },
  sectionTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 16,
    color: colors.indigo900,
    marginBottom: spacing[3],
  },
  optionsRow: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  optionChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderRadius: radius.lg,
    backgroundColor: colors.ink50,
    borderWidth: 2,
    borderColor: colors.ink200,
  },
  optionChipSelected: {
    backgroundColor: colors.skyLight,
    borderColor: colors.royalBlue,
    borderBottomWidth: 4,
  },
  optionEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  optionLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: colors.ink600,
  },
  optionLabelSelected: {
    color: colors.indigo900,
    fontFamily: 'Nunito_800ExtraBold',
  },
  trophyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  trophyTile: {
    width: '30%',
    backgroundColor: colors.cream,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.goldMid,
    padding: spacing[2],
    alignItems: 'center',
  },
  trophyEmoji: {
    fontSize: 26,
    marginBottom: 4,
  },
  trophyName: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    color: colors.ink950,
    textAlign: 'center',
  },
  emptyTrophy: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 13,
    color: colors.ink600,
    textAlign: 'center',
    paddingVertical: spacing[2],
  },
});
