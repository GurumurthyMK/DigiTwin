import { StyleSheet, Text, View } from 'react-native';
import { BrainCircuit } from 'lucide-react-native';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { Card, CardDescription, CardTitle, GlassCard } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Enter } from '@/components/motion/entrance';
import { insight, skills } from '@/constants/placeholders';
import { colors, spacing } from '@/constants/tokens';

export default function Twin() {
  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow="State layer · updated 2h ago"
        title="Digital Twin"
        description="Live state and evidence arrive in Phase 2."
      />
      <Enter>
        <GlassCard>
          <View style={styles.head}>
            <View style={styles.mark}>
              <BrainCircuit size={18} color="#fff" />
            </View>
            <View style={styles.headBody}>
              <Text style={styles.title}>Twin snapshot</Text>
              <Text style={styles.meta}>Alignment 81% · Momentum rising</Text>
            </View>
            <Badge tone="success" label="Healthy" />
          </View>
          <View style={styles.skills}>
            {skills.map((s) => (
              <View key={s.name} style={styles.skill}>
                <View style={styles.skillHead}>
                  <Text style={styles.skillName}>{s.name}</Text>
                  <Text style={styles.skillPct}>{s.level}%</Text>
                </View>
                <Progress value={s.level} label={`${s.name} confidence`} />
              </View>
            ))}
          </View>
        </GlassCard>
      </Enter>
      <Enter delay={80}>
        <Card style={styles.card}>
          <CardTitle>Why DigiTwin thinks this</CardTitle>
          <CardDescription>{insight.title}</CardDescription>
          <Text style={styles.insight}>{insight.body}</Text>
        </Card>
      </Enter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  headBody: { flex: 1 },
  title: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  skills: { marginTop: spacing.lg, gap: spacing.lg },
  skill: { gap: 6 },
  skillHead: { flexDirection: 'row', justifyContent: 'space-between' },
  skillName: { color: colors.ink, fontSize: 13.5, fontWeight: '500' },
  skillPct: { color: colors.muted, fontSize: 12 },
  insight: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
});
