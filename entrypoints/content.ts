export default defineContentScript({
  matches: ['https://www.toolify.ai/*'],
  main() {
    let lastSignature = '';
    let debounceTimer: number | undefined;

    const scrapeAndSend = async () => {
      const { extractToolifyTools } = await import('../src/scrapers/toolify');
      const { SCRAPED_TOOLS_MESSAGE } = await import(
        '../src/messages/runtimeMessages'
      );

      const tools = extractToolifyTools(document, location.href);
      const signature = tools
        .map((tool) => `${tool.handle}:${tool.externalUrl}`)
        .join('|');

      if (!tools.length || signature === lastSignature) {
        return;
      }

      lastSignature = signature;
      await browser.runtime.sendMessage({
        type: SCRAPED_TOOLS_MESSAGE,
        payload: {
          source: 'toolify',
          tools,
        },
      });
    };

    const scheduleScrape = () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        void scrapeAndSend();
      }, 600);
    };

    scheduleScrape();

    const observer = new MutationObserver(scheduleScrape);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  },
});
