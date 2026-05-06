# Agents Guide

## Architecture Principles

### Message-Driven Architecture

The extension uses Chrome's messaging API for inter-component communication:

```
Content Script  --sendMessage-->  Background Script  --storage-->  Popup UI
(scrape data)                     (enrich via API)                 (display report)
```

- Content scripts only extract and send raw URLs
- Background script is the single orchestrator for all logic
- Popup is a pure read-only view of stored data

### Scraper Pattern

Each navigation site scraper follows the Strategy pattern:

```typescript
interface SiteScraper {
  matches: string[];         // URL match patterns for content script
  extractUrls(): string[];   // DOM parsing logic to extract tool URLs
}
```

When adding a new site scraper:
1. Create a new content script file in `entrypoints/` (e.g., `entrypoints/content-futurepedia.ts`)
2. Define `matches` for the target site
3. Implement DOM-specific extraction logic
4. Send extracted URLs to background via `browser.runtime.sendMessage`

### Data Flow

```
┌─────────────┐     message      ┌──────────────┐     storage     ┌─────────┐
│   Content    │ ──────────────> │  Background   │ ─────────────> │  Popup  │
│   Scripts    │  {urls: [...]}  │    Script     │  {reports:[]}  │   UI    │
└─────────────┘                  └──────┬───────┘                 └─────────┘
                                        │
                                        │ fetch
                                        ▼
                                 ┌──────────────┐
                                 │  Similarweb  │
                                 │  Free API    │
                                 └──────────────┘
```

### Storage Schema

All data persisted in `chrome.storage.local`:

```typescript
interface StorageSchema {
  // Scraped URLs grouped by source site
  scrapedUrls: Record<string, string[]>;

  // Enriched traffic data indexed by domain
  trafficData: Record<string, SimilarwebData>;

  // Task state for batch processing
  taskState: {
    status: 'idle' | 'scraping' | 'enriching' | 'done';
    progress: number;
    total: number;
    errors: Array<{ domain: string; error: string }>;
  };
}
```

### Similarweb API Integration

- All API calls go through the background script (avoids CORS)
- Batch processing with configurable delay (default 3s between requests)
- Failed requests are logged and skippable, not blocking
- Response data is stored as-is, transformation happens at display time

### Report Dimensions

The popup report should support sorting/filtering by these key metrics:

| Metric | Source Field | Why It Matters |
|--------|-------------|----------------|
| Monthly Visits | `Engagments.Visits` | Traffic volume |
| Visit Growth | `EstimatedMonthlyVisits` | Growth trend (MoM) |
| Bounce Rate | `Engagments.BounceRate` | User engagement |
| Traffic Source Mix | `TrafficSources` | SEO vs Direct vs Social |
| Top Keywords CPC | `TopKeywords[].Cpc` | Monetization potential |
| Search Traffic % | `TrafficSources.Search` | SEO opportunity signal |
| Global Rank | `GlobalRank.Rank` | Overall competitiveness |
| AI Traffic | `AiTrafficDetails` | AI referral trend |

### Error Handling Strategy

- Network errors: retry with exponential backoff (max 3 retries)
- Rate limiting: increase delay between requests dynamically
- Invalid domains: skip and log to `taskState.errors`
- Storage quota: warn user when approaching limits

## Adding New Features

### New Navigation Site Scraper

1. Add content script: `entrypoints/content-{sitename}.ts`
2. Set correct `matches` pattern
3. Implement URL extraction from page DOM
4. Test with `pnpm dev` and visit the target site

### New Report Column

1. Identify the Similarweb response field
2. Add column definition to the report table config
3. Implement sort/filter comparator if needed

### New Export Format

Export logic lives in the popup. Add format handlers alongside existing ones (CSV baseline).
