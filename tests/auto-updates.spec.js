import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers/wp.js';
import { installFaults, removeFaults } from './helpers/switch.js';

// The plugin installs its own updates (Luke, 11 Nov 2026) and leaves every
// other plugin's choice alone. The test site never updates itself, so the
// Plugins screen has no column for it; this asks the question WordPress asks.
test.beforeAll(() => installFaults());
test.afterAll(() => removeFaults());

test('WordPress installs Brodfest updates by itself, and only Brodfest', async ({ page }) => {
  await loginAsAdmin(page);
  const nonce = await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text();
  const response = await page.request.post('/wp-json/brodfest-test/v1/do', { headers: { 'X-WP-Nonce': nonce }, data: { what: 'autoUpdates' } });
  expect(response.ok(), await response.text()).toBe(true);
  // Each is asked with updates off, then on: only Brodfest's own changes.
  expect(await response.json()).toEqual({ own: [true, true], other: [false, true], theme: [false, true] });
});
