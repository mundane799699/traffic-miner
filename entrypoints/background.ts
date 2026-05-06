export default defineBackground(() => {
  browser.action.onClicked.addListener(() => {
    void browser.tabs.create({
      url: browser.runtime.getURL('/dashboard.html'),
    });
  });

  browser.runtime.onMessage.addListener(async (message) => {
    const { isEnrichSimilarwebMessage, isScrapedToolsMessage } = await import(
      '../src/messages/runtimeMessages'
    );

    if (isScrapedToolsMessage(message)) {
      const { getTrafficMinerDb, saveScrapedTools } = await import(
        '../src/db/trafficMinerDb'
      );

      const records = await saveScrapedTools(
        getTrafficMinerDb(),
        message.payload.tools,
      );

      return { saved: records.length };
    }

    if (isEnrichSimilarwebMessage(message)) {
      const { getTrafficMinerDb } = await import('../src/db/trafficMinerDb');
      const { enrichDomainsWithSimilarweb } = await import(
        '../src/similarweb/enrich'
      );

      return enrichDomainsWithSimilarweb(
        getTrafficMinerDb(),
        [message.payload.domain],
      );
    }

    return undefined;
  });
});
