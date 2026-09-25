import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Circle, Lock } from 'lucide-react-native';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { SegmentedControl } from '@/components/ui/tabs';
import { Enter } from '@/components/motion/entrance';
import { useState } from 'react';
import { phases } from '@/constants/placeholders';
import { colors, spacing } from '@/constants/tokens';

const toneFor = (s: string): 'success' | 'brand' | 'neutral' =>
  s === 'Complete' ? 'success' : s === 'In progress' ? 'brand' : 'neutral';

export default function Roadmap() {
  const [scope, setScope] = useState<'phases' | 'skills'>('phases');
  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow="Trajectory · AI Engineer"
        title="Roadmap"
        description="Structural preview — generation and adaptation arrive in Phase 3."
      />
      <SegmentedControl
        label="Roadmap view"
        value={scope}
        onChange={setScope}
        options={[
          { value: 'phases', label: 'Phases' },
          { value: 'skills', label: 'Skills' },
        ]}
      />
      <View style={{ height: spacing.lg }} />
      {scope === 'phases' ? (
        <View style={styles.list}>
          {phases.map((p, i) => (
            <Enter key={p.id} delay={i * 60}>
              <Card>
                <View style={styles.head}>
                  {p.status === 'Complete' ? (
                    <CheckCircle2 size={18} color={colors.success} />
                  ) : p.status === 'In progress' ? (
                    <Circle size={18} color={colors.brand} />
                  ) : (
                    <Lock size={18} color={colors.faint} />
                  )}
                  <View style={styles.headBody}>
                    <Text style={styles.phase}>Phase {i + 1}</Text>
                    <Text style={styles.title}>{p.title}</Text>
                    <Text style={styles.meta}>{p.meta}</Text>
                  </View>
                  <Badge tone={toneFor(p.status)} label={p.status} />
                </View>
                <View style={styles.bar}>
                  <Progress value={p.progress} label={`${p.title} progress`} />
                  <Text style={styles.pct}>{p.progress}%</Text>
                </View>
              </Card>
            </Enter>
          ))}
        </View>
      ) : (
        <Card>
          <Text style={styles.title}>Python → Math → Statistics → Core ML → Deep Learning</Text>
          <Text style={styles.meta}>Interactive graph arrives in Phase 3.</Text>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  head: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  headBody: { flex: 1 },
  phase: { color: colors.faint, fontSize: 11.5, fontWeight: '600', textTransform: 'uppercase' },
  title: { color: colors.ink, fontSize: 16, fontWeight: '600', marginTop: 2 },
  meta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: spacing.md },
  pct: { color: colors.muted, fontSize: 12 },
});
