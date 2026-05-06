import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTrafficMinerDb } from '../db/trafficMinerDb';
import { enrichDomainsWithSimilarweb } from './enrich';

describe('enrichDomainsWithSimilarweb', () => {
  afterEach(async () => {
    const db = createTrafficMinerDb();
    await db.delete();
    db.close();
  });

  it('saves success and error records without blocking the batch', async () => {
    const db = createTrafficMinerDb();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ SiteName: 'propsbot.ai' }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response('not found', {
          status: 404,
          statusText: 'Not Found',
        }),
      );

    const result = await enrichDomainsWithSimilarweb(db, ['propsbot.ai', 'missing.ai'], {
      delayMs: 0,
      fetcher,
    });

    expect(result).toEqual({ failed: 1, succeeded: 1, total: 2 });
    await expect(db.trafficData.get('propsbot.ai')).resolves.toMatchObject({
      data: { SiteName: 'propsbot.ai' },
      domain: 'propsbot.ai',
      status: 'success',
    });
    await expect(db.trafficData.get('missing.ai')).resolves.toMatchObject({
      domain: 'missing.ai',
      error: 'Similarweb request failed for missing.ai: 404 Not Found',
      status: 'error',
    });
  });
});
