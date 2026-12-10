// P-Leaderboard: Parent Leaderboard Screen with Top-3 Family Podium
// Parents and kids compete on the SAME Family Podium — the key differentiator.

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useFamilyStore } from '../../../src/stores/familyStore';
import { subscribeToLeaderboard } from '../../../src/services/stars';
import { getAvatarEmoji } from '../../../src/constants/badges';
import FamilyPodium, { type PodiumEntry } from '../../../src/components/shared/FamilyPodium';
import {
  colors,
  spacing,
  radius,
  typography,
  layout,
  shadows,
} from '../../../src/constants/tokens';
import type { LeaderboardSummary } from '../../../src/types';

type Period = 'weekly' | 'monthly' | 'allTime';

const PERIOD_LABELS: Record<Period, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  allTime: 'All Time',
};

export default function ParentLeaderboard() {
  const router = useRouter();
  const family = useFamilyStore((s) => s.family);
  const parents = useFamilyStore((s) => s.parents);
  const children = useFamilyStore((s) => s.children);
  const parentProfile = useFamilyStore((s) => s.parentProfile);
  const [period, setPeriod] = useState<Period>('weekly');
  const [summary, setSummary] = useState<LeaderboardSummary | null>(null);

  useEffect(() => {
    if (!family?.id) return;
    return subscribeToLeaderboard(family.id, setSummary);
  }, [family?.id]);

  const entries = useMemo<PodiumEntry[]>(() => {
    const scoreMap = summary?.[period] ?? {};
    const list: PodiumEntry[] = [];

    for (const p of parents) {
      const stars =
        scoreMap[p.id] ?? (period === 'allTime' ? p.totalStarsEarned : 0);
      list.push({
        id: p.id,
        name: p.displayName,
        avatarEmoji: getAvatarEmoji(p.avatarId),
        stars,
        role: 'parent',
      });
    }

    for (const c of children) {
      const stars =
        scoreMap[c.id] ?? (period === 'allTime' ? c.totalStarsEarned : 0);
      list.push({
        id: c.id,
        name: c.nickname,
        avatarEmoji: getAvatarEmoji(c.avatarId),
        stars,
        role: 'child',
      });
    }

    return list.sort((a, b) => b.stars - a.stars);
  }, [summary, period, parents, children]);

  const currentParentId = parentProfile?.id ?? null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.page}>
        <View style={styles.podiumHeader}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Text style={styles.backText}>{'← Back'}</Text>
          </TouchableOpacity>
          <Text style={styles.heading}>Family Podium 🏆</Text>
          <Text style={styles.subtitle}>
            {family?.familyName ?? 'Your Family'} — Parents &amp; Kids Together
          </Text>

          <View style={styles.tabBar}>
            {(['weekly', 'monthly', 'allTime'] as Period[]).map((p) => {
              const active = period === p;
              return (
                <TouchableOpacity
                  key={p}
                  style={[styles.tab, active && styles.tabActive]}
                  activeOpacity={0.8}
                  onPress={() => setPeriod(p)}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {PERIOD_LABELS[p]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <FamilyPodium entries={entries} currentUserId={currentParentId} />
        </View>

        <View style={styles.listWrapper}>
          <Text style={styles.standingsTitle}>Family Standings</Text>
          <FlashList
            data={entries}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => {
              const isMe = item.id === currentParentId;
              return (
                <View style={[styles.row, isMe && styles.rowHighlighted]}>
                  <Text style={styles.rankText}>#{index + 1}</Text>
                  <View style={styles.avatarBox}>
                    <Text style={styles.avatarEmoji}>{item.avatarEmoji}</Text>
                  </View>
                  <View style={styles.nameCol}>
                    <View style={styles.nameRow}>
                      <Text style={styles.nameText}>{item.name}</Text>
                      {isMe && (
                        <View style={styles.youBadge}>
                          <Text style={styles.youBadgeText}>YOU</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.roleText}>
                      {item.role === 'parent' ? 'Parent' : 'Kid'}
                    </Text>
                  </View>
                  <View style={styles.starPill}>
                    <Text style={styles.starPillText}>⭐ {item.stars}</Text>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  No leaderboard data yet. Complete tasks to get on the board!
                </Text>
              </View>
            }
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.navy900,
  },
  page: {
    flex: 1,
    backgroundColor: colors.ink50,
  },
  podiumHeader: {
    backgroundColor: colors.navy900,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing[2],
    paddingBottom: spacing[5],
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
  },
  backButton: {
    minHeight: layout.minTapTargetParent,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    ...typography.label,
    color: colors.skyLight,
  },
  heading: {
    ...typography.heading1,
    color: colors.white,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.caption,
    color: colors.skyLight,
    textAlign: 'center',
    marginTop: 2,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: radius.lg,
    padding: 4,
    marginTop: spacing[3],
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing[2],
    borderRadius: radius.md,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.white,
  },
  tabText: {
    ...typography.label,
    color: colors.white,
  },
  tabTextActive: {
    color: colors.navy900,
    fontFamily: 'Inter_700Bold',
  },
  listWrapper: {
    flex: 1,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing[4],
  },
  standingsTitle: {
    ...typography.heading3,
    color: colors.navy900,
    marginBottom: spacing[2],
  },
  listContent: {
    paddingBottom: layout.tabBarHeight + spacing[4],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[3],
    marginBottom: spacing[2],
    gap: spacing[3],
    ...shadows.elevation1,
  },
  rowHighlighted: {
    borderWidth: 2,
    borderColor: colors.navy500,
    backgroundColor: colors.navy50,
  },
  rankText: {
    ...typography.label,
    fontFamily: 'Inter_700Bold',
    color: colors.ink600,
    width: 28,
    textAlign: 'center',
  },
  avatarBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.ink100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 22,
  },
  nameCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  nameText: {
    ...typography.body1,
    fontFamily: 'Inter_600SemiBold',
    color: colors.ink950,
  },
  youBadge: {
    backgroundColor: colors.navy900,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  youBadgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    color: colors.white,
  },
  roleText: {
    ...typography.caption,
    color: colors.ink600,
  },
  starPill: {
    backgroundColor: colors.goldLight,
    paddingHorizontal: spacing[3],
    paddingVertical: 5,
    borderRadius: radius.md,
  },
  starPillText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: colors.goldText,
  },
  emptyBox: {
    padding: spacing[6],
    alignItems: 'center',
  },
  emptyText: {
    ...typography.body2,
    color: colors.ink600,
    textAlign: 'center',
  },
});
