import Dexie, { type Table } from 'dexie';
import type { ScrapedTool } from '../scrapers/toolify';

export interface ScrapedToolRecord extends ScrapedTool {
  id: string;
  scrapedAt: number;
}

export class TrafficMinerDb extends Dexie {
  scrapedTools!: Table<ScrapedToolRecord, string>;

  constructor(name = 'traffic-miner') {
    super(name);

    this.version(1).stores({
      scrapedTools: '&id, source, handle, domain, scrapedAt',
    });
  }
}

let db: TrafficMinerDb | undefined;

export function createTrafficMinerDb(name?: string): TrafficMinerDb {
  return new TrafficMinerDb(name);
}

export function getTrafficMinerDb(): TrafficMinerDb {
  db ??= createTrafficMinerDb();
  return db;
}

export async function saveScrapedTools(
  database: TrafficMinerDb,
  tools: ScrapedTool[],
): Promise<ScrapedToolRecord[]> {
  const scrapedAt = Date.now();
  const records = tools.map((tool) => ({
    ...tool,
    id: `${tool.source}:${tool.handle}`,
    scrapedAt,
  }));

  await database.scrapedTools.bulkPut(records);
  return records;
}
