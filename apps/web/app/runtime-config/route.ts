// Runtime API origin for the browser. This route is evaluated per request,
// so the same built image can point at a different backend without a rebuild.
export const dynamic = 'force-dynamic';

export function GET() {
  const apiUrl = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
  const body = apiUrl ? `window.__DIGITWIN_API_URL__=${JSON.stringify(apiUrl)};` : '';
  return new Response(body, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
