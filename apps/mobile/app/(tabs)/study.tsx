import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Circle } from 'lucide-react-native';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Enter } from '@/components/motion/entrance';
import { todayPlan } from '@/constants/placeholders';
import { colors, spacing } from '@/constants/tokens';

export default function Study() {
  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow="Execution · 3h available"
        title="Today"
        description="Adaptive sequence. Completion and rescheduling arrive in Phase 4."
      />
      <Enter>
        <Card>
          <CardTitle>Today · 3 hours</CardTitle>
          <CardDescription>Sequence adapts to your energy</CardDescription>
          <View style={styles.list}>
            {todayPlan.map((t) => (
              <View key={t.id} style={styles.row}>
                {t.done ? <CheckCircle2 size={16} color={colors.success} /> : <Circle size={16} color={colors.faint} />}
                <View style={styles.body}>
                  <Text style={styles.title}>{t.title}</Text>
                  <Text style={styles.meta}>{t.meta}</Text>
                </View>
                <Button title={t.done ? 'Review' : 'Start'} variant="ghost" size="sm" />
              </View>
            ))}
          </View>
          <View style={styles.cta}>
            <Button title="Start session" />
          </View>
        </Card>
      </Enter>
      <Enter delay={80}>
        <Card style={styles.card}>
          <CardTitle>This week</CardTitle>
          <CardDescription>58% of goal · 7h 20m focused</CardDescription>
          <View style={styles.week}>
            <Progress value={58} label="Weekly goal progress" />
          </View>
        </Card>
      </Enter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.lg },
  list: { marginTop: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  body: { flex: 1 },
  title: { color: colors.ink, fontSize: 13.5, fontWeight: '500' },
  meta: { color: colors.faint, fontSize: 12, marginTop: 1 },
  cta: { marginTop: spacing.lg },
  week: { marginTop: spacing.md },
});
