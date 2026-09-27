'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Hexagon, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import {
  AvailabilityStep,
  EducationStep,
  GoalStep,
  PreferencesStep,
  SkillsStep,
  emptyDraft,
  type Draft,
} from './steps';

const STEPS = [
  { id: 'education', title: 'Where are you?', description: 'Your academic reality — the Twin starts here.' },
  { id: 'skills', title: 'What can you do?', description: 'Honest self-assessment. The Twin treats this as medium-confidence evidence.' },
  { id: 'goal', title: 'Where are you going?', description: 'One clear target. You can evolve it later.' },
  { id: 'availability', title: 'What time do you have?', description: 'Real hours, not aspirations — pace is computed from this.' },
  { id: 'preferences', title: 'How do you learn?', description: 'Formats and style shape future recommendations.' },
  { id: 'review', title: 'Ready to build your Twin?', description: 'Review, then watch DigiTwin assemble your initial state.' },
] as const;

function validate(d: Draft, step: number): string | null {
  if (step === 0) {
    if (!d.education.university.trim() || !d.education.degree.trim() || !d.education.department.trim())
      return 'Add your university, degree and department.';
    return null;
  }
  if (step === 1) {
    if (!d.skills.some((s) => s.name.trim())) return 'Add at least one skill.';
    return null;
  }
  if (step === 2) {
    if (!d.goal.target_role.trim()) return 'Name the role you are aiming for.';
    return null;
  }
  return null;
}

export function OnboardingFlow() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();
  const token = useAuth((s) => s.token);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        ...draft,
        skills: draft.skills.filter((s) => s.name.trim()).map((s) => ({ name: s.name.trim(), confidence: s.confidence })),
      };
      return api.post('/api/v1/onboarding/complete', payload, token);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['onboarding-status'] });
      void queryClient.invalidateQueries({ queryKey: ['twin'] });
      setDone(true);
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.message : 'Could not save onboarding. Check the API connection and try again.');
    },
  });

  function next() {
    const problem = validate(draft, step);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    if (step === STEPS.length - 1) {
      mutation.mutate();
    } else {
      setStep((s) => s + 1);
    }
  }

  if (done) return <SuccessMoment onContinue={() => router.replace('/twin')} />;

  const pct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <div>
      <div className="mb-8 flex items-center gap-2.5" aria-hidden>
        <span className="flex size-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#6D5DFB] to-[#42D9FF]">
          <Hexagon className="size-4 text-white" />
        </span>
        <span className="text-[15px] font-semibold">DigiTwin setup</span>
        <span className="ml-auto text-xs tabular-nums text-[#79839A]">Step {step + 1} of {STEPS.length}</span>
      </div>

      <Progress value={pct} ariaLabel={`Onboarding progress, step ${step + 1} of ${STEPS.length}`} />

      <div className="mt-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">{STEPS[step].title}</h1>
        <p className="mt-1.5 text-sm leading-6 text-[#9AA3B2]">{STEPS[step].description}</p>
      </div>

      <Card className="mt-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -16 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 0 && <EducationStep d={draft} set={setDraft} />}
            {step === 1 && <SkillsStep d={draft} set={setDraft} />}
            {step === 2 && <GoalStep d={draft} set={setDraft} />}
            {step === 3 && <AvailabilityStep d={draft} set={setDraft} />}
            {step === 4 && <PreferencesStep d={draft} set={setDraft} />}
            {step === 5 && <Review d={draft} />}
          </motion.div>
        </AnimatePresence>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-[rgba(255,92,108,0.3)] bg-[rgba(255,92,108,0.1)] px-3.5 py-2.5 text-[13px] text-[#FF8A96]">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => { setError(null); setStep((s) => Math.max(0, s - 1)); }} disabled={step === 0 || mutation.isPending}>
            <ArrowLeft aria-hidden /> Back
          </Button>
          <Button onClick={next} loading={mutation.isPending}>
            {step === STEPS.length - 1 ? 'Build my Twin' : 'Continue'} <ArrowRight aria-hidden />
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Review({ d }: { d: Draft }) {
  const skills = d.skills.filter((s) => s.name.trim());
  const weekly = Math.round((5 * d.availability.weekday_hours + 2 * d.availability.weekend_hours) * 10) / 10;
  const rows: [string, string][] = [
    ['Education', `${d.education.degree} · ${d.education.department}, ${d.education.university || '—'}`],
    ['Skills', skills.map((s) => `${s.name} (${s.confidence}%)`).join(', ') || '—'],
    ['Goal', `${d.goal.target_role || '—'} · ${d.goal.timeline_months} months`],
    ['Time', `≈ ${weekly}h/week · ${d.availability.preferred_windows.join(', ') || 'any time'}`],
    ['Learning', `${d.preferences.learning_formats.join(', ') || '—'}${d.preferences.study_style ? ` · ${d.preferences.study_style}` : ''}`],
  ];
  return (
    <dl className="flex flex-col gap-3.5">
      {rows.map(([k, v]) => (
        <div key={k} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
          <dt className="text-xs uppercase tracking-[0.06em] text-[#79839A]">{k}</dt>
          <dd className="mt-1 text-[13.5px] leading-5 text-white">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function SuccessMoment({ onContinue }: { onContinue: () => void }) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
        transition={{ duration: reduce ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6D5DFB] to-[#42D9FF] shadow-[0_8px_32px_rgba(109,93,251,0.4)]"
      >
        <CheckCircle2 className="size-8 text-white" aria-hidden />
      </motion.div>
      <h1 className="mt-6 text-[26px] font-semibold tracking-tight text-white">Your Twin is live.</h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#9AA3B2]">
        DigiTwin assembled your education, skills, goal and time into an initial, explainable state.
        Every belief links to its evidence — go see how it sees you.
      </p>
      <div className="mt-7 flex items-center gap-2">
        <Button onClick={onContinue}>
          <Sparkles aria-hidden /> Meet your Twin
        </Button>
      </div>
    </div>
  );
}
