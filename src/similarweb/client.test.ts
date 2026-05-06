import { describe, expect, it, vi } from 'vitest';
import { fetchSimilarwebData } from './client';

describe('fetchSimilarwebData', () => {
  it('requests the Similarweb free endpoint for a domain', async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ SiteName: 'propsbot.ai' }), {
        headers: { 'content-type': 'application/json' },
        status: 200,
      }),
    );

    const data = await fetchSimilarwebData('propsbot.ai', fetcher);

    expect(fetcher).toHaveBeenCalledWith(
      'https://data.similarweb.com/api/v1/data?domain=propsbot.ai',
      expect.objectContaining({
        headers: expect.objectContaining({
          'User-Agent': expect.stringContaining('Mozilla/5.0'),
        }),
      }),
    );
    expect(data).toEqual({ SiteName: 'propsbot.ai' });
  });

  it('throws a useful error for non-ok responses', async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response('rate limited', {
        status: 429,
        statusText: 'Too Many Requests',
      }),
    );

    await expect(fetchSimilarwebData('propsbot.ai', fetcher)).rejects.toThrow(
      'Similarweb request failed for propsbot.ai: 429 Too Many Requests',
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('retries transient network failures before succeeding', async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('network failed'))
      .mockRejectedValueOnce(new TypeError('network failed again'))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ SiteName: 'propsbot.ai' }), {
          status: 200,
        }),
      );

    const data = await fetchSimilarwebData('propsbot.ai', fetcher, {
      retryDelayMs: 0,
    });

    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(data).toEqual({ SiteName: 'propsbot.ai' });
  });
});
