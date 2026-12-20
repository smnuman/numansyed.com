import { cookies, jsonResponse } from '../../../server/editorAuth.js';

function handle({ request }) {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }
  return jsonResponse({ ok: true }, 200, [['Set-Cookie', cookies.clearSession()]]);
}

export const onRequest = handle;
