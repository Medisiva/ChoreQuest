// Child mode playful floating tab dock
// 5 kid-friendly tabs: Home, Quests, Prizes, Ranks, Me
// Colorful pill highlights, crisp Nunito labels, large tap targets.

import { Tabs } from 'expo-router';
import { Text, StyleSheet, View } from 'react-native';
import { colors, radius, shadows } from '../../src/constants/tokens';

const TAB_THEME = {
  home: { active: colors.goldDeep, bg: colors.warningLight },
  tasks: { active: colors.orangeDeep, bg: colors.hobbiesLight },
  rewards: { active: colors.purpleDeep, bg: colors.learningLight },
  leaderboard: { active: colors.royalBlue, bg: colors.householdLight },
  profile: { active: colors.oceanBlueDark, bg: colors.skyLight },
} as const;

type ChildTabIconProps = {
  emoji: string;
  label: string;
  focused: boolean;
  activeColor: string;
  activeBg: string;
};

function ChildTabItem({
  emoji,
  label,
  focused,
  activeColor,
  activeBg,
}: ChildTabIconProps) {
  return (
    <View
      style={[
        styles.pill,
        focused && { backgroundColor: activeBg },
      ]}
    >
      <Text style={[styles.emoji, focused && styles.emojiActive]}>{emoji}</Text>
      <Text
        style={[
          styles.label,
          { color: focused ? activeColor : colors.ink400 },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

export default function ChildLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <ChildTabItem
              emoji="⭐"
              label="Home"
              focused={focused}
              activeColor={TAB_THEME.home.active}
              activeBg={TAB_THEME.home.bg}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Quests',
          tabBarIcon: ({ focused }) => (
            <ChildTabItem
              emoji="🗺️"
              label="Quests"
              focused={focused}
              activeColor={TAB_THEME.tasks.active}
              activeBg={TAB_THEME.tasks.bg}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="rewards"
        options={{
          title: 'Prizes',
          tabBarIcon: ({ focused }) => (
            <ChildTabItem
              emoji="🎁"
              label="Prizes"
              focused={focused}
              activeColor={TAB_THEME.rewards.active}
              activeBg={TAB_THEME.rewards.bg}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="leaderboard"
        options={{
          title: 'Ranks',
          tabBarIcon: ({ focused }) => (
            <ChildTabItem
              emoji="🏆"
              label="Ranks"
              focused={focused}
              activeColor={TAB_THEME.leaderboard.active}
              activeBg={TAB_THEME.leaderboard.bg}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Me',
          tabBarIcon: ({ focused }) => (
            <ChildTabItem
              emoji="😊"
              label="Me"
              focused={focused}
              activeColor={TAB_THEME.profile.active}
              activeBg={TAB_THEME.profile.bg}
            />
          ),
        }}
      />
      {/* Hidden route — navigable via Ask a Parent CTA */}
      <Tabs.Screen name="requests" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    height: 70,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderTopWidth: 0,
    borderWidth: 2,
    borderColor: colors.skyLight,
    paddingHorizontal: 6,
    paddingBottom: 6,
    paddingTop: 6,
    ...shadows.elevation3,
  },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.lg,
    minWidth: 58,
  },
  emoji: {
    fontSize: 20,
    lineHeight: 24,
  },
  emojiActive: {
    fontSize: 22,
  },
  label: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    marginTop: 2,
  },
});
