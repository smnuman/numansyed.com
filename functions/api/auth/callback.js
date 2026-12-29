import {
  authConfigured,
  callbackUrl,
  cookies,
  createSessionToken,
  hasValidSession,
  readCookie,
  readStateToken,
  redirectResponse,
  validateReturnTo,
} from '../../../server/editorAuth.js';

const OWNER_LOGIN = 'smnuman';
const USER_AGENT = 'numansyed-com-editor';
const GITHUB_TIMEOUT_MS = 10000;
const DEFAULT_RETURN = '/admin';

// Cloudflare swaps any 502 or 504 that a Function returns for its own "Bad gateway" page, so the
// callback never answers with those. Every failure ends on a small HTML page that says what went
// wrong in plain words and links back to /signin, which starts a fresh GitHub sign-in.

class SignInError extends Error {
  constructor(status, title, detail, reason) {
    super(title);
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.reason = reason || '';
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

function retryHref(returnTo) {
  return '/signin?return=' + encodeURIComponent(validateReturnTo(returnTo, DEFAULT_RETURN));
}

export function errorPage({ status, title, detail, reason, returnTo }) {
  const back = validateReturnTo(returnTo, DEFAULT_RETURN);
  const reasonLine = reason ? '<p class="reason">Reference: ' + escapeHtml(reason) + '</p>' : '';
  const html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + '<meta name="robots" content="noindex, nofollow">\n'
    + '<title>Sign-in did not finish · numansyed.com</title>\n'
    + '<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#f7f7f5;color:#1f2328;}'
    + 'main{max-width:30rem;margin:12vh auto 0;padding:1.5rem;}h1{font-size:1.35rem;margin:0 0 .75rem;}'
    + 'p{line-height:1.55;margin:0 0 1rem;}.actions{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1.25rem;}'
    + 'a.button{display:inline-block;padding:.6rem 1.1rem;border-radius:.5rem;background:#1f2328;color:#fff;text-decoration:none;font-weight:600;}'
    + 'a.plain{display:inline-block;padding:.6rem .25rem;color:#1f2328;}.reason{font-size:.85rem;color:#57606a;}</style>\n'
    + '</head>\n<body>\n<main>\n<h1>' + escapeHtml(title) + '</h1>\n<p>' + escapeHtml(detail) + '</p>\n' + reasonLine
    + '<div class="actions"><a class="button" href="' + escapeHtml(retryHref(back)) + '">Try again</a>'
    + '<a class="plain" href="' + escapeHtml(back) + '">Go back</a><a class="plain" href="/">Home</a></div>\n'
    + '</main>\n</body>\n</html>\n';
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
  });
  headers.append('Set-Cookie', cookies.clearState());
  return new Response(html, { status, headers });
}

function logFailure(step, error) {
  // Only the step, the error type and GitHub's short error code are logged. Codes, tokens and
  // secrets never reach the log.
  console.error('auth callback failed', JSON.stringify({
    step,
    status: error && error.status,
    name: error && error.name,
    message: error && (error.reason || error.message),
  }));
}

async function githubFetch(url, init) {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS) });
  } catch (error) {
    const timedOut = error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    throw new SignInError(500, 'GitHub did not answer',
      'GitHub took too long or could not be reached while finishing sign-in. Please try again in a moment.',
      timedOut ? 'github_timeout' : 'github_unreachable');
  }
}

const EXCHANGE_MESSAGES = {
  bad_verification_code: 'This sign-in link has already been used or has expired. That can happen when the page loads twice or the phone reopens an old tab. Start a fresh sign-in.',
  redirect_uri_mismatch: 'GitHub did not accept the return address for this sign-in. Start a fresh sign-in from this site.',
  incorrect_client_credentials: 'The site could not confirm the sign-in with GitHub because its GitHub app settings need attention.',
};

async function exchangeCode(env, code, redirectUri) {
  const response = await githubFetch('https://github.com/login/oauth/access_token', {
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
  const body = await response.json().catch(() => null);
  if (response.ok && body && typeof body.access_token === 'string' && body.access_token) {
    return body.access_token;
  }
  const githubError = body && typeof body.error === 'string' && /^[a-z_]{1,64}$/.test(body.error) ? body.error : '';
  const reason = githubError || 'token_http_' + response.status;
  throw new SignInError(githubError === 'incorrect_client_credentials' ? 500 : 400, 'GitHub did not finish the sign-in',
    EXCHANGE_MESSAGES[githubError] || 'GitHub did not hand back a sign-in token. Start a fresh sign-in.', reason);
}

async function fetchLogin(accessToken) {
  const response = await githubFetch('https://api.github.com/user', {
    headers: {
      Authorization: 'Bearer ' + accessToken,
      Accept: 'application/vnd.github+json',
      'User-Agent': USER_AGENT,
    },
  });
  const user = response.ok ? await response.json().catch(() => null) : null;
  if (!user || typeof user !== 'object' || Array.isArray(user)) {
    throw new SignInError(500, 'GitHub account could not be read',
      'GitHub finished its part, but the site could not read which account was used. Please try again.',
      'user_http_' + response.status);
  }
  return typeof user.login === 'string' ? user.login : '';
}

async function finish({ request, env }, holder) {
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET', 'Cache-Control': 'no-store' } });
  }
  if (!authConfigured(env)) {
    throw new SignInError(500, 'Sign-in is not set up here',
      'This copy of the site does not have its GitHub sign-in settings, so sign-in cannot finish here.', 'not_configured');
  }
  const url = new URL(request.url);
  const stateCookieValue = readCookie(request, cookies.stateName);
  const state = url.searchParams.get('state');
  const returnTo = stateCookieValue && state ? await readStateToken(env.SESSION_SECRET, stateCookieValue, state) : null;
  if (returnTo) holder.returnTo = returnTo;

  // A second load of the same callback (a reload, a restored tab, or a double request) arrives after
  // the first one already signed in. Its code is spent, so send it on instead of failing.
  if (await hasValidSession(request, env.SESSION_SECRET)) {
    return redirectResponse(returnTo || DEFAULT_RETURN, [cookies.clearState()]);
  }

  if (url.searchParams.get('error')) {
    const githubError = /^[a-z_]{1,64}$/.test(url.searchParams.get('error')) ? url.searchParams.get('error') : 'github_error';
    throw new SignInError(400, 'Sign-in was cancelled',
      'GitHub did not approve this sign-in. If that was a mistake, start again.', githubError);
  }
  const code = url.searchParams.get('code');
  if (!code || !state || !stateCookieValue) {
    throw new SignInError(400, 'Sign-in could not be matched',
      'This browser did not keep the short sign-in check it needs, or the link is incomplete. Start the sign-in again in the same browser.',
      !stateCookieValue ? 'missing_state_cookie' : 'missing_code_or_state');
  }
  if (!returnTo) {
    throw new SignInError(400, 'Sign-in could not be matched',
      'The sign-in check did not match or has expired. Sign-in links last ten minutes. Start the sign-in again.', 'state_mismatch');
  }
  const accessToken = await exchangeCode(env, code, callbackUrl(request));
  const login = await fetchLogin(accessToken);
  if (login.toLowerCase() !== OWNER_LOGIN) {
    throw new SignInError(403, 'This account cannot use the editor',
      'The GitHub account used here does not have access to the editor on this site.', 'not_owner');
  }
  const session = await createSessionToken(env.SESSION_SECRET);
  return redirectResponse(returnTo, [cookies.session(session), cookies.clearState()]);
}

async function handle(context) {
  const holder = { returnTo: DEFAULT_RETURN };
  try {
    return await finish(context, holder);
  } catch (error) {
    if (error instanceof SignInError) {
      logFailure(error.reason || 'sign_in', error);
      return errorPage({ status: error.status, title: error.title, detail: error.detail, reason: error.reason, returnTo: holder.returnTo });
    }
    logFailure('unexpected', error);
    try {
      return errorPage({
        status: 500,
        title: 'Sign-in did not finish',
        detail: 'Something went wrong on the site while finishing sign-in. Please try again.',
        reason: 'unexpected',
        returnTo: holder.returnTo,
      });
    } catch {
      return new Response('Sign-in did not finish. Open /signin to try again.', {
        status: 500,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
  }
}

export const onRequest = handle;
