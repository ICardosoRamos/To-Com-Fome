import { Configuration } from '@/api/generated/runtime';
import { getApiBaseUrl } from '@/lib/api-env';

export function createOpenApiConfiguration(
  getToken: () => string | null,
): Configuration {
  return new Configuration({
    basePath: getApiBaseUrl(),
    accessToken: async () => getToken() ?? '',
  });
}
