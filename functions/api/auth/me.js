import {
  authConfigured,
  hasValidSession,
  jsonResponse,
} from '../../../server/editorAuth.js';

async function handle({ request, env }) {
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }
  if (!authConfigured(env)) {
    return jsonResponse({ error: 'Editor sign-in is not configured' }, 503);
  }
  if (await hasValidSession(request, env.SESSION_SECRET)) {
    return jsonResponse({ authenticated: true, login: 'smnuman' });
  }
  return jsonResponse({ authenticated: false });
}

export const onRequest = handle;
