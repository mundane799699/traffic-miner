import type { ScrapedTool } from '../scrapers/toolify';

export const SCRAPED_TOOLS_MESSAGE = 'traffic-miner:scraped-tools';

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

export type RuntimeMessage = ScrapedToolsMessage;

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
