const OWNER_LOGIN = 'smnuman';
const SECTION_RE = '(?:blog|findings|garden|til|reviews)';
const SLUG_PART = '[a-z0-9]+(?:-[a-z0-9]+)*';
const RETURN_TO_EDIT_RE = new RegExp('^/edit/' + SLUG_PART + '$');
const RETURN_TO_SECTION_EDIT_RE = new RegExp('^/edit/' + SECTION_RE + '/' + SLUG_PART + '(?:\\?visibility=(?:public|unlisted|private))?$');
const RETURN_TO_WRITE_RE = new RegExp('^/write(?:\\?section=' + SECTION_RE + ')?$');
const RETURN_TO_SITE_RE = new RegExp('^/(?:(?:' + SECTION_RE + ')(?:/' + SLUG_PART + ')?|about)?$');
const RETURN_TO_ADMIN_RE = /^\/admin\/(settings|review|guide)(\/[a-z]+(-[a-z]+)*)?$/;
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const TOKEN_PART_RE = /^[A-Za-z0-9_-]+$/;
const STATE_TTL_S = 600;
const CLOCK_SKEW_S = 60;
const DEFAULT_RETURN_TO = '/write';
const FALLBACK_ORIGIN = 'https://numansyed.com';
const COOKIE_FLAGS = 'HttpOnly; Secure; SameSite=Lax; Path=/';

const SESSION_TTL_S = 604800;
const STATE_COOKIE = 'ns_oauth_state';
const SESSION_COOKIE = 'ns_editor_session';
const OWNER_DEVICE_COOKIE = 'ns_owner_device';
const OWNER_DEVICE_TTL_S = 31536000;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function jsonResponse(data, status = 200, extraHeaders = []) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  for (const [name, value] of extraHeaders) headers.append(name, value);
  return new Response(JSON.stringify(data), { status, headers });
}

export function redirectResponse(location, cookies = []) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers });
}

export function authConfigured(env) {
  return Boolean(env.GITHUB_OAUTH_CLIENT_ID && env.GITHUB_OAUTH_CLIENT_SECRET && env.SESSION_SECRET);
}

export function postsConfigured(env) {
  return authConfigured(env) && Boolean(env.GITHUB_TOKEN);
}

export function validateReturnTo(value, fallback = DEFAULT_RETURN_TO) {
  if (typeof value !== 'string') return fallback;
  if (CONTROL_CHAR_RE.test(value) || value.length > 200) return fallback;
  if (RETURN_TO_SITE_RE.test(value)) return value;
  if (value === '/drafts' || value === '/admin' || value === '/admin?tab=review' || value === '/admin?tab=guide') return value;
  if (RETURN_TO_ADMIN_RE.test(value)) return value;
  if (RETURN_TO_WRITE_RE.test(value)) return value;
  if (RETURN_TO_EDIT_RE.test(value) || RETURN_TO_SECTION_EDIT_RE.test(value)) return value;
  return fallback;
}

function timingSafeEqual(a, b) {
  const left = typeof a === 'string' ? encoder.encode(a) : a;
  const right = typeof b === 'string' ? encoder.encode(b) : b;
  const length = Math.max(left.length, right.length);
  let diff = left.length ^ right.length;
  for (let i = 0; i < length; i += 1) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input) {
  if (!TOKEN_PART_RE.test(input)) return null;
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  try {
    const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function encodeJson(value) {
  return bytesToBase64Url(encoder.encode(JSON.stringify(value)));
}

function decodeJson(part) {
  const bytes = base64UrlToBytes(part);
  if (!bytes) return null;
  try {
    const value = JSON.parse(decoder.decode(bytes));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function sign(secret, data) {
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(data));
  return bytesToBase64Url(new Uint8Array(signature));
}

async function verify(secret, data, signaturePart) {
  const signature = base64UrlToBytes(signaturePart);
  if (!signature || signature.length !== 32) return false;
  return crypto.subtle.verify('HMAC', await hmacKey(secret), signature, encoder.encode(data));
}

async function seal(secret, payload) {
  const body = encodeJson(payload);
  return body + '.' + (await sign(secret, body));
}

async function unseal(secret, token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  if (!(await verify(secret, parts[0], parts[1]))) return null;
  return decodeJson(parts[0]);
}

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

export function randomState() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

export async function createSessionToken(secret, now = nowSeconds()) {
  return seal(secret, { sub: OWNER_LOGIN, iat: now, exp: now + SESSION_TTL_S });
}

export async function verifySessionToken(secret, token) {
  const payload = await unseal(secret, token);
  if (!payload) return false;
  const now = nowSeconds();
  if (payload.sub !== OWNER_LOGIN) return false;
  if (typeof payload.exp !== 'number' || payload.exp <= now) return false;
  if (typeof payload.iat !== 'number' || payload.iat > now + CLOCK_SKEW_S) return false;
  return true;
}

export async function createStateToken(secret, state, returnTo) {
  return seal(secret, { state, returnTo: validateReturnTo(returnTo), exp: nowSeconds() + STATE_TTL_S });
}

export async function readStateToken(secret, token, state) {
  const payload = await unseal(secret, token);
  if (!payload || typeof payload.state !== 'string' || typeof state !== 'string') return null;
  if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds()) return null;
  if (!timingSafeEqual(payload.state, state)) return null;
  return validateReturnTo(payload.returnTo);
}

export function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return '';
}

function cookie(name, value, maxAge) {
  return name + '=' + value + '; ' + COOKIE_FLAGS + '; Max-Age=' + maxAge;
}

function stateCookie(value) {
  return cookie(STATE_COOKIE, value, STATE_TTL_S);
}

function clearStateCookie() {
  return cookie(STATE_COOKIE, '', 0);
}

function sessionCookie(value) {
  return cookie(SESSION_COOKIE, value, SESSION_TTL_S);
}

function clearSessionCookie() {
  return cookie(SESSION_COOKIE, '', 0);
}

export async function hasValidSession(request, secret) {
  return verifySessionToken(secret, readCookie(request, SESSION_COOKIE));
}

export function callbackUrl(request) {
  const origin = new URL(request.url).origin;
  return (origin.startsWith('https://') ? origin : FALLBACK_ORIGIN) + '/api/auth/callback';
}

function ownerDeviceCookie() {
  return OWNER_DEVICE_COOKIE + '=1; Secure; SameSite=Lax; Path=/; Max-Age=' + OWNER_DEVICE_TTL_S;
}

function clearOwnerDeviceCookie() {
  return OWNER_DEVICE_COOKIE + '=; Secure; SameSite=Lax; Path=/; Max-Age=0';
}

export const cookies = {
  stateName: STATE_COOKIE,
  ownerDevice: ownerDeviceCookie,
  clearOwnerDevice: clearOwnerDeviceCookie,
  state: stateCookie,
  clearState: clearStateCookie,
  session: sessionCookie,
  clearSession: clearSessionCookie,
};
