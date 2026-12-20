import {
  authConfigured,
  callbackUrl,
  cookies,
  createSessionToken,
  jsonResponse,
  readCookie,
  readStateToken,
  redirectResponse,
} from '../../../server/editorAuth.js';

const OWNER_LOGIN = 'smnuman';
const USER_AGENT = 'numansyed-com-editor';

function fail(message, status) {
  return jsonResponse({ error: message }, status, [['Set-Cookie', cookies.clearState()]]);
}

async function exchangeCode(env, code, redirectUri) {
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': USER_AGENT,
    },
    body: JSON.stringify({
      client_id: env.GITHUB_OAUTH_CLIENT_ID,
      client_secret: env.GITHUB_OAUTH_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
    }),
  });
  if (!response.ok) return '';
  const body = await response.json().catch(() => ({}));
  return typeof body?.access_token === 'string' ? body.access_token : '';
}

async function fetchLogin(accessToken) {
  const response = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: 'Bearer ' + accessToken,
      Accept: 'application/vnd.github+json',
      'User-Agent': USER_AGENT,
    },
  });
  if (!response.ok) return null;
  const user = await response.json().catch(() => null);
  if (!user || typeof user !== 'object') return null;
  return typeof user.login === 'string' ? user.login : '';
}

async function handle({ request, env }) {
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }
  if (!authConfigured(env)) {
    return fail('Editor sign-in is not configured', 503);
  }
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const stateCookieValue = readCookie(request, cookies.stateName);
  if (!code || !state || !stateCookieValue) {
    return fail('Missing sign-in state or code', 400);
  }
  const returnTo = await readStateToken(env.SESSION_SECRET, stateCookieValue, state);
  if (!returnTo) {
    return fail('Sign-in state did not match', 400);
  }
  const accessToken = await exchangeCode(env, code, callbackUrl(request));
  if (!accessToken) {
    return fail('GitHub did not return an access token', 502);
  }
  const login = await fetchLogin(accessToken);
  if (login === null) {
    return fail('Could not read the GitHub account', 502);
  }
  if (login.toLowerCase() !== OWNER_LOGIN) {
    return fail('This GitHub account is not allowed to use the editor', 403);
  }
  const session = await createSessionToken(env.SESSION_SECRET);
  return redirectResponse(returnTo, [cookies.session(session), cookies.clearState()]);
}

export const onRequest = handle;
