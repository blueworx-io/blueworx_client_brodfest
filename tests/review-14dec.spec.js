// Mark's changes of 14 Dec 2026 (Pastel comments 1 to 19 on the Invite) and
// the Hot List's photo descriptions, as the Invite's pages show them.
import { test, expect } from '@playwright/test';
import { loginAsAdmin, skipIntro } from './helpers/wp.js';

test.beforeEach(async ({ page }) => {
  await skipIntro(page);
  await loginAsAdmin(page);
});

test('Celebration has a space after the dots', async ({ page }) => {
  await page.goto('/celebration/?brodfest-site=invite');
  await expect(page.locator('.bf-text').first()).toContainText('From Surrey to the Mediterranean… welcome to Brodfest, the Ibiza edition.');
});

test('the Can Sakhara Story is in Mark\'s words', async ({ page }) => {
  await page.goto('/can-sakhara-story/?brodfest-site=invite');
  const text = (await page.locator('.bf-text').innerText()).replace(/\s+/g, ' ');
  expect(text).toContain('Saqqara, ancient Egypt. The first pyramid in history, and the world’s oldest complete monumental stone structure, rises from the desert sands of north Africa. The Saqqara step pyramid is designed to make an unmissable, colossal architectural statement to the far horizon. But its true purpose is only revealed by crossing into the interior, which serves to preserve the pharaoh’s deeply personal treasures for the afterlife within the iconic stepped walls.');
  expect(text).toContain('Can Sakhara, modern Ibiza. On the island named Ibosim in honour of Bes, the Egyptian god of music and dance, an imposing, angular house is carved high into the diagonal line of a prominent, pyramid-shaped hill. Also visible from miles around, it exudes its own brand of bold, Balearic bravado. But as with its Egyptian namesake, the strong architectural bones conceal a more nuanced, personal story within.');
  expect(text).toContain('Welcome to Can Sakhara, Peter’s home in Ibiza. Unique, yet true to its architectural roots. Completely comfortable in its own unorthodox skin. Can Sakhara is Balearic rock ’n roll... with a fine art soul.');
});

// Browsers keep photos for a year, so a changed one needs a new address.
test('Mark\'s new photos replace the ones a browser has kept', async ({ page }) => {
  for (const [path, selector] of [['/celebration/', '.bf-strip img'], ['/can-sakhara-story/', '.bf-feature img']]) {
    await page.goto(`${path}?brodfest-site=invite`);
    await expect(page.locator(selector).first()).toHaveAttribute('src', /\.jpg\?ver=\d+\.\d+\.\d+$/);
  }
});

test.describe('the Ibiza Hot List', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
  });

  test('Lavanda is welcoming and authentic', async ({ page }) => {
    const lavanda = page.locator('.bf-card').filter({ has: page.getByRole('heading', { name: 'Lavanda' }) });
    await expect(lavanda.locator('.bf-card__text')).toHaveText('A welcoming, vibey spot right on Talamanca Beach, with genuinely good service, delicious food and an authentic Ibiza feel. Perfect for a leisurely lunch or dinner by the sea.');
  });

  test('the island group is in lower case', async ({ page }) => {
    await expect(page.locator('.bf-venues__label', { hasText: /^Island beach clubs & restaurants$/ })).toHaveCount(1);
  });

  test('the beaches open with their name in bold and a full stop, without brackets', async ({ page }) => {
    for (const [venue, beach, rest] of [
      ['Aiyanna', 'Cala Nova.', 'Overlooking the turquoise waters'],
      ['Cala Bassa Club', 'Cala Bassa.', 'Set on one of the island’s most beautiful sandy bays'],
      ['Blue Marlin', 'Cala Jondal.', 'One of Ibiza’s best-known beach clubs.'],
      ['Tropicana', 'Cala Jondal.', 'A long-established Ibiza favourite'],
    ]) {
      const text = page.locator('.bf-card').filter({ has: page.getByRole('heading', { name: venue }) }).locator('.bf-card__text');
      await expect(text.locator('strong')).toHaveText(beach);
      expect(await text.locator('strong').evaluate((el) => getComputedStyle(el).fontWeight), `${venue} is bold`).toBe('700');
      await expect(text).toContainText(`${beach} ${rest}`);
      await expect(text).not.toContainText('(');
      await expect(text).not.toContainText('**');
    }
  });

  test('Ibiza Town has Mark\'s paragraph, and the clubs are one word', async ({ page }) => {
    await expect(page.locator('.bf-text', { hasText: 'IBIZA TOWN & DALT VILA' }).locator('p').first()).toHaveText(
      'Away from the beaches, Ibiza Town (Eivissa) has a charm entirely of its own. A wonderful mix of Mediterranean street life, independent boutiques, bustling squares, art galleries and museums, stylish bars and restaurants; all overlooked by the spectacular fortified old town of Dalt Vila, a UNESCO World Heritage Site.'
    );
    await expect(page.getByRole('heading', { name: 'IBIZA NIGHTCLUBS' })).toHaveCount(1);
    await expect(page.getByText('NIGHT CLUBS')).toHaveCount(0);
  });

  test('every venue photo says what it shows', async ({ page }) => {
    const images = page.locator('.bf-venues .bf-card__image img');
    const count = await images.count();
    expect(count).toBeGreaterThanOrEqual(38);
    const alts = await images.evaluateAll((els) => els.map((el) => el.getAttribute('alt')));
    for (const alt of alts) expect(alt, 'a photo without words').toMatch(/\S{3,} .{20,}/);
    // The venue's name leads each description.
    const names = await page.locator('.bf-venues .bf-card__name').evaluateAll((els) => els.map((el) => el.textContent.trim()));
    names.forEach((name, i) => expect(alts[i].toLowerCase().startsWith(name.toLowerCase().replace(/[^\p{L}\d ’]/gu, '')), `photo ${i + 1} (${name}) starts with its venue`).toBe(true));
  });
});

test('a card\'s double stars make bold words, and no markup gets through', async ({ page }) => {
  const nonce = (await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
  const response = await page.request.post('/wp-json/wp/v2/block-renderer/brodfest/venue-group?context=edit', {
    headers: { 'X-WP-Nonce': nonce },
    data: { attributes: { name: 'Test', venues: [{ name: 'Somewhere', text: '**Bold one.** Plain <script>alert(1)</script> and <b>b</b>.', image: '', imageDecorative: true }] } },
  });
  expect(response.status()).toBe(200);
  const { rendered } = await response.json();
  expect(rendered).toContain('<strong>Bold one.</strong> Plain &lt;script&gt;alert(1)&lt;/script&gt; and &lt;b&gt;b&lt;/b&gt;.');
  expect(rendered).not.toContain('<script>');
});

// Card 17, Part B 3: the Invite's calendar entry carries the party's words, not a placeholder.
test('the Invite\'s calendar entry describes the party', async ({ page }) => {
  await page.goto('/?brodfest-site=invite');
  const body = await (await page.request.get('/?brodfest-calendar=1&brodfest-site=invite')).text();
  // Undo the calendar format's line folding and comma escaping before reading it.
  const text = body.replace(/\r?\n[ \t]/g, '').replace(/\\,/g, ',');
  expect(text).not.toContain('coming soon');
  expect(text).toContain('Brodfest arrives at Can Sakhara, his home on the iconic island of Ibiza.');
});

// Pastel 2 and 4: Mark's new Celebration strip and villa photo, the villa about 1300 wide in his design.
test('Celebration and the Can Sakhara Story show Mark\'s new photos', async ({ page }) => {
  await page.goto('/celebration/?brodfest-site=invite');
  const strip = page.locator('.bf-strip img').first();
  await expect(strip).toHaveJSProperty('complete', true);
  expect(await strip.evaluate((img) => [img.naturalWidth, img.naturalHeight])).toEqual([1440, 380]);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/can-sakhara-story/?brodfest-site=invite');
  const villa = page.locator('.bf-feature img');
  await villa.scrollIntoViewIfNeeded();
  await expect(villa).toHaveJSProperty('complete', true);
  expect(await villa.evaluate((img) => [img.naturalWidth, img.naturalHeight])).toEqual([1200, 550]);
  await expect(villa).toHaveAttribute('alt', /^Can Sakhara at night from above/);
  const box = await villa.boundingBox();
  expect(box.width).toBeCloseTo(975, 0);
  expect(box.height).toBeCloseTo(446.9, 0);
});
