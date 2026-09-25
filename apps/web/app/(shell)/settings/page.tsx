import type { Metadata } from 'next';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter } from '@/components/motion/entrance';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SettingsForm } from './settings-form';
import { SignOutButton } from './sign-out';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return (
    <div>
      <SectionHeader
        eyebrow="Preferences"
        title="Settings"
        description="Appearance, study and notification preferences. Persistence arrives in Phase 2."
      />
      <PageEnter>
        <div className="grid max-w-3xl flex-col gap-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>DigiTwin is dark-first; light theme is a later-phase option.</CardDescription>
              </div>
            </CardHeader>
            <SettingsForm />
          </Card>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Study defaults</CardTitle>
                <CardDescription>Used to shape placeholder plans</CardDescription>
              </div>
            </CardHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Daily focus goal" defaultValue="3 hours" />
              <Select
                label="Preferred session length"
                options={[
                  { value: '25', label: '25 min · Pomodoro' },
                  { value: '50', label: '50 min · Deep work' },
                  { value: '90', label: '90 min · Immersion' },
                ]}
              />
            </div>
            <div className="mt-5 flex gap-2">
              <Button size="sm">Save changes</Button>
              <Button size="sm" variant="secondary">Reset</Button>
            </div>
          </Card>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Account</CardTitle>
                <CardDescription>End the session on this device</CardDescription>
              </div>
            </CardHeader>
            <SignOutButton />
          </Card>
        </div>
      </PageEnter>
    </div>
  );
}
