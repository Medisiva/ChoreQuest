// C-01: Child Home Screen — Lively Game World Redesign
// Curved cosmic hero banner with Adventurer Level & Rank, pulsing Gold Star Coin,
// live Family Rank pill, animated SVG Weekly Gauge, 3D Active Quest banner,
// Fire Streak card, Trophy Shelf with locked preview, and chunky 3D quick actions.

import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useChildSessionStore } from '../../../src/stores/childSessionStore';
import { useFamilyStore } from '../../../src/stores/familyStore';
import { useTaskStore } from '../../../src/stores/taskStore';
import {
  getChildPeriodStars,
  getChildAccountabilityData,
  getChildAchievements,
  subscribeToLeaderboard,
} from '../../../src/services/stars';
import {
  BADGE_CATALOG,
  getAvatarEmoji,
  getChildRank,
} from '../../../src/constants/badges';
import {
  colors,
  spacing,
  radius,
  layout,
  shadows,
  categoryColors,
} from '../../../src/constants/tokens';
import WeeklyProgressBar from '../../../src/components/child/WeeklyProgressBar';
import WeeklyCountdown from '../../../src/components/child/WeeklyCountdown';
import WeeklyFuelGauge from '../../../src/components/child/WeeklyFuelGauge';
import ConsequenceCard from '../../../src/components/child/ConsequenceCard';
import GameButton from '../../../src/components/child/GameButton';
import type {
  ProgressDisplayStyle,
  ActiveConsequence,
  Achievement,
  LeaderboardSummary,
} from '../../../src/types';

// ── Progress Widget ──────────────────────────────────────────────────────────

function ProgressWidget({
  style,
  current,
  target,
  theme,
}: {
  style: ProgressDisplayStyle;
  current: number;
  target: number;
  theme: 'rocket' | 'potion' | 'treasure';
}) {
  switch (style) {
    case 'Countdown':
      return <WeeklyCountdown current={current} target={target} />;
    case 'ProgressBar':
      return <WeeklyProgressBar current={current} target={target} />;
    case 'FuelGauge':
    default:
      return <WeeklyFuelGauge current={current} target={target} theme={theme} />;
  }
}

const BADGE_RIM_COLORS = [
  { border: colors.goldMid, bg: colors.cream },
  { border: colors.coral, bg: colors.blush },
  { border: colors.softPurple, bg: colors.learningLight },
  { border: colors.skyBlue, bg: colors.skyLight },
];

// ── Main Screen ──────────────────────────────────────────────────────────────

export default function ChildHome() {
  const router = useRouter();
  const activeChildId = useChildSessionStore((s) => s.activeChildId);
  const family = useFamilyStore((s) => s.family);
  const parents = useFamilyStore((s) => s.parents);
  const children = useFamilyStore((s) => s.children);
  const claims = useTaskStore((s) => s.claims);
  const tasks = useTaskStore((s) => s.tasks);

  const [weeklyStars, setWeeklyStars] = useState(0);
  const [activeConsequence, setActiveConsequence] = useState<ActiveConsequence | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);

  const starScale = useSharedValue(1);

  useEffect(() => {
    starScale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [starScale]);

  const starPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: starScale.value }],
  }));

  const child = children.find((c) => c.id === activeChildId);

  useEffect(() => {
    if (!family?.id) return;
    return subscribeToLeaderboard(family.id, setLeaderboard);
  }, [family?.id]);

  useEffect(() => {
    if (!family?.id || !activeChildId) return;
    let cancelled = false;

    void (async () => {
      try {
        const [period, acc, badges] = await Promise.all([
          getChildPeriodStars(family.id, activeChildId),
          getChildAccountabilityData(family.id, activeChildId),
          getChildAchievements(family.id, activeChildId),
        ]);
        if (cancelled) return;
        setWeeklyStars(period.weeklyStars);
        setActiveConsequence(acc.activeConsequences[0] ?? null);
        setAchievements(badges);
      } catch (err) {
        console.warn('[ChildHome] Failed to load progress/badges:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [family?.id, activeChildId, child?.starBalance]);

  // Compute live weekly family rank for this child
  const familyRankInfo = useMemo(() => {
    if (!activeChildId) return null;
    const weeklyMap = leaderboard?.weekly ?? {};
    const members: { id: string; stars: number }[] = [
      ...parents.map((p) => ({ id: p.id, stars: weeklyMap[p.id] ?? 0 })),
      ...children.map((c) => ({ id: c.id, stars: weeklyMap[c.id] ?? 0 })),
    ];
    if (members.length === 0) return null;
    members.sort((a, b) => b.stars - a.stars);
    const rankIdx = members.findIndex((m) => m.id === activeChildId);
    if (rankIdx === -1) return null;
    return { rank: rankIdx + 1, total: members.length };
  }, [leaderboard, parents, children, activeChildId]);

  const activeClaim = claims.find(
    (c) => c.childProfileId === activeChildId && c.status === 'claimed'
  );
  const activeTask = activeClaim
    ? tasks.find((t) => t.id === activeClaim.taskId)
    : null;
  const activeCat = activeTask ? categoryColors[activeTask.category] : null;

  const nickname = child?.nickname ?? 'Adventurer';
  const starBalance = child?.starBalance ?? 0;
  const totalStarsEarned = child?.totalStarsEarned ?? 0;
  const weeklyTarget = child?.weeklyTargetStars ?? 20;
  const streakWeeks = child?.currentStreakWeeks ?? 0;
  const streakBonus = child?.streakBonusStars ?? 10;
  const rank = getChildRank(totalStarsEarned);

  // Default to lively FuelGauge for younger kids and sleek ProgressBar for teens unless overridden
  const isTeenAge = child?.ageGroup === '12-14' || child?.ageGroup === '15-17';
  const isSleek = (child?.uiTheme ?? (isTeenAge ? 'sleek' : 'playful')) === 'sleek';
  const isFamilyPaused = Boolean(
    family?.pausedUntil && family.pausedUntil.toMillis() > Date.now()
  );
  const progressStyle: ProgressDisplayStyle =
    child?.progressDisplayStyle ?? (isSleek ? 'ProgressBar' : 'FuelGauge');
  const gaugeTheme = child?.fuelGaugeTheme ?? 'rocket';

  return (
    <SafeAreaView style={[styles.safe, isSleek && { backgroundColor: colors.ink950 }]} edges={['top']}>
      <ScrollView
        style={[styles.scroll, isSleek && { backgroundColor: colors.ink50 }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Curved Hero Banner (Cosmic Playful or Teen Sleek Slate) ── */}
        <View style={[styles.heroBanner, isSleek && { backgroundColor: colors.ink950 }]}>
          <Text style={styles.decorStarTopRight}>✦</Text>
          <Text style={styles.decorStarBottom}>★</Text>

          <View style={styles.heroTopRow}>
            <View style={styles.heroIdentity}>
              <View style={styles.avatarRing}>
                <View style={styles.avatarInner}>
                  <Text style={styles.avatarEmoji}>
                    {getAvatarEmoji(child?.avatarId)}
                  </Text>
                </View>
              </View>

              <View style={styles.heroTextCol}>
                <View style={styles.levelBadge}>
                  <Text style={styles.levelBadgeText}>
                    ⚡ LVL {rank.level} · {rank.title.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.greeting} numberOfLines={1}>
                  Hey, {nickname}!
                </Text>
              </View>
            </View>

            {/* Pulsing Gold Star Coin Pill */}
            <Animated.View style={[styles.starCoinPill, starPulseStyle]}>
              <Text style={styles.starCoinEmoji}>⭐</Text>
              <Text style={styles.starCoinCount}>{starBalance}</Text>
            </Animated.View>
          </View>

          {/* Live Family Rank & Next Level Strip */}
          <View style={styles.heroMetaRow}>
            <TouchableOpacity
              style={styles.rankPill}
              activeOpacity={0.8}
              onPress={() => router.push('/(child)/leaderboard')}
            >
              <Text style={styles.rankPillText}>
                🏆{' '}
                {familyRankInfo
                  ? `#${familyRankInfo.rank} of ${familyRankInfo.total} in Family`
                  : 'See Family Podium'}
              </Text>
            </TouchableOpacity>
            <View style={styles.xpPill}>
              <Text style={styles.xpPillText}>
                {rank.nextLevelStars}⭐ to Lvl {rank.level + 1}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Overlapping Body Cards ──────────────────────────────── */}
        <View style={styles.body}>
          {isFamilyPaused && (
            <View style={styles.streakCard}>
              <View style={styles.streakLeft}>
                <Text style={styles.streakEmoji}>🌴</Text>
                <View>
                  <Text style={styles.streakTitle}>Vacation Mode On!</Text>
                  <Text style={styles.streakSub}>
                    Your streak is safely protected until{' '}
                    {family?.pausedUntil?.toDate().toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Weekly Mission Card */}
          <View style={styles.missionCard}>
            <ProgressWidget
              style={progressStyle}
              current={weeklyStars}
              target={weeklyTarget}
              theme={gaugeTheme}
            />
          </View>

          {/* Active Quest Hero Card */}
          {activeTask && activeClaim ? (
            <View style={styles.activeQuestCard}>
              <View style={styles.activeQuestTop}>
                <View style={styles.activeQuestTag}>
                  <Text style={styles.activeQuestTagText}>🎯 ACTIVE QUEST</Text>
                </View>
                <View style={styles.activeQuestStarsPill}>
                  <Text style={styles.activeQuestStarsText}>
                    +{activeTask.starValue} ⭐
                  </Text>
                </View>
              </View>

              <View style={styles.activeQuestMiddle}>
                <View style={styles.activeQuestIconBox}>
                  <Text style={styles.activeQuestIcon}>
                    {activeCat?.icon ?? '🗺️'}
                  </Text>
                </View>
                <View style={styles.activeQuestInfo}>
                  <Text style={styles.activeQuestTitle} numberOfLines={2}>
                    {activeTask.title}
                  </Text>
                  <Text style={styles.activeQuestSub}>
                    Tap below when you&apos;re ready to finish!
                  </Text>
                </View>
              </View>

              <GameButton
                label="Continue Quest! →"
                onPress={() => router.push(`/(child)/tasks/${activeClaim.taskId}`)}
                backgroundColor={colors.white}
                shadowColor={colors.orangeLight}
                textColor={colors.orangeDeep}
              />
            </View>
          ) : (
            <View style={styles.pickQuestCard}>
              <Text style={styles.pickQuestEmoji}>🗺️</Text>
              <View style={styles.pickQuestText}>
                <Text style={styles.pickQuestTitle}>Ready for your next quest?</Text>
                <Text style={styles.pickQuestSub}>
                  Pick a quest from the Quest Board to earn shiny stars!
                </Text>
              </View>
              <GameButton
                label="Go!"
                compact
                backgroundColor={colors.orangeFlame}
                shadowColor={colors.orangeShadow}
                onPress={() => router.push('/(child)/tasks')}
              />
            </View>
          )}

          {/* Fire Streak Card */}
          {streakWeeks > 0 && (
            <View style={styles.streakCard}>
              <View style={styles.streakLeft}>
                <Text style={styles.streakEmoji}>🔥</Text>
                <View>
                  <Text style={styles.streakTitle}>
                    {streakWeeks}-Week Fire Streak!
                  </Text>
                  <Text style={styles.streakSub}>
                    Keep going for +{streakBonus} bonus stars!
                  </Text>
                </View>
              </View>
              <View style={styles.streakBadge}>
                <Text style={styles.streakBadgeText}>{streakWeeks}W</Text>
              </View>
            </View>
          )}

          {/* Active Consequence */}
          {activeConsequence && (
            <ConsequenceCard
              name={activeConsequence.name}
              description={activeConsequence.description}
            />
          )}

          {/* Trophy Shelf */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Trophy Shelf</Text>
            <Text style={styles.sectionCount}>
              {achievements.length} / 15 unlocked
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.badgeRow}
          >
            {achievements.slice(0, 5).map((ach, idx) => {
              const meta = BADGE_CATALOG[ach.badgeId];
              const rim = BADGE_RIM_COLORS[idx % BADGE_RIM_COLORS.length];
              return (
                <View
                  key={ach.id}
                  style={[styles.trophyCard, { borderColor: rim.border }]}
                >
                  <View style={[styles.trophyCircle, { backgroundColor: rim.bg }]}>
                    <Text style={styles.trophyEmoji}>{meta?.emoji ?? '🏆'}</Text>
                  </View>
                  <Text style={styles.trophyLabel} numberOfLines={2}>
                    {meta?.name ?? ach.badgeId}
                  </Text>
                </View>
              );
            })}
            <View style={styles.lockedTrophyCard}>
              <View style={styles.lockedTrophyCircle}>
                <Text style={styles.lockedEmoji}>🔒</Text>
              </View>
              <Text style={styles.lockedLabel}>
                {achievements.length === 0 ? 'First Quest' : 'Next Trophy'}
              </Text>
            </View>
          </ScrollView>

          {/* Chunky 3D Quick Actions */}
          <View style={styles.quickActions}>
            <GameButton
              emoji="🗺️"
              label="Quest Board"
              backgroundColor={colors.oceanBlue}
              shadowColor={colors.oceanBlueDark}
              onPress={() => router.push('/(child)/tasks')}
              style={styles.quickBtn}
            />
            <GameButton
              emoji="💬"
              label="Ask Parent"
              backgroundColor={colors.purpleDeep}
              shadowColor={colors.purpleShadow}
              onPress={() => router.push('/(child)/requests/create')}
              style={styles.quickBtn}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.indigo900,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.cloud,
  },
  content: {
    paddingBottom: layout.tabBarHeight + spacing[6],
  },

  // Hero Banner
  heroBanner: {
    backgroundColor: colors.indigo900,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[8],
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    overflow: 'hidden',
  },
  decorStarTopRight: {
    position: 'absolute',
    top: 8,
    right: 28,
    fontSize: 28,
    color: colors.goldLight,
    opacity: 0.25,
  },
  decorStarBottom: {
    position: 'absolute',
    bottom: 18,
    right: 84,
    fontSize: 20,
    color: colors.white,
    opacity: 0.2,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  heroIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    flex: 1,
  },
  avatarRing: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: colors.goldMid,
    padding: 3,
    ...shadows.elevation2,
  },
  avatarInner: {
    flex: 1,
    borderRadius: 15,
    backgroundColor: colors.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 30,
  },
  heroTextCol: {
    flex: 1,
  },
  levelBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: spacing[2],
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  levelBadgeText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 10,
    color: colors.goldLight,
    letterSpacing: 0.6,
  },
  greeting: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 24,
    color: colors.white,
    marginTop: 2,
  },
  starCoinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.goldMid,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.white,
    ...shadows.elevation2,
  },
  starCoinEmoji: {
    fontSize: 18,
  },
  starCoinCount: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 20,
    color: colors.goldText,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[3],
  },
  rankPill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: spacing[3],
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  rankPillText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: colors.white,
  },
  xpPill: {
    backgroundColor: 'rgba(254,240,138,0.22)',
    paddingHorizontal: spacing[3],
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  xpPillText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: colors.goldLight,
  },

  // Overlapping Body
  body: {
    paddingHorizontal: layout.screenPadding,
    marginTop: -spacing[5],
    gap: layout.cardGap,
  },
  missionCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    borderWidth: 2,
    borderColor: colors.skyLight,
    ...shadows.elevation2,
  },

  // Active Quest Hero Card
  activeQuestCard: {
    backgroundColor: colors.orangeFlame,
    borderRadius: radius.xl,
    padding: spacing[4],
    borderBottomWidth: 5,
    borderBottomColor: colors.orangeShadow,
    gap: spacing[3],
    ...shadows.elevation2,
  },
  activeQuestTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activeQuestTag: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: spacing[2],
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  activeQuestTagText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    color: colors.white,
    letterSpacing: 0.5,
  },
  activeQuestStarsPill: {
    backgroundColor: colors.goldLight,
    paddingHorizontal: spacing[3],
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  activeQuestStarsText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    color: colors.goldText,
  },
  activeQuestMiddle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  activeQuestIconBox: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeQuestIcon: {
    fontSize: 26,
  },
  activeQuestInfo: {
    flex: 1,
  },
  activeQuestTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 17,
    color: colors.white,
  },
  activeQuestSub: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },

  // Pick Quest Prompt Card
  pickQuestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    borderWidth: 2,
    borderColor: colors.orangeLight,
    gap: spacing[3],
    ...shadows.elevation1,
  },
  pickQuestEmoji: {
    fontSize: 32,
  },
  pickQuestText: {
    flex: 1,
  },
  pickQuestTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: colors.ink950,
  },
  pickQuestSub: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
    color: colors.ink600,
    marginTop: 2,
  },

  // Fire Streak
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.amberLight,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.goldMid,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  streakLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    flex: 1,
  },
  streakEmoji: {
    fontSize: 26,
  },
  streakTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: colors.amber,
  },
  streakSub: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
    color: colors.warning,
  },
  streakBadge: {
    backgroundColor: colors.goldLight,
    paddingHorizontal: spacing[3],
    paddingVertical: 5,
    borderRadius: radius.md,
  },
  streakBadgeText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    color: colors.goldText,
  },

  // Trophy Shelf
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing[2],
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 17,
    color: colors.indigo900,
  },
  sectionCount: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: colors.royalBlue,
  },
  badgeRow: {
    gap: spacing[3],
    paddingVertical: spacing[1],
  },
  trophyCard: {
    width: 96,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing[3],
    alignItems: 'center',
    ...shadows.elevation1,
  },
  trophyCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  trophyEmoji: {
    fontSize: 24,
  },
  trophyLabel: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    color: colors.ink950,
    textAlign: 'center',
  },
  lockedTrophyCard: {
    width: 96,
    backgroundColor: colors.ink100,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.ink200,
    padding: spacing[3],
    alignItems: 'center',
  },
  lockedTrophyCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.ink200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  lockedEmoji: {
    fontSize: 20,
  },
  lockedLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: colors.ink600,
    textAlign: 'center',
  },

  // Quick Actions
  quickActions: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[1],
  },
  quickBtn: {
    flex: 1,
  },
});
