export const OWNER_DEVICE_COOKIE = 'ns_owner_device';

export function isOwnerDevice(cookieText) {
  const text = typeof cookieText === 'string' ? cookieText : typeof document === 'undefined' ? '' : document.cookie;
  return text.split(';').some((part) => part.trim() === OWNER_DEVICE_COOKIE + '=1');
}

export function signInHref(pathname) {
  return '/signin?return=' + encodeURIComponent(pathname || '/');
}
