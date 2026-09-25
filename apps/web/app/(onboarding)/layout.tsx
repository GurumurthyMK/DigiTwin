import { ShellGate } from '@/components/providers';

/** Onboarding requires auth but must not bounce back to itself. */
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <ShellGate allowIncomplete>{children}</ShellGate>;
}
