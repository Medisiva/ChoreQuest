// C-08: Child Leaderboard Screen
// Family leaderboard: parents AND kids compete on the SAME board.
// Period selector: Weekly | Monthly | All Time.
// Uses Nunito fonts (child mode), starGold accent.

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
import { useChildSessionStore } from '../../../src/stores/childSessionStore';
import { useFamilyStore } from '../../../src/stores/familyStore';
import { subscribeToLeaderboard } from '../../../src/services/stars';
import { getAvatarEmoji } from '../../../src/constants/badges';
import {
  colors,
  spacing,
  radius,
  typography,
  layout,
  shadows,
} from '../../../src/constants/tokens';
import type { LeaderboardSummary } from '../../../src/types';

// ── Types ────────────────────────────────────────────────────────────────────

type Period = 'weekly' | 'monthly' | 'allTime';

interface LeaderboardEntry {
  id: string;
  name: string;
  avatarEmoji: string;
  stars: number;
  role: 'parent' | 'child';
}

const PERIOD_LABELS: Record<Period, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  allTime: 'All Time',
};

// ── Components ───────────────────────────────────────────────────────────────

function PeriodTab({
  period,
  active,
  onPress,
}: {
  period: Period;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.tab, active && styles.tabActive]}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <Text style={[styles.tabText, active && styles.tabTextActive]}>
        {PERIOD_LABELS[period]}
      </Text>
    </TouchableOpacity>
  );
}

function LeaderboardRow({
  entry,
  rank,
  isCurrentUser,
}: {
  entry: LeaderboardEntry;
  rank: number;
  isCurrentUser: boolean;
}) {
  const isWinner = rank === 1;

  return (
    <View
      style={[
        styles.row,
        isCurrentUser && styles.rowHighlighted,
        isWinner && styles.rowWinner,
      ]}
    >
      <View style={styles.rankContainer}>
        {isWinner ? (
          <Text style={styles.crownIcon}>👑</Text>
        ) : (
          <Text style={styles.rankText}>{rank}</Text>
        )}
      </View>

      <View style={styles.avatarContainer}>
        <Text style={styles.avatarEmoji}>{entry.avatarEmoji}</Text>
      </View>

      <View style={styles.nameContainer}>
        <Text style={styles.nameText}>{entry.name}</Text>
        <Text style={styles.roleText}>
          {entry.role === 'parent' ? 'Parent' : 'Kid'}
        </Text>
      </View>

      <View style={styles.starsContainer}>
        <Text style={styles.starsText}>⭐ {entry.stars}</Text>
      </View>
    </View>
  );
}

// ── Main Screen ──────────────────────────────────────────────────────────────

export default function ChildLeaderboard() {
  const router = useRouter();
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

  const entries = useMemo<LeaderboardEntry[]>(() => {
    const scoreMap = summary?.[period] ?? {};
    const list: LeaderboardEntry[] = [];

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

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Text style={styles.backText}>{'< Back'}</Text>
        </TouchableOpacity>
        <Text style={styles.heading}>Family Leaderboard</Text>
      </View>

      {/* Period Selector */}
      <View style={styles.tabBar}>
        {(['weekly', 'monthly', 'allTime'] as Period[]).map((p) => (
          <PeriodTab
            key={p}
            period={p}
            active={period === p}
            onPress={() => setPeriod(p)}
          />
        ))}
      </View>

      {/* Leaderboard List */}
      <FlashList
        data={entries}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => (
          <LeaderboardRow
            entry={item}
            rank={index + 1}
            isCurrentUser={item.id === activeChildId}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              No leaderboard data yet. Start earning stars!
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cloud,
  },
  header: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing[2],
    paddingBottom: spacing[4],
  },
  backButton: {
    minHeight: layout.minTapTarget,
    justifyContent: 'center',
  },
  backText: {
    ...typography.childLabel,
    color: colors.navy700,
  },
  heading: {
    ...typography.childHeading1,
    color: colors.navy900,
    marginTop: spacing[1],
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing[4],
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[1],
    ...shadows.elevation1,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.starGold,
  },
  tabText: {
    ...typography.childLabel,
    color: colors.ink400,
  },
  tabTextActive: {
    color: colors.white,
  },

  // List
  listContent: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: layout.tabBarHeight + spacing[4],
  },

  // Row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[2],
    ...shadows.elevation1,
  },
  rowHighlighted: {
    borderWidth: 2,
    borderColor: colors.navy500,
  },
  rowWinner: {
    backgroundColor: colors.cream,
    borderWidth: 2,
    borderColor: colors.starGold,
  },

  rankContainer: {
    width: 36,
    alignItems: 'center',
  },
  rankText: {
    ...typography.childHeading2,
    color: colors.ink400,
  },
  crownIcon: {
    fontSize: 24,
  },

  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.cloud,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[3],
  },
  avatarEmoji: {
    fontSize: 28,
  },

  nameContainer: {
    flex: 1,
  },
  nameText: {
    ...typography.childHeading2,
    color: colors.ink950,
    fontSize: 18,
  },
  roleText: {
    ...typography.caption,
    color: colors.ink400,
  },

  starsContainer: {
    marginLeft: spacing[2],
  },
  starsText: {
    ...typography.childLabel,
    color: colors.starGold,
    fontSize: 16,
  },

  // Empty
  emptyContainer: {
    paddingVertical: spacing[10],
    alignItems: 'center',
  },
  emptyText: {
    ...typography.childBody,
    color: colors.ink400,
    textAlign: 'center',
  },
});
