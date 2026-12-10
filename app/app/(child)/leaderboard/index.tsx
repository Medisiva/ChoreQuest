// C-08: Child Leaderboard Screen — Family Podium Redesign
// Top-3 visual podium (Gold #1 with animated crown, Silver #2, Bronze #3)
// putting kids AND parents head-to-head, followed by ranked family rows in FlashList.

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useChildSessionStore } from '../../../src/stores/childSessionStore';
import { useFamilyStore } from '../../../src/stores/familyStore';
import { subscribeToLeaderboard } from '../../../src/services/stars';
import { getAvatarEmoji } from '../../../src/constants/badges';
import FamilyPodium, { type PodiumEntry } from '../../../src/components/shared/FamilyPodium';
import {
  colors,
  spacing,
  radius,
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

export default function ChildLeaderboard() {
  const activeChildId = useChildSessionStore((s) => s.activeChildId);
  const family = useFamilyStore((s) => s.family);
  const parents = useFamilyStore((s) => s.parents);
  const children = useFamilyStore((s) => s.children);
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

  const myRank = useMemo(() => {
    const idx = entries.findIndex((e) => e.id === activeChildId);
    return idx >= 0 ? idx + 1 : null;
  }, [entries, activeChildId]);

  const remainingEntries = entries.slice(3);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.page}>
        {/* Curved Royal Blue Podium Header */}
        <View style={styles.podiumHeader}>
          <Text style={styles.heading}>Family Podium 🏆</Text>
          <Text style={styles.subtitle}>
            {myRank
              ? `You are #${myRank} in ${family?.familyName ?? 'your family'}!`
              : 'Kids & parents compete together!'}
          </Text>

          {/* Period Switcher */}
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

          <FamilyPodium entries={entries} currentUserId={activeChildId} />
        </View>

        {/* Ranked Standings Below Podium */}
        <View style={styles.listWrapper}>
          <Text style={styles.standingsTitle}>
            {remainingEntries.length > 0 ? 'More Family Racers' : 'Full Family Standings'}
          </Text>

          <FlashList
            data={remainingEntries.length > 0 ? remainingEntries : entries}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => {
              const rank = remainingEntries.length > 0 ? index + 4 : index + 1;
              const isMe = item.id === activeChildId;
              return (
                <View style={[styles.row, isMe && styles.rowHighlighted]}>
                  <Text style={styles.rankText}>#{rank}</Text>
                  <View style={styles.avatarBox}>
                    <Text style={styles.avatarEmoji}>{item.avatarEmoji}</Text>
                  </View>
                  <View style={styles.nameCol}>
                    <View style={styles.nameRow}>
                      <Text style={styles.nameText} numberOfLines={1}>
                        {item.name}
                      </Text>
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
                  Complete quests to claim the #1 spot on the podium!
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
    backgroundColor: colors.indigo900,
  },
  page: {
    flex: 1,
    backgroundColor: colors.cloud,
  },
  podiumHeader: {
    backgroundColor: colors.indigo900,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing[3],
    paddingBottom: spacing[5],
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
  },
  heading: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 26,
    color: colors.white,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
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
    ...shadows.elevation1,
  },
  tabText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    color: colors.white,
  },
  tabTextActive: {
    color: colors.indigo900,
  },
  listWrapper: {
    flex: 1,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing[4],
  },
  standingsTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: colors.indigo900,
    marginBottom: spacing[2],
  },
  listContent: {
    paddingBottom: layout.tabBarHeight + spacing[6],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.skyLight,
    padding: spacing[3],
    marginBottom: spacing[2],
    gap: spacing[3],
    ...shadows.elevation1,
  },
  rowHighlighted: {
    borderColor: colors.oceanBlue,
    backgroundColor: colors.skyLight,
  },
  rankText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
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
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: colors.ink950,
  },
  youBadge: {
    backgroundColor: colors.royalBlue,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  youBadgeText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 10,
    color: colors.white,
  },
  roleText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
    color: colors.ink600,
  },
  starPill: {
    backgroundColor: colors.goldLight,
    paddingHorizontal: spacing[3],
    paddingVertical: 5,
    borderRadius: radius.md,
  },
  starPillText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14,
    color: colors.goldText,
  },
  emptyBox: {
    padding: spacing[6],
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: colors.ink600,
    textAlign: 'center',
  },
});
