// Runtime environment detection shared by app storage and offline resource caches.
// GitHub Pages serves both project sites from the same origin, so path-level
// namespacing is required in addition to the browser's normal origin isolation.
export function detectEnvironment(pathname = globalThis.location?.pathname || '', search = globalThis.location?.search || '') {
  // Canonical project paths take precedence over local-development query overrides.
  if (/\/Nightlamp-Bible(?:\/|$)/i.test(pathname)) return 'production';
  const params = new URLSearchParams(search);
  return /\/Nightlamp-Bible-Staging(?:\/|$)/i.test(pathname) || params.get('nl-env') === 'staging'
    ? 'staging'
    : 'production';
}

export const APP_ENV = 'production'; // Official production distribution.
export const IS_STAGING = APP_ENV === 'staging';
export const STORAGE_SUFFIX = IS_STAGING ? '_staging' : '';
export const APP_VERSION = '2.9.0';
export const scopedName = name => `${name}${STORAGE_SUFFIX}`;
