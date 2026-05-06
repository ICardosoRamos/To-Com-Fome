/** API origin only (no trailing slash). Paths include `/api/v1`. */
export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_URL as string | undefined;
  return (raw ?? 'http://localhost:3000').replace(/\/+$/, '');
}
