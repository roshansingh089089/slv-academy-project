import { test, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

test('390px Chromium throttled mobile load', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Chromium CDP network emulation only');
  await page.setViewportSize({ width: 390, height: 844 });
  const session = await page.context().newCDPSession(page);
  await session.send('Network.enable');
  await session.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 1_600_000 / 8,
    uploadThroughput: 750_000 / 8,
    connectionType: 'cellular4g',
  });
  await page.goto('/', { waitUntil: 'load' });
  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    return {
      domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
      loadMs: Math.round(nav.loadEventEnd),
      resourceTransferBytes: resources.reduce((sum, item) => sum + item.transferSize, 0),
      resourceCount: resources.length,
    };
  });
  await mkdir('artifacts/responsive', { recursive: true });
  await writeFile('artifacts/responsive/performance-390-chromium.json', JSON.stringify({ network: '1.6 Mbps down, 750 Kbps up, 150 ms latency (CDP emulation)', ...metrics }, null, 2));
  expect(metrics.loadMs).toBeLessThan(10_000);
});
