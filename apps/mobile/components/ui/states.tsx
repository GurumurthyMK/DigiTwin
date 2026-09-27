import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Inbox, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { radius, spacing } from '@/constants/tokens';
import { useColors } from '@/lib/theme';
import { Button } from './button';

function Shell({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: React.ReactNode }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={styles.base}>
      <View style={styles.icon}>
        <Icon size={20} color={c.muted} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.desc}>{description}</Text>
      {action}
    </View>
  );
}

export function EmptyState({ title = 'Nothing here yet', description = 'When there is something to show, it will appear here.', actionLabel, onAction }: { title?: string; description?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <Shell
      icon={Inbox}
      title={title}
      description={description}
      action={actionLabel ? <View style={stylesStatic.cta}><Button title={actionLabel} variant="secondary" size="sm" onPress={onAction} /></View> : undefined}
    />
  );
}

export function ErrorState({ title = 'Something went wrong', description = 'Check your connection and try again.', onRetry }: { title?: string; description?: string; onRetry?: () => void }) {
  return (
    <Shell
      icon={TriangleAlert}
      title={title}
      description={description}
      action={onRetry ? <View style={stylesStatic.cta}><Button title="Try again" variant="secondary" size="sm" onPress={onRetry} /></View> : undefined}
    />
  );
}

const stylesStatic = StyleSheet.create({
  cta: { marginTop: spacing.lg },
});

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    base: {
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.borderDefault,
      borderRadius: radius.xl,
      backgroundColor: c.wash,
      padding: spacing.xxxl,
      alignItems: 'center',
    },
    icon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: c.wash,
      borderWidth: 1,
      borderColor: c.borderDefault,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { color: c.ink, fontSize: 15, fontWeight: '600', marginTop: spacing.lg },
    desc: { color: c.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6 },
  });
}
