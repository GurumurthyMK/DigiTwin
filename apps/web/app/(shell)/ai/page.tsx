import type { Metadata } from 'next';
import { Sparkles } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter } from '@/components/motion/entrance';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { aiSuggestions, student } from '@/lib/placeholders';
import { AskBox } from './ask-box';

export const metadata: Metadata = { title: 'AI' };

export default function AIPage() {
  return (
    <div>
      <SectionHeader
        eyebrow="Intelligence layer"
        title="AI Assistant"
        description="Contextual help across roadmap, study and Twin. Live conversations arrive in later phases."
      />
      <PageEnter>
        <Card className="mx-auto max-w-2xl">
          <div className="flex flex-col gap-4" role="log" aria-label="Conversation preview">
            <div className="flex gap-3">
              <Avatar name="DigiTwin AI" size="sm" />
              <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.04] px-4 py-3 text-[13.5px] leading-6 text-[#F2F4F8]">
                Evening, {student.name.split(' ')[0]}. You&apos;re mid-way through <strong>Core ML</strong>. Want to continue gradient descent (55 min), or shall I compress today into a 45-minute version?
              </div>
            </div>
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-[#6D5DFB] px-4 py-3 text-[13.5px] leading-6 text-white">
                I only have 45 minutes today.
              </div>
            </div>
            <div className="flex gap-3">
              <Avatar name="DigiTwin AI" size="sm" />
              <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.04] px-4 py-3 text-[13.5px] leading-6 text-[#F2F4F8]">
                Done — trimmed practice to one focused set and moved SQL review to tomorrow morning. Your streak stays intact.
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Suggested prompts">
            {aiSuggestions.map((s) => (
              <button
                key={s}
                type="button"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-[#9AA3B2] transition-colors hover:border-[rgba(109,93,251,0.4)] hover:text-white"
              >
                <Sparkles className="size-3" aria-hidden /> {s}
              </button>
            ))}
          </div>
          <AskBox />
        </Card>
      </PageEnter>
    </div>
  );
}
