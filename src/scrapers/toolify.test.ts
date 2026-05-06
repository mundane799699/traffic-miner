/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it } from 'vitest';
import { extractToolifyTools } from './toolify';

describe('extractToolifyTools', () => {
  it('extracts Toolify tool cards with detail and external URLs', () => {
    document.body.innerHTML = `
      <div class="tool-item" data-handle="propsbot-ai">
        <a href="/tool/propsbot-ai" target="_blank">
          <div class="tool-name">PropsBot.AI</div>
          <div class="tool-desc">AI player prop generator.</div>
          <img alt="PropsBot.AI" src="logo.webp" />
        </a>
        <a href="/category/ai-sports-betting">AI Sports Betting</a>
        <a href="https://propsbot.ai?utm_source=toolify" rel="dofollow">Visit</a>
      </div>
      <div class="tool-item" data-handle="sponsor-only">
        <div class="tool-name">Sponsor Only</div>
      </div>
    `;

    const tools = extractToolifyTools(document, 'https://www.toolify.ai/');

    expect(tools).toEqual([
      {
        categories: ['AI Sports Betting'],
        description: 'AI player prop generator.',
        detailUrl: 'https://www.toolify.ai/tool/propsbot-ai',
        domain: 'propsbot.ai',
        externalUrl: 'https://propsbot.ai/',
        handle: 'propsbot-ai',
        logoUrl: 'https://www.toolify.ai/logo.webp',
        name: 'PropsBot.AI',
        source: 'toolify',
        sourcePageUrl: 'https://www.toolify.ai/',
      },
    ]);
  });
});
