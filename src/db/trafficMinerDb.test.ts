import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createTrafficMinerDb,
  saveScrapedTools,
  saveTrafficData,
} from './trafficMinerDb';

describe('trafficMinerDb', () => {
  afterEach(async () => {
    const db = createTrafficMinerDb();
    await db.delete();
    db.close();
  });

  it('upserts scraped tools by source and handle', async () => {
    const db = createTrafficMinerDb();

    await saveScrapedTools(db, [
      {
        categories: ['AI Sports Betting'],
        description: 'First description.',
        detailUrl: 'https://www.toolify.ai/tool/propsbot-ai',
        domain: 'propsbot.ai',
        externalUrl: 'https://propsbot.ai/',
        handle: 'propsbot-ai',
        name: 'PropsBot.AI',
        source: 'toolify',
        sourcePageUrl: 'https://www.toolify.ai/',
      },
    ]);
    await saveScrapedTools(db, [
      {
        categories: ['AI Sports Betting'],
        description: 'Updated description.',
        detailUrl: 'https://www.toolify.ai/tool/propsbot-ai',
        domain: 'propsbot.ai',
        externalUrl: 'https://propsbot.ai/',
        handle: 'propsbot-ai',
        name: 'PropsBot.AI',
        source: 'toolify',
        sourcePageUrl: 'https://www.toolify.ai/new',
      },
    ]);

    const rows = await db.scrapedTools.toArray();

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      description: 'Updated description.',
      id: 'toolify:propsbot-ai',
      sourcePageUrl: 'https://www.toolify.ai/new',
    });
    expect(rows[0]?.scrapedAt).toEqual(expect.any(Number));
  });

  it('upserts Similarweb traffic data by domain', async () => {
    const db = createTrafficMinerDb();

    await saveTrafficData(db, {
      data: { SiteName: 'propsbot.ai', Engagments: { Visits: '5985' } },
      domain: 'propsbot.ai',
      status: 'success',
    });
    await saveTrafficData(db, {
      data: { SiteName: 'propsbot.ai', GlobalRank: { Rank: 12345 } },
      domain: 'propsbot.ai',
      status: 'success',
    });

    const rows = await db.trafficData.toArray();

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      data: { SiteName: 'propsbot.ai', GlobalRank: { Rank: 12345 } },
      domain: 'propsbot.ai',
      status: 'success',
    });
    expect(rows[0]?.fetchedAt).toEqual(expect.any(Number));
  });
});
