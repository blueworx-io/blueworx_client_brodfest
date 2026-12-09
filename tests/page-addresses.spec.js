// The Invite's pages carry the names and addresses of Mark's V6.01 design
// (Forge task 15): Celebration, Information and Ibiza Hot List. Their old
// addresses, which guests may have saved, send them on to the new ones.
import { test, expect } from '@playwright/test';
import { loginQuietly, skipIntro } from './helpers/wp.js';

test.beforeEach(async ({ page }) => {
  await skipIntro(page);
});

const PAGES = [
  { path: '/celebration/', title: 'Celebration', key: 'celebrate' },
  { path: '/information/', title: 'Information', key: 'accommodation' },
  { path: '/ibiza-hot-list/', title: 'Ibiza Hot List', key: 'recommendations' },
];

test('the renamed pages answer at their new addresses, with their new names', async ({ page }) => {
  await loginQuietly(page);

  for (const { path, title } of PAGES) {
    const response = await page.goto(`${path}?brodfest-site=invite`);
    expect(response.status(), path).toBe(200);
    expect(new URL(page.url()).pathname, path).toBe(path);
    await expect(page, path).toHaveTitle(new RegExp(`^${title}\\b`));
  }
});

test('the old addresses send visitors on to the new ones, keeping a preview', async ({ page }) => {
  await loginQuietly(page);

  const moves = {
    '/celebrate/': '/celebration/',
    '/accommodation/': '/information/',
    '/recommendations/': '/ibiza-hot-list/',
    '/hotspots/': '/ibiza-hot-list/',
  };

  for (const [from, to] of Object.entries(moves)) {
    const response = await page.request.get(`${from}?brodfest-site=invite`, { maxRedirects: 0 });
    expect(response.status(), from).toBe(301);
    const location = new URL(response.headers().location);
    expect(location.pathname, from).toBe(to);
    expect(location.searchParams.get('brodfest-site'), from).toBe('invite');
  }
});

test('a deeper path under an old address is not redirected', async ({ page }) => {
  const response = await page.request.get('/celebrate/nothing-here/', { maxRedirects: 0 });
  expect(response.status()).toBe(404);
});

test('the renamed pages are still the plugin\'s own pages', async ({ page }) => {
  await loginQuietly(page);
  const nonce = (await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();

  for (const { path, key } of PAGES) {
    const slug = path.replaceAll('/', '');
    const response = await page.request.get(`/wp-json/wp/v2/pages?slug=${slug}&context=edit`, { headers: { 'X-WP-Nonce': nonce } });
    const [found] = await response.json();
    expect(found, slug).toBeDefined();
    expect(found.meta?._brodfest_page ?? (await stampOf(page, nonce, found.id)), slug).toBe(key);
  }
});

// The stamp is private meta, so it is read from the page's body class instead.
async function stampOf(page, nonce, id) {
  await page.goto(`/?page_id=${id}&brodfest-site=invite`);
  const classes = (await page.locator('body').getAttribute('class')) ?? '';
  return classes.match(/brodfest-page-([\w-]+)/)?.[1];
}
