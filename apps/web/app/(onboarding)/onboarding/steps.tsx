'use client';

import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { OnboardingPayload } from '@/lib/twin-types';

export type Draft = OnboardingPayload;

export const emptyDraft: Draft = {
  education: { university: '', degree: '', department: '', year: 2, semester: 4, subjects: [] },
  skills: [{ name: '', confidence: 50 }],
  goal: { target_role: '', domain: '', outcome: '', timeline_months: 10 },
  current_state: { interests: [], experience_text: '', projects: [] },
  availability: { weekday_hours: 2, weekend_hours: 4, preferred_windows: [] },
  preferences: { learning_formats: [], study_style: '' },
};

export function ChipRow({ options, selected, onToggle, ariaLabel }: { options: string[]; selected: string[]; onToggle: (v: string) => void; ariaLabel: string }) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = selected.includes(o);
        return (
          <button
            key={o}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(o)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors',
              active
                ? 'border-[rgba(109,93,251,0.5)] bg-[rgba(109,93,251,0.18)] text-white'
                : 'border-white/10 bg-white/[0.03] text-[#9AA3B2] hover:border-white/20 hover:text-white',
            )}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

export function ListInput({ label, placeholder, values, onChange, hint }: { label: string; placeholder: string; values: string[]; onChange: (v: string[]) => void; hint?: string }) {
  const [draft, setDraft] = useState('');
  function add() {
    const v = draft.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setDraft('');
  }
  return (
    <div>
      <span className="mb-1.5 block text-[12.5px] font-medium text-[#9AA3B2]">{label}</span>
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          aria-label={label}
          className="h-10 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-[#5F6879] focus:border-[rgba(109,93,251,0.65)] focus:outline-none"
        />
        <button type="button" onClick={add} aria-label={`Add ${label}`} className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-white hover:bg-white/[0.1]">
          <Plus className="size-4" aria-hidden />
        </button>
      </div>
      {values.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {values.map((v) => (
            <Badge key={v} tone="brand">
              {v}
              <button type="button" onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Remove ${v}`} className="ml-0.5 rounded-full p-0.5 hover:bg-white/10">
                <X className="size-3" aria-hidden />
              </button>
            </Badge>
          ))}
        </div>
      )}
      {hint && <p className="mt-1.5 text-xs text-[#5F6879]">{hint}</p>}
    </div>
  );
}

const SUBJECT_SUGGESTIONS = ['Data Structures', 'Linear Algebra', 'DBMS', 'Operating Systems', 'Probability', 'Web Development'];
const INTEREST_SUGGESTIONS = ['Machine Learning', 'Backend', 'Frontend', 'Data Science', 'DevOps', 'Mobile', 'Security', 'Open Source'];
const WINDOWS = ['early-morning', 'morning', 'afternoon', 'evening', 'late-night'];
const FORMATS = ['video', 'reading', 'practice', 'projects', 'mentorship'];

export function EducationStep({ d, set }: { d: Draft; set: (fn: (p: Draft) => Draft) => void }) {
  const edu = d.education;
  const setEdu = (k: keyof Draft['education'], v: string | number | string[]) =>
    set((p) => ({ ...p, education: { ...p.education, [k]: v } }));
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><Input label="University" placeholder="Indian Institute of Technology, Delhi" value={edu.university} onChange={(e) => setEdu('university', e.target.value)} /></div>
      <Input label="Degree" placeholder="B.Tech" value={edu.degree} onChange={(e) => setEdu('degree', e.target.value)} />
      <Input label="Department" placeholder="Computer Science" value={edu.department} onChange={(e) => setEdu('department', e.target.value)} />
      <Input label="Year" type="number" min={1} max={8} value={edu.year} onChange={(e) => setEdu('year', Number(e.target.value))} />
      <Input label="Semester" type="number" min={1} max={16} value={edu.semester} onChange={(e) => setEdu('semester', Number(e.target.value))} />
      <div className="sm:col-span-2">
        <ListInput label="Current subjects" placeholder="Add a subject and press Enter" values={edu.subjects} onChange={(v) => setEdu('subjects', v)} />
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Subject suggestions">
          {SUBJECT_SUGGESTIONS.filter((s) => !edu.subjects.includes(s)).slice(0, 4).map((s) => (
            <button key={s} type="button" onClick={() => setEdu('subjects', [...edu.subjects, s])} className="rounded-full border border-dashed border-white/15 px-2.5 py-1 text-xs text-[#5F6879] hover:text-white">
              + {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkillsStep({ d, set }: { d: Draft; set: (fn: (p: Draft) => Draft) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        {d.skills.map((s, i) => (
          <div key={i} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
            <div className="flex items-center gap-2">
              <input
                value={s.name}
                onChange={(e) => set((p) => ({ ...p, skills: p.skills.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) }))}
                placeholder="Skill — e.g. Python"
                aria-label={`Skill ${i + 1} name`}
                className="h-10 flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm text-white placeholder:text-[#5F6879] focus:border-[rgba(109,93,251,0.65)] focus:outline-none"
              />
              {d.skills.length > 1 && (
                <button type="button" aria-label={`Remove skill ${i + 1}`} onClick={() => set((p) => ({ ...p, skills: p.skills.filter((_, j) => j !== i) }))} className="rounded-lg p-2 text-[#5F6879] hover:text-white">
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <label htmlFor={`conf-${i}`} className="w-20 shrink-0 text-xs text-[#5F6879]">Confidence</label>
              <input
                id={`conf-${i}`}
                type="range"
                min={0}
                max={100}
                step={5}
                value={s.confidence}
                onChange={(e) => set((p) => ({ ...p, skills: p.skills.map((x, j) => (j === i ? { ...x, confidence: Number(e.target.value) } : x)) }))}
                className="h-1.5 flex-1 accent-[#6D5DFB]"
              />
              <span className="w-11 shrink-0 text-right text-[13px] font-semibold tabular-nums text-white" aria-live="polite">{s.confidence}%</span>
            </div>
          </div>
        ))}
        {d.skills.length < 10 && (
          <button type="button" onClick={() => set((p) => ({ ...p, skills: [...p.skills, { name: '', confidence: 50 }] }))} className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-[#B9B0FF] hover:text-white">
            <Plus className="size-3.5" aria-hidden /> Add another skill
          </button>
        )}
      </div>
      <div>
        <span className="mb-1.5 block text-[12.5px] font-medium text-[#9AA3B2]">Interests</span>
        <ChipRow ariaLabel="Interests" options={INTEREST_SUGGESTIONS} selected={d.current_state.interests} onToggle={(v) => set((p) => ({ ...p, current_state: { ...p.current_state, interests: p.current_state.interests.includes(v) ? p.current_state.interests.filter((x) => x !== v) : [...p.current_state.interests, v] } }))} />
      </div>
    </div>
  );
}

export function GoalStep({ d, set }: { d: Draft; set: (fn: (p: Draft) => Draft) => void }) {
  const g = d.goal;
  const setG = (k: keyof Draft['goal'], v: string | number) => set((p) => ({ ...p, goal: { ...p.goal, [k]: v } }));
  return (
    <div className="grid gap-4">
      <Input label="Target role" placeholder="AI Engineer" value={g.target_role} onChange={(e) => setG('target_role', e.target.value)} hint="Where do you want to be?" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Domain (optional)" placeholder="Machine Learning" value={g.domain ?? ''} onChange={(e) => setG('domain', e.target.value)} />
        <Select
          label="Timeline"
          value={String(g.timeline_months)}
          onValueChange={(v) => setG('timeline_months', Number(v))}
          options={[
            { value: '3', label: '3 months · sprint' },
            { value: '6', label: '6 months' },
            { value: '10', label: '10 months' },
            { value: '12', label: '12 months' },
            { value: '18', label: '18 months' },
            { value: '24', label: '24 months' },
          ]}
        />
      </div>
      <Input label="Desired outcome (optional)" placeholder="Internship-ready portfolio" value={g.outcome ?? ''} onChange={(e) => setG('outcome', e.target.value)} />
    </div>
  );
}

export function AvailabilityStep({ d, set }: { d: Draft; set: (fn: (p: Draft) => Draft) => void }) {
  const a = d.availability;
  const weekly = Math.round((5 * a.weekday_hours + 2 * a.weekend_hours) * 10) / 10;
  return (
    <div className="flex flex-col gap-5">
      {(['weekday_hours', 'weekend_hours'] as const).map((k) => (
        <div key={k}>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor={k} className="text-[12.5px] font-medium text-[#9AA3B2]">
              {k === 'weekday_hours' ? 'Hours per weekday' : 'Hours per weekend day'}
            </label>
            <span className="text-[13px] font-semibold tabular-nums text-white" aria-live="polite">{a[k]}h</span>
          </div>
          <input id={k} type="range" min={0} max={12} step={0.5} value={a[k]} onChange={(e) => set((p) => ({ ...p, availability: { ...p.availability, [k]: Number(e.target.value) } }))} className="h-1.5 w-full accent-[#6D5DFB]" />
        </div>
      ))}
      <div className="rounded-xl border border-[rgba(109,93,251,0.3)] bg-[rgba(109,93,251,0.1)] px-4 py-3 text-[13px] text-white" aria-live="polite">
        ≈ {weekly}h available per week
      </div>
      <div>
        <span className="mb-1.5 block text-[12.5px] font-medium text-[#9AA3B2]">Preferred study times</span>
        <ChipRow ariaLabel="Preferred study times" options={WINDOWS} selected={a.preferred_windows} onToggle={(v) => set((p) => ({ ...p, availability: { ...p.availability, preferred_windows: p.availability.preferred_windows.includes(v) ? p.availability.preferred_windows.filter((x) => x !== v) : [...p.availability.preferred_windows, v] } }))} />
      </div>
    </div>
  );
}

export function PreferencesStep({ d, set }: { d: Draft; set: (fn: (p: Draft) => Draft) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <span className="mb-1.5 block text-[12.5px] font-medium text-[#9AA3B2]">Preferred learning formats</span>
        <ChipRow ariaLabel="Learning formats" options={FORMATS} selected={d.preferences.learning_formats} onToggle={(v) => set((p) => ({ ...p, preferences: { ...p.preferences, learning_formats: p.preferences.learning_formats.includes(v) ? p.preferences.learning_formats.filter((x) => x !== v) : [...p.preferences.learning_formats, v] } }))} />
      </div>
      <Select
        label="Study style"
        value={d.preferences.study_style || undefined}
        onValueChange={(v) => set((p) => ({ ...p, preferences: { ...p.preferences, study_style: v } }))}
        options={[
          { value: 'Practice-first', label: 'Practice-first' },
          { value: 'Theory-first', label: 'Theory-first' },
          { value: 'Mixed', label: 'Mixed' },
        ]}
      />
      <div>
        <label htmlFor="exp" className="mb-1.5 block text-[12.5px] font-medium text-[#9AA3B2]">Existing experience (optional)</label>
        <textarea
          id="exp"
          value={d.current_state.experience_text ?? ''}
          onChange={(e) => set((p) => ({ ...p, current_state: { ...p.current_state, experience_text: e.target.value } }))}
          placeholder="Projects, internships, coursework you're proud of…"
          rows={3}
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-[#5F6879] focus:border-[rgba(109,93,251,0.65)] focus:outline-none"
        />
      </div>
      <ListInput label="Projects (optional)" placeholder="Add a project and press Enter" values={d.current_state.projects} onChange={(v) => set((p) => ({ ...p, current_state: { ...p.current_state, projects: v } }))} />
    </div>
  );
}
