# Traffic Miner

## Project Overview

Traffic Miner is a browser extension for discovering website opportunities from AI navigation sites. The current MVP scrapes Toolify, stores structured tool records in IndexedDB through Dexie, and displays them in a full extension dashboard page.

The product direction is:

1. **Scrape** - Extract tool records from AI navigation sites
2. **Persist** - Save normalized records in IndexedDB
3. **Review** - Inspect/search/sort tools in the dashboard
4. **Enrich later** - Add Similarweb traffic data in a future iteration

## Current MVP Status

Implemented:

- Toolify scraper for `https://www.toolify.ai/*`
- Content script message flow
- Background write path
- Dexie/IndexedDB persistence
- Full-page dashboard opened from the extension toolbar action
- TailwindCSS dashboard styling
- Unit tests for scraper and persistence

Not implemented yet:

- Similarweb API enrichment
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
- Table: `scrapedTools`
- Schema: `&id, source, handle, domain, scrapedAt`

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

Similarweb enrichment is planned, not currently wired into the app.

Future endpoint:

```text
GET https://data.similarweb.com/api/v1/data?domain={domain}
```

Future implementation rules:

- Call from background only
- Use a real browser User-Agent if required
- Add request delay, default 3s+
- Retry transient failures with exponential backoff
- Store raw response separately from scraped records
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
