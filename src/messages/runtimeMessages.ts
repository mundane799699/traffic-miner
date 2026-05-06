import type { ScrapedTool } from '../scrapers/toolify';

export const SCRAPED_TOOLS_MESSAGE = 'traffic-miner:scraped-tools';
export const ENRICH_SIMILARWEB_MESSAGE = 'traffic-miner:enrich-similarweb';

export interface ScrapedToolsMessage {
  type: typeof SCRAPED_TOOLS_MESSAGE;
  payload: {
    source: 'toolify';
    tools: ScrapedTool[];
  };
}

export interface ScrapedToolsResponse {
  saved: number;
}

export interface EnrichSimilarwebMessage {
  type: typeof ENRICH_SIMILARWEB_MESSAGE;
  payload: {
    domain: string;
  };
}

export interface EnrichSimilarwebResponse {
  total: number;
  succeeded: number;
  failed: number;
}

export type RuntimeMessage = ScrapedToolsMessage | EnrichSimilarwebMessage;

export function isScrapedToolsMessage(
  message: unknown,
): message is ScrapedToolsMessage {
  return (
    typeof message === 'object' &&
    message !== null &&
    'type' in message &&
    message.type === SCRAPED_TOOLS_MESSAGE
  );
}

export function isEnrichSimilarwebMessage(
  message: unknown,
): message is EnrichSimilarwebMessage {
  return (
    typeof message === 'object' &&
    message !== null &&
    'type' in message &&
    message.type === ENRICH_SIMILARWEB_MESSAGE &&
    'payload' in message &&
    typeof message.payload === 'object' &&
    message.payload !== null &&
    'domain' in message.payload &&
    typeof message.payload.domain === 'string'
  );
}
