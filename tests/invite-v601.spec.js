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
  '/celebration/': [1102.6, 6],
  // Mark's 14 Dec villa photo, about 1300 wide in his design, is 13.3 shorter than V6.01's.
  '/can-sakhara-story/': [1735, 6],
  '/information/': [5536.5, 14],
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
    await page.goto('/celebration/?brodfest-site=invite');
    const strip = await page.locator('.bf-strip img').first().boundingBox();
    expect(strip.width).toBeCloseTo(1440, 0);
    expect(strip.height).toBeCloseTo(376.5, 0);
    await expect(page.locator('.bf-strip img').first()).toHaveAttribute('alt', /five photographs/);
    await expect(page.locator('main h1')).toHaveText('CELEBRATION');
    await expect(page.locator('main h2')).toHaveText('DRESS CODE');

    await page.goto('/can-sakhara-story/?brodfest-site=invite');
    const villa = await page.locator('.bf-feature').boundingBox();
    // Mark's 14 Dec photo (1200 by 550), about 1300 wide in his design.
    expect(villa.width).toBeCloseTo(975, 0);
    expect(villa.height).toBeCloseTo(446.9, 0);
    await expect(page.locator('.bf-feature img')).toHaveAttribute('alt', /Can Sakhara/);
    // Three paragraphs, set in the story's tighter lines (35 at 1440).
    await expect(page.locator('.bf-text--story .bf-body')).toHaveCount(3);
    const line = await page.locator('.bf-text--story .bf-body').first().evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    expect(line).toBeCloseTo(35, 0);
  });

  // Figma frame 220:1178. Every part of the page, held to a pixel.
  test('the Can Sakhara Story sits where the design does, part by part', async ({ page }) => {
    await page.goto('/can-sakhara-story/?brodfest-site=invite');
    await page.waitForLoadState('networkidle');
    const design = {
      '.bf-story-banner img': [0, 127.5, 1440, 376.125],
      '.bf-text--story .bf-title': [133.5, 585.375, 1173, 37.5],
      '.bf-text--story .bf-body:nth-of-type(1)': [292.5, 663.125, 855, 140],
      '.bf-text--story .bf-body:nth-of-type(2)': [292.5, 838.125, 855, 140],
      '.bf-text--story .bf-body:nth-of-type(3)': [292.5, 1013.125, 855, 70],
      // Mark's 14 Dec photo: 1300 wide in his design, so 975 at 1440.
      '.bf-feature': [232.5, 1240.125, 975, 446.875],
      '.bf-footer__mountain': [676.5, 1847.5, 87, 52.5],
    };
    const off = await page.evaluate((design) => {
      const top = document.querySelector('header.bf-header').getBoundingClientRect().top;
      return Object.entries(design).flatMap(([sel, box]) => {
        const r = document.querySelector(sel).getBoundingClientRect();
        const got = [r.x, r.y - top, r.width, r.height];
        return got.some((v, i) => Math.abs(v - box[i]) > 1) ? [`${sel}: ${got.map((v) => v.toFixed(2))}, design ${box}`] : [];
      });
    }, design);
    expect(off).toEqual([]);
  });

  test('the Ibiza Hot List sets its venues in rows of three, as the design does', async ({ page }) => {
    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
    const group = page.locator('.bf-venues').first();
    const cards = group.locator('.bf-card');
    await expect(cards).toHaveCount(3);
    const first = await cards.nth(0).boundingBox();
    const third = await cards.nth(2).boundingBox();
    expect(first.width).toBeCloseTo(345, 0);
    expect(third.y, 'one row').toBeCloseTo(first.y, 0);
    const image = await cards.nth(0).locator('.bf-card__image').boundingBox();
    expect(image.height).toBeCloseTo(236.25, 0);
    // A group of three, with its INFO buttons, is 657.5 tall in the design.
    expect((await group.boundingBox()).height).toBeCloseTo(657.5, -1);

    // Six venues wrap onto two rows, with no swiping and no dots.
    const six = page.locator('.bf-venues', { hasText: 'Dining & beach clubs' });
    await expect(six.locator('.bf-card')).toHaveCount(6);
    const a = await six.locator('.bf-card').nth(0).boundingBox();
    const d = await six.locator('.bf-card').nth(3).boundingBox();
    expect(d.y).toBeGreaterThan(a.y + 300);
    await expect(six.locator('[data-bf-dots]')).toBeHidden();
  });

  test('the Information page has the discount line on every hotel', async ({ page }) => {
    await page.goto('/information/?brodfest-site=invite');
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

    await page.goto('/celebration/?brodfest-site=invite');
    expect((await page.locator('.bf-strip img').first().boundingBox()).height).toBeCloseTo(201, 0);

    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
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
      await page.goto('/ibiza-hot-list/?brodfest-site=invite');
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
    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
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

// Mark's Figma changes of 8 Dec: the Story banner is his photo, Celebration has
// clean photos, and every Hot List venue has its photo and an INFO link.
test.describe('Mark\'s 8 Dec changes', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await skipIntro(page);
    await loginAsAdmin(page);
  });

  test('the Story banner is Mark\'s photo, as tall as the Celebration strip', async ({ page }) => {
    await page.goto('/can-sakhara-story/?brodfest-site=invite');
    const banner = page.locator('.bf-story-banner img');
    await expect(banner).toHaveAttribute('src', /story-banner\.jpg/);
    await expect(page.locator('.bf-story-banner svg')).toHaveCount(0);
    const box = await banner.boundingBox();
    expect(box.width).toBeCloseTo(1440, 0);
    expect(box.height).toBeCloseTo(376.5, 0);
    expect(await banner.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);

    await page.setViewportSize({ width: 767, height: 900 });
    expect((await banner.boundingBox()).height).toBeCloseTo(201, 0);
  });

  test('Celebration\'s strip describes the clean photos', async ({ page }) => {
    await page.goto('/celebration/?brodfest-site=invite');
    const strip = page.locator('.bf-strip img').first();
    await expect(strip).toHaveAttribute('alt', /aerialist/);
    await expect(strip).not.toHaveAttribute('alt', /sunburst/);
  });

  test('every Hot List venue has its photo and an INFO link', async ({ page }) => {
    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
    const cards = page.locator('.bf-venues .bf-card');
    await expect(cards).toHaveCount(41);
    await expect(page.locator('.bf-venues .bf-card__image img')).toHaveCount(41);
    await expect(page.locator('.bf-venues .bf-button--info')).toHaveCount(40);
    // Fish Shack has no link in the design.
    await expect(cards.filter({ hasText: 'Fish Shack' }).locator('.bf-button--info')).toHaveCount(0);
    const first = cards.first();
    await expect(first.locator('.bf-card__name')).toHaveText('Nūn');
    await expect(first.locator('.bf-button--info')).toHaveAttribute('href', 'https://nunibiza.com');
    await expect(first.locator('.bf-button--info')).toHaveAttribute('target', '_blank');
    // Every photo loads.
    const broken = await page.locator('.bf-venues .bf-card__image img').evaluateAll(async (imgs) => {
      await Promise.all(imgs.map((img) => { img.loading = 'eager'; return img.decode().catch(() => {}); }));
      return imgs.filter((img) => !img.naturalWidth).map((img) => img.src);
    });
    expect(broken).toEqual([]);
  });
});

// The review against Figma on 9 Dec: spacing and sizes the site had drifted from.
test.describe('Figma review, 9 Dec', () => {
  test.beforeEach(async ({ page }) => {
    await skipIntro(page);
    await loginAsAdmin(page);
  });

  test('Hot List venue groups keep Figma\'s gaps, and long names stay on one line', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
    const group = page.locator('.bf-venues').first();
    const gaps = await group.evaluate((g) => {
      const top = g.getBoundingClientRect().top;
      const label = g.querySelector('.bf-venues__label').getBoundingClientRect();
      const cards = g.querySelector('.bf-cards').getBoundingClientRect();
      return { above: label.top - top, label: label.height, between: cards.top - label.bottom, below: parseFloat(getComputedStyle(g).paddingBottom) };
    });
    expect(gaps.above).toBeCloseTo(64, 0);
    expect(gaps.label).toBeCloseTo(21.75, 0);
    expect(gaps.between).toBeCloseTo(47, 0);
    expect(gaps.below).toBeCloseTo(20, 0);
    const name = page.locator('.bf-card__name', { hasText: 'Hostal Talamanca' });
    expect((await name.boundingBox()).height).toBeLessThan(30);
  });

  test('"What\'s on?" and the Plaça del Sol tip have no gap between paragraphs', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
    const whatsOn = page.locator('.bf-text', { hasText: 'WHAT’S ON?' }).locator('.bf-body');
    await expect(whatsOn).toHaveCount(3);
    expect(await whatsOn.nth(1).evaluate((p) => getComputedStyle(p).marginTop)).toBe('0px');
    const tip = page.locator('.bf-text-block', { hasText: 'Leave the heels' }).locator('.bf-body');
    expect(await tip.nth(1).evaluate((p) => getComputedStyle(p).marginTop)).toBe('0px');
  });

  test('on a phone, Hot List area headings are 28 and the villa photo is as wide as the text', async ({ page }) => {
    await page.setViewportSize({ width: 767, height: 900 });
    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
    expect(await page.locator('main h2.bf-area__name').first().evaluate((h) => getComputedStyle(h).fontSize)).toBe('28px');
    await page.goto('/can-sakhara-story/?brodfest-site=invite');
    expect((await page.locator('.bf-feature').boundingBox()).width).toBeCloseTo(575, 0);
  });

  test('the menu on a tablet sits where Figma puts it', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/celebration/?brodfest-site=invite');
    await page.click('.bf-header__toggle');
    await expect(page.locator('body')).toHaveClass(/is-menu-open/);
    await page.waitForTimeout(1200); // the items slide in
    const items = await page.evaluate(() => {
      const header = document.querySelector('.bf-header').getBoundingClientRect().bottom;
      return [...document.querySelectorAll('.bf-menu__items a')].map((a) => ({ left: a.getBoundingClientRect().left, top: a.getBoundingClientRect().top - header, size: getComputedStyle(a).fontSize }));
    });
    // 61 in on the 767 layout, which a 768 window centres half a pixel over.
    expect(Math.abs(items[0].left - 61)).toBeLessThanOrEqual(1);
    expect(items[0].top).toBeCloseTo(80, 0);
    expect(items[0].size).toBe('30px');
    expect(items[1].top - items[0].top).toBeCloseTo(68, 0);
  });

  for (const width of [767, 768]) {
    test(`below desktop the Hot List's words, headings and dots sit where Figma puts them (${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1024 });
      await page.goto('/ibiza-hot-list/?brodfest-site=invite');
      await page.evaluate(() => document.fonts.ready);
      const at = await page.evaluate(() => {
        const heading = [...document.querySelectorAll('main h2.bf-area__name')].find((h) => /DALT VILA/.test(h.textContent));
        return {
          words: [...document.querySelectorAll('.bf-text:has(> .bf-area__name) > .bf-body')].map((p) => Math.round(p.getBoundingClientRect().width)),
          heading: heading.getBoundingClientRect().height,
          gaps: [...document.querySelectorAll('.bf-venues')].map((group) => {
            const cards = group.querySelector('.bf-cards__track').getBoundingClientRect();
            return Math.round(group.querySelector('.bf-cards__dots').getBoundingClientRect().top - cards.bottom);
          }),
        };
      });
      expect(new Set(at.words)).toEqual(new Set([575]));
      expect(at.heading, 'IBIZA TOWN & DALT VILA stays on one line').toBe(28);
      // 47 between the cards and the dots' own box, then 40 inside it.
      expect(new Set(at.gaps)).toEqual(new Set([87]));
    });
  }

  test('the menu on a desktop sits where Figma puts it', async ({ page }) => {
    await page.goto('/celebration/?brodfest-site=invite');
    await page.click('.bf-header__toggle');
    await expect(page.locator('body')).toHaveClass(/is-menu-open/);
    await page.waitForTimeout(1200); // the items slide in
    const middles = await page.evaluate(() => {
      const header = document.querySelector('.bf-header').getBoundingClientRect().bottom;
      return [...document.querySelectorAll('.bf-menu__items a')].map((a) => {
        const box = a.getBoundingClientRect();
        return box.top + box.height / 2 - header;
      });
    });
    // The first item's 34 box starts 92 under the header; the next is 68.9 on.
    expect(Math.abs(middles[0] - 109)).toBeLessThanOrEqual(1);
    expect(Math.abs(middles[4] - middles[0] - 4 * 68.9)).toBeLessThanOrEqual(1);
  });

  test('no stray lines: under the home video, or down the side of a photo', async ({ page }) => {
    await page.goto('/?brodfest-site=invite');
    expect(await page.locator('.bf-hero').evaluate((el) => getComputedStyle(el).borderBottomWidth)).toBe('0px');
    // The frame's own orange shows as a hairline where a photo ends part way
    // through a pixel, so it is there only while there is no photo.
    await page.goto('/can-sakhara-story/?brodfest-site=invite');
    expect(await page.locator('.bf-feature').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  });

  // Mark's own videos for the Invite (Pastel #3, 14 Dec 2026), with a square one
  // for phones (Mark, 16 Dec 2026).
  test('the Invite\'s home shows Mark\'s Invite videos, and the phone\'s is not cropped', async ({ page }) => {
    await page.goto('/?brodfest-site=invite');
    await expect(page.locator('.bf-hero__placeholder')).toHaveCount(0);
    const sources = page.locator('.bf-hero__video source');
    await expect(sources).toHaveCount(2);
    await expect(sources.nth(0)).toHaveAttribute('src', /BF_INVITE_VIDEO_1920X840/);
    await expect(sources.nth(0)).toHaveAttribute('media', '(min-width: 768px)');
    await expect(sources.nth(1)).toHaveAttribute('src', /BF_INVITE_VIDEO_1080X1080/);
    for (const source of await sources.all()) {
      const file = await page.request.head(await source.getAttribute('src'));
      expect(file.status()).toBe(200);
      // Mark's files are about 70 MB each; what ships is made smaller.
      expect(Number(file.headers()['content-length'])).toBeLessThan(25 * 1024 * 1024);
    }

    await page.setViewportSize({ width: 767, height: 1080 });
    const box = await page.locator('.bf-hero').boundingBox();
    expect(box.height / box.width).toBeCloseTo(1, 2);
    // The Save the Date has its own, also square.
    await page.goto('/?brodfest-site=save-the-date');
    await expect(page.locator('.bf-hero__video source').nth(1)).toHaveAttribute('src', /BF_SAVE_THE_DATE_1080X1080/);
    const std = await page.locator('.bf-hero').boundingBox();
    expect(std.height / std.width).toBeCloseTo(1, 2);
  });
});

// The design feedback of 11 Dec.
test.describe('Design feedback, 11 Dec', () => {
  test.beforeEach(async ({ page }) => {
    await skipIntro(page);
    await loginAsAdmin(page);
  });

  for (const [path, selector] of [['/celebration/', '.bf-strip'], ['/can-sakhara-story/', '.bf-story-banner']]) {
    test(`${path} shows its whole banner at every width`, async ({ page }) => {
      await page.goto(`${path}?brodfest-site=invite`);
      const img = page.locator(`${selector} img`).first();
      for (const width of [768, 1023, 1024, 1280, 1440, 1920, 2560]) {
        await page.setViewportSize({ width, height: 900 });
        const shown = await img.evaluate(async (el) => {
          await el.decode();
          const box = el.getBoundingClientRect();
          const scale = Math.max(box.width / el.naturalWidth, box.height / el.naturalHeight);
          return { width: box.width, across: box.width / (el.naturalWidth * scale), down: box.height / (el.naturalHeight * scale) };
        });
        expect(shown.width, `width at ${width}`).toBeCloseTo(width, 0);
        // The design's own frame trims 1% of the photo's height; nothing more may go.
        expect(shown.across, `sides at ${width}`).toBeGreaterThan(0.985);
        expect(shown.down, `top and bottom at ${width}`).toBeGreaterThan(0.985);
      }
    });
  }

  test('the Ū of Nūn is drawn with the heading font\'s own letters, and still reads as Nūn', async ({ page }) => {
    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
    const name = page.locator('.bf-venues .bf-card__name').first();
    await expect(name).toHaveText('Nūn');
    // One word to a screen reader, not "N ū N".
    await expect(name).toHaveAccessibleName('Nūn');
    const letter = name.locator('.bf-macron');
    await expect(letter).toHaveCount(1);
    const drawn = await letter.evaluate((el) => ({
      letter: getComputedStyle(el, '::before').content,
      bar: getComputedStyle(el, '::after').content,
      hidden: el.firstElementChild.getBoundingClientRect().width,
    }));
    expect(drawn.letter).toContain('"u"');
    expect(drawn.bar).toContain('"¯"');
    expect(drawn.hidden).toBeLessThanOrEqual(1);
    // Every other name is left as plain text.
    await expect(page.locator('.bf-macron')).toHaveCount(1);
  });

  test('Hot List sub-headings are in Book, not Light', async ({ page }) => {
    await page.goto('/ibiza-hot-list/?brodfest-site=invite');
    for (const label of await page.locator('.bf-venues__label').all()) {
      await expect(label).toHaveCSS('font-weight', '400');
    }
  });

  test('the RSVP boxes are the design\'s colour', async ({ page }) => {
    await page.goto('/rsvp/?brodfest-site=invite');
    // Read off a canvas, as a mixed colour is not reported as rgb().
    const colours = await page.locator('.bf-rsvp .bf-field').evaluateAll((boxes) => boxes.map((box) => {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.fillStyle = getComputedStyle(box).backgroundColor;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)).join();
    }));
    expect(colours.length).toBeGreaterThan(3);
    expect([...new Set(colours)]).toEqual(['33,12,7']);
  });
});
