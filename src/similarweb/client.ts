export type SimilarwebData = Record<string, unknown>;
export type SimilarwebFetcher = typeof fetch;

export interface FetchSimilarwebOptions {
  maxAttempts?: number;
  retryDelayMs?: number;
}

const SIMILARWEB_ENDPOINT = 'https://data.similarweb.com/api/v1/data';
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export async function fetchSimilarwebData(
  domain: string,
  fetcher: SimilarwebFetcher = fetch,
  options: FetchSimilarwebOptions = {},
): Promise<SimilarwebData> {
  const url = new URL(SIMILARWEB_ENDPOINT);
  url.searchParams.set('domain', domain);
  const maxAttempts = options.maxAttempts ?? 3;
  const retryDelayMs = options.retryDelayMs ?? 1000;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetcher(url.toString(), {
        headers: {
          'User-Agent': BROWSER_USER_AGENT,
        },
      });

      if (!response.ok) {
        throw new SimilarwebHttpError(
          domain,
          response.status,
          response.statusText,
        );
      }

      return (await response.json()) as SimilarwebData;
    } catch (error) {
      if (attempt === maxAttempts || error instanceof SimilarwebHttpError) {
        throw error;
      }

      await delay(retryDelayMs * attempt);
    }
  }

  throw new Error(`Similarweb request failed for ${domain}`);
}

class SimilarwebHttpError extends Error {
  constructor(domain: string, status: number, statusText: string) {
    super(`Similarweb request failed for ${domain}: ${status} ${statusText}`);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
