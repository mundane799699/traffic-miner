export default defineBackground(() => {
  browser.action.onClicked.addListener(() => {
    void browser.tabs.create({
      url: browser.runtime.getURL('/dashboard.html'),
    });
  });

  browser.runtime.onMessage.addListener(async (message) => {
    const { isScrapedToolsMessage } = await import(
      '../src/messages/runtimeMessages'
    );

    if (!isScrapedToolsMessage(message)) {
      return undefined;
    }

    const { getTrafficMinerDb, saveScrapedTools } = await import(
      '../src/db/trafficMinerDb'
    );

    const records = await saveScrapedTools(
      getTrafficMinerDb(),
      message.payload.tools,
    );

    return { saved: records.length };
  });
});
