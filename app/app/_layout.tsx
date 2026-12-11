// S1-08: Root _layout.tsx — auth-gated navigation router + global store wiring.
// If auth loading: show splash.
// If not authenticated: redirect to /(auth)/login.
// If authenticated with no family profile yet: redirect to /(onboarding).
// If authenticated with family: subscribe to stores and redirect to /profiles.

import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/stores/authStore';
import { useFamilyStore } from '../src/stores/familyStore';
import { useTaskStore } from '../src/stores/taskStore';
import { useRequestStore } from '../src/stores/requestStore';
import { useRewardStore } from '../src/stores/rewardStore';
import { useChildSessionStore } from '../src/stores/childSessionStore';
import { initializeFirebase } from '../src/services/firebase';
import { registerForPushNotifications } from '../src/services/notifications';
import { useNetworkStatus } from '../src/hooks/useNetworkStatus';
import OfflineBanner from '../src/components/shared/OfflineBanner';
import { colors } from '../src/constants/tokens';

function RootLayoutNav() {
  const router = useRouter();
  const segments = useSegments();
  const { user, parentProfile, loading, initialize } = useAuthStore();
  const subscribeToFamily = useFamilyStore((s) => s.subscribeToFamily);
  const clearFamily = useFamilyStore((s) => s.clearFamily);
  const subscribeToTasks = useTaskStore((s) => s.subscribeToTasks);
  const clearTasks = useTaskStore((s) => s.clearTasks);
  const subscribeToRequests = useRequestStore((s) => s.subscribeToRequests);
  const clearRequests = useRequestStore((s) => s.clearRequests);
  const subscribeToRewards = useRewardStore((s) => s.subscribeToRewards);
  const clearRewards = useRewardStore((s) => s.clearRewards);
  const setupBackgroundListener = useChildSessionStore((s) => s.setupBackgroundListener);
  const endSession = useChildSessionStore((s) => s.endSession);
  const { isOnline } = useNetworkStatus();

  // Initialize Firebase ONCE
  useEffect(() => {
    void initializeFirebase();
  }, []);

  // Subscribe to auth state ONCE
  useEffect(() => {
    const unsubscribe = initialize();
    return unsubscribe;
  }, [initialize]);

  // Monitor app backgrounding for child PIN session expiry
  useEffect(() => {
    return setupBackgroundListener();
  }, [setupBackgroundListener]);

  // Subscribe to family, tasks, requests, and rewards stores once authenticated with a family
  useEffect(() => {
    const familyId = parentProfile?.familyAccountId;
    if (!user || !familyId) {
      clearFamily();
      clearTasks();
      clearRequests();
      clearRewards();
      endSession();
      return;
    }

    const unsubFamily = subscribeToFamily(familyId, user.uid);
    const unsubTasks = subscribeToTasks(familyId);
    const unsubRequests = subscribeToRequests(familyId);
    const unsubRewards = subscribeToRewards(familyId);

    void registerForPushNotifications(familyId, user.uid).catch((err: unknown) => {
      console.warn('[Notifications] Registration skipped:', err);
    });

    return () => {
      unsubFamily();
      unsubTasks();
      unsubRequests();
      unsubRewards();
    };
  }, [
    user,
    parentProfile?.familyAccountId,
    subscribeToFamily,
    subscribeToTasks,
    subscribeToRequests,
    subscribeToRewards,
    clearFamily,
    clearTasks,
    clearRequests,
    clearRewards,
    endSession,
  ]);

  // Auth-gated routing
  useEffect(() => {
    if (loading) return;

    const firstSegment = segments[0] as string | undefined;
    const inAuthGroup = firstSegment === '(auth)';
    const inOnboardingGroup = firstSegment === '(onboarding)';
    const isRootIndex = !firstSegment;

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && !parentProfile && !inOnboardingGroup) {
      router.replace('/(onboarding)');
    } else if (user && parentProfile && (inAuthGroup || inOnboardingGroup || isRootIndex)) {
      router.replace('/profiles');
    }
  }, [user, parentProfile, loading, segments, router]);

  if (loading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.white} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <OfflineBanner isOnline={isOnline} />
      <Slot />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.white} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <RootLayoutNav />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  splash: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.navy900,
  },
});
