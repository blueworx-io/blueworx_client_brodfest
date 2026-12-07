// The Invite pages against Mark's signed-off V6.01 design (Figma file
// qVR5fdmsduo89gSF99GsQp): Home, Celebration, Can Sakhara Story, Information,
// Ibiza Hot List and Enquiries at 1440, and the phone layout (the 767 design the
// 375 frames are scaled from).
//
// The numbers are the design's own (its frames' section positions and image
// sizes). Where text wraps a line differently in the browser than in Figma the
// positions drift by a line or so, so the page's end is held to a few pixels,
// and the pictures, which do not wrap, to a pixel or two.
//
// This replaces the Invite rows of design-geometry.json, which were the old
// 1920 and 767 artboards of the placeholder Invite.
import { test, expect } from '@playwright/test';
import { loginAsAdmin, skipIntro } from './helpers/wp.js';

// Where the footer's section starts, below the last section (its mountain sits
// 112 lower), on Figma's 1440 frames.
const FOOTER_TOP = {
  '/': [1022.95, 3],
  '/celebrate/': [1102.6, 6],
  '/can-sakhara-story/': [1748.26, 6],
  '/accommodation/': [5536.5, 14],
  '/enquiries/': [604.75, 3],
};

test.describe('Invite at 1440', () => {
  // Short, so that a short page (Enquiries) is not held to the bottom of the window.
  test.use({ viewport: { width: 1440, height: 600 } });

  test.beforeEach(async ({ page }) => {
    await skipIntro(page);
    await loginAsAdmin(page);
  });

  for (const [path, [top, tolerance]] of Object.entries(FOOTER_TOP)) {
    test(`${path} ends where the design does`, async ({ page }) => {
      await page.goto(`${path}?brodfest-site=invite`);
      await page.waitForLoadState('networkidle');
      const measured = await page.evaluate(() => {
        const header = document.querySelector('header.bf-header').getBoundingClientRect().top;
        const footer = document.querySelector('footer.bf-footer');
        // The mountain sits 150 (at three-quarters, 112.5) below the section's top.
        return footer.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(footer).marginTop) - (header + window.scrollY);
      });
      expect(Math.abs(measured - top), `${path} footer section at ${measured}, design ${top}`).toBeLessThanOrEqual(tolerance);
    });
  }

  test('Celebration has the photo strip, and Can Sakhara Story the villa photo, at the design\'s size', async ({ page }) => {
    await page.goto('/celebrate/?brodfest-site=invite');
    const strip = await page.locator('.bf-strip img').first().boundingBox();
    expect(strip.width).toBeCloseTo(1440, 0);
    expect(strip.height).toBeCloseTo(376.5, 0);
    await expect(page.locator('.bf-strip img').first()).toHaveAttribute('alt', /five photographs/);
    await expect(page.locator('main h1')).toHaveText('CELEBRATION');
    await expect(page.locator('main h2')).toHaveText('DRESS CODE');

    await page.goto('/can-sakhara-story/?brodfest-site=invite');
    const villa = await page.locator('.bf-feature').boundingBox();
    expect(villa.width).toBeCloseTo(880.6, 0);
    expect(villa.height).toBeCloseTo(460.1, 0);
    await expect(page.locator('.bf-feature img')).toHaveAttribute('alt', /Can Sakhara/);
    // Three paragraphs, set in the story's tighter lines (35 at 1440).
    await expect(page.locator('.bf-text--story .bf-body')).toHaveCount(3);
    const line = await page.locator('.bf-text--story .bf-body').first().evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    expect(line).toBeCloseTo(35, 0);
  });

  test('the Ibiza Hot List sets its venues in rows of three, as the design does', async ({ page }) => {
    await page.goto('/recommendations/?brodfest-site=invite');
    const group = page.locator('.bf-venues').first();
    const cards = group.locator('.bf-card');
    await expect(cards).toHaveCount(3);
    const first = await cards.nth(0).boundingBox();
    const third = await cards.nth(2).boundingBox();
    expect(first.width).toBeCloseTo(345, 0);
    expect(third.y, 'one row').toBeCloseTo(first.y, 0);
    const image = await cards.nth(0).locator('.bf-card__image').boundingBox();
    expect(image.height).toBeCloseTo(236.25, 0);
    // A group of three is 574.25 tall in the design.
    expect((await group.boundingBox()).height).toBeCloseTo(574.25, -1);

    // Six venues wrap onto two rows, with no swiping and no dots.
    const six = page.locator('.bf-venues', { hasText: 'Dining & beach clubs' });
    await expect(six.locator('.bf-card')).toHaveCount(6);
    const a = await six.locator('.bf-card').nth(0).boundingBox();
    const d = await six.locator('.bf-card').nth(3).boundingBox();
    expect(d.y).toBeGreaterThan(a.y + 300);
    await expect(six.locator('[data-bf-dots]')).toBeHidden();
  });

  test('the Information page has the discount line on every hotel', async ({ page }) => {
    await page.goto('/accommodation/?brodfest-site=invite');
    await expect(page.locator('.bf-card')).toHaveCount(8);
    await expect(page.locator('.bf-card__discount--offer')).toHaveCount(8);
    await expect(page.locator('.bf-card__discount--offer').first()).toHaveText('For up to 25% discount on bookings made before 15/02/2027, quote BRODFEST');
  });
});

test.describe('Invite on a phone', () => {
  test.use({ viewport: { width: 767, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await skipIntro(page);
    await loginAsAdmin(page);
  });

  test('the home block and the strip are the design\'s size, and the venues swipe with dots', async ({ page }) => {
    await page.goto('/?brodfest-site=invite');
    // 156.6 at 375, so 320 on the 767 layout it is scaled from.
    expect((await page.locator('.bf-home').boundingBox()).height).toBeCloseTo(320, -1);

    await page.goto('/celebrate/?brodfest-site=invite');
    expect((await page.locator('.bf-strip img').first().boundingBox()).height).toBeCloseTo(201, 0);

    await page.goto('/recommendations/?brodfest-site=invite');
    const track = page.locator('.bf-venues').first().locator('[data-bf-track]');
    expect(await track.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await expect(page.locator('.bf-venues').first().locator('[data-bf-dots]')).toBeVisible();
  });
});

// Review round 1.
test.describe('Hot List and old pages, on wide screens', () => {
  test.beforeEach(async ({ page }) => {
    await skipIntro(page);
    await loginAsAdmin(page);
  });

  for (const width of [1920, 2560]) {
    test(`venues stay three to a row at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/recommendations/?brodfest-site=invite');
      const six = page.locator('.bf-venues', { hasText: 'Dining & beach clubs' });
      const cards = six.locator('.bf-card');
      await expect(cards).toHaveCount(6);
      const y = async (i) => (await cards.nth(i).boundingBox()).y;
      expect(await y(2), 'three on the first row').toBeCloseTo(await y(0), 0);
      expect(await y(3), 'the fourth is on the next row').toBeGreaterThan((await y(0)) + 300);
      expect(await y(5), 'three on the second row').toBeCloseTo(await y(3), 0);
    });
  }

  test('a row of venues that swipes can be reached from the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 767, height: 900 });
    await page.goto('/recommendations/?brodfest-site=invite');
    await expect(page.locator('.bf-venues [data-bf-track]').first()).toHaveAttribute('tabindex', '0');
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('.bf-venues [data-bf-track]').first()).not.toHaveAttribute('tabindex', '0');
  });

  test('a page that still holds the old Recommendations block draws its places', async ({ page }) => {
    await page.goto('/wp-admin/');
    const nonce = (await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
    const response = await page.request.post('/wp-json/wp/v2/block-renderer/brodfest/category?context=edit', {
      headers: { 'X-WP-Nonce': nonce },
      data: { attributes: { name: 'BEACH CLUBS', places: [{ name: 'Blue Marlin', text: 'A famous beach club.', url: '#' }] } },
    });
    expect(response.status()).toBe(200);
    const { rendered } = await response.json();
    expect(rendered).toContain('BEACH CLUBS');
    expect(rendered).toContain('Blue Marlin');
  });
});
