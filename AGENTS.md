# Agents Guide

## Current MVP

Traffic Miner is a WXT + React browser extension. The current MVP supports Toolify only:

```
Toolify page -> Content Script -> Background Script -> Dexie/IndexedDB -> Dashboard Page
```

- Content script extracts AI tool records from `https://www.toolify.ai/*`
- Background script receives scraped records and writes them with Dexie
- Dashboard page is an extension page opened from the toolbar action
- Popup UI is intentionally not used
- Similarweb enrichment is dashboard-triggered and runs in the background

## Architecture Principles

### Message-Driven Architecture

The extension uses Chrome's runtime messaging API for inter-component communication:

```
Content Script  --sendMessage-->  Background Script  --Dexie-->  IndexedDB
(scrape data)                     (orchestrate/save)              (persist)

Dashboard Page  --Dexie read-------------------------------------> IndexedDB
(display data)
```

- Content scripts extract data from target sites and send messages only
- Background script is the write path for scraped data
- Dashboard is a read-only view of stored data
- Shared message contracts live in `src/messages/`
- Shared persistence logic lives in `src/db/`

### Extension Action

The toolbar action does not use a popup. The manifest keeps an action without `default_popup`, and the background script opens the dashboard page:

```typescript
browser.action.onClicked.addListener(() => {
  void browser.tabs.create({
    url: browser.runtime.getURL('/dashboard.html'),
  });
});
```

The dashboard entrypoint lives in `entrypoints/dashboard/`.

### Scraper Pattern

Scraper logic should live under `src/scrapers/` and be unit tested.

Current Toolify scraper:

- File: `src/scrapers/toolify.ts`
- Test: `src/scrapers/toolify.test.ts`
- Entrypoint: `entrypoints/content.ts`
- Match: `https://www.toolify.ai/*`

Each scraper should return structured tool records, not raw URLs only:

```typescript
interface ScrapedTool {
  source: string;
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

When adding a new site scraper:

1. Add extraction logic in `src/scrapers/{sitename}.ts`
2. Add unit tests with representative DOM samples
3. Add or extend a content script match pattern in `entrypoints/`
4. Send records to background via `browser.runtime.sendMessage`
5. Keep DOM parsing site-specific and persistence site-agnostic

## Data Flow

```
┌─────────────┐     message       ┌──────────────┐     Dexie      ┌───────────┐
│  Content    │ ────────────────> │  Background  │ ─────────────> │ IndexedDB │
│  Script     │  {tools: [...]}   │  Script      │  scrapedTools  │           │
└─────────────┘                   └──────────────┘                └─────┬─────┘
                                                                         │
                                                                         │ Dexie read
                                                                         ▼
                                                                  ┌────────────┐
                                                                  │ Dashboard  │
                                                                  │ Page       │
                                                                  └────────────┘
```

## Storage Schema

All MVP data is persisted in IndexedDB via Dexie.

Database:

- Name: `traffic-miner`
- Tables:
  - `scrapedTools`: `&id, source, handle, domain, scrapedAt`
  - `trafficData`: `&domain, status, fetchedAt`

Record identity:

```typescript
id = `${source}:${handle}`;
```

This makes repeated scraping idempotent for the same source and handle.

## Dashboard UI

- Entry: `entrypoints/dashboard/index.html`
- React app: `entrypoints/dashboard/Dashboard.tsx`
- Styles: TailwindCSS via `entrypoints/dashboard/style.css`
- Tailwind is wired through `@tailwindcss/vite` in `wxt.config.ts`

The dashboard should remain a read-only reporting surface unless a feature explicitly requires writes such as delete/export state.

## Similarweb API Integration

Similarweb enrichment is triggered from the dashboard and executed by the background script.

Current rules:

- All Similarweb API calls go through the background script
- Host permission is declared for `https://data.similarweb.com/*`
- Batch processing uses configurable delay, default 3s between requests
- Network failures are retried up to 3 attempts
- HTTP errors are saved as failed traffic records and do not block the batch
- Response data is stored as-is; transformation happens at display time

Endpoint:

```text
GET https://data.similarweb.com/api/v1/data?domain={domain}
```

## Report Dimensions

Future enriched reports should support sorting/filtering by these metrics:

| Metric | Source Field | Why It Matters |
|--------|-------------|----------------|
| Monthly Visits | `Engagments.Visits` | Traffic volume |
| Visit Growth | `EstimatedMonthlyVisits` | Growth trend |
| Bounce Rate | `Engagments.BounceRate` | User engagement |
| Traffic Source Mix | `TrafficSources` | SEO vs Direct vs Social |
| Top Keywords CPC | `TopKeywords[].Cpc` | Monetization potential |
| Search Traffic % | `TrafficSources.Search` | SEO opportunity signal |
| Global Rank | `GlobalRank.Rank` | Overall competitiveness |
| AI Traffic | `AiTrafficDetails` | AI referral trend |

## Error Handling Strategy

- Invalid domains: skip and avoid saving unusable records
- Duplicate records: upsert by `source:handle`
- Network errors during enrichment: retry up to 3 attempts
- Rate limiting: preserve delay between requests and save failures without blocking
- Storage quota: warn user when approaching limits

## Testing And Verification

Before completing feature work, run:

```bash
pnpm test
pnpm compile
pnpm build
```

Relevant tests:

- Scraper behavior: `src/scrapers/*.test.ts`
- Dexie persistence: `src/db/*.test.ts`
- Similarweb client and batch enrichment: `src/similarweb/*.test.ts`

## Adding New Features

### New Navigation Site Scraper

1. Add scraper module and tests under `src/scrapers/`
2. Add content-script matching for the target site
3. Extract structured tool records
4. Send `traffic-miner:scraped-tools` messages to background
5. Test with `pnpm dev` and the real target site

### New Dashboard Column

1. Identify the stored field or add it to `ScrapedToolRecord`
2. Update the table in `entrypoints/dashboard/Dashboard.tsx`
3. Add sort/filter behavior if useful
4. Add or update tests when logic moves outside the component

### New Export Format

Export logic belongs in the dashboard page. Add format handlers alongside future CSV support.
