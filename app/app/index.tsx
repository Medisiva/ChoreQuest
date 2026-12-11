// Root route — displays splash indicator while RootLayout handles auth-gated redirect.
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { colors } from '../src/constants/tokens';

export default function IndexScreen() {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.white} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.navy900,
  },
});
