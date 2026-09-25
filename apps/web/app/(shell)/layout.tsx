import { Sidebar } from '@/components/shell/sidebar';
import { Topbar } from '@/components/shell/topbar';
import { ContentContainer } from '@/components/shell/command-palette';
import { ShellGate } from '@/components/providers';

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShellGate>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main id="main-content" className="flex-1">
            <ContentContainer>{children}</ContentContainer>
          </main>
        </div>
      </div>
    </ShellGate>
  );
}
