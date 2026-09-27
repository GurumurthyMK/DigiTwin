import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { BackHeader } from '@/components/shell/back-header';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { Enter } from '@/components/motion/entrance';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AppNotification } from '@/lib/ecosystem-types';
import { spacing, type ThemeColors } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

export default function Notifications() {
  const c = useColors();
  const styles = useMemo(() => getStyles(c), [c]);
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: ['notifications-full'],
    queryFn: () => api.get<AppNotification[]>('/api/v1/notifications', token),
  });
  const read = useMutation({
    mutationFn: (id: number) => api.patch(`/api/v1/notifications/${id}/read`, {}, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-full'] });
      void queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });
  const readAll = useMutation({
    mutationFn: () => api.post('/api/v1/notifications/read-all', {}, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-full'] });
      void queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });

  if (list.isLoading) {
    return (
      <Screen>
        <BackHeader title="Notifications" />
        <SkeletonCard />
      </Screen>
    );
  }
  if (list.isError || !list.data) {
    return (
      <Screen>
        <BackHeader title="Notifications" />
        <ErrorState onRetry={() => list.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <BackHeader title="Notifications" />
      <ScreenHeader eyebrow="Signals" title="Inbox" description="Deadlines, roadmap changes and Twin updates — never twice." />
      {list.data.length === 0 ? (
        <EmptyState title="All caught up" description="Matches, deadlines and Twin updates will land here." />
      ) : (
        <View style={styles.list}>
          <Button title="Mark all read" variant="secondary" size="sm" loading={readAll.isPending} onPress={() => readAll.mutate()} />
          {list.data.map((n, i) => (
            <Enter key={n.id} delay={Math.min(i, 5) * 40}>
              <Card style={n.read_at === null ? styles.unread : undefined}>
                <Badge tone="neutral" label={n.kind} />
                <Text style={styles.title}>{n.title}</Text>
                {n.body ? <Text style={styles.body}>{n.body}</Text> : null}
                <Text style={styles.meta}>{n.created_at.slice(0, 16).replace('T', ' ')}</Text>
                {n.read_at === null && (
                  <View style={styles.cta}>
                    <Button title="Mark read" variant="ghost" size="sm" loading={read.isPending} onPress={() => read.mutate(n.id)} />
                  </View>
                )}
              </Card>
            </Enter>
          ))}
        </View>
      )}
    </Screen>
  );
}

const getStyles = (c: ThemeColors) => StyleSheet.create({
  list: { gap: spacing.md },
  unread: { borderColor: c.brand },
  title: { color: c.ink, fontSize: 14, fontWeight: '600', marginTop: 8 },
  body: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  meta: { color: c.faint, fontSize: 11.5, marginTop: 6 },
  cta: { marginTop: 8, flexDirection: 'row' },
});
