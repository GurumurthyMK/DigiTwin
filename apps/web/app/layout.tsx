import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { ToastProvider } from '@/components/ui/toast';
import { Providers } from '@/components/providers';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'DigiTwin', template: '%s · DigiTwin' },
  description: 'DigiTwin — your AI-powered personal development operating system.',
};

// Runs before first paint so the persisted theme applies without a flash.
// Dark remains the default when nothing is stored.
const themeInitScript = `(function(){try{var t=localStorage.getItem('digitwin-theme');if(t!=='light'&&t!=='dark'){t='dark';}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;document.documentElement.classList.toggle('dark',t==='dark');document.documentElement.classList.toggle('light',t==='light');}catch(e){document.documentElement.dataset.theme='dark';document.documentElement.classList.add('dark');}})();`;

// Runtime API origin, read by the browser client. This is intentionally a
// server-side env var (API_URL) so a deployed image can be pointed at a
// different backend without rebuilding. NEXT_PUBLIC_API_URL is the
// build-time fallback used by local dev and static builds.
const runtimeApiUrl = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? '';
const apiConfigScript = runtimeApiUrl
  ? `window.__DIGITWIN_API_URL__=${JSON.stringify(runtimeApiUrl)};`
  : '';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {apiConfigScript ? <script dangerouslySetInnerHTML={{ __html: apiConfigScript }} /> : null}
      </head>
      <body className={inter.className}>
        {/* Runtime override: read per request by /runtime-config. */}
        <Script id="digitwin-runtime-config" src="/runtime-config" strategy="beforeInteractive" />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-[#6D5DFB] focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        <Providers>
          <ToastProvider>{children}</ToastProvider>
        </Providers>
      </body>
    </html>
  );
}
