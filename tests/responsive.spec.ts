import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const widths = [320, 375, 390, 430, 768, 1024, 1440, 1920];
const screenshotDir = 'artifacts/responsive';

for (const width of widths) {
  test(`${width}px layout and interactions`, async ({ page, browserName }) => {
    const height = width <= 430 ? 700 : width === 768 ? 1024 : 900;
    await page.setExtraHTTPHeaders({ 'cf-connecting-ip': `synthetic-responsive-${randomUUID()}` });
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Concepts first.');
    await expect(page.locator('main section')).toHaveCount(10);
    await expect(page.locator('.art')).toBeVisible();
    await page.locator('.art').evaluate(async (image: HTMLImageElement) => { if (!image.complete) await new Promise<void>(resolve => { image.onload = () => resolve(); image.onerror = () => resolve(); }); });
    await mkdir(screenshotDir, { recursive: true });
    await page.screenshot({ path: `${screenshotDir}/${browserName}-${width}.png`, fullPage: true, animations: 'disabled' });

    const layout = await page.evaluate(() => {
      const headline = document.querySelector('.hero h1')!.getBoundingClientRect();
      const art = document.querySelector('.art')!.getBoundingClientRect();
      const bar = document.querySelector('.mobile-actions')!.getBoundingClientRect();
      return { viewport: innerWidth, document: document.documentElement.scrollWidth, headline: { left: headline.left, right: headline.right }, art: { left: art.left, right: art.right }, bar: { left: bar.left, right: bar.right }, barVisible: getComputedStyle(document.querySelector('.mobile-actions')!).display !== 'none' };
    });
    expect(layout.document, JSON.stringify(layout)).toBeLessThanOrEqual(width + 1);
    expect(layout.headline.left).toBeGreaterThanOrEqual(-1);
    expect(layout.headline.right).toBeLessThanOrEqual(width + 1);
    expect(layout.art.left).toBeGreaterThanOrEqual(-1);
    expect(layout.art.right).toBeLessThanOrEqual(width + 1);

    if (width <= 900) {
      await expect(page.getByRole('button', { name: 'Toggle navigation' })).toBeVisible();
      if (width <= 680) await expect(page.getByLabel('Quick contact')).toBeVisible();
      else await expect(page.getByLabel('Quick contact')).toBeHidden();
      const targets = await page.locator(width <= 680 ? 'button:visible, .mobile-actions a' : 'button:visible').evaluateAll(elements => elements.map(element => ({ name: element.textContent?.trim() || element.getAttribute('aria-label'), width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height })));
      for (const target of targets) { expect(target.width, `${target.name} width`).toBeGreaterThanOrEqual(44); expect(target.height, `${target.name} height`).toBeGreaterThanOrEqual(44); }
      await page.getByRole('button', { name: 'Toggle navigation' }).click();
      await expect(page.getByRole('button', { name: 'Toggle navigation' })).toHaveAttribute('aria-expanded', 'true');
      await page.locator('#nav').getByRole('link', { name: 'Programmes' }).click();
      await expect(page.getByRole('button', { name: 'Toggle navigation' })).toHaveAttribute('aria-expanded', 'false');
    } else {
      await expect(page.locator('#nav')).toBeVisible();
      await expect(page.getByLabel('Quick contact')).toBeHidden();
    }

    await page.getByRole('tab', { name: 'Class 11' }).click();
    await expect(page.getByRole('tab', { name: 'Class 11' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toContainText('Physics, Mathematics and online Chemistry');
    await page.getByRole('tab', { name: 'Class 11' }).press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Class 12' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'Ask about this batch' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    if (width <= 430 || width === 768) await page.screenshot({ path: `${screenshotDir}/${browserName}-${width}-modal.png`, animations: 'disabled' });
    await expect(page.getByRole('combobox', { name: 'Programme' })).toHaveValue('Class 12');
    const modal = await page.getByRole('dialog').evaluate(element => { const rect = element.getBoundingClientRect(); return { top: rect.top, bottom: rect.bottom, viewport: innerHeight, scrollHeight: element.scrollHeight, clientHeight: element.clientHeight }; });
    expect(modal.top).toBeGreaterThanOrEqual(-1);
    expect(modal.bottom).toBeLessThanOrEqual(height + 1);
    if (width <= 430) {
      await page.setViewportSize({ width, height: 420 });
      await page.getByRole('textbox', { name: 'Parent / guardian mobile number' }).focus();
      const phoneBounds = await page.getByRole('textbox', { name: 'Parent / guardian mobile number' }).boundingBox();
      expect(phoneBounds, 'phone field visible with reduced viewport').not.toBeNull();
      expect(phoneBounds!.y).toBeGreaterThanOrEqual(0);
      expect(phoneBounds!.y + phoneBounds!.height).toBeLessThanOrEqual(420);
      await page.setViewportSize({ width, height });
    }
    await page.getByRole('textbox', { name: 'Student name' }).fill('Sample Student');
    await page.getByRole('textbox', { name: 'Parent / guardian mobile number' }).fill('9876543210');
    await page.getByRole('combobox', { name: 'Preferred mode' }).selectOption('Online');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page.getByRole('status')).toContainText('SLV Academy will contact you');
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();

    await page.locator('#faq details').first().locator('summary').click();
    await expect(page.locator('#faq details').first()).toHaveAttribute('open', '');
    await expect(page.locator('#contact a[href^="tel:"]').first()).toHaveAttribute('href', 'tel:+918210997726');
    await expect(page.locator('#contact a[href^="https://wa.me/"]').first()).toHaveAttribute('href', 'https://wa.me/918210997726');
  });
}

test('mobile contact actions and dialog dismissal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const quick = page.getByLabel('Quick contact');
  await expect(quick.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+918210997726');
  const popupPromise = page.waitForEvent('popup');
  await quick.getByRole('link', { name: 'WhatsApp' }).click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(/api\.whatsapp\.com\/send\/\?phone=918210997726/);
  await popup.close();
  await quick.getByRole('button', { name: 'Book demo' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(quick.getByRole('button', { name: 'Book demo' })).toBeFocused();
  await page.locator('#faq summary').first().press('Enter');
  await expect(page.locator('#faq details').first()).toHaveAttribute('open', '');
});
