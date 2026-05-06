# Traffic Miner

## Project Overview

Traffic Miner is a browser extension for discovering website opportunities from AI navigation sites. The current MVP scrapes Toolify, stores structured tool records in IndexedDB through Dexie, and displays them in a full extension dashboard page.

The product direction is:

1. **Scrape** - Extract tool records from AI navigation sites
2. **Persist** - Save normalized records in IndexedDB
3. **Review** - Inspect/search/sort tools in the dashboard
4. **Enrich** - Fetch Similarweb traffic data from the dashboard

## Current MVP Status

Implemented:

- Toolify scraper for `https://www.toolify.ai/*`
- Content script message flow
- Background write path
- Dexie/IndexedDB persistence
- Full-page dashboard opened from the extension toolbar action
- TailwindCSS dashboard styling
- Similarweb free API enrichment
- Unit tests for scraper and persistence

Not implemented yet:

- Export formats
- Additional sites such as Futurepedia, TheresAnAIForThat, or AIStart

## Tech Stack

- **Framework**: WXT
- **UI**: React 19 + TypeScript
- **Styling**: TailwindCSS 4 via `@tailwindcss/vite`
- **Storage**: IndexedDB via Dexie
- **Tests**: Vitest, happy-dom, fake-indexeddb
- **Package Manager**: pnpm
- **Target Browser**: Chrome MV3 first

## Project Structure

```text
entrypoints/
  background.ts             # Toolbar action + message handling + persistence orchestration
  content.ts                # Toolify content script
  dashboard/
    index.html              # Unlisted extension page
    main.tsx                # React mount
    Dashboard.tsx           # Read-only dashboard UI
    style.css               # Tailwind entry

src/
  db/
    trafficMinerDb.ts       # Dexie database and save helpers
    trafficMinerDb.test.ts
  messages/
    runtimeMessages.ts      # Runtime message contracts
  similarweb/
    client.ts               # Similarweb API client with retry
    enrich.ts               # Batch enrichment and persistence
  scrapers/
    toolify.ts              # Toolify DOM extraction
    toolify.test.ts
```

## Commands

- `pnpm dev` - Dev mode for Chrome
- `pnpm dev:firefox` - Dev mode for Firefox
- `pnpm test` - Run unit tests
- `pnpm compile` - TypeScript type check
- `pnpm build` - Build for Chrome
- `pnpm build:firefox` - Build for Firefox
- `pnpm zip` - Package Chrome extension

Before marking work complete, run:

```bash
pnpm test
pnpm compile
pnpm build
```

## Extension Behavior

The extension action intentionally has no popup. The background script opens the dashboard:

```typescript
browser.action.onClicked.addListener(() => {
  void browser.tabs.create({
    url: browser.runtime.getURL('/dashboard.html'),
  });
});
```

This follows the WXT action-without-popup pattern.

## Data Model

Dexie database:

- Database name: `traffic-miner`
- Tables:
  - `scrapedTools`: `&id, source, handle, domain, scrapedAt`
  - `trafficData`: `&domain, status, fetchedAt`

Record ID:

```typescript
`${source}:${handle}`
```

This keeps repeated scrapes idempotent.

Core scraped record:

```typescript
interface ScrapedTool {
  source: 'toolify';
  sourcePageUrl: string;
  handle: string;
  name: string;
  description: string;
  detailUrl: string;
  externalUrl: string;
  domain: string;
  logoUrl?: string;
  categories: string[];
}
```

## Toolify Scraper

The Toolify scraper reads `.tool-item[data-handle]` cards and extracts:

- `handle` from `data-handle`
- `name` from `.tool-name` or image alt text
- `description` from `.tool-desc`
- `detailUrl` from `/tool/...`
- `externalUrl` from the non-Toolify HTTP link
- `domain` from the external URL hostname
- `logoUrl` from image `src`
- `categories` from `/category/...` links

The content script uses a debounced `MutationObserver` so dynamically rendered cards can be captured after page updates.

## Similarweb Free API

Similarweb enrichment is triggered from the dashboard and handled by the background script.

Endpoint:

```text
GET https://data.similarweb.com/api/v1/data?domain={domain}
```

Implementation rules:

- Call from background only
- Use host permission for `https://data.similarweb.com/*`
- Add request delay, default 3s between domains
- Retry transient network failures up to 3 attempts
- Save HTTP errors as failed traffic records without blocking the batch
- Store raw response separately in `trafficData`
- Transform metrics at display time

Important response fields for future reports:

| Field | Description |
|-------|-------------|
| `SiteName` | Domain name |
| `GlobalRank.Rank` | Global traffic rank |
| `Engagments.Visits` | Monthly visits |
| `Engagments.BounceRate` | Bounce rate |
| `Engagments.PagePerVisit` | Pages per visit |
| `Engagments.TimeOnSite` | Avg time on site |
| `EstimatedMonthlyVisits` | Recent visit history |
| `TrafficSources` | Traffic breakdown |
| `TopCountryShares` | Top countries by traffic share |
| `TopKeywords` | SEO keywords with volume and CPC |
| `Category` | Website category |
| `AiTrafficDetails` | AI chatbot referral traffic data |

## Target Navigation Sites

Current:

- `toolify.ai` - implemented

Future candidates:

- `theresanaiforthat.com`
- `futurepedia.io`
- `aistart.ai`

Each site should have dedicated extraction logic and tests.

## Coding Guidelines

- Keep comments in English
- Prefer Chinese UI copy when the feature is user-facing in this project
- Keep content scripts site-specific and small
- Keep background as the orchestration and write path
- Keep dashboard read-only unless a feature explicitly needs writes
- Store data in IndexedDB via Dexie, not `chrome.storage.local`
- Use typed runtime messages from `src/messages/`
- Add tests for parsing and persistence behavior
- Minimize blast radius of changes
