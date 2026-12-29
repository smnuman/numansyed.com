import { hasValidSession, postsConfigured } from './editorAuth.js';

export const REPO = 'smnuman/numansyed.com';
export const BRANCH = 'main';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function base64ToUtf8(base64) {
  const binary = atob(String(base64).replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function githubHeaders(env) {
  return {
    Authorization: 'Bearer ' + env.GITHUB_TOKEN,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'numansyed-com-editor',
  };
}

export async function github(env, path, init = {}) {
  return fetch('https://api.github.com/repos/' + REPO + path, {
    ...init,
    headers: { ...githubHeaders(env), ...(init.headers || {}) },
  });
}

export function encodePath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

export async function authorize(request, env) {
  if (!postsConfigured(env)) {
    throw new HttpError(503, 'Editor API is not configured');
  }
  if (!(await hasValidSession(request, env.SESSION_SECRET))) {
    throw new HttpError(401, 'Sign in with GitHub to use the editor');
  }
}

export async function handleErrors(run) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status);
    }
    return json({ error: 'Unexpected server error' }, 500);
  }
}
