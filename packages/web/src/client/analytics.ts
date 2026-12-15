// Vercel Web Analytics: page views and visitor counts, nothing else. The
// script is Vercel's own, served from this site's `/_vercel/insights/`, so no
// other host is asked. It exists only on the deployed site, so a copy served
// from this machine (`npm run serve`, the tests, the site check) loads nothing
// and still asks only itself.
import { inject } from '@vercel/analytics';

// The hosts of a copy served from the developer's machine.
function isLocal(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname.endsWith('.localhost');
}

if (!isLocal(location.hostname)) inject({ mode: 'production' });
