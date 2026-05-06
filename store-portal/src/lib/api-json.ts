import { ResponseError } from '@/api/generated/runtime';

export async function readJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

type MessageBody = { message?: string | string[] };

export async function getApiErrorMessage(error: unknown): Promise<string> {
  if (error instanceof ResponseError) {
    try {
      const body = (await error.response.clone().json()) as MessageBody;
      if (typeof body?.message === 'string') return body.message;
      if (Array.isArray(body?.message)) return body.message.join(', ');
    } catch {
      /* ignore */
    }
    return error.response.statusText || 'Request failed';
  }
  if (error && typeof error === 'object' && 'body' in error) {
    const b = (error as { body?: MessageBody }).body;
    if (typeof b?.message === 'string') return b.message;
    if (Array.isArray(b?.message)) return b.message.join(', ');
  }
  if (error instanceof Error) return error.message;
  return 'Unknown error';
}
