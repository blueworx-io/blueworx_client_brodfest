import { test, expect } from '@playwright/test';
import { skipIntro } from './helpers/wp.js';

// Luke's notes on the RSVP form, 16 Dec 2026 (Pastel 22 to 26).

const zoom = (page) => page.evaluate(() => document.querySelector('meta[name="viewport"]').content);
const title = (page) => page.locator('.bf-rsvp h1');

test('RSVP is not repeated above the form, which starts where it was', async ({ page }) => {
  await skipIntro(page);
  for (const [width, gap] of [[1440, 20], [820, 48], [767, 48]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/rsvp/');
    // Still there for screen readers, taking no room.
    await expect(title(page)).toHaveText('RSVP');
    expect((await title(page).boundingBox()).width).toBeLessThanOrEqual(1);
    await expect.poll(() => page.evaluate(() => Math.round(document.querySelector('#bf-name').closest('.bf-field').getBoundingClientRect().top
      - document.querySelector('.bf-rsvp').getBoundingClientRect().top))).toBe(gap);
  }
});

test('the gap above SEND is halved on phones only', async ({ page }) => {
  await skipIntro(page);
  for (const [width, gap] of [[767, '54px'], [820, '108px']]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/rsvp/');
    expect(await page.locator('.bf-form .bf-button--send').evaluate((el) => getComputedStyle(el).marginTop)).toBe(gap);
  }
});

test('a computer neither holds the zoom nor moves the form', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 500 });
  await page.goto('/rsvp/');
  expect(await zoom(page)).not.toContain('maximum-scale');
  await page.locator('input[name="attending"][value="yes"]').check();
  const before = await page.evaluate(() => window.scrollY);
  await page.locator('#bf-name').evaluate((el) => el.focus({ preventScroll: true }));
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 700 }, screen: { width: 390, height: 700 }, isMobile: true, hasTouch: true });

  test('the page cannot zoom in while RSVP is open, and can again once it is closed', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/celebration/');
    expect(await zoom(page)).toBe('width=767');
    await page.locator('[data-bf-header] .bf-pill').tap();
    await expect(page.locator('#bf-name')).toBeVisible();
    expect(await zoom(page)).toBe('width=767, maximum-scale=0.509');
    // Drawn exactly as before: still 767 across, still fitted to the screen.
    expect(await page.evaluate(() => window.innerWidth)).toBe(767);
    await page.locator('#bf-email').tap();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.visualViewport.scale)).toBeLessThan(0.51);
    await page.locator('[data-bf-header] .bf-pill').tap();
    await expect.poll(() => zoom(page)).toBe('width=767');
  });

  test('what the guest is on moves to the middle of the screen', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/celebration/');
    await page.locator('[data-bf-header] .bf-pill').tap();
    await expect(page.locator('body')).toHaveClass(/is-rsvp-open/);
    await page.waitForTimeout(900);
    const off = (selector) => page.evaluate((s) => {
      const box = document.querySelector(s).closest('.bf-field, .bf-radios').getBoundingClientRect();
      const header = document.querySelector('[data-bf-header]').getBoundingClientRect().bottom;
      return Math.abs(box.top + box.height / 2 - (header + window.visualViewport.height) / 2);
    }, selector);
    await page.locator('input[name="attending"][value="yes"]').tap();
    await page.locator('input[name="with_guest"][value="yes"]').tap();
    await expect.poll(() => off('input[name="with_guest"]')).toBeLessThan(3);
    await page.locator('#bf-guest_phone').tap();
    await expect.poll(() => off('#bf-guest_phone')).toBeLessThan(3);

    // The keyboard takes the bottom half: the last box still reaches the middle
    // of what is left.
    await page.locator('#bf-guest_allergies').tap();
    await page.evaluate(() => {
      const left = window.visualViewport.height / 2;
      Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => left });
      window.visualViewport.dispatchEvent(new Event('resize'));
    });
    await expect.poll(() => off('#bf-guest_allergies')).toBeLessThan(3);
  });

  // Luke, 16 Dec 2026. An iPhone scrolls the page behind, and moves the screen
  // down it, to make room for the keyboard.
  const atTop = (page) => page.evaluate(() => {
    const header = document.querySelector('[data-bf-header]').getBoundingClientRect();
    const panel = document.querySelector('.bf-rsvp-panel');
    const screen = window.visualViewport.offsetTop;
    return [header.top - screen, (panel?.getBoundingClientRect().top ?? header.bottom) - header.bottom].map((n) => Math.round(n) || 0);
  });
  const keyboardMovesScreen = (page, by) => page.evaluate((top) => {
    Object.defineProperty(window.visualViewport, 'offsetTop', { configurable: true, get: () => top });
    window.visualViewport.dispatchEvent(new Event('scroll'));
  }, by);

  test('the header stays at the top while RSVP is open', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/information/');
    await page.locator('[data-bf-header] .bf-pill').tap();
    await expect(page.locator('body')).toHaveClass(/is-rsvp-open/);
    await page.waitForTimeout(900);

    for (const y of [300, 600]) {
      await page.evaluate((to) => window.scrollTo(0, to), y);
      await page.waitForTimeout(700);
      expect(await page.evaluate(() => window.scrollY)).toBe(y);
      expect(await atTop(page)).toEqual([0, 0]);
    }

    await keyboardMovesScreen(page, 240);
    await expect.poll(() => atTop(page)).toEqual([0, 0]);
    await keyboardMovesScreen(page, 0);
    await expect.poll(() => atTop(page)).toEqual([0, 0]);

    // Closed with the keyboard up: the header is left where it belongs.
    await keyboardMovesScreen(page, 240);
    await page.evaluate(() => document.querySelector('[data-bf-header] .bf-pill').click());
    await expect.poll(() => page.evaluate(() => Math.round(document.querySelector('[data-bf-header]').getBoundingClientRect().top))).toBe(0);
  });

  test('after RSVP closes, scrolling back up the page keeps the header', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/information/');
    await page.locator('[data-bf-header] .bf-pill').tap();
    await expect(page.locator('body')).toHaveClass(/is-rsvp-open/);
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.waitForTimeout(700);
    // Not a tap: Playwright scrolls the page to the top before one.
    await page.evaluate(() => document.querySelector('[data-bf-header] .bf-pill').click());
    await expect(page.locator('.bf-rsvp-panel')).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, 560));
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => window.scrollY)).toBe(560);
    await expect(page.locator('[data-bf-header]')).not.toHaveClass(/is-hidden/);
  });

  test('the header stays at the top on the RSVP page', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/rsvp/');
    await page.locator('input[name="attending"][value="yes"]').tap();
    await page.locator('input[name="with_guest"][value="yes"]').tap();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(700);
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(220);
    expect(await atTop(page)).toEqual([0, 0]);
  });
});
