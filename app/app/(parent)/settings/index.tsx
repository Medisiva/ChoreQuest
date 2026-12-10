// S11: Parent Settings screen
// Manage family, Co-Parent Invite, Vacation/Pause Mode, Consequence Confirmation Buffer,
// notification prefs, leaderboard toggle, data export, and account deletion.

import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../../src/stores/authStore';
import { useFamilyStore } from '../../../src/stores/familyStore';
import { signOut } from '../../../src/services/auth';
import { auth, getFunctionsBaseUrl } from '../../../src/services/firebase';
import {
  getFamilySettings,
  updateFamilySettings,
  setFamilyPauseMode,
  createCoParentInvite,
} from '../../../src/services/families';
import { registerForPushNotifications } from '../../../src/services/notifications';
import { colors } from '../../../src/constants/tokens';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const { family, clearFamily } = useFamilyStore();
  const [leaderboardEnabled, setLeaderboardEnabled] = useState(true);
  const [confirmConsequences, setConfirmConsequences] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [pausing, setPausing] = useState(false);

  const isPaused = Boolean(
    family?.pausedUntil && family.pausedUntil.toMillis() > Date.now()
  );

  useEffect(() => {
    if (!family?.id) return;
    void getFamilySettings(family.id)
      .then((settings) => {
        if (settings) {
          setLeaderboardEnabled(settings.leaderboardEnabled);
          setConfirmConsequences(settings.requireParentConfirmForConsequences ?? true);
        }
      })
      .catch((err) => console.warn('[Settings] Failed to load settings:', err));
  }, [family?.id]);

  const handleToggleLeaderboard = useCallback(
    async (value: boolean) => {
      setLeaderboardEnabled(value);
      if (!family?.id) return;
      try {
        await updateFamilySettings(family.id, { leaderboardEnabled: value });
      } catch {
        setLeaderboardEnabled(!value);
        Alert.alert('Error', 'Could not update leaderboard preference.');
      }
    },
    [family?.id]
  );

  const handleToggleConfirmConsequences = useCallback(
    async (value: boolean) => {
      setConfirmConsequences(value);
      if (!family?.id) return;
      try {
        await updateFamilySettings(family.id, {
          requireParentConfirmForConsequences: value,
        });
      } catch {
        setConfirmConsequences(!value);
        Alert.alert('Error', 'Could not update accountability setting.');
      }
    },
    [family?.id]
  );

  const handleToggleNotifications = useCallback(
    async (value: boolean) => {
      setNotificationsEnabled(value);
      if (value && family?.id && user?.uid) {
        try {
          const token = await registerForPushNotifications(family.id, user.uid);
          if (!token) {
            setNotificationsEnabled(false);
            Alert.alert('Permission Required', 'Enable notifications in device settings.');
          }
        } catch {
          setNotificationsEnabled(false);
          Alert.alert('Error', 'Could not register for push notifications.');
        }
      }
    },
    [family?.id, user?.uid]
  );

  const handlePauseFamily = useCallback(
    async (days: number | null) => {
      if (!family?.id) return;
      setPausing(true);
      try {
        const until = days
          ? new Date(Date.now() + days * 24 * 60 * 60 * 1000)
          : null;
        await setFamilyPauseMode(
          family.id,
          until,
          days ? 'Vacation / Pause Mode' : null
        );
        Alert.alert(
          days ? '🌴 Pause Mode On' : '▶️ Family Resumed',
          days
            ? `Streaks & consequences are safely paused for ${days} days.`
            : 'Weekly evaluations are active again.'
        );
      } catch {
        Alert.alert('Error', 'Could not update pause mode.');
      } finally {
        setPausing(false);
      }
    },
    [family?.id]
  );

  const handleInviteCoParent = useCallback(async () => {
    if (!family?.id) return;
    setInviting(true);
    try {
      const invite = await createCoParentInvite(family.id);
      setInviteCode(invite.code);
      await Share.share({
        title: 'Join our ChoreQuest Family!',
        message: `Join ${invite.familyName} on ChoreQuest! Open the app, sign up, and tap "Join with Invite Code" using code: ${invite.code} (valid for 48 hours).`,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Could not create invite code.';
      Alert.alert('Error', message);
    } finally {
      setInviting(false);
    }
  }, [family?.id]);

  const handleExportData = useCallback(async () => {
    if (!family || !user) return;
    setExporting(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`${getFunctionsBaseUrl()}/exportFamilyData`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ familyId: family.id }),
      });

      if (response.ok) {
        const json = await response.json();
        await Share.share({
          title: 'ChoreQuest Family Data Export',
          message: JSON.stringify(json, null, 2),
        });
      } else {
        Alert.alert('Error', 'Could not export data.');
      }
    } catch {
      Alert.alert('Error', 'Export failed. Try again.');
    } finally {
      setExporting(false);
    }
  }, [family, user]);

  const handleDeleteAccount = useCallback(() => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your family account and all data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Are you absolutely sure?',
              'Confirm permanent deletion of your family account.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, Delete',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      const token = await auth.currentUser?.getIdToken();
                      const res = await fetch(`${getFunctionsBaseUrl()}/deleteFamilyAccount`, {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({ familyId: family?.id, confirmText: 'DELETE' }),
                      });
                      if (!res.ok) {
                        Alert.alert('Error', 'Could not delete account.');
                        return;
                      }
                      await signOut().catch(() => undefined);
                      clearFamily();
                      clearAuth();
                      Alert.alert('Account Deleted', 'Your account has been deleted.');
                      router.replace('/(auth)/login');
                    } catch {
                      Alert.alert('Error', 'Could not delete account.');
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  }, [family, clearFamily, clearAuth, router]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    router.replace('/(auth)/login');
  }, [router]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Settings</Text>

        {/* Family Section */}
        <Text style={styles.sectionLabel}>FAMILY</Text>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Family Name</Text>
          <Text style={styles.cardValue}>{family?.familyName ?? 'Unknown'}</Text>
        </View>
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push('/(parent)/children/create' as never)}
        >
          <Text style={styles.cardLabel}>Add another child</Text>
          <Text style={styles.cardArrow}>→</Text>
        </TouchableOpacity>

        {/* Invite Co-Parent */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => void handleInviteCoParent()}
          disabled={inviting}
        >
          <View style={styles.cardTextCol}>
            <Text style={styles.cardLabel}>Invite Co-Parent / Partner</Text>
            <Text style={styles.cardHint}>
              {inviteCode
                ? `Active join code: ${inviteCode} (valid 48h)`
                : 'Generate a 6-character code so both parents join the Family Podium'}
            </Text>
          </View>
          {inviting ? (
            <ActivityIndicator size="small" color={colors.navy900} />
          ) : (
            <Text style={styles.cardArrow}>🔗</Text>
          )}
        </TouchableOpacity>

        {/* Vacation / Pause Mode */}
        <Text style={styles.sectionLabel}>VACATION / PAUSE MODE</Text>
        <View style={styles.pauseCard}>
          <Text style={styles.cardLabel}>
            {isPaused
              ? `🌴 Paused until ${family?.pausedUntil?.toDate().toLocaleDateString()}`
              : 'Pause Streaks & Consequences'}
          </Text>
          <Text style={styles.cardHint}>
            Going on vacation or dealing with a sick week? Freeze weekly &amp; monthly evaluations so kids never lose streaks unfairly.
          </Text>
          <View style={styles.pauseButtonsRow}>
            {isPaused ? (
              <TouchableOpacity
                style={[styles.pauseBtn, styles.resumeBtn]}
                disabled={pausing}
                onPress={() => void handlePauseFamily(null)}
              >
                <Text style={styles.resumeBtnText}>▶️ Resume Family</Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.pauseBtn}
                  disabled={pausing}
                  onPress={() => void handlePauseFamily(7)}
                >
                  <Text style={styles.pauseBtnText}>🌴 Pause 1 Week</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.pauseBtn}
                  disabled={pausing}
                  onPress={() => void handlePauseFamily(14)}
                >
                  <Text style={styles.pauseBtnText}>✈️ Pause 2 Weeks</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* Preferences */}
        <Text style={styles.sectionLabel}>PREFERENCES</Text>
        <View style={styles.card}>
          <View style={styles.cardTextCol}>
            <Text style={styles.cardLabel}>Confirm Consequences First</Text>
            <Text style={styles.cardHint}>
              Review &amp; approve missed-target consequences before they activate
            </Text>
          </View>
          <Switch
            value={confirmConsequences}
            onValueChange={handleToggleConfirmConsequences}
            trackColor={{ true: colors.navy900, false: colors.navy50 }}
            thumbColor={colors.white}
          />
        </View>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Family Leaderboard</Text>
          <Switch
            value={leaderboardEnabled}
            onValueChange={handleToggleLeaderboard}
            trackColor={{ true: colors.navy900, false: colors.navy50 }}
            thumbColor={colors.white}
          />
        </View>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Push Notifications</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={handleToggleNotifications}
            trackColor={{ true: colors.navy900, false: colors.navy50 }}
            thumbColor={colors.white}
          />
        </View>

        {/* Data */}
        <Text style={styles.sectionLabel}>YOUR DATA</Text>
        <TouchableOpacity style={styles.card} onPress={handleExportData} disabled={exporting}>
          <Text style={styles.cardLabel}>Export family data</Text>
          {exporting ? (
            <ActivityIndicator size="small" color={colors.navy900} />
          ) : (
            <Text style={styles.cardArrow}>↓</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={[styles.card, styles.dangerCard]} onPress={handleDeleteAccount}>
          <Text style={styles.dangerLabel}>Delete account</Text>
          <Text style={styles.dangerArrow}>→</Text>
        </TouchableOpacity>

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>ChoreQuest v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ink50 },
  content: { padding: 16, paddingBottom: 100 },
  heading: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: colors.navy900,
    marginBottom: 20,
  },
  sectionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: colors.ink400,
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
  },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  cardTextCol: {
    flex: 1,
  },
  cardLabel: { fontFamily: 'Inter_500Medium', fontSize: 16, color: colors.ink950 },
  cardHint: { fontFamily: 'Inter_400Regular', fontSize: 12, color: colors.ink600, marginTop: 2 },
  cardValue: { fontFamily: 'Inter_400Regular', fontSize: 15, color: colors.ink600 },
  cardArrow: { fontSize: 18, color: colors.ink400 },
  pauseCard: {
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    gap: 8,
  },
  pauseButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  pauseBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.warningLight,
    alignItems: 'center',
  },
  pauseBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: colors.amber,
  },
  resumeBtn: {
    backgroundColor: colors.successLight,
  },
  resumeBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: colors.success,
  },
  dangerCard: { borderWidth: 1, borderColor: colors.dangerLight },
  dangerLabel: { fontFamily: 'Inter_500Medium', fontSize: 16, color: colors.danger },
  dangerArrow: { fontSize: 18, color: colors.danger },
  signOutButton: {
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.navy50,
    alignItems: 'center',
  },
  signOutText: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: colors.navy900 },
  version: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: colors.ink400,
    textAlign: 'center',
    marginTop: 24,
  },
});
