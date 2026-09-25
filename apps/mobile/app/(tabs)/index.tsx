import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { ArrowRight, CheckCircle2, Circle, Flame } from 'lucide-react-native';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { Card, CardDescription, CardTitle, GlassCard } from '@/components/ui/card';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Enter } from '@/components/motion/entrance';
import { insight, opportunities, skills, student, todayPlan } from '@/constants/placeholders';
import { colors, spacing } from '@/constants/tokens';

export default function Home() {
  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow="Tuesday · Week 14"
        title={`Good evening, ${student.name.split(' ')[0]}.`}
        description="38% toward AI Engineer. Two sessions left — starting with gradient descent."
      />

      <Enter>
        <GlassCard>
          <Badge tone="brand" label="Current goal" />
          <Text style={styles.goal}>Become an AI Engineer</Text>
          <Text style={styles.sub}>{student.timeline} timeline · Phase 2 of 4</Text>
          <View style={styles.ringRow}>
            <ProgressRing value={student.progress} />
            <View style={styles.ringMeta}>
              <Progress value={student.progress} label="Goal progress" />
              <View style={styles.streak}>
                <Flame size={13} color={colors.warning} />
                <Text style={styles.streakText}>{student.streak}-day streak</Text>
              </View>
            </View>
          </View>
          <Button title="Continue studying" />
        </GlassCard>
      </Enter>

      <Enter delay={60}>
        <Card style={styles.card}>
          <CardTitle>Up next</CardTitle>
          <CardDescription>ML: gradient descent intuition · 55 min</CardDescription>
          <View style={styles.plan}>
            {todayPlan.map((t) => (
              <View key={t.id} style={[styles.row, t.active === true && styles.activeRow]}>
                {t.done ? <CheckCircle2 size={16} color={colors.success} /> : <Circle size={16} color={colors.faint} />}
                <View style={styles.rowBody}>
                  <Text style={[styles.rowTitle, t.done && styles.rowDone]}>{t.title}</Text>
                  <Text style={styles.rowMeta}>{t.meta}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>
      </Enter>

      <Enter delay={120}>
        <Card style={styles.card}>
          <CardTitle>Twin insight</CardTitle>
          <CardDescription>{insight.title}</CardDescription>
          <Text style={styles.insight}>{insight.body}</Text>
        </Card>
      </Enter>

      <Enter delay={160}>
        <Card style={styles.card}>
          <CardTitle>Skills</CardTitle>
          <View style={styles.skills}>
            {skills.map((s) => (
              <View key={s.name} style={styles.skill}>
                <View style={styles.skillHead}>
                  <Text style={styles.skillName}>{s.name}</Text>
                  <Text style={styles.skillPct}>{s.level}%</Text>
                </View>
                <Progress value={s.level} label={`${s.name} proficiency`} />
              </View>
            ))}
          </View>
        </Card>
      </Enter>

      <Enter delay={200}>
        <Card style={styles.card}>
          <View style={styles.splitHead}>
            <CardTitle>Top match</CardTitle>
            <Link href="/opportunities" accessibilityLabel="View all opportunities">
              <View style={styles.linkRow}>
                <Text style={styles.link}>All</Text>
                <ArrowRight size={13} color={colors.brand} />
              </View>
            </Link>
          </View>
          <Text style={styles.match}>{opportunities[0].match}% · {opportunities[0].title}</Text>
          <Text style={styles.sub}>{opportunities[0].meta}</Text>
        </Card>
      </Enter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.lg },
  goal: { color: colors.ink, fontSize: 21, fontWeight: '700', marginTop: spacing.sm },
  sub: { color: colors.muted, fontSize: 13, marginTop: 4 },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginVertical: spacing.lg },
  ringMeta: { flex: 1, gap: 8 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  streakText: { color: colors.muted, fontSize: 12 },
  plan: { marginTop: spacing.md, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 8, borderRadius: 10 },
  activeRow: { backgroundColor: colors.brandMuted },
  rowBody: { flex: 1 },
  rowTitle: { color: colors.ink, fontSize: 13.5, fontWeight: '500' },
  rowDone: { color: colors.faint, textDecorationLine: 'line-through' },
  rowMeta: { color: colors.faint, fontSize: 12, marginTop: 1 },
  insight: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  skills: { marginTop: spacing.md, gap: spacing.lg },
  skill: { gap: 6 },
  skillHead: { flexDirection: 'row', justifyContent: 'space-between' },
  skillName: { color: colors.ink, fontSize: 13.5, fontWeight: '500' },
  skillPct: { color: colors.muted, fontSize: 12 },
  splitHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  link: { color: '#B9B0FF', fontSize: 13, fontWeight: '600' },
  match: { color: colors.ink, fontSize: 14, fontWeight: '600', marginTop: 8 },
});
