import {
  authConfigured,
  cookies,
  hasValidSession,
  redirectResponse,
  validateReturnTo,
} from '../server/editorAuth.js';

// /signin marks this browser as the owner's device, so the header shows a sign-in icon, and then
// starts GitHub sign-in. The flag is a plain cookie that grants nothing: the editor still needs a
// GitHub session for smnuman. /signin?forget=1 removes the flag.
function noindex(response) {
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

async function handle({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { 'X-Robots-Tag': 'noindex, nofollow' } });
  }
  const url = new URL(request.url);
  const back = validateReturnTo(url.searchParams.get('return'), '/');
  if (url.searchParams.get('forget') === '1') {
    return noindex(redirectResponse(back, [cookies.clearOwnerDevice()]));
  }
  if (!authConfigured(env) || (await hasValidSession(request, env.SESSION_SECRET))) {
    return noindex(redirectResponse(back, [cookies.ownerDevice()]));
  }
  return noindex(redirectResponse('/api/auth/login?returnTo=' + encodeURIComponent(back), [cookies.ownerDevice()]));
}

export const onRequest = handle;
