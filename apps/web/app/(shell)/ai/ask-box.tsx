'use client';

import { Send } from 'lucide-react';

export function AskBox() {
  return (
    <form className="mt-4 flex items-center gap-2" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="ai-input" className="sr-only">Ask DigiTwin</label>
      <input
        id="ai-input"
        placeholder="Ask about your roadmap, plan, or progress…"
        className="h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white placeholder:text-[#5F6879] focus:border-[rgba(109,93,251,0.65)] focus:outline-none"
      />
      <button type="submit" aria-label="Send message" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#6D5DFB] text-white transition-colors hover:bg-[#7D6FFF]">
        <Send className="size-4" aria-hidden />
      </button>
    </form>
  );
}
