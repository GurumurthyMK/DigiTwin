'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';

const FOCUS_KEY = 'digitwin-focus-goal';
const SESSION_KEY = 'digitwin-session-length';
const DEFAULT_FOCUS = '3 hours';
const DEFAULT_SESSION = '50';

export function StudyDefaultsForm() {
  const { notify } = useToast();
  const [focus, setFocus] = useState(DEFAULT_FOCUS);
  const [session, setSession] = useState(DEFAULT_SESSION);

  useEffect(() => {
    try {
      const f = localStorage.getItem(FOCUS_KEY);
      const s = localStorage.getItem(SESSION_KEY);
      if (f) setFocus(f);
      if (s) setSession(s);
    } catch {
      /* storage unavailable */
    }
  }, []);

  function save() {
    try {
      localStorage.setItem(FOCUS_KEY, focus);
      localStorage.setItem(SESSION_KEY, session);
    } catch {
      /* storage unavailable — values still apply for the session */
    }
    notify({ title: 'Study defaults saved', description: 'Used when shaping your plans.', tone: 'success' });
  }

  function reset() {
    setFocus(DEFAULT_FOCUS);
    setSession(DEFAULT_SESSION);
    try {
      localStorage.setItem(FOCUS_KEY, DEFAULT_FOCUS);
      localStorage.setItem(SESSION_KEY, DEFAULT_SESSION);
    } catch {
      /* ignore */
    }
    notify({ title: 'Study defaults reset', tone: 'success' });
  }

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Daily focus goal" value={focus} onChange={(e) => setFocus(e.target.value)} />
        <Select
          label="Preferred session length"
          value={session}
          onValueChange={setSession}
          options={[
            { value: '25', label: '25 min · Pomodoro' },
            { value: '50', label: '50 min · Deep work' },
            { value: '90', label: '90 min · Immersion' },
          ]}
        />
      </div>
      <div className="mt-5 flex gap-2">
        <Button size="sm" onClick={save}>Save changes</Button>
        <Button size="sm" variant="secondary" onClick={reset}>Reset</Button>
      </div>
    </div>
  );
}
