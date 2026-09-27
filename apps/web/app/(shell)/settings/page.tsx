import type { Metadata } from 'next';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter } from '@/components/motion/entrance';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SettingsForm } from './settings-form';
import { StudyDefaultsForm } from './study-defaults-form';
import { SignOutButton } from './sign-out';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return (
    <div>
      <SectionHeader
        eyebrow="Preferences"
        title="Settings"
        description="Appearance, study and notification preferences. Choices are saved on this device."
      />
      <PageEnter>
        <div className="grid max-w-3xl flex-col gap-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Dark is the default. Light is a calmer equivalent for bright rooms.</CardDescription>
              </div>
            </CardHeader>
            <SettingsForm />
          </Card>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Study defaults</CardTitle>
                <CardDescription>Used when shaping your plans</CardDescription>
              </div>
            </CardHeader>
            <StudyDefaultsForm />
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
