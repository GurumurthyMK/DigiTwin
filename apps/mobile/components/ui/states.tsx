import { StyleSheet, Text, View } from 'react-native';
import { Inbox, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/tokens';
import { Button } from './button';

function Shell({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: React.ReactNode }) {
  return (
    <View style={styles.base}>
      <View style={styles.icon}>
        <Icon size={20} color={colors.muted} />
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
      action={actionLabel ? <View style={styles.cta}><Button title={actionLabel} variant="secondary" size="sm" onPress={onAction} /></View> : undefined}
    />
  );
}

export function ErrorState({ title = 'Something went wrong', description = 'Check your connection and try again.', onRetry }: { title?: string; description?: string; onRetry?: () => void }) {
  return (
    <Shell
      icon={TriangleAlert}
      title={title}
      description={description}
      action={onRetry ? <View style={styles.cta}><Button title="Try again" variant="secondary" size="sm" onPress={onRetry} /></View> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderDefault,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(255,255,255,0.02)',
    padding: spacing.xxxl,
    alignItems: 'center',
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: colors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.ink, fontSize: 15, fontWeight: '600', marginTop: spacing.lg },
  desc: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6 },
  cta: { marginTop: spacing.lg },
});
