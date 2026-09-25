import type { Metadata } from 'next';
import { OnboardingFlow } from './flow';

export const metadata: Metadata = { title: 'Onboarding' };

export default function OnboardingPage() {
  return (
    <main id="main-content" className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-4 py-8 sm:px-6">
      <OnboardingFlow />
    </main>
  );
}
