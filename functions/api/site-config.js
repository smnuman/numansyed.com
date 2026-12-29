import { BRANCH, HttpError, authorize, base64ToUtf8, encodePath, github, handleErrors, json, utf8ToBase64 } from '../../server/githubContent.js';
import { SITE_CONFIG_PATH, normalizeSiteConfig, validateSiteConfig } from '../../src/config/siteConfigSchema.js';

const SHA_RE = /^[0-9a-f]{40}$/;

async function readConfig(env) {
  const response = await github(env, '/contents/' + encodePath(SITE_CONFIG_PATH) + '?ref=' + BRANCH);
  if (response.status === 404) return { config: normalizeSiteConfig({}), sha: '', exists: false };
  if (!response.ok) throw new HttpError(502, 'Could not read the settings file from GitHub');
  const file = await response.json();
  let parsed = {};
  try {
    parsed = JSON.parse(base64ToUtf8(file.content || ''));
  } catch {
    parsed = {};
  }
  return { config: normalizeSiteConfig(parsed), sha: file.sha || '', exists: true };
}

async function saveConfig(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    throw new HttpError(400, 'Request body must be JSON');
  }
  const errors = validateSiteConfig(payload?.config);
  if (errors.length) return json({ error: errors.join('. '), errors }, 400);
  const sha = typeof payload.sha === 'string' && SHA_RE.test(payload.sha) ? payload.sha : '';
  const config = normalizeSiteConfig(payload.config);
  const body = { message: 'Update site settings', content: utf8ToBase64(JSON.stringify(config, null, 2) + '\n'), branch: BRANCH };
  if (sha) body.sha = sha;
  const response = await github(env, '/contents/' + encodePath(SITE_CONFIG_PATH), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.status === 409 || response.status === 422) {
    throw new HttpError(409, 'The settings changed on GitHub since you opened this page. Reload and try again.');
  }
  if (!response.ok) throw new HttpError(502, 'GitHub rejected the commit');
  const result = await response.json();
  return json({ ok: true, config, sha: result.content?.sha || '', commitUrl: result.commit?.html_url || '' });
}

export const onRequest = ({ request, env }) => handleErrors(async () => {
  await authorize(request, env);
  if (request.method === 'GET') return json(await readConfig(env));
  if (request.method === 'POST') return saveConfig(request, env);
  return json({ error: 'Method not allowed' }, 405);
});
