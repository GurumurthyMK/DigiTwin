import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Minus, Plus, X, CheckCircle2 } from 'lucide-react-native';
import { Screen } from '@/components/shell/screen';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Enter } from '@/components/motion/entrance';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { OnboardingPayload } from '@/lib/twin-types';
import { radius, spacing, type ThemeColors } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

type Draft = OnboardingPayload;

const INTERESTS = ['Machine Learning', 'Backend', 'Frontend', 'Data Science', 'DevOps', 'Mobile', 'Security', 'Open Source'];
const WINDOWS = ['early-morning', 'morning', 'afternoon', 'evening', 'late-night'];
const FORMATS = ['video', 'reading', 'practice', 'projects', 'mentorship'];

function useStyles() {
  const c = useColors();
  return { c, styles: useMemo(() => getStyles(c), [c]) };
}

const STEPS = [
  { title: 'Where are you?', desc: 'Your academic reality — the Twin starts here.' },
  { title: 'What can you do?', desc: 'Honest self-assessment; medium-confidence evidence.' },
  { title: 'Where are you going?', desc: 'One clear target. You can evolve it later.' },
  { title: 'What time do you have?', desc: 'Real hours — pace is computed from this.' },
  { title: 'How do you learn?', desc: 'Formats and style shape recommendations.' },
  { title: 'Ready to build your Twin?', desc: 'Review, then assemble your initial state.' },
];

function Chips({ options, selected, onToggle, label }: { options: string[]; selected: string[]; onToggle: (v: string) => void; label: string }) {
  const { styles } = useStyles();
  return (
    <View accessibilityRole="list" accessibilityLabel={label} style={styles.chips}>
      {options.map((o) => {
        const active = selected.includes(o);
        return (
          <Pressable
            key={o}
            accessibilityRole="button"
            accessibilityLabel={o}
            accessibilityState={{ selected: active }}
            onPress={() => onToggle(o)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Stepper({ label, value, step = 1, min = 0, max = 100, suffix = '', onChange }: {
  label: string; value: number; step?: number; min?: number; max?: number; suffix?: string; onChange: (v: number) => void;
}) {
  const { c, styles } = useStyles();
  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} onPress={() => onChange(Math.max(min, value - step))} style={styles.stepBtn}>
          <Minus size={16} color={c.ink} />
        </Pressable>
        <Text style={styles.stepValue}>{value}{suffix}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label}`} onPress={() => onChange(Math.min(max, value + step))} style={styles.stepBtn}>
          <Plus size={16} color={c.ink} />
        </Pressable>
      </View>
    </View>
  );
}

export default function Onboarding() {
  const { c, styles } = useStyles();
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAuth((s) => s.token);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [d, setD] = useState<Draft>({
    education: { university: '', degree: '', department: '', year: 2, semester: 4, subjects: [] },
    skills: [{ name: '', confidence: 50 }],
    goal: { target_role: '', domain: '', outcome: '', timeline_months: 10 },
    current_state: { interests: [], experience_text: '', projects: [] },
    availability: { weekday_hours: 2, weekend_hours: 4, preferred_windows: [] },
    preferences: { learning_formats: [], study_style: '' },
  });

  const mutation = useMutation({
    mutationFn: () =>
      api.post('/api/v1/onboarding/complete', {
        ...d,
        skills: d.skills.filter((s) => s.name.trim()).map((s) => ({ name: s.name.trim(), confidence: s.confidence })),
      }, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['onboarding-status'] });
      void queryClient.invalidateQueries({ queryKey: ['twin'] });
      setDone(true);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not save. Check the API connection and try again.'),
  });

  function validate(s: number): string | null {
    if (s === 0 && (!d.education.university.trim() || !d.education.degree.trim() || !d.education.department.trim()))
      return 'Add your university, degree and department.';
    if (s === 1 && !d.skills.some((x) => x.name.trim())) return 'Add at least one skill.';
    if (s === 2 && !d.goal.target_role.trim()) return 'Name the role you are aiming for.';
    return null;
  }

  function next() {
    const problem = validate(step);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    if (step === STEPS.length - 1) mutation.mutate();
    else setStep((s) => s + 1);
  }

  if (done) {
    return (
      <Screen>
        <View style={styles.success}>
          <View style={styles.successMark}>
            <CheckCircle2 size={30} color="#fff" />
          </View>
          <Text style={styles.successTitle}>Your Twin is live.</Text>
          <Text style={styles.successDesc}>DigiTwin assembled your reality, goals and time into an initial, explainable state.</Text>
          <Button title="Meet your Twin" onPress={() => router.replace('/(tabs)/twin')} />
        </View>
      </Screen>
    );
  }

  const weekly = Math.round((5 * d.availability.weekday_hours + 2 * d.availability.weekend_hours) * 10) / 10;

  return (
    <Screen>
      <Text style={styles.kicker}>DigiTwin setup · Step {step + 1} of {STEPS.length}</Text>
      <Progress value={((step + 1) / STEPS.length) * 100} label="Onboarding progress" />
      <Text style={styles.title}>{STEPS[step].title}</Text>
      <Text style={styles.desc}>{STEPS[step].desc}</Text>
      <Enter key={step}>
        <Card>
          {step === 0 && (
            <View style={styles.gap}>
              <Input label="University" placeholder="IIT Delhi" value={d.education.university} onChangeText={(v) => setD((p) => ({ ...p, education: { ...p.education, university: v } }))} />
              <Input label="Degree" placeholder="B.Tech" value={d.education.degree} onChangeText={(v) => setD((p) => ({ ...p, education: { ...p.education, degree: v } }))} />
              <Input label="Department" placeholder="Computer Science" value={d.education.department} onChangeText={(v) => setD((p) => ({ ...p, education: { ...p.education, department: v } }))} />
              <View style={styles.row2}>
                <View style={styles.flex}><Stepper label="Year" value={d.education.year} min={1} max={8} onChange={(v) => setD((p) => ({ ...p, education: { ...p.education, year: v } }))} /></View>
                <View style={styles.flex}><Stepper label="Semester" value={d.education.semester} min={1} max={16} onChange={(v) => setD((p) => ({ ...p, education: { ...p.education, semester: v } }))} /></View>
              </View>
              <SubjectEditor values={d.education.subjects} onChange={(v) => setD((p) => ({ ...p, education: { ...p.education, subjects: v } }))} />
            </View>
          )}
          {step === 1 && (
            <View style={styles.gap}>
              {d.skills.map((s, i) => (
                <View key={i} style={styles.skillBox}>
                  <View style={styles.skillHead}>
                    <TextInput
                      value={s.name}
                      onChangeText={(v) => setD((p) => ({ ...p, skills: p.skills.map((x, j) => (j === i ? { ...x, name: v } : x)) }))}
                      placeholder="Skill — e.g. Python"
                      placeholderTextColor={c.faint}
                      style={styles.skillInput}
                      accessibilityLabel={`Skill ${i + 1} name`}
                    />
                      {d.skills.length > 1 && (
                        <Pressable accessibilityRole="button" accessibilityLabel={`Remove skill ${i + 1}`} onPress={() => setD((p) => ({ ...p, skills: p.skills.filter((_, j) => j !== i) }))} style={styles.stepBtn}>
                          <X size={15} color={c.muted} />
                        </Pressable>
                      )}
                  </View>
                  <Stepper label="Confidence" value={s.confidence} step={5} suffix="%" onChange={(v) => setD((p) => ({ ...p, skills: p.skills.map((x, j) => (j === i ? { ...x, confidence: v } : x)) }))} />
                </View>
              ))}
              {d.skills.length < 10 && (
                <Pressable accessibilityRole="button" accessibilityLabel="Add another skill" onPress={() => setD((p) => ({ ...p, skills: [...p.skills, { name: '', confidence: 50 }] }))}>
                  <Text style={styles.addLink}>+ Add another skill</Text>
                </Pressable>
              )}
              <Text style={styles.fieldLabel}>Interests</Text>
              <Chips label="Interests" options={INTERESTS} selected={d.current_state.interests} onToggle={(v) => setD((p) => ({ ...p, current_state: { ...p.current_state, interests: p.current_state.interests.includes(v) ? p.current_state.interests.filter((x) => x !== v) : [...p.current_state.interests, v] } }))} />
            </View>
          )}
          {step === 2 && (
            <View style={styles.gap}>
              <Input label="Target role" placeholder="AI Engineer" value={d.goal.target_role} onChangeText={(v) => setD((p) => ({ ...p, goal: { ...p.goal, target_role: v } }))} />
              <Input label="Domain (optional)" placeholder="Machine Learning" value={d.goal.domain ?? ''} onChangeText={(v) => setD((p) => ({ ...p, goal: { ...p.goal, domain: v } }))} />
              <Select label="Timeline" value={String(d.goal.timeline_months)} onValueChange={(v) => setD((p) => ({ ...p, goal: { ...p.goal, timeline_months: Number(v) } }))} options={[{ value: '3', label: '3 months · sprint' }, { value: '6', label: '6 months' }, { value: '10', label: '10 months' }, { value: '12', label: '12 months' }, { value: '18', label: '18 months' }, { value: '24', label: '24 months' }]} />
              <Input label="Desired outcome (optional)" placeholder="Internship-ready portfolio" value={d.goal.outcome ?? ''} onChangeText={(v) => setD((p) => ({ ...p, goal: { ...p.goal, outcome: v } }))} />
            </View>
          )}
          {step === 3 && (
            <View style={styles.gap}>
              <Stepper label="Hours per weekday" value={d.availability.weekday_hours} step={0.5} max={12} suffix="h" onChange={(v) => setD((p) => ({ ...p, availability: { ...p.availability, weekday_hours: v } }))} />
              <Stepper label="Hours per weekend day" value={d.availability.weekend_hours} step={0.5} max={12} suffix="h" onChange={(v) => setD((p) => ({ ...p, availability: { ...p.availability, weekend_hours: v } }))} />
              <View style={styles.weeklyBox}><Text style={styles.weeklyText}>≈ {weekly}h available per week</Text></View>
              <Text style={styles.fieldLabel}>Preferred study times</Text>
              <Chips label="Preferred study times" options={WINDOWS} selected={d.availability.preferred_windows} onToggle={(v) => setD((p) => ({ ...p, availability: { ...p.availability, preferred_windows: p.availability.preferred_windows.includes(v) ? p.availability.preferred_windows.filter((x) => x !== v) : [...p.availability.preferred_windows, v] } }))} />
            </View>
          )}
          {step === 4 && (
            <View style={styles.gap}>
              <Text style={styles.fieldLabel}>Preferred learning formats</Text>
              <Chips label="Learning formats" options={FORMATS} selected={d.preferences.learning_formats} onToggle={(v) => setD((p) => ({ ...p, preferences: { ...p.preferences, learning_formats: p.preferences.learning_formats.includes(v) ? p.preferences.learning_formats.filter((x) => x !== v) : [...p.preferences.learning_formats, v] } }))} />
              <Select label="Study style" value={d.preferences.study_style || undefined} placeholder="Select…" onValueChange={(v) => setD((p) => ({ ...p, preferences: { ...p.preferences, study_style: v } }))} options={[{ value: 'Practice-first', label: 'Practice-first' }, { value: 'Theory-first', label: 'Theory-first' }, { value: 'Mixed', label: 'Mixed' }]} />
              <Input label="Existing experience (optional)" placeholder="Projects, internships…" multiline numberOfLines={3} value={d.current_state.experience_text ?? ''} onChangeText={(v) => setD((p) => ({ ...p, current_state: { ...p.current_state, experience_text: v } }))} />
            </View>
          )}
          {step === 5 && (
            <View style={styles.gap}>
              <ReviewRow k="Education" v={`${d.education.degree || '—'} · ${d.education.department || '—'}`} />
              <ReviewRow k="Skills" v={d.skills.filter((s) => s.name.trim()).map((s) => `${s.name} (${s.confidence}%)`).join(', ') || '—'} />
              <ReviewRow k="Goal" v={`${d.goal.target_role || '—'} · ${d.goal.timeline_months} months`} />
              <ReviewRow k="Time" v={`≈ ${weekly}h/week`} />
            </View>
          )}
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <View style={styles.nav}>
            <Button title="Back" variant="ghost" disabled={step === 0 || mutation.isPending} onPress={() => { setError(null); setStep((s) => Math.max(0, s - 1)); }} />
            <Button title={step === STEPS.length - 1 ? 'Build my Twin' : 'Continue'} loading={mutation.isPending} onPress={next} />
          </View>
        </Card>
      </Enter>
    </Screen>
  );
}

function ReviewRow({ k, v }: { k: string; v: string }) {
  const { styles } = useStyles();
  return (
    <View style={styles.review}>
      <Text style={styles.reviewK}>{k}</Text>
      <Text style={styles.reviewV}>{v}</Text>
    </View>
  );
}

function SubjectEditor({ values, onChange }: { values: string[]; onChange: (v: string[]) => void }) {
  const { c, styles } = useStyles();
  const [text, setText] = useState('');
  function add() {
    const v = text.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setText('');
  }
  return (
    <View>
      <Text style={styles.fieldLabel}>Current subjects</Text>
      <View style={styles.row2}>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={add} placeholder="Add a subject" placeholderTextColor={c.faint} style={[styles.skillInput, styles.flex]} accessibilityLabel="Current subjects" />
        <Pressable accessibilityRole="button" accessibilityLabel="Add subject" onPress={add} style={styles.stepBtn}>
          <Plus size={16} color={c.ink} />
        </Pressable>
      </View>
      <View style={styles.chips}>
        {values.map((v) => (
          <Pressable key={v} accessibilityRole="button" accessibilityLabel={`Remove ${v}`} onPress={() => onChange(values.filter((x) => x !== v))} style={[styles.chip, styles.chipActive]}>
            <Text style={[styles.chipText, styles.chipTextActive]}>{v} ✕</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const getStyles = (c: ThemeColors) => StyleSheet.create({
  kicker: { color: c.faint, fontSize: 12, marginBottom: 8 },
  title: { color: c.ink, fontSize: 24, fontWeight: '700', marginTop: spacing.md },
  desc: { color: c.muted, fontSize: 13.5, lineHeight: 20, marginTop: 6, marginBottom: spacing.lg },
  gap: { gap: spacing.md },
  fieldLabel: { color: c.muted, fontSize: 12.5, fontWeight: '500', marginBottom: 6 },
  row2: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: c.borderDefault, borderRadius: radius.full, paddingHorizontal: 13, paddingVertical: 8, backgroundColor: c.wash },
  chipActive: { borderColor: c.brand, backgroundColor: c.brandMuted },
  chipText: { color: c.muted, fontSize: 13, fontWeight: '500' },
  chipTextActive: { color: c.brandText },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: c.washStrong, borderWidth: 1, borderColor: c.borderDefault, alignItems: 'center', justifyContent: 'center' },
  stepValue: { color: c.ink, fontSize: 15, fontWeight: '700', minWidth: 56, textAlign: 'center' },
  skillBox: { borderWidth: 1, borderColor: c.borderSubtle, borderRadius: 12, padding: 12, backgroundColor: c.wash, gap: 10 },
  skillHead: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  skillInput: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1, borderColor: c.borderDefault, backgroundColor: c.wash, paddingHorizontal: 12, color: c.ink, fontSize: 14 },
  addLink: { color: c.brandText, fontSize: 13, fontWeight: '600' },
  weeklyBox: { borderWidth: 1, borderColor: c.brand, backgroundColor: c.brandMuted, borderRadius: 10, padding: 12 },
  weeklyText: { color: c.ink, fontSize: 13, fontWeight: '600' },
  review: { borderWidth: 1, borderColor: c.borderSubtle, borderRadius: 12, padding: 12, backgroundColor: c.wash },
  reviewK: { color: c.faint, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6 },
  reviewV: { color: c.ink, fontSize: 13.5, marginTop: 3 },
  error: { color: c.danger, fontSize: 13, backgroundColor: c.dangerMuted, borderRadius: 10, padding: 10, overflow: 'hidden' },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg },
  success: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 0 },
  successMark: { width: 64, height: 64, borderRadius: 18, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' },
  successTitle: { color: c.ink, fontSize: 24, fontWeight: '700', marginTop: spacing.lg, textAlign: 'center' },
  successDesc: { color: c.muted, fontSize: 13.5, lineHeight: 20, textAlign: 'center', marginVertical: spacing.md, paddingHorizontal: spacing.xl },
});
