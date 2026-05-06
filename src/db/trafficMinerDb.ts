import Dexie, { type Table } from 'dexie';
import type { ScrapedTool } from '../scrapers/toolify';
import type { SimilarwebData } from '../similarweb/client';

export interface ScrapedToolRecord extends ScrapedTool {
  id: string;
  scrapedAt: number;
}

export type TrafficDataStatus = 'success' | 'error';

export interface TrafficDataRecord {
  domain: string;
  status: TrafficDataStatus;
  fetchedAt: number;
  data?: SimilarwebData;
  error?: string;
}

export type TrafficDataInput = Omit<TrafficDataRecord, 'fetchedAt'>;

export class TrafficMinerDb extends Dexie {
  scrapedTools!: Table<ScrapedToolRecord, string>;
  trafficData!: Table<TrafficDataRecord, string>;

  constructor(name = 'traffic-miner') {
    super(name);

    this.version(1).stores({
      scrapedTools: '&id, source, handle, domain, scrapedAt',
    });
    this.version(2).stores({
      scrapedTools: '&id, source, handle, domain, scrapedAt',
      trafficData: '&domain, status, fetchedAt',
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

export async function saveTrafficData(
  database: TrafficMinerDb,
  input: TrafficDataInput,
): Promise<TrafficDataRecord> {
  const record = {
    ...input,
    fetchedAt: Date.now(),
  };

  await database.trafficData.put(record);
  return record;
}
