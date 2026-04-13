const KEY = 'store_portal_device_id';

function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `web:${crypto.randomUUID()}`;
  }
  return `web:${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

/** Stable id for LoginDto / LogoutDto (backend requires min length). */
export function getDeviceId(): string {
  try {
    const existing = localStorage.getItem(KEY);
    if (existing && existing.length >= 8) return existing;
    const next = randomId();
    localStorage.setItem(KEY, next);
    return next;
  } catch {
    return 'web:fallback-device-id';
  }
}
