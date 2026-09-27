import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react-native';
import { Avatar } from '@/components/ui/avatar';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { spacing } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

/** Persistent top utility bar: wordmark, live notifications, profile entry. */
export function UtilityBar() {
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const mode = useAuth((s) => s.mode);
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const queryClient = useQueryClient();
  const router = useRouter();

  // Derived digest on shell mount — deadlines, missed work.
  useEffect(() => {
    if (!token) return;
    api.post('/api/v1/notifications/digest', {}, token)
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
        void queryClient.invalidateQueries({ queryKey: ['unread-count'] });
      })
      .catch(() => {});
  }, [token, queryClient]);

  const count = useQuery({
    queryKey: ['unread-count'],
    queryFn: () => api.get<{ unread: number }>('/api/v1/notifications/unread-count', token),
    enabled: !!token,
    refetchInterval: 60_000,
  });
  const unread = count.data?.unread ?? 0;

  return (
    <View style={styles.base}>
      <View style={styles.brandRow}>
        <Text style={styles.wordmark}>DigiTwin</Text>
        {mode === 'demo' && (
          <View style={styles.demoPill} accessibilityLabel="Offline demo mode">
            <Text style={styles.demoPillText}>Demo</Text>
          </View>
        )}
      </View>
      <View style={styles.actions}>
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
            onPress={() => router.push('/notifications')}
            hitSlop={10}
            style={styles.bell}
          >
            <Bell size={18} color={c.muted} />
          </Pressable>
          {unread > 0 && (
            <View style={styles.dot} pointerEvents="none">
              <Text style={styles.dotText}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          )}
        </View>
        <Link href="/profile" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel="Open profile">
            <Avatar name={user?.display_name ?? 'Student'} size={32} />
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, marginBottom: spacing.sm },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    wordmark: { color: c.ink, fontSize: 16, fontWeight: '700' },
    demoPill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: c.brandMuted, borderWidth: 1, borderColor: c.brand },
    demoPillText: { color: c.brand, fontSize: 10.5, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    bell: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: c.wash, borderWidth: 1, borderColor: c.borderDefault },
    dot: { position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
    dotText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  });
}
