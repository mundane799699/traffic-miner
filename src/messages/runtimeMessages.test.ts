import { describe, expect, it } from 'vitest';
import {
  ENRICH_SIMILARWEB_MESSAGE,
  isEnrichSimilarwebMessage,
} from './runtimeMessages';

describe('runtimeMessages', () => {
  it('accepts Similarweb enrichment messages for one domain only', () => {
    expect(
      isEnrichSimilarwebMessage({
        type: ENRICH_SIMILARWEB_MESSAGE,
        payload: {
          domain: 'propsbot.ai',
        },
      }),
    ).toBe(true);

    expect(
      isEnrichSimilarwebMessage({
        type: ENRICH_SIMILARWEB_MESSAGE,
        payload: {
          domains: ['propsbot.ai', 'missing.ai'],
        },
      }),
    ).toBe(false);
  });
});
