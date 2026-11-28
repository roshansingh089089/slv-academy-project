import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const widths = [320, 390, 768, 1024, 1440];

for (const width of widths) {
  test(`${width}px booking dialog position, focus, and scroll`, async ({ page, browserName }) => {
    const height = width <= 390 ? 700 : 900;
    await page.setExtraHTTPHeaders({ 'cf-connecting-ip': `synthetic-dialog-${browserName}-${width}-${randomUUID()}` });
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const trigger = page.getByRole('button', { name: 'Book a free demo' });
    const dialog = page.getByRole('dialog', { name: 'Book a free demo class' });
    await trigger.click();
    await expect(dialog).toBeVisible();

    const position = await dialog.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, viewportWidth: innerWidth, viewportHeight: innerHeight, margin: style.margin, outlineStyle: style.outlineStyle, overflowY: style.overflowY, bodyOverflow: getComputedStyle(document.body).overflow, rootOverflow: getComputedStyle(document.documentElement).overflow };
    });
    expect(Math.abs(position.x - (width - position.width) / 2), JSON.stringify(position)).toBeLessThanOrEqual(2);
    expect(Math.abs(position.y - (height - position.height) / 2), JSON.stringify(position)).toBeLessThanOrEqual(2);
    expect(position.width).toBeLessThanOrEqual(520);
    expect(position.x).toBeGreaterThanOrEqual(15);
    expect(position.y).toBeGreaterThanOrEqual(15);
    expect(position.outlineStyle).toBe('none');
    expect(position.overflowY).toBe('auto');
    expect(position.bodyOverflow).toBe('hidden');
    expect(position.rootOverflow).toBe('hidden');

    const backgroundScroll = await page.evaluate(() => scrollY);
    await page.mouse.move(2, height / 2);
    await page.mouse.wheel(0, 600);
    expect(await page.evaluate(() => scrollY)).toBe(backgroundScroll);

    await mkdir('artifacts/modal', { recursive: true });
    await page.screenshot({ path: `artifacts/modal/${browserName}-${width}.png`, animations: 'disabled' });

    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => document.querySelector('dialog')?.contains(document.activeElement));
      expect(inside, `Tab step ${i} left dialog`).toBe(true);
    }
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => document.querySelector('dialog')?.contains(document.activeElement))).toBe(true);

    if (width <= 390) {
      await page.setViewportSize({ width, height: 360 });
      await page.getByRole('textbox', { name: 'Parent / guardian mobile number' }).focus();
      const compact = await dialog.evaluate(element => { const rect = element.getBoundingClientRect(); return { y: rect.y, bottom: rect.bottom, height: rect.height, clientHeight: element.clientHeight, scrollHeight: element.scrollHeight }; });
      expect(compact.y).toBeGreaterThanOrEqual(15);
      expect(compact.bottom).toBeLessThanOrEqual(345);
      expect(compact.scrollHeight).toBeGreaterThan(compact.clientHeight);
      await page.getByRole('button', { name: 'Close dialog' }).click();
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await trigger.click();
      await expect(dialog).toBeVisible();
      await page.getByRole('textbox', { name: 'Student name' }).fill('Sample Student');
      await page.getByRole('textbox', { name: 'Parent / guardian mobile number' }).fill('9876543210');
      await page.getByRole('combobox', { name: 'Programme' }).selectOption('Class 10');
      await page.getByRole('combobox', { name: 'Preferred mode' }).selectOption('Online');
      await page.getByRole('checkbox').check();
      await page.getByRole('button', { name: 'Send enquiry' }).click();
      await expect(page.getByRole('status')).toContainText('SLV Academy will contact you');
      await page.getByRole('button', { name: 'Close dialog' }).click();
      await page.setViewportSize({ width, height });
    } else {
      await page.keyboard.press('Escape');
    }
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden');
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');

    await trigger.click();
    await expect(dialog).toBeVisible();
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}
