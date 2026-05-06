export interface ScrapedTool {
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

const TOOLIFY_ORIGIN = 'https://www.toolify.ai';

export function extractToolifyTools(
  document: Document,
  pageUrl: string,
): ScrapedTool[] {
  const cards = Array.from(
    document.querySelectorAll<HTMLElement>('.tool-item[data-handle]'),
  );

  return cards.flatMap((card) => {
    const handle = card.dataset.handle?.trim();
    const detailAnchor = card.querySelector<HTMLAnchorElement>(
      'a[href^="/tool/"]',
    );
    const externalAnchor = Array.from(
      card.querySelectorAll<HTMLAnchorElement>('a[href^="http"]'),
    ).find((anchor) => !isToolifyUrl(anchor.href));

    if (!handle || !detailAnchor || !externalAnchor) {
      return [];
    }

    const externalUrl = normalizeUrl(externalAnchor.href);
    const domain = getHostname(externalUrl);
    if (!domain) {
      return [];
    }

    const logoUrl = card
      .querySelector<HTMLImageElement>('img[alt]')
      ?.getAttribute('src');
    const name =
      text(card.querySelector('.tool-name')) ||
      card.querySelector<HTMLImageElement>('img[alt]')?.alt.trim() ||
      handle;

    return [
      {
        categories: extractCategories(card),
        description: text(card.querySelector('.tool-desc')),
        detailUrl: absolutize(detailAnchor.getAttribute('href') ?? '', pageUrl),
        domain,
        externalUrl,
        handle,
        logoUrl: logoUrl ? absolutize(logoUrl, pageUrl) : undefined,
        name,
        source: 'toolify',
        sourcePageUrl: pageUrl,
      },
    ];
  });
}

function extractCategories(card: HTMLElement): string[] {
  const categories = Array.from(
    card.querySelectorAll<HTMLAnchorElement>('a[href^="/category/"]'),
  )
    .map((anchor) => text(anchor))
    .filter(Boolean);

  return Array.from(new Set(categories));
}

function text(element: Element | null): string {
  return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function absolutize(url: string, baseUrl: string): string {
  return new URL(url, baseUrl || TOOLIFY_ORIGIN).toString();
}

function normalizeUrl(url: string): string {
  const parsed = new URL(url);
  parsed.hash = '';

  for (const key of Array.from(parsed.searchParams.keys())) {
    if (key.toLowerCase().startsWith('utm_')) {
      parsed.searchParams.delete(key);
    }
  }

  return parsed.toString();
}

function getHostname(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '');
}

function isToolifyUrl(url: string): boolean {
  return new URL(url).hostname.endsWith('toolify.ai');
}
