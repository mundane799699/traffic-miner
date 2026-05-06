# Traffic Miner

## Project Overview

Browser extension for discovering profitable website opportunities. It scrapes AI navigation sites to collect website URLs, fetches traffic data via Similarweb free API, and generates analytical reports.

### Core Workflow

1. **Scrape** - Content scripts extract website URLs from AI navigation sites
2. **Enrich** - Background script calls Similarweb API to get traffic data for each URL
3. **Report** - Popup UI displays sortable/filterable report tables

## Tech Stack

- **Framework**: WXT (browser extension framework) + React 19 + TypeScript
- **Package Manager**: pnpm
- **Target Browsers**: Chrome (primary), Firefox (secondary)

## Project Structure

```
entrypoints/
  popup/          # Popup UI (React)
  content.ts      # Content script - scrapes navigation sites
  background.ts   # Background script - API calls, data orchestration
```

## Commands

- `pnpm dev` - Dev mode (Chrome)
- `pnpm dev:firefox` - Dev mode (Firefox)
- `pnpm build` - Build for Chrome
- `pnpm build:firefox` - Build for Firefox
- `pnpm compile` - TypeScript type check

## Similarweb Free API

Single endpoint, called from background script:

```
GET https://data.similarweb.com/api/v1/data?domain={domain}
```

**Required header**: `User-Agent` must be a real browser UA string.

**Key response fields**:

| Field | Description |
|-------|-------------|
| `SiteName` | Domain name |
| `GlobalRank.Rank` | Global traffic rank |
| `Engagments.Visits` | Monthly visits |
| `Engagments.BounceRate` | Bounce rate |
| `Engagments.PagePerVisit` | Pages per visit |
| `Engagments.TimeOnSite` | Avg time on site (seconds) |
| `EstimatedMonthlyVisits` | Last 3 months visit history |
| `TrafficSources` | Traffic breakdown (Direct, Search, Social, Referrals, Mail, Paid) |
| `TopCountryShares` | Top countries by traffic share |
| `TopKeywords` | Top SEO keywords with Volume and CPC |
| `Category` | Website category |
| `CategoryRank.Rank` | Rank within category |
| `AiTrafficDetails` | AI chatbot referral traffic data |

**Rate limiting**: Add delay between requests (3s+ recommended). Retry with backoff on failure.

## Target Navigation Sites

Each site needs a dedicated scraper (content script match pattern + extraction logic):

- `theresanaiforthat.com` - AI tool directory
- `futurepedia.io` - AI tool directory
- `aistart.ai` - AI startup directory (supports Chinese `/zh`)

## Coding Guidelines

- All comments in English, all UI text and responses in Chinese
- Keep code simple and readable, avoid over-engineering
- Reuse code, watch cyclomatic complexity
- Use design patterns where appropriate
- Minimize blast radius of changes
- Content scripts must be isolated per target site
- Background script handles all network requests (extension CORS advantage)
- Store scraped data in `chrome.storage.local`
- Popup reads from storage, never makes API calls directly
