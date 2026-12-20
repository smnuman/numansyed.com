import {
  authConfigured,
  callbackUrl,
  createStateToken,
  jsonResponse,
  randomState,
  redirectResponse,
  cookies,
  validateReturnTo,
} from '../../../server/editorAuth.js';

async function handle({ request, env }) {
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }
  if (!authConfigured(env)) {
    return jsonResponse({ error: 'Editor sign-in is not configured' }, 503);
  }
  const url = new URL(request.url);
  const state = randomState();
  const returnTo = validateReturnTo(url.searchParams.get('returnTo'));
  const cookieValue = await createStateToken(env.SESSION_SECRET, state, returnTo);
  const authorize = new URL('https://github.com/login/oauth/authorize');
  authorize.searchParams.set('client_id', env.GITHUB_OAUTH_CLIENT_ID);
  authorize.searchParams.set('redirect_uri', callbackUrl(request));
  authorize.searchParams.set('scope', 'read:user');
  authorize.searchParams.set('state', state);
  return redirectResponse(authorize.toString(), [cookies.state(cookieValue)]);
}

export const onRequest = handle;
