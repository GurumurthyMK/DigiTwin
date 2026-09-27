import { useMemo, useState } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { BrainCircuit } from 'lucide-react-native';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Card, CardDescription, CardTitle, GlassCard } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { Enter } from '@/components/motion/entrance';
import { useTwin } from '@/lib/query';
import { ApiError } from '@/lib/api';
import { spacing, type ThemeColors } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

export default function Twin() {
  const c = useColors();
  const styles = useMemo(() => getStyles(c), [c]);
  const router = useRouter();
  const twinQuery = useTwin();
  const [expanded, setExpanded] = useState<number | null>(null);

  if (twinQuery.isLoading) {
    return (
      <Screen>
        <UtilityBar />
        <ScreenHeader eyebrow="State layer" title="Digital Twin" />
        <SkeletonCard />
      </Screen>
    );
  }

  if (twinQuery.isError || !twinQuery.data) {
    const err = twinQuery.error;
    const missing = err instanceof ApiError && err.status === 404;
    return (
      <Screen>
        <UtilityBar />
        <ScreenHeader eyebrow="State layer" title="Digital Twin" />
        {missing ? (
          <EmptyState title="No Twin yet" description="Complete the guided setup to assemble your initial state." actionLabel="Start onboarding" onAction={() => router.push('/(onboarding)/onboarding')} />
        ) : (
          <ErrorState onRetry={() => twinQuery.refetch()} />
        )}
      </Screen>
    );
  }

  const { twin: t, skills, goal, education } = twinQuery.data;

  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow={`State layer · ${t.builder}`}
        title="Digital Twin"
        description="Built from onboarding. Every belief links to evidence."
      />
      <Enter>
        <GlassCard>
          <View style={styles.head}>
            <View style={styles.mark}>
              <BrainCircuit size={18} color="#fff" />
            </View>            <View style={styles.headBody}>
              <Text style={styles.title}>{goal ? `Becoming ${goal.target_role}` : 'Goal not set'}</Text>
              <Text style={styles.meta}>
                {education ? `${education.degree} · ${education.department}` : ''} · {t.weekly_capacity_hours}h/week
              </Text>
            </View>
            <Badge tone="success" label={t.stage} />
          </View>
          <View style={styles.why}>
            <Text style={styles.whyText}><Text style={styles.strong}>Why this stage: </Text>{t.stage_explanation}</Text>
          </View>
          <View style={styles.skills}>
            {skills.map((s) => {
              const open = expanded === s.id;
              return (
                <View key={s.id} style={styles.skill}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${s.name}, ${s.band}. Show evidence`}
                    accessibilityState={{ expanded: open }}
                    onPress={() => setExpanded(open ? null : s.id)}
                  >
                    <View style={styles.skillHead}>
                      <Text style={styles.skillName}>{s.name}</Text>
                      <Badge tone={s.band === 'strong' ? 'success' : s.band === 'developing' ? 'brand' : 'warning'} label={s.band} />
                    </View>
                    <Progress value={s.confidence} label={`${s.name} confidence`} />
                    <Text style={styles.whyLink}>{open ? 'Hide evidence' : 'Why? Show evidence'}</Text>
                  </Pressable>
                  {open && (
                    <View style={styles.evidence}>
                      {s.evidence.map((e, i) => (
                        <Text key={i} style={styles.evidenceText}>• {e}</Text>
                      ))}
                      <Text style={styles.evidenceMeta}>Evidence confidence: {s.evidence_confidence}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </GlassCard>
      </Enter>

      <Enter delay={70}>
        <Card style={styles.card}>
          <CardTitle>Pace · {t.pace.verdict === 'on_track' ? 'sustainable' : 'tight'}</CardTitle>
          <CardDescription>{t.pace.required_weekly_hours}h/week needed</CardDescription>
          <Text style={styles.body}>{t.pace.explanation}</Text>
        </Card>
      </Enter>

      <Enter delay={110}>
        <Card style={styles.card}>
          <CardTitle>Development areas</CardTitle>
          <View style={styles.areas}>
            {t.development_areas.map((d) => (
              <View key={d.skill} style={styles.area}>
                <Text style={styles.areaTitle}>{d.skill} <Text style={styles.areaPct}>{d.confidence}%</Text></Text>
                <Text style={styles.body}>{d.reason}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.body}>{t.interests_note}</Text>
          <Link href="/(onboarding)/onboarding" asChild>
            <Button title="Refresh state via setup" variant="secondary" size="sm" />
          </Link>
        </Card>
      </Enter>
    </Screen>
  );
}

const getStyles = (c: ThemeColors) => StyleSheet.create({
  card: { marginTop: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' },
  headBody: { flex: 1 },
  title: { color: c.ink, fontSize: 16, fontWeight: '600' },
  meta: { color: c.muted, fontSize: 13, marginTop: 2 },
  why: { marginTop: spacing.md, borderWidth: 1, borderColor: c.borderSubtle, borderRadius: 10, padding: 12, backgroundColor: c.wash },
  whyText: { color: c.muted, fontSize: 13, lineHeight: 19 },
  strong: { color: c.ink, fontWeight: '600' },
  skills: { marginTop: spacing.lg, gap: spacing.lg },
  skill: { gap: 6 },
  skillHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  skillName: { color: c.ink, fontSize: 13.5, fontWeight: '500' },
  whyLink: { color: c.faint, fontSize: 12, marginTop: 4, textDecorationLine: 'underline' },
  evidence: { marginTop: 6, borderTopWidth: 1, borderTopColor: c.borderSubtle, paddingTop: 8, gap: 4 },
  evidenceText: { color: c.muted, fontSize: 12.5, lineHeight: 18 },
  evidenceMeta: { color: c.faint, fontSize: 12 },
  body: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  areas: { marginTop: spacing.md, gap: 10 },
  area: { borderWidth: 1, borderColor: c.borderSubtle, borderRadius: 10, padding: 12, backgroundColor: c.wash },
  areaTitle: { color: c.ink, fontSize: 13.5, fontWeight: '600' },
  areaPct: { color: c.faint, fontWeight: '400' },
});
