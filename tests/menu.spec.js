// The Invite's menu is a normal WordPress menu (Appearance › Menus), so which
// pages it lists, and what they are called, is changed there and not in code
// (Forge task 15). The Save the Date keeps its own menu until it is retired.
import { test, expect } from '@playwright/test';
import { loginQuietly, skipIntro } from './helpers/wp.js';

const LOCATION = 'brodfest-invite';
const INVITE_MENU = ['CELEBRATION', 'CAN SAKHARA STORY', 'INFORMATION', 'IBIZA HOT LIST', 'ENQUIRIES'];

async function restFor(page) {
  await loginQuietly(page);
  const nonce = (await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
  const call = async (method, path, data) => {
    const response = await page.request.fetch(`/wp-json${path}`, { method, headers: { 'X-WP-Nonce': nonce }, ...(data ? { data } : {}) });
    expect(response.status(), `${method} ${path}`).toBeLessThan(300);
    return response.json();
  };
  return { get: (path) => call('GET', path), post: (path, data) => call('POST', path, data), del: (path) => call('DELETE', path) };
}

async function inviteMenu(page) {
  await page.goto('/?brodfest-site=invite');
  return page.locator('.bf-menu__items a').allTextContents().then((all) => all.map((t) => t.trim()));
}

test.beforeEach(async ({ page }) => {
  await skipIntro(page);
});

test('the plugin sets up the Invite menu in WordPress, with the five pages in order', async ({ page }) => {
  const api = await restFor(page);
  const location = await api.get(`/wp/v2/menu-locations/${LOCATION}`);
  expect(location.menu, 'a menu is assigned to the Invite menu location').toBeGreaterThan(0);

  const items = await api.get(`/wp/v2/menu-items?menus=${location.menu}&per_page=50&orderby=menu_order&order=asc`);
  expect(items.map((item) => item.title.rendered)).toEqual(['Celebration', 'Can Sakhara Story', 'Information', 'Ibiza Hot List', 'Enquiries']);
  expect(items.every((item) => item.type === 'post_type' && item.object === 'page')).toBe(true);

  expect(await inviteMenu(page)).toEqual(INVITE_MENU);
});

test('renaming or removing a page in the WordPress menu changes the Invite header', async ({ page }) => {
  const api = await restFor(page);
  const { menu } = await api.get(`/wp/v2/menu-locations/${LOCATION}`);
  const items = await api.get(`/wp/v2/menu-items?menus=${menu}&per_page=50&orderby=menu_order&order=asc`);
  const [first, second] = items;

  await api.post(`/wp/v2/menu-items/${first.id}`, { title: 'The Party' });
  await api.post(`/wp/v2/menu-items/${second.id}`, { status: 'draft' });
  try {
    expect(await inviteMenu(page)).toEqual(['THE PARTY', 'INFORMATION', 'IBIZA HOT LIST', 'ENQUIRIES']);
    // The link still goes to the page, and keeps the editor in the preview.
    await expect(page.locator('.bf-menu__items a').first()).toHaveAttribute('href', /\/celebration\/\?brodfest-site=invite$/);
  } finally {
    await api.post(`/wp/v2/menu-items/${first.id}`, { title: 'Celebration' });
    await api.post(`/wp/v2/menu-items/${second.id}`, { status: 'publish' });
  }
  expect(await inviteMenu(page)).toEqual(INVITE_MENU);
});

test('the current page is marked in the WordPress menu', async ({ page }) => {
  await restFor(page);
  await page.goto('/information/?brodfest-site=invite');
  await expect(page.locator('.bf-menu__items a[aria-current="page"]')).toHaveText('INFORMATION');
});

test('with no menu assigned, the Invite header falls back to its five pages', async ({ page }) => {
  const api = await restFor(page);
  const { menu } = await api.get(`/wp/v2/menu-locations/${LOCATION}`);

  await api.post(`/wp/v2/menus/${menu}`, { locations: [] });
  try {
    expect(await inviteMenu(page)).toEqual(INVITE_MENU);
  } finally {
    await api.post(`/wp/v2/menus/${menu}`, { locations: [LOCATION] });
  }
});

test('the Save the Date keeps its own three-page menu', async ({ page }) => {
  await page.goto('/celebration/');
  const items = await page.locator('.bf-menu__items a').allTextContents();
  expect(items.map((t) => t.trim())).toEqual(['CELEBRATION', 'INFORMATION', 'ENQUIRIES']);
});

// A phone on its side is shorter than the menu, and the page behind is held
// still, so the menu itself has to scroll (found on the live site, 15 Dec).
for (const site of ['save-the-date', 'invite']) {
  test(`every menu item can be reached on a phone held sideways (${site})`, async ({ page }) => {
    await loginQuietly(page);
    await page.setViewportSize({ width: 750, height: 342 });
    await page.goto(`/?brodfest-site=${site}`);
    await page.locator('[data-bf-menu-toggle]').click();

    const menu = page.locator('.bf-menu');
    const last = menu.locator('.bf-menu__items a').last();
    await expect(last).toBeVisible();
    const box = await menu.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 2000);
    await expect(last).toBeInViewport({ ratio: 1 });

    // Opened again, it starts at the top.
    await page.locator('[data-bf-menu-toggle]').click();
    await expect(menu).toBeHidden();
    await page.locator('[data-bf-menu-toggle]').click();
    await expect.poll(() => menu.evaluate((el) => el.scrollTop)).toBe(0);
  });
}
