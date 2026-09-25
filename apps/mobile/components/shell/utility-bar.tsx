import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { Avatar } from '@/components/ui/avatar';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/lib/auth-store';
import { colors, spacing } from '@/constants/tokens';

/** Persistent top utility bar: wordmark, notifications placeholder, profile entry. */
export function UtilityBar() {
  const { notify } = useToast();
  const user = useAuth((s) => s.user);
  return (
    <View style={styles.base}>
      <Text style={styles.wordmark}>DigiTwin</Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          onPress={() => notify({ title: 'No new notifications', description: 'Notification center arrives in Phase 5.', tone: 'info' })}
          hitSlop={10}
          style={styles.bell}
        >
          <Bell size={18} color={colors.muted} />
        </Pressable>
        <Link href="/profile" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel="Open profile">
            <Avatar name={user?.display_name ?? 'Student'} size={32} />
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, marginBottom: spacing.sm },
  wordmark: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bell: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: colors.borderDefault },
});
