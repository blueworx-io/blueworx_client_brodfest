// The private link: anyone who has it sees the Invite without signing in, while
// everyone else stays on the Save the Date. Turned on and off on the Brodfest
// settings screen; turning it off ends the links already shared.
import { test, expect } from '@playwright/test';
import { loginAsAdmin, skipIntro } from './helpers/wp.js';

test.describe.configure({ timeout: 180000 });

const SCREEN = '/wp-admin/admin.php?page=brodfest';

async function setPrivateLink(page, on) {
  await page.goto(SCREEN);
  const toggle = page.getByRole('switch', { name: 'Private link to the Invite' }).or(page.getByRole('checkbox', { name: 'Private link to the Invite' }));
  await expect(toggle).toBeAttached();
  if ((await toggle.isChecked()) !== on) {
    await toggle.setChecked(on, { force: true });
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Everything is saved')).toBeVisible({ timeout: 20000 });
  }
  await page.goto(SCREEN);
  const field = page.getByLabel('Link to share');
  if (!on) {
    await expect(field).toHaveCount(0);
    return '';
  }
  return field.inputValue();
}

test.describe('the private link', () => {
  let visitor;
  let visit;

  test.beforeEach(async ({ page, browser, baseURL }) => {
    visitor = await browser.newContext({ baseURL });
    visit = await visitor.newPage();
    await skipIntro(visit);
    await loginAsAdmin(page);
  });

  test.afterEach(async ({ page }) => {
    await visitor.close();
    await setPrivateLink(page, false);
  });

  test('shows the whole Invite to someone who is not signed in, and nobody else', async ({ page }) => {
    const link = await setPrivateLink(page, true);
    expect(link).toMatch(/\/\?brodfest-preview=[A-Za-z0-9]{32}$/);

    const response = await visit.goto(link);
    await expect(visit.locator('body')).toHaveClass(/brodfest-site-invite/);
    expect(response.headers()['cache-control']).toContain('no-store');
    expect(response.headers()['referrer-policy']).toBe('same-origin');
    await expect(visit.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    // Every page in the menu opens, and stays in the Invite.
    const hrefs = await visit.locator('.bf-menu__items a').evaluateAll((all) => all.map((a) => a.href));
    expect(hrefs).toHaveLength(5);
    for (const href of hrefs) {
      const opened = await visit.goto(href);
      expect(opened.status(), href).toBe(200);
      expect(visit.url()).toContain('brodfest-preview=');
      await expect(visit.locator('body'), href).toHaveClass(/brodfest-site-invite/);
      await expect(visit.locator('.bf-header__logo')).toHaveAttribute('href', /brodfest-preview=/);
    }

    // RSVP opens over the page, and its form stays in the Invite too.
    await visit.locator('.bf-pill').click();
    await expect(visit.locator('.bf-rsvp-panel form')).toHaveAttribute('action', /brodfest-preview=/);

    // An old address keeps the link.
    await visit.goto(link.replace('/?', '/recommendations/?'));
    await expect(visit.locator('h1')).toHaveText('IBIZA HOT LIST');

    // The same visitor without the link, or with a wrong one, is on the Save the Date.
    const key = new URL(link).searchParams.get('brodfest-preview');
    for (const path of ['/', '/?brodfest-site=invite', '/?brodfest-preview=', '/?brodfest-preview=invite', '/?brodfest-preview[]=x', `/?brodfest-preview[]=${key}`, `/?brodfest-preview=${key.slice(0, -1)}`, `/?brodfest-preview=${key}x`]) {
      const plain = await visit.goto(path);
      expect(plain.status(), path).toBe(200);
      await expect(visit.locator('body'), path).toHaveClass(/brodfest-site-save-the-date/);
    }
    await visit.goto('/can-sakhara-story/');
    expect(new URL(visit.url()).pathname).toBe('/');
  });

  test('stops for good when it is turned off; turning it on again makes a new one', async ({ page }) => {
    const first = await setPrivateLink(page, true);
    await setPrivateLink(page, false);
    await visit.goto(first);
    await expect(visit.locator('body')).toHaveClass(/brodfest-site-save-the-date/);

    const second = await setPrivateLink(page, true);
    expect(second).not.toBe(first);
    await visit.goto(first);
    await expect(visit.locator('body')).toHaveClass(/brodfest-site-save-the-date/);
    await visit.goto(second);
    await expect(visit.locator('body')).toHaveClass(/brodfest-site-invite/);
  });
});

test('the Hot List names Can Nuts as the café names itself', async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto('/ibiza-hot-list/?brodfest-site=invite');
  await expect(page.getByRole('heading', { name: 'CAN NUTS' })).toHaveCount(1);
  await expect(page.getByText(/caf[eé] nuit/i)).toHaveCount(0);
  await expect(page.locator('a[href="https://www.instagram.com/cannutsibiza/"]')).toHaveCount(1);
});
