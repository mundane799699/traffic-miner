import { useEffect, useMemo, useState } from "react";
import {
  getTrafficMinerDb,
  type ScrapedToolRecord,
  type TrafficDataRecord,
} from "../../src/db/trafficMinerDb";
import {
  ENRICH_SIMILARWEB_MESSAGE,
  type EnrichSimilarwebResponse,
} from "../../src/messages/runtimeMessages";

type SortKey = "scrapedAt" | "name" | "domain";

function Dashboard() {
  const [tools, setTools] = useState<ScrapedToolRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [trafficData, setTrafficData] = useState<
    Record<string, TrafficDataRecord>
  >({});
  const [enrichingDomains, setEnrichingDomains] = useState<Set<string>>(
    () => new Set(),
  );
  const [enrichmentMessage, setEnrichmentMessage] = useState("");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("scrapedAt");

  const loadTools = async () => {
    setIsLoading(true);
    const db = getTrafficMinerDb();
    const [rows, trafficRows] = await Promise.all([
      db.scrapedTools.toArray(),
      db.trafficData.toArray(),
    ]);
    setTools(rows);
    setTrafficData(
      Object.fromEntries(trafficRows.map((row) => [row.domain, row])),
    );
    setIsLoading(false);
  };

  useEffect(() => {
    void loadTools();
  }, []);

  const loadTrafficForDomain = async (domain: string) => {
    const traffic = await getTrafficMinerDb().trafficData.get(domain);

    setTrafficData((current) => {
      const next = { ...current };

      if (traffic) {
        next[domain] = traffic;
      } else {
        delete next[domain];
      }

      return next;
    });
  };

  const filteredTools = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = normalizedQuery
      ? tools.filter((tool) => {
          const searchable = [
            tool.name,
            tool.domain,
            tool.description,
            ...tool.categories,
          ]
            .join(" ")
            .toLowerCase();
          return searchable.includes(normalizedQuery);
        })
      : tools;

    return [...filtered].sort((a, b) => {
      if (sortKey === "scrapedAt") {
        return b.scrapedAt - a.scrapedAt;
      }

      return a[sortKey].localeCompare(b[sortKey]);
    });
  }, [query, sortKey, tools]);

  const domainCount = new Set(tools.map((tool) => tool.domain)).size;
  const categoryCount = new Set(tools.flatMap((tool) => tool.categories)).size;
  const enrichedCount = Object.values(trafficData).filter(
    (row) => row.status === "success",
  ).length;
  const failedEnrichmentCount = Object.values(trafficData).filter(
    (row) => row.status === "error",
  ).length;

  const enrichDomain = async (domain: string) => {
    if (!domain || enrichingDomains.has(domain)) {
      return;
    }

    setEnrichingDomains((current) => new Set(current).add(domain));
    setEnrichmentMessage(`Fetching Similarweb data for ${domain}...`);

    try {
      const response = (await browser.runtime.sendMessage({
        type: ENRICH_SIMILARWEB_MESSAGE,
        payload: {
          domain,
        },
      })) as EnrichSimilarwebResponse;

      setEnrichmentMessage(
        response.succeeded === 1
          ? `Similarweb data saved for ${domain}.`
          : `Similarweb failed for ${domain}.`,
      );
      await loadTrafficForDomain(domain);
    } catch (error) {
      setEnrichmentMessage(
        error instanceof Error
          ? error.message
          : "Similarweb enrichment failed.",
      );
    } finally {
      setEnrichingDomains((current) => {
        const next = new Set(current);
        next.delete(domain);
        return next;
      });
    }
  };

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-8 py-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              Traffic Miner
            </p>
            <h1 className="mt-1 text-3xl font-semibold text-slate-950">
              Toolify 数据看板
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => void loadTools()}
            >
              Refresh
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-8 py-6">
        <div className="grid grid-cols-5 gap-4">
          <Metric label="Saved tools" value={tools.length} />
          <Metric label="Unique domains" value={domainCount} />
          <Metric label="Categories" value={categoryCount} />
          <Metric label="Traffic enriched" value={enrichedCount} />
          <Metric label="Traffic failed" value={failedEnrichmentCount} />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-4">
          <input
            className="h-10 w-full max-w-md rounded-md border border-slate-300 bg-white px-3 text-sm outline-none ring-emerald-600/20 placeholder:text-slate-400 focus:border-emerald-700 focus:ring-4"
            placeholder="Search name, domain, description, category"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-emerald-700"
            value={sortKey}
            onChange={(event) => setSortKey(event.target.value as SortKey)}
          >
            <option value="scrapedAt">Latest scraped</option>
            <option value="name">Name</option>
            <option value="domain">Domain</option>
          </select>
        </div>

        {isLoading ? (
          <EmptyState text="Loading saved tools..." />
        ) : filteredTools.length === 0 ? (
          <EmptyState text="Open Toolify, refresh that page, then come back here." />
        ) : (
          <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <table className="w-full table-fixed border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-[23%] px-4 py-3">Tool</th>
                  <th className="w-[13%] px-4 py-3">Domain</th>
                  <th className="w-[12%] px-4 py-3">Traffic</th>
                  <th className="w-[10%] px-4 py-3">Rank</th>
                  <th className="w-[20%] px-4 py-3">Description</th>
                  <th className="w-[12%] px-4 py-3">Categories</th>
                  <th className="w-[10%] px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTools.map((tool) => {
                  const traffic = trafficData[tool.domain];
                  const isDomainEnriching = enrichingDomains.has(tool.domain);

                  return (
                    <tr key={tool.id} className="align-top hover:bg-slate-50">
                      <td className="px-4 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          {tool.logoUrl ? (
                            <img
                              className="h-10 w-10 flex-none rounded-md bg-slate-100 object-cover"
                              src={tool.logoUrl}
                              alt=""
                            />
                          ) : (
                            <div className="flex h-10 w-10 flex-none items-center justify-center rounded-md bg-emerald-700 text-sm font-bold text-white">
                              {tool.name.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <a
                              href={tool.externalUrl}
                              target="_blank"
                              className="block truncate font-semibold text-slate-950 hover:text-emerald-800"
                            >
                              {tool.name}
                            </a>
                            <a
                              href={tool.detailUrl}
                              target="_blank"
                              className="mt-1 block truncate text-xs text-slate-500 hover:text-slate-800"
                            >
                              {tool.handle}
                            </a>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        <a
                          href={`https://${tool.domain}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium hover:text-emerald-800 hover:underline"
                        >
                          {tool.domain}
                        </a>
                      </td>
                      <td className="px-4 py-4">
                        <TrafficCell traffic={traffic} />
                      </td>
                      <td className="px-4 py-4">
                        <span className="font-medium text-slate-700">
                          {formatGlobalRank(traffic)}
                        </span>
                      </td>
                      <td className="px-4 py-4 leading-6 text-slate-600">
                        <p className="line-clamp-3">
                          {tool.description || "No description captured."}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          {tool.categories.slice(0, 4).map((category) => (
                            <span
                              className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800"
                              key={category}
                            >
                              {category}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          className="whitespace-nowrap rounded-md border border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60"
                          onClick={() => void enrichDomain(tool.domain)}
                          disabled={isDomainEnriching}
                        >
                          {isDomainEnriching
                            ? "Fetching..."
                            : traffic
                              ? "Retry SW"
                              : "Fetch SW"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <span className="block text-3xl font-semibold text-slate-950">
        {value}
      </span>
      <span className="mt-2 block text-sm font-medium text-slate-500">
        {label}
      </span>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="mt-10 rounded-lg border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-sm font-medium text-slate-500">
      {text}
    </div>
  );
}

function TrafficCell({ traffic }: { traffic?: TrafficDataRecord }) {
  if (!traffic) {
    return <span className="text-slate-400">Not fetched</span>;
  }

  if (traffic.status === "error") {
    return (
      <span
        className="text-xs font-semibold text-red-700"
        title={traffic.error}
      >
        Failed
      </span>
    );
  }

  return (
    <div>
      <span className="block font-semibold text-slate-900">
        {formatMonthlyVisits(traffic)}
      </span>
      <span className="mt-1 block text-xs text-slate-500">
        Bounce {formatBounceRate(traffic)}
      </span>
    </div>
  );
}

function formatMonthlyVisits(traffic?: TrafficDataRecord): string {
  const visits = traffic?.data?.Engagments;
  const value =
    typeof visits === "object" && visits !== null && "Visits" in visits
      ? Number(visits.Visits)
      : NaN;

  return Number.isFinite(value) ? compactNumber(value) : "-";
}

function formatBounceRate(traffic?: TrafficDataRecord): string {
  const engagements = traffic?.data?.Engagments;
  const value =
    typeof engagements === "object" &&
    engagements !== null &&
    "BounceRate" in engagements
      ? Number(engagements.BounceRate)
      : NaN;

  return Number.isFinite(value) ? `${(value * 100).toFixed(1)}%` : "-";
}

function formatGlobalRank(traffic?: TrafficDataRecord): string {
  const globalRank = traffic?.data?.GlobalRank;
  const value =
    typeof globalRank === "object" &&
    globalRank !== null &&
    "Rank" in globalRank
      ? Number(globalRank.Rank)
      : NaN;

  return Number.isFinite(value) ? `#${compactNumber(value)}` : "-";
}

function compactNumber(value: number): string {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 1,
    notation: "compact",
  }).format(value);
}

export default Dashboard;
