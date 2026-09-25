'use client';

import { Suspense } from 'react';
import { SectionHeader } from '@/components/shell/section-header';
import { Tabs } from '@/components/ui/tabs';
import { DiscoverTab, SavedTab } from './discover';
import { ClassesTab, TutorsTab } from './learning';

export default function OpportunitiesPage() {
  return (
    <div>
      <SectionHeader
        eyebrow="Matched to your Twin"
        title="Opportunities"
        description="Every listing is scored against your skills with explicit reasoning — never an opaque number. Tutors and classes live here too."
      />
      <Tabs
        defaultValue="discover"
        items={[
          { value: 'discover', label: 'Discover', content: <Suspense fallback={null}><DiscoverTab /></Suspense> },
          { value: 'saved', label: 'Saved', content: <SavedTab /> },
          { value: 'tutors', label: 'Tutors', content: <TutorsTab /> },
          { value: 'classes', label: 'Classes', content: <ClassesTab /> },
        ]}
      />
    </div>
  );
}
