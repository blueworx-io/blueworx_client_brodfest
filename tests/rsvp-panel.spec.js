import { test, expect } from '@playwright/test';
import { skipIntro } from './helpers/wp.js';
import { fillInvitee, attendingRadio, comingAlone } from './helpers/rsvp.js';

// RSVP lowers over the page the guest is on and goes back up when they close
// it or have replied, rather than opening a page of its own and closing to
// the home page (client, 6 Nov 2026). The RSVP pill closes it too.

test.beforeEach(async ({ page }) => {
  await skipIntro(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/celebration/');
});

const panel = (page) => page.locator('[data-bf-rsvp-panel]');
const pill = (page) => page.locator('.bf-header .bf-pill');

async function open(page) {
  await pill(page).click();
  // The form arrives from the server once the panel opens; on CI's single
  // PHP process that can queue behind the page's own assets.
  await expect(panel(page).locator('[data-bf-rsvp]')).toBeVisible({ timeout: 30000 });
  // Lowered fully, under the header.
  await expect.poll(() => panel(page).evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(
    Math.round(await page.locator('.bf-header').evaluate((el) => el.getBoundingClientRect().bottom)),
  );
}

async function expectClosed(page) {
  await expect(panel(page)).toBeHidden();
  expect(new URL(page.url()).pathname).toBe('/celebration/');
  await expect(page.locator('main h1')).toHaveText('CELEBRATION');
  await expect(pill(page)).not.toHaveClass(/is-active/);
}

test('RSVP lowers over the page you are on, which stays behind it', async ({ page }) => {
  await open(page);
  expect(new URL(page.url()).pathname).toBe('/celebration/');
  await expect(page.locator('main h1')).toHaveText('CELEBRATION');
  await expect(pill(page)).toHaveClass(/is-active/);
  await expect(panel(page).locator('h1, h2').first()).toHaveText('RSVP');
  await expect(page.locator('#bf-name')).toBeFocused();
});

test('the RSVP pill closes it again', async ({ page }) => {
  await open(page);
  await pill(page).click();
  await expectClosed(page);
  await expect(pill(page)).toBeFocused();
});

test('the header close button and Esc close it', async ({ page }) => {
  await open(page);
  await page.locator('.bf-header__toggle').click();
  await expectClosed(page);
  await expect(page.locator('[data-bf-menu]')).toBeHidden();

  await open(page);
  await page.keyboard.press('Escape');
  await expectClosed(page);
});

test('RSVP opened again straight after closing keeps its form', async ({ page }) => {
  // The form at once, so only the panel's own timing is tested.
  const body = await (await page.request.get('/rsvp/')).text();
  await page.route('**/rsvp/', (route) => route.fulfill({ contentType: 'text/html', body }));
  await open(page);
  // A slow device: the panel takes a while to start lowering again, so the
  // close's one-second tidy-up falls due before it counts as open.
  await page.evaluate(() => {
    const frame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (run) => setTimeout(() => frame(run), 800);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    document.querySelector('.bf-header .bf-pill').click();
  });
  await expect(page.locator('body')).not.toHaveClass(/is-rsvp-open/);
  await expect(page.locator('body')).toHaveClass(/is-rsvp-open/, { timeout: 15000 });
  await expect(panel(page).locator('[data-bf-rsvp]')).toBeVisible({ timeout: 2000 });
});

test('a reply is sent from the panel, thanked there, and CLOSE goes back up to the page', async ({ page }) => {
  await open(page);
  await fillInvitee(panel(page), { name: `Panel Guest ${Date.now()}`, email: 'panel@example.com' });
  await comingAlone(panel(page));
  await panel(page).getByRole('button', { name: 'SEND' }).click();
  await expect(panel(page).getByRole('status')).toContainText('Thank you for your RSVP');
  expect(new URL(page.url()).pathname).toBe('/celebration/');
  await panel(page).getByRole('link', { name: 'CLOSE' }).click();
  await expectClosed(page);
});

test('an incomplete reply is refused in the panel', async ({ page }) => {
  await open(page);
  await panel(page).locator('[data-bf-rsvp]').evaluate((form) => form.setAttribute('novalidate', ''));
  await page.locator('#bf-name').fill('No Email');
  await attendingRadio(panel(page), 'no').check();
  await panel(page).getByRole('button', { name: 'SEND' }).click();
  await expect(panel(page).getByRole('alert')).toContainText('Please fill in every field');
  expect(new URL(page.url()).pathname).toBe('/celebration/');
});

test('on the RSVP page itself, close and the pill go back to the page before', async ({ page }) => {
  await page.evaluate(() => { window.location.href = '/rsvp/'; });
  await page.waitForURL('**/rsvp/');
  await page.locator('[data-bf-close]').click();
  await page.waitForURL('**/celebration/');

  await page.evaluate(() => { window.location.href = '/rsvp/'; });
  await page.waitForURL('**/rsvp/');
  await pill(page).click();
  await page.waitForURL('**/celebration/');
});

test('on the RSVP page itself, CLOSE after sending goes back to the page before, not the form', async ({ page }) => {
  await page.evaluate(() => { window.location.href = '/rsvp/'; });
  await page.waitForURL('**/rsvp/');
  await fillInvitee(page, { name: `Return Guest ${Date.now()}`, email: 'return@example.com' });
  await comingAlone(page);
  await page.getByRole('button', { name: 'SEND' }).click();
  await expect(page.getByRole('status')).toContainText('Thank you for your RSVP');
  await page.getByRole('link', { name: 'CLOSE', exact: true }).click();
  await page.waitForURL('**/celebration/');
});

// On an iPhone the header and what opens under it met part-way through a pixel,
// and a line of the page showed between them (Luke, 16 Dec 2026).
test.describe('nothing of the page shows at the edges on a phone', () => {
  test.use({ viewport: { width: 393, height: 720 }, screen: { width: 393, height: 720 }, isMobile: true, hasTouch: true });

  // The header reaches a little past its own edge, over what opens under it.
  const overlaps = (page) => page.evaluate(() => {
    const header = document.querySelector('[data-bf-header]');
    return document.elementFromPoint(300, header.getBoundingClientRect().bottom + 2)?.closest('[data-bf-header]') === header;
  });

  test('with RSVP open the page is hidden, and it is back as RSVP closes', async ({ page }) => {
    await open(page);
    expect(await overlaps(page)).toBe(true);
    await expect(page.locator('main')).toHaveCSS('visibility', 'hidden');
    await expect(page.locator('.bf-footer')).toHaveCSS('visibility', 'hidden');
    await pill(page).click();
    await expect(page.locator('main')).toHaveCSS('visibility', 'visible', { timeout: 300 });
    await expectClosed(page);
    expect(await overlaps(page)).toBe(false);
  });

  test('the header overlaps the menu', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/celebration/');
    expect(await overlaps(page)).toBe(false);
    await page.locator('[data-bf-menu-toggle]').click();
    await expect(page.locator('body')).toHaveClass(/is-menu-open/);
    expect(await overlaps(page)).toBe(true);
  });
});
