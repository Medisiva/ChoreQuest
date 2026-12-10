// S2-07: Quest Board Screen (C-02) — Lively Game World Redesign
// Curved coral header, sky-cloud canvas, chunky category filter pills,
// illustrated Quest Cards with star reward coins, 3D Take Quest buttons, and CelebrationOverlay.

import { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useTaskStore } from '../../../src/stores/taskStore';
import { useChildSessionStore } from '../../../src/stores/childSessionStore';
import { useFamilyStore } from '../../../src/stores/familyStore';
import { claimTask } from '../../../src/services/tasks';
import GameButton from '../../../src/components/child/GameButton';
import CelebrationOverlay from '../../../src/components/shared/CelebrationOverlay';
import {
  colors,
  spacing,
  radius,
  layout,
  shadows,
  categoryColors,
} from '../../../src/constants/tokens';
import type { Task, TaskClaim, Category } from '../../../src/types';

const CATEGORIES: {
  label: string;
  value: Category | 'All';
  icon: string;
  deep: string;
  shadow: string;
  light: string;
}[] = [
  { label: 'All', value: 'All', icon: '✨', deep: colors.royalBlue, shadow: colors.royalBlueDark, light: colors.skyLight },
  { label: 'Home', value: 'Household', icon: categoryColors.Household.icon, deep: categoryColors.Household.deep, shadow: categoryColors.Household.shadow, light: categoryColors.Household.light },
  { label: 'Study', value: 'Learning', icon: categoryColors.Learning.icon, deep: categoryColors.Learning.deep, shadow: categoryColors.Learning.shadow, light: categoryColors.Learning.light },
  { label: 'Skills', value: 'LifeSkills', icon: categoryColors.LifeSkills.icon, deep: categoryColors.LifeSkills.deep, shadow: categoryColors.LifeSkills.shadow, light: categoryColors.LifeSkills.light },
  { label: 'Fun', value: 'Hobbies', icon: categoryColors.Hobbies.icon, deep: categoryColors.Hobbies.deep, shadow: categoryColors.Hobbies.shadow, light: categoryColors.Hobbies.light },
];

export default function TaskFeedScreen() {
  const router = useRouter();
  const { tasks, claims } = useTaskStore();
  const { activeChildId } = useChildSessionStore();
  const { family, children } = useFamilyStore();
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ visible: boolean; title: string; sub: string }>({
    visible: false,
    title: '',
    sub: '',
  });

  const activeChild = useMemo(
    () => children.find((c) => c.id === activeChildId),
    [children, activeChildId]
  );

  const filteredTasks = useMemo(() => {
    if (selectedCategory === 'All') return tasks;
    return tasks.filter((t) => t.category === selectedCategory);
  }, [tasks, selectedCategory]);

  const activeClaim = useMemo(
    () =>
      claims.find(
        (c) =>
          c.childProfileId === activeChildId &&
          (c.status === 'claimed' || c.status === 'submitted')
      ),
    [claims, activeChildId]
  );

  const getClaimForTask = useCallback(
    (taskId: string): TaskClaim | undefined =>
      claims.find(
        (c) => c.taskId === taskId && (c.status === 'claimed' || c.status === 'submitted')
      ),
    [claims]
  );

  const handleQuickClaim = useCallback(
    async (task: Task) => {
      if (!family?.id || !activeChildId) return;
      setClaimingId(task.id);
      try {
        await claimTask(family.id, task.id, activeChildId);
        setCelebration({
          visible: true,
          title: 'Quest Accepted!',
          sub: `${task.title} · ⭐ +${task.starValue}`,
        });
      } catch (error: unknown) {
        const err = error as { code?: string };
        if (err.code === 'ALREADY_CLAIMED') {
          Alert.alert('Oops!', 'Someone else just grabbed this quest!');
        } else {
          Alert.alert('Error', 'Could not claim this quest. Try again.');
        }
      } finally {
        setClaimingId(null);
      }
    },
    [family?.id, activeChildId]
  );

  const renderTaskCard = useCallback(
    ({ item }: { item: Task }) => {
      const claim = getClaimForTask(item.id);
      const isClaimedBySibling = Boolean(claim && claim.childProfileId !== activeChildId);
      const isClaimedByMe = Boolean(claim && claim.childProfileId === activeChildId);
      const catInfo = categoryColors[item.category];

      return (
        <TouchableOpacity
          style={[styles.questCard, isClaimedBySibling && styles.questCardLocked]}
          onPress={() => router.push(`/(child)/tasks/${item.id}` as never)}
          activeOpacity={0.85}
          disabled={isClaimedBySibling}
        >
          <View style={styles.questTop}>
            <View style={[styles.iconMedallion, { backgroundColor: catInfo.light }]}>
              <Text style={styles.medallionEmoji}>{catInfo.icon}</Text>
            </View>

            <View style={styles.questMain}>
              <View style={styles.badgesRow}>
                <View style={[styles.catBadge, { backgroundColor: catInfo.light }]}>
                  <Text style={[styles.catBadgeText, { color: catInfo.deep }]}>
                    {item.category}
                  </Text>
                </View>
                {item.isMilestone && (
                  <View style={styles.milestoneBadge}>
                    <Text style={styles.milestoneBadgeText}>📊 Multi-step</Text>
                  </View>
                )}
                {item.autoApprove && !item.requiresPhoto && (
                  <View style={styles.instantBadge}>
                    <Text style={styles.instantBadgeText}>⚡ Instant</Text>
                  </View>
                )}
                <View style={styles.starCoinBadge}>
                  <Text style={styles.starCoinText}>⭐ +{item.starValue}</Text>
                </View>
              </View>

              <Text style={styles.questTitle} numberOfLines={2}>
                {item.title}
              </Text>
              {item.description ? (
                <Text style={styles.questDesc} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.questFooter}>
            <View style={[styles.diffPill, getDifficultyStyle(item.difficulty)]}>
              <Text style={styles.diffText}>⚡ {item.difficulty}</Text>
            </View>

            {isClaimedBySibling ? (
              <View style={styles.lockedPill}>
                <Text style={styles.lockedText}>🔒 Sibling&apos;s Quest</Text>
              </View>
            ) : isClaimedByMe ? (
              <View style={styles.myClaimPill}>
                <Text style={styles.myClaimText}>
                  {claim?.status === 'submitted'
                    ? '⏳ Waiting for Review'
                    : '✋ On This Quest!'}
                </Text>
              </View>
            ) : (
              <GameButton
                label={claimingId === item.id ? 'Taking...' : 'Take Quest! →'}
                compact
                disabled={claimingId === item.id}
                backgroundColor={catInfo.deep}
                shadowColor={catInfo.shadow}
                onPress={() => void handleQuickClaim(item)}
              />
            )}
          </View>
        </TouchableOpacity>
      );
    },
    [getClaimForTask, activeChildId, router, claimingId, handleQuickClaim]
  );

  const isTeenAge = activeChild?.ageGroup === '12-14' || activeChild?.ageGroup === '15-17';
  const isSleek = (activeChild?.uiTheme ?? (isTeenAge ? 'sleek' : 'playful')) === 'sleek';

  return (
    <SafeAreaView style={[styles.safe, isSleek && { backgroundColor: colors.ink950 }]} edges={['top']}>
      <View style={[styles.page, isSleek && { backgroundColor: colors.ink50 }]}>
        {/* Curved Quest Board Header */}
        <View style={[styles.headerBanner, isSleek && { backgroundColor: colors.ink950 }]}>
          <View>
            <Text style={styles.heading}>Quest Board 🗺️</Text>
            <Text style={styles.subtitle}>Pick a quest and collect shiny stars!</Text>
          </View>
          <View style={styles.headerStarPill}>
            <Text style={styles.headerStarText}>⭐ {activeChild?.starBalance ?? 0}</Text>
          </View>
        </View>

        {/* Category Filter Pills */}
        <View style={styles.filterWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.value;
              return (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.filterChip,
                    active && {
                      backgroundColor: cat.deep,
                      borderColor: cat.deep,
                      borderBottomColor: cat.shadow,
                      borderBottomWidth: 3,
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setSelectedCategory(cat.value)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      active && styles.filterChipTextActive,
                    ]}
                  >
                    {cat.icon} {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Active Claim Callout */}
        {activeClaim && (
          <TouchableOpacity
            style={styles.claimBanner}
            activeOpacity={0.85}
            onPress={() => router.push(`/(child)/tasks/${activeClaim.taskId}` as never)}
          >
            <Text style={styles.claimBannerText}>
              🎯 You&apos;re working on a quest! Tap to continue →
            </Text>
          </TouchableOpacity>
        )}

        {/* Quest List */}
        {filteredTasks.length > 0 ? (
          <View style={styles.listWrap}>
            <FlashList
              data={filteredTasks}
              renderItem={renderTaskCard}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
            />
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🗺️</Text>
            <Text style={styles.emptyTitle}>No quests right now!</Text>
            <Text style={styles.emptyText}>
              {selectedCategory === 'All'
                ? 'Ask your parent to post new quests for you!'
                : `No ${selectedCategory} quests posted yet — try another tab!`}
            </Text>
          </View>
        )}
      </View>

      <CelebrationOverlay
        visible={celebration.visible}
        message={celebration.title}
        subMessage={celebration.sub}
        onDismiss={() => setCelebration((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
}

function getDifficultyStyle(d: string) {
  switch (d) {
    case 'Easy':
      return { backgroundColor: colors.successLight };
    case 'Medium':
      return { backgroundColor: colors.warningLight };
    case 'Hard':
      return { backgroundColor: colors.dangerLight };
    default:
      return { backgroundColor: colors.learningLight };
  }
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.coral,
  },
  page: {
    flex: 1,
    backgroundColor: colors.cloud,
  },
  headerBanner: {
    backgroundColor: colors.coral,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing[3],
    paddingBottom: spacing[5],
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  heading: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 26,
    color: colors.white,
  },
  subtitle: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: 'rgba(255,255,255,0.92)',
    marginTop: 2,
  },
  headerStarPill: {
    backgroundColor: colors.goldLight,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.white,
  },
  headerStarText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: colors.goldText,
  },
  filterWrap: {
    paddingVertical: spacing[3],
  },
  filterRow: {
    paddingHorizontal: layout.screenPadding,
    gap: spacing[2],
  },
  filterChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.skyLight,
  },
  filterChipText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    color: colors.ink600,
  },
  filterChipTextActive: {
    color: colors.white,
  },
  claimBanner: {
    backgroundColor: colors.warningLight,
    borderWidth: 2,
    borderColor: colors.goldMid,
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing[3],
    padding: spacing[3],
    borderRadius: radius.lg,
  },
  claimBannerText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    color: colors.amber,
  },
  listWrap: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: layout.tabBarHeight + spacing[6],
  },
  questCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.skyLight,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.elevation2,
  },
  questCardLocked: {
    opacity: 0.6,
  },
  questTop: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  iconMedallion: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallionEmoji: {
    fontSize: 28,
  },
  questMain: {
    flex: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing[1],
    marginBottom: 4,
  },
  catBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  catBadgeText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
  },
  milestoneBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.learningLight,
  },
  milestoneBadgeText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: colors.purpleDeep,
  },
  instantBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.successLight,
  },
  instantBadgeText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    color: colors.success,
  },
  starCoinBadge: {
    marginLeft: 'auto',
    backgroundColor: colors.goldLight,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  starCoinText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    color: colors.goldText,
  },
  questTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 16,
    color: colors.ink950,
    lineHeight: 21,
  },
  questDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: colors.ink600,
    marginTop: 2,
  },
  questFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.ink100,
  },
  diffPill: {
    paddingHorizontal: spacing[2],
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  diffText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: colors.ink950,
  },
  lockedPill: {
    backgroundColor: colors.ink100,
    paddingHorizontal: spacing[3],
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  lockedText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: colors.ink600,
  },
  myClaimPill: {
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing[3],
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  myClaimText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    color: colors.amber,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[8],
  },
  emptyEmoji: {
    fontSize: 54,
    marginBottom: spacing[3],
  },
  emptyTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 20,
    color: colors.indigo900,
    marginBottom: spacing[1],
  },
  emptyText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 14,
    color: colors.ink600,
    textAlign: 'center',
    lineHeight: 20,
  },
});
