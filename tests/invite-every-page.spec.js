// Every Invite page has the header's RSVP button and, on desktop, the
// footer's mountain mark (Forge task 15). On tablet and phone the footer keeps
// its space but has no mountain: Figma's Footer is "logo on desktop only".
import { test, expect } from '@playwright/test';
import { loginQuietly, skipIntro } from './helpers/wp.js';

const INVITE_PAGES = ['/', '/celebration/', '/can-sakhara-story/', '/information/', '/ibiza-hot-list/', '/enquiries/', '/rsvp/'];

for (const { width, height, mountain } of [
  { width: 1440, height: 900, mountain: true },
  { width: 768, height: 1024, mountain: false },
  { width: 375, height: 812, mountain: false },
]) {
  test(`every Invite page has the RSVP button and footer at ${width}`, async ({ page }) => {
    // Seven pages, each on a test site that answers one request at a time.
    test.setTimeout(240000);
    await page.setViewportSize({ width, height });
    await skipIntro(page);
    await loginQuietly(page);

    for (const path of INVITE_PAGES) {
      const response = await page.goto(`${path}?brodfest-site=invite`);
      expect(response.status(), path).toBe(200);
      await expect(page.locator('header.bf-header .bf-pill'), path).toBeVisible();
      await expect(page.locator('header.bf-header .bf-pill'), path).toHaveText('RSVP');
      await expect(page.locator('footer.bf-footer'), path).toHaveCount(1);
      const mark = page.locator('footer.bf-footer .bf-footer__mountain svg');
      if (mountain) await expect(mark, path).toBeVisible();
      else await expect(mark, path).toBeHidden();
    }
  });
}
