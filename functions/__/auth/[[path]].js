// Cloudflare Pages Function: serves Firebase's Google sign-in pages (/__/auth/handler, /__/auth/iframe …) from
// callus-madurai.pages.dev itself, so iPhone Safari / Home Screen apps don't block the sign-in as "third-party"
// (Firebase's "best practices for signInWithRedirect", option 3). Used once config.js authProxyHosts lists the host.
const FIREBASE_HOST = 'ortho-ward-c2e69.firebaseapp.com';
export async function onRequest({ request }) {
  const u = new URL(request.url);
  const headers = new Headers(request.headers);
  headers.delete('host');
  const r = await fetch(`https://${FIREBASE_HOST}${u.pathname}${u.search}`, {
    method: request.method,
    headers,
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
    redirect: 'manual',
  });
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers });
}
