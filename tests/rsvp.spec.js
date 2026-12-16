import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers/wp.js';
import { fillInvitee, attendingRadio, partnerRadio, comingAlone } from './helpers/rsvp.js';

test('the RSVP page shows a close button in place of the menu, and an active RSVP pill', async ({ page }) => {
  await page.goto('/rsvp/');
  await expect(page.locator('[data-bf-close]')).toBeVisible();
  await expect(page.locator('[data-bf-menu-toggle]')).toHaveCount(0);
  await expect(page.locator('.bf-header .bf-pill')).toHaveClass(/is-active/);
});

test('guest fields appear only when bringing a guest', async ({ page }) => {
  await page.goto('/rsvp/');
  const guest = page.locator('[data-bf-guest]');
  await expect(guest).toBeHidden();
  await attendingRadio(page, 'yes').check();
  await partnerRadio(page, 'yes').check();
  await expect(guest).toBeVisible();
  await partnerRadio(page, 'no').check();
  await expect(guest).toBeHidden();
});

// The partner question, the partner and the accessibility tick are only for
// someone who is coming (Mark, 12 Nov 2026).
test('the partner question and accessibility tick show only once attending is Yes', async ({ page }) => {
  await page.goto('/rsvp/');
  const extra = page.locator('fieldset[data-bf-attending]');
  await expect(extra).toBeHidden();
  await expect(page.locator('.bf-check')).toBeHidden();
  // The line about more guests is part of the same section in Mark's screenshot.
  await expect(page.locator('.bf-form__note')).toBeHidden();
  await attendingRadio(page, 'yes').check();
  await expect(extra).toBeVisible();
  await expect(page.locator('.bf-check')).toBeVisible();
  await expect(page.locator('.bf-form__note')).toBeVisible();
  await partnerRadio(page, 'yes').check();
  await expect(page.locator('#bf-guest_name')).toBeVisible();
  // Saying no hides the lot, partner included.
  await attendingRadio(page, 'no').check();
  await expect(extra).toBeHidden();
  await expect(page.locator('.bf-form__note')).toBeHidden();
  await expect(page.locator('#bf-guest_name')).toBeHidden();
});

// Mark's order (Pastel #21, 15 Dec 2026): the question comes straight after the
// email. No goes straight to SEND; Yes shows dietary, then the partner
// question.
test('the form asks who, then whether they are coming, then the rest', async ({ page }) => {
  await page.goto('/rsvp/');
  const send = page.getByRole('button', { name: 'SEND' });
  const below = async (...selectors) => {
    const tops = await Promise.all(selectors.map(async (s) => (await page.locator(s).first().boundingBox()).y));
    expect(tops, selectors.join(' > ')).toEqual([...tops].sort((a, b) => a - b));
  };
  const question = 'input[name="attending"]';

  // Until the question is answered there is nothing to send.
  await expect(page.locator('#bf-dietary')).toBeHidden();
  await expect(page.locator('#bf-allergies')).toBeHidden();
  await expect(send).toBeDisabled();
  await below('#bf-name', '#bf-phone', '#bf-email', question, '.bf-button--send');

  await attendingRadio(page, 'yes').check();
  await expect(send).toBeEnabled();
  await page.locator('#bf-dietary').selectOption('other');
  await below('#bf-email', question, '#bf-dietary', '#bf-allergies', 'input[name="with_guest"]', '.bf-check', '.bf-button--send');

  await attendingRadio(page, 'no').check();
  await expect(page.locator('#bf-dietary')).toBeHidden();
  await expect(page.locator('#bf-allergies')).toBeHidden();
  await expect(send).toBeEnabled();
  // Hidden fields are not sent, nor do they stop the form being sent.
  await expect(page.locator('#bf-dietary')).toBeDisabled();
});

// On a laptop SEND fell below the fold (Mark, Pastel #20, 15 Dec 2026).
for (const [width, height] of [[1440, 789], [1366, 650], [1280, 665]]) {
  test(`SEND is on the screen at ${width} by ${height}, before an answer and for a No`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/rsvp/');
    const send = page.getByRole('button', { name: 'SEND' });
    await expect(send).toBeInViewport({ ratio: 1 });
    await attendingRadio(page, 'no').check();
    await expect(send).toBeInViewport({ ratio: 1 });
  });
}

test('someone coming alone sees the whole form on a 1440 laptop, at about two thirds of its old size', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 789 });
  await page.goto('/rsvp/');
  await attendingRadio(page, 'yes').check();
  await partnerRadio(page, 'no').check();
  await expect(page.getByRole('button', { name: 'SEND' })).toBeInViewport({ ratio: 1 });
  // It was 599 wide with boxes 68 tall.
  const box = await page.locator('.bf-field').first().boundingBox();
  expect(box.width).toBeGreaterThan(599 * 0.6);
  expect(box.width).toBeLessThan(599 * 0.7);
  expect(box.height).toBeLessThan(68 * 0.7);
  // Still big enough to read and to press.
  expect(box.height).toBeGreaterThanOrEqual(40);
  for (const s of ['#bf-name', '.bf-radios legend', '.bf-form__note']) {
    expect(await page.locator(s).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize)), s).toBeGreaterThanOrEqual(13);
  }
});

test('every field must be filled in, the partner’s too when they come', async ({ page }) => {
  await page.goto('/rsvp/');
  for (const id of ['#bf-name', '#bf-phone', '#bf-email']) {
    await expect(page.locator(id), id).toHaveAttribute('required', '');
  }
  await attendingRadio(page, 'yes').check();
  await expect(page.locator('#bf-dietary')).toHaveJSProperty('required', true);
  await expect(partnerRadio(page, 'yes')).toHaveJSProperty('required', true);
  await partnerRadio(page, 'yes').check();
  for (const id of ['#bf-guest_name', '#bf-guest_phone', '#bf-guest_email', '#bf-guest_dietary']) {
    await expect(page.locator(id), id).toHaveJSProperty('required', true);
  }
});

test('an incomplete RSVP is refused with a message', async ({ page }) => {
  await page.goto('/rsvp/');
  // Skip the browser's own checks to prove the server refuses it too.
  await page.locator('[data-bf-rsvp]').evaluate((form) => form.setAttribute('novalidate', ''));
  await page.locator('#bf-name').fill('No Email');
  await attendingRadio(page, 'no').check();
  await page.getByRole('button', { name: 'SEND' }).click();
  await expect(page.getByRole('alert')).toContainText('Please fill in every field');
});

// Guests with none had to type "None" to get past it (Luke, 16 Dec 2026).
for (const [who, p] of [['the guest', ''], ['their partner', 'guest_']]) {
  test(`allergies shows only when ${who} chooses Other, and can be left blank`, async ({ page }) => {
    await page.goto('/rsvp/');
    const dietary = page.locator(`#bf-${p}dietary`);
    const allergies = page.locator(`#bf-${p}allergies`);
    await attendingRadio(page, 'yes').check();
    await partnerRadio(page, 'yes').check();
    await expect(dietary).toBeVisible();
    await expect(allergies).toBeHidden();

    await dietary.selectOption('other');
    await expect(allergies).toBeVisible();
    await expect(allergies).toBeEnabled();
    await expect(allergies).toHaveJSProperty('required', false);

    // Changing their mind hides it again, and what was typed is not sent.
    await allergies.fill('Peanuts');
    await dietary.selectOption('vegan');
    await expect(allergies).toBeHidden();
    await expect(allergies).toBeDisabled();

    // Nor does it stay behind when nobody is coming after all.
    await dietary.selectOption('other');
    await attendingRadio(page, 'no').check();
    await expect(allergies).toBeHidden();
    await expect(allergies).toBeDisabled();
  });
}

for (const dietary of ['none', 'other']) {
  test(`a reply with no allergies is accepted (dietary: ${dietary})`, async ({ page }) => {
    await page.goto('/rsvp/');
    await fillInvitee(page, { name: `No Allergies ${Date.now()}`, email: `noallergies-${dietary}${Date.now()}@example.com`, dietary });
    await comingAlone(page);
    await page.getByRole('button', { name: 'SEND' }).click();
    await expect(page.getByRole('status')).toContainText('Thank you for your RSVP');
  });
}

test('someone coming who leaves out their dietary choice is refused by the server', async ({ page }) => {
  await page.goto('/rsvp/');
  await page.locator('[data-bf-rsvp]').evaluate((form) => form.setAttribute('novalidate', ''));
  await fillInvitee(page, { name: `No Dietary ${Date.now()}`, email: 'nodietary@example.com', dietary: '' });
  await comingAlone(page);
  await page.getByRole('button', { name: 'SEND' }).click();
  await expect(page.getByRole('alert')).toContainText('Please fill in every field');
});

test('a reply missing only the phone number is refused by the server', async ({ page }) => {
  await page.goto('/rsvp/');
  await page.locator('[data-bf-rsvp]').evaluate((form) => form.setAttribute('novalidate', ''));
  await fillInvitee(page, { name: `No Phone ${Date.now()}`, email: 'nophone@example.com', phone: '' });
  await comingAlone(page);
  await page.getByRole('button', { name: 'SEND' }).click();
  await expect(page.getByRole('alert')).toContainText('Please fill in every field');
});

test('a partner missing their details is refused by the server', async ({ page }) => {
  await page.goto('/rsvp/');
  await page.locator('[data-bf-rsvp]').evaluate((form) => form.setAttribute('novalidate', ''));
  await fillInvitee(page, { name: `Half Partner ${Date.now()}`, email: 'halfpartner@example.com' });
  await attendingRadio(page, 'yes').check();
  await partnerRadio(page, 'yes').check();
  await page.locator('#bf-guest_name').fill('Partner Without Email');
  await page.getByRole('button', { name: 'SEND' }).click();
  await expect(page.getByRole('alert')).toContainText('Please fill in every field');
});

// Mark sent eight test replies and three arrived (12 Nov 2026): past five an
// hour from one connection the form threw replies away and still said thank
// you. Eight in a row from one browser must all be kept.
test('eight replies in a row from one visitor are all kept', async ({ page, browser }) => {
  test.setTimeout(240000);
  const stamp = Date.now();
  const visitor = await (await browser.newContext({ baseURL: test.info().project.use.baseURL })).newPage();
  for (let i = 1; i <= 8; i++) {
    await visitor.goto('/rsvp/');
    await fillInvitee(visitor, { name: `Burst ${stamp} ${i}`, email: `burst${stamp}-${i}@example.com` });
    await comingAlone(visitor);
    await visitor.getByRole('button', { name: 'SEND' }).click();
    await expect(visitor.getByRole('status')).toContainText('Thank you for your RSVP');
  }
  await visitor.context().close();

  await loginAsAdmin(page);
  await page.goto(`/wp-admin/users.php?role=brodfest_guest&s=${encodeURIComponent(`burst${stamp}`)}`);
  await expect(page.locator('#the-list tr', { hasText: `Burst ${stamp}` })).toHaveCount(8);
});

// Replies are people in the WordPress Users list, not a list of their own
// (Luke, 9 Nov 2026): one "Brodfest guest" per person, the plus-one linked to
// whoever brought them, with every answer from the form on show.
//
// One test, two replies.
const GUESTS = '/wp-admin/users.php?role=brodfest_guest&orderby=registered&order=desc';

async function reply(page, { name, email, attending = 'Yes', guest = null }) {
  await page.goto('/rsvp/');
  await fillInvitee(page, { name, email, attending: attending.toLowerCase(), dietary: 'other', allergies: 'Peanuts' });
  if ('Yes' === attending) {
    await partnerRadio(page, guest ? 'yes' : 'no').check();
    if (guest) {
      await page.locator('#bf-guest_name').fill(guest.name);
      await page.locator('#bf-guest_phone').fill('7700 900456');
      await page.locator('#bf-guest_email').fill(guest.email);
      await page.locator('#bf-guest_dietary').selectOption('vegan');
    }
    await page.locator('input[name="accessibility"]').check();
  }
  await page.getByRole('button', { name: 'SEND' }).click();
  await expect(page.getByRole('status')).toContainText('Thank you for your RSVP');
}

test('a reply becomes people in Users, a second reply changes them, and no real account is touched', async ({ page, browser }) => {
  test.setTimeout(180000);
  await loginAsAdmin(page);
  await page.goto('/wp-admin/profile.php');
  const adminEmail = await page.locator('#email').inputValue();
  const adminLogin = await page.locator('#user_login').inputValue();

  const stamp = Date.now();
  const name = `Test Guest ${stamp}`;
  const email = `guest${stamp}@example.com`;
  const plusOne = `Plus One ${stamp}`;

  // The form is open to anyone, so a reply must never reach a real account:
  // the plus-one here is given the administrator's own email.
  await reply(page, { name, email, guest: { name: plusOne, email: adminEmail } });

  await page.goto(GUESTS);
  const row = page.locator('#the-list tr').filter({ has: page.locator('.column-brodfest_type', { hasText: 'Primary' }) }).filter({ hasText: name });
  await expect(row).toHaveCount(1);
  const guestId = (await row.getAttribute('id')).replace('user-', '');
  await expect(row.locator('.column-role')).toHaveText('Brodfest guest');
  await expect(row.locator('.column-brodfest_attending')).toHaveText('Yes');
  await expect(row.locator('.column-brodfest_contact')).toHaveText(email);
  await expect(row.locator('.column-brodfest_linked')).toHaveText(plusOne);
  // Their username is their email (Luke, 11 Nov 2026).
  await expect(row.locator('.column-username strong')).toHaveText(email);

  // The list keeps to who, whether and with whom (Luke, 9 Nov 2026): one
  // Email column, and the rest of the answers on the person's profile.
  const headings = (await page.locator('table.users thead th, table.users thead td').allInnerTexts()).map((t) => t.trim().split(/\r?\n/)[0]);
  expect(headings.filter((t) => /email/i.test(t))).toEqual(['Email']);
  for (const gone of ['Phone', 'Dietary', 'Allergies', 'Accessibility', 'Replied', 'Posts', 'Reply email']) expect(headings, gone).not.toContain(gone);

  const guestRow = page.locator('#the-list tr').filter({ has: page.locator('.column-brodfest_type', { hasText: 'Guest' }) }).filter({ hasText: plusOne });
  await expect(guestRow).toHaveCount(1);
  await expect(guestRow.locator('.column-brodfest_attending')).toHaveText('Yes');
  await expect(guestRow.locator('.column-brodfest_linked')).toHaveText(name);
  await expect(guestRow.locator('.column-brodfest_contact')).toHaveText(adminEmail);
  // An email that is somebody else's account is never taken as a username.
  await expect(guestRow.locator('.column-username strong')).toHaveText(/^brodfest-[a-z0-9]+$/);
  const plusOneId = (await guestRow.getAttribute('id')).replace('user-', '');

  // Every answer from the form is on the person's profile.
  const answers = page.locator('#brodfest-rsvp');
  const answer = (label) => answers.locator('tr').filter({ has: page.locator('th', { hasText: new RegExp('^\\s*' + label + '\\s*$') }) }).locator('td');
  await page.goto('/wp-admin/user-edit.php?user_id=' + guestId);
  await expect(answer('Type')).toHaveText('Primary');
  await expect(answer('Attending')).toHaveText('Yes');
  await expect(answer('Linked to')).toHaveText(plusOne);
  await expect(answer('Email')).toHaveText(email);
  await expect(answer('Phone')).toHaveText('+44 7700 900123');
  await expect(answer('Dietary')).toHaveText('Other (tell us under allergies)');
  await expect(answer('Allergies')).toHaveText('Peanuts');
  await expect(answer('Accessibility')).toHaveText('Yes');
  await expect(answer('Replied')).not.toHaveText('—');
  await page.goto('/wp-admin/user-edit.php?user_id=' + plusOneId);
  await expect(answer('Type')).toHaveText('Guest');
  await expect(answer('Dietary')).toHaveText('Vegan');
  await expect(answer('Linked to')).toHaveText(name);
  // An administrator's profile has no such section.
  await page.goto('/wp-admin/profile.php');
  await expect(page.locator('#brodfest-rsvp')).toHaveCount(0);

  // The administrator is exactly as they were.
  await page.goto('/wp-admin/users.php?role=administrator');
  const admin = page.locator('#the-list tr').filter({ has: page.locator('.column-username', { hasText: adminLogin }) });
  await expect(admin.locator('.column-brodfest_contact')).toHaveText(adminEmail);
  await expect(admin.locator('.column-role')).toHaveText('Administrator');
  await expect(admin.locator('.column-brodfest_type')).toHaveText('—');

  // A guest has no public page: WordPress would otherwise show their name at
  // an address anyone could count through.
  const authorPage = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const author = await authorPage.request.get(`/?author=${guestId}`);
  expect(author.status()).toBe(404);
  expect(await author.text()).not.toContain(name);
  await authorPage.close();

  // The old list of its own is gone.
  await expect(page.locator('#adminmenu a[href*="post_type=brodfest_rsvp"]')).toHaveCount(0);

  // Guests are records, not sign-ins: asking for a password is refused.
  const visitor = await (await browser.newContext({ baseURL: test.info().project.use.baseURL })).newPage();
  await visitor.goto((process.env.WP_LOGIN_PATH || '/wp-login.php') + '?action=lostpassword');
  await visitor.locator('#user_login').fill(email);
  await visitor.locator('#wp-submit').click();
  await expect(visitor.locator('#login_error, .notice-error')).toBeVisible();
  await visitor.context().close();

  // Replying again changes the same person, and the plus-one no longer
  // brought is removed.
  await reply(page, { name, email, attending: 'No' });
  await page.goto(GUESTS);
  const again = page.locator('#the-list tr', { hasText: name });
  await expect(again).toHaveCount(1);
  await expect(again.locator('.column-brodfest_attending')).toHaveText('No');
  await expect(again.locator('.column-brodfest_linked')).toHaveText('—');
  await expect(again.locator('.column-username strong')).toHaveText(email);
  await expect(page.locator('#the-list tr', { hasText: plusOne })).toHaveCount(0);
});
