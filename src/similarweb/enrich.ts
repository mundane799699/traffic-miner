import {
  saveTrafficData,
  type TrafficMinerDb,
} from '../db/trafficMinerDb';
import {
  fetchSimilarwebData,
  type SimilarwebFetcher,
} from './client';

export interface EnrichSimilarwebOptions {
  delayMs?: number;
  fetcher?: SimilarwebFetcher;
}

export interface EnrichSimilarwebResult {
  total: number;
  succeeded: number;
  failed: number;
}

const DEFAULT_DELAY_MS = 3000;

export async function enrichDomainsWithSimilarweb(
  database: TrafficMinerDb,
  domains: string[],
  options: EnrichSimilarwebOptions = {},
): Promise<EnrichSimilarwebResult> {
  const uniqueDomains = Array.from(new Set(domains.filter(Boolean)));
  const delayMs = options.delayMs ?? DEFAULT_DELAY_MS;
  let succeeded = 0;
  let failed = 0;

  for (const [index, domain] of uniqueDomains.entries()) {
    if (index > 0 && delayMs > 0) {
      await delay(delayMs);
    }

    try {
      const data = await fetchSimilarwebData(domain, options.fetcher);
      await saveTrafficData(database, {
        data,
        domain,
        status: 'success',
      });
      succeeded += 1;
    } catch (error) {
      await saveTrafficData(database, {
        domain,
        error: error instanceof Error ? error.message : String(error),
        status: 'error',
      });
      failed += 1;
    }
  }

  return {
    failed,
    succeeded,
    total: uniqueDomains.length,
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
