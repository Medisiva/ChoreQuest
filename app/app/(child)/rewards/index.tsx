// S5: Child Prize Vault (C-05) — Lively Game World Redesign
// Curved purple Prize Vault header with gleaming Gold Star Coin,
// 2-column glossy Prize Cards with chunky 3D green Claim! buttons,
// motivating progress bars for unaffordable prizes, and CelebrationOverlay on redeem.

import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useRewardStore } from '../../../src/stores/rewardStore';
import { useFamilyStore } from '../../../src/stores/familyStore';
import { useChildSessionStore } from '../../../src/stores/childSessionStore';
import { redeemReward } from '../../../src/services/stars';
import GameButton from '../../../src/components/child/GameButton';
import CelebrationOverlay from '../../../src/components/shared/CelebrationOverlay';
import {
  colors,
  spacing,
  radius,
  layout,
  shadows,
} from '../../../src/constants/tokens';
import type { Reward, Redemption, RewardType, RedemptionStatus } from '../../../src/types';

const REWARD_TYPE_COLORS: Record<RewardType, string> = {
  ScreenTime: colors.royalBlue,
  Gift: colors.emerald,
  GiftCard: colors.purpleDeep,
  Money: colors.teal,
  Special: colors.pinkPop,
};

const REWARD_TYPE_ICONS: Record<RewardType, string> = {
  ScreenTime: '🎮',
  Gift: '🎁',
  GiftCard: '💳',
  Money: '💰',
  Special: '🍨',
};

const STATUS_CONFIG: Record<RedemptionStatus, { label: string; bg: string; fg: string }> = {
  pending: { label: '⏳ Waiting for Parent', bg: colors.warningLight, fg: colors.warning },
  approved: { label: '✅ Approved!', bg: colors.successLight, fg: colors.success },
  declined: { label: 'Declined', bg: colors.dangerLight, fg: colors.danger },
  redeemed: { label: '🎉 Redeemed', bg: colors.successLight, fg: colors.success },
};

export default function ChildRewardsScreen() {
  const { childRewards, redemptions, loading } = useRewardStore();
  const { family, children } = useFamilyStore();
  const { activeChildId } = useChildSessionStore();

  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [showConfirmSheet, setShowConfirmSheet] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [celebration, setCelebration] = useState<{ visible: boolean; title: string; sub: string }>({
    visible: false,
    title: '',
    sub: '',
  });

  const starScale = useSharedValue(1);

  const activeChild = useMemo(
    () => children.find((c) => c.id === activeChildId),
    [children, activeChildId]
  );

  const starBalance = activeChild?.starBalance ?? 0;

  useEffect(() => {
    if (!family?.id) return;
    const unsub = useRewardStore.getState().subscribeToRewards(family.id);
    return unsub;
  }, [family?.id]);

  const myRedemptions = useMemo(
    () => redemptions.filter((r) => r.childProfileId === activeChildId),
    [redemptions, activeChildId]
  );

  const pendingRedemptions = useMemo(
    () => myRedemptions.filter((r) => r.status === 'pending'),
    [myRedemptions]
  );

  const pastRedemptions = useMemo(
    () => myRedemptions.filter((r) => r.status !== 'pending'),
    [myRedemptions]
  );

  const handleRedeemPress = useCallback((reward: Reward) => {
    setSelectedReward(reward);
    setShowConfirmSheet(true);
  }, []);

  const handleConfirmRedeem = useCallback(async () => {
    if (!selectedReward || !family?.id || !activeChildId) return;

    setRedeeming(true);
    try {
      await redeemReward(
        family.id,
        activeChildId,
        selectedReward.id,
        selectedReward.starCost
      );

      starScale.value = withSequence(
        withTiming(1.25, { duration: 150, easing: Easing.out(Easing.back(2)) }),
        withTiming(1, { duration: 200 })
      );

      const claimedName = selectedReward.name;
      setShowConfirmSheet(false);
      setSelectedReward(null);
      setCelebration({
        visible: true,
        title: 'Prize Requested! 🎁',
        sub: `${claimedName} sent to your parent!`,
      });
    } catch (error) {
      console.error('[ChildRewards] Redeem error:', error);
      Alert.alert('Oops', 'Something went wrong. Try again!');
    } finally {
      setRedeeming(false);
    }
  }, [selectedReward, family?.id, activeChildId, starScale]);

  const starAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: starScale.value }],
  }));

  const getRewardName = useCallback(
    (rewardId: string): string => {
      const reward = childRewards.find((r) => r.id === rewardId);
      return reward?.name ?? 'Prize';
    },
    [childRewards]
  );

  const renderRewardCard = useCallback(
    ({ item }: { item: Reward }) => {
      const canAfford = starBalance >= item.starCost;
      const deficit = Math.max(0, item.starCost - starBalance);
      const pct = Math.min(100, Math.round((starBalance / Math.max(item.starCost, 1)) * 100));
      const typeColor = REWARD_TYPE_COLORS[item.rewardType] ?? colors.purpleDeep;
      const typeIcon = REWARD_TYPE_ICONS[item.rewardType] ?? '🎁';

      return (
        <View style={styles.cardWrap}>
          <View style={styles.rewardCard}>
            <View style={[styles.rewardBanner, { backgroundColor: typeColor }]}>
              <Text style={styles.rewardIcon}>{typeIcon}</Text>
              <View style={styles.costFloatingPill}>
                <Text style={styles.costFloatingText}>⭐ {item.starCost}</Text>
              </View>
            </View>

            <View style={styles.rewardBody}>
              <Text style={styles.rewardName} numberOfLines={2}>
                {item.name}
              </Text>

              {canAfford ? (
                <GameButton
                  label="Claim! 🎉"
                  compact
                  backgroundColor={colors.emerald}
                  shadowColor={colors.emeraldShadow}
                  onPress={() => handleRedeemPress(item)}
                />
              ) : (
                <View style={styles.progressBox}>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${pct}%`, backgroundColor: typeColor },
                      ]}
                    />
                  </View>
                  <Text style={styles.deficitText}>
                    {deficit} more ⭐ to go!
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      );
    },
    [starBalance, handleRedeemPress]
  );

  const renderRedemptionRow = useCallback(
    (redemption: Redemption) => {
      const config = STATUS_CONFIG[redemption.status];
      const rewardName = getRewardName(redemption.rewardId);

      return (
        <View key={redemption.id} style={styles.redemptionRow}>
          <Text style={styles.redemptionName} numberOfLines={1}>
            {rewardName}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: config.bg }]}>
            <Text style={[styles.statusBadgeText, { color: config.fg }]}>
              {config.label}
            </Text>
          </View>
        </View>
      );
    },
    [getRewardName]
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.white} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.page}>
        {/* Curved Purple Prize Vault Header */}
        <View style={styles.vaultHeader}>
          <Text style={styles.vaultKicker}>PRIZE VAULT</Text>
          <Animated.View style={[styles.starHeroPill, starAnimatedStyle]}>
            <Text style={styles.starHeroEmoji}>⭐</Text>
            <Text style={styles.starHeroCount}>{starBalance} Stars</Text>
          </Animated.View>
        </View>

        {childRewards.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>🎁</Text>
            <Text style={styles.emptyTitle}>No prizes yet!</Text>
            <Text style={styles.emptyText}>
              Ask your parent to add awesome rewards to the Prize Vault!
            </Text>
          </View>
        ) : (
          <View style={styles.gridWrap}>
            <FlashList
              data={childRewards}
              renderItem={renderRewardCard}
              numColumns={2}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              ListFooterComponent={
                <View style={styles.footer}>
                  {pendingRedemptions.length > 0 && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>⏳ Pending Requests</Text>
                      {pendingRedemptions.map(renderRedemptionRow)}
                    </View>
                  )}

                  {pastRedemptions.length > 0 && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>📜 Prize History</Text>
                      {pastRedemptions.map(renderRedemptionRow)}
                    </View>
                  )}
                </View>
              }
            />
          </View>
        )}
      </View>

      {/* Confirmation Sheet */}
      <Modal
        visible={showConfirmSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowConfirmSheet(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalEmoji}>
              {selectedReward ? REWARD_TYPE_ICONS[selectedReward.rewardType] ?? '🎁' : '🎁'}
            </Text>
            <Text style={styles.modalTitle}>Claim this prize?</Text>
            <Text style={styles.modalSubtitle}>{selectedReward?.name}</Text>
            <View style={styles.modalCostPill}>
              <Text style={styles.modalCostText}>
                ⭐ {selectedReward?.starCost ?? 0} stars
              </Text>
            </View>
            <Text style={styles.modalNote}>
              Your stars are only spent once your parent approves!
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowConfirmSheet(false)}
                disabled={redeeming}
              >
                <Text style={styles.cancelBtnText}>Not yet</Text>
              </TouchableOpacity>
              <View style={styles.confirmBtnWrap}>
                <GameButton
                  label={redeeming ? 'Sending...' : 'Yes, Claim! 🎉'}
                  disabled={redeeming}
                  backgroundColor={colors.emerald}
                  shadowColor={colors.emeraldShadow}
                  onPress={() => void handleConfirmRedeem()}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <CelebrationOverlay
        visible={celebration.visible}
        message={celebration.title}
        subMessage={celebration.sub}
        onDismiss={() => setCelebration((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.purpleDeep,
  },
  page: {
    flex: 1,
    backgroundColor: colors.purpleSurface,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vaultHeader: {
    backgroundColor: colors.purpleDeep,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing[3],
    paddingBottom: spacing[6],
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    alignItems: 'center',
  },
  vaultKicker: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    letterSpacing: 1.2,
    color: 'rgba(255,255,255,0.85)',
  },
  starHeroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    backgroundColor: colors.goldMid,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    borderWidth: 2.5,
    borderColor: colors.white,
    marginTop: spacing[2],
    ...shadows.elevation2,
  },
  starHeroEmoji: {
    fontSize: 22,
  },
  starHeroCount: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 22,
    color: colors.goldText,
  },
  gridWrap: {
    flex: 1,
    marginTop: -spacing[3],
  },
  listContent: {
    paddingHorizontal: spacing[2],
    paddingBottom: layout.tabBarHeight + spacing[6],
  },
  cardWrap: {
    flex: 1,
    padding: spacing[2],
  },
  rewardCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.white,
    overflow: 'hidden',
    ...shadows.elevation2,
  },
  rewardBanner: {
    paddingVertical: spacing[5],
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardIcon: {
    fontSize: 40,
  },
  costFloatingPill: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
    backgroundColor: 'rgba(0,0,0,0.22)',
    paddingHorizontal: spacing[2],
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  costFloatingText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    color: colors.white,
  },
  rewardBody: {
    padding: spacing[3],
    flex: 1,
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  rewardName: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14,
    color: colors.ink950,
    minHeight: 36,
  },
  progressBox: {
    gap: 5,
  },
  progressTrack: {
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.ink100,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  deficitText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: colors.ink600,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: spacing[2],
    paddingTop: spacing[4],
    gap: spacing[4],
  },
  section: {
    gap: spacing[2],
  },
  sectionTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 16,
    color: colors.purpleDark,
  },
  redemptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[3],
    ...shadows.elevation1,
  },
  redemptionName: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: colors.ink950,
    flex: 1,
    marginRight: spacing[2],
  },
  statusBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  statusBadgeText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
  },
  emptyBox: {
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
    color: colors.purpleDark,
    marginBottom: spacing[1],
  },
  emptyText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 14,
    color: colors.ink600,
    textAlign: 'center',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: spacing[6],
    alignItems: 'center',
    gap: spacing[2],
  },
  modalEmoji: {
    fontSize: 48,
  },
  modalTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 22,
    color: colors.ink950,
  },
  modalSubtitle: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 16,
    color: colors.purpleDeep,
    textAlign: 'center',
  },
  modalCostPill: {
    backgroundColor: colors.goldLight,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    marginVertical: spacing[1],
  },
  modalCostText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 16,
    color: colors.goldText,
  },
  modalNote: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: colors.ink600,
    textAlign: 'center',
    marginBottom: spacing[3],
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    width: '100%',
  },
  cancelBtn: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: radius.lg,
    backgroundColor: colors.ink100,
  },
  cancelBtnText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    color: colors.ink600,
  },
  confirmBtnWrap: {
    flex: 1,
  },
});
