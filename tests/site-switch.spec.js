// Switching the live site when things go wrong: the Invite is never readable
// before the whole switch is done, nothing is lost, and an interrupted switch or
// setup is finished later. Faults are made by tests/fixtures/switch-faults.php.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { loginQuietly, pagePath } from './helpers/wp.js';
import { fault, installFaults, removeFaults, report } from './helpers/switch.js';

test.describe.configure({ timeout: 180000 });

// Only in the Invite's Ibiza Hot List page, one of the last to be moved.
const LATE_BLOCK = 'wp:brodfest/venue-group';

async function adminFor(page) {
  await loginQuietly(page, test.info().project.use.baseURL);
  const nonce = (await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
  expect(nonce, 'signed in').not.toBe('0');
  const raw = async (method, path, data, headers = {}) => {
    const response = await page.request.fetch(`/wp-json${path}`, { method, headers: { 'X-WP-Nonce': nonce, ...headers }, ...(data ? { data } : {}) });
    return { status: response.status(), body: await response.json().catch(() => null) };
  };
  const act = async (what, value = 0) => {
    const out = await raw('POST', '/brodfest-test/v1/do', { what, value });
    expect(out.status, what).toBe(200);
    return out.body;
  };
  return {
    raw,
    act,
    async page(slug) {
      const [found] = (await raw('GET', `/wp/v2/pages?slug=${pagePath(slug)}&context=edit&status=publish`)).body;
      return { id: found.id, raw: found.content.raw, count: found.brodfest_swap_count };
    },
    async held(title) {
      const held = (await raw('GET', '/wp/v2/brodfest-held-pages?status=private&per_page=50&context=edit')).body;
      return held.find((h) => h.title.raw.startsWith(`${title} (`));
    },
    // What every page and held-back page holds, as it is stored, and which site is live.
    async stored() {
      const { posts, synced } = await act('state');
      return { synced, posts };
    },
  };
}

const contents = (stored) => stored.posts.map((p) => p.post_content);

// Saves the choice of live site, as the settings screen does (tests/settings.spec.js
// and tests/blocks.spec.js go through the screen itself).
const chooseSite = (admin, site) => admin.act('site', site);

// Nothing a signed-out reader can ask for has any of the Invite's words.
async function expectNoInvite(browser) {
  const visitor = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  try {
    for (const path of [
      '/',
      '/celebration/',
      '/information/',
      '/can-sakhara-story/',
      '/ibiza-hot-list/',
      '/celebration/feed/',
      '/celebration/embed/',
      '/wp-json/wp/v2/pages?per_page=100',
      '/feed/?post_type=page',
      '/?s=sakhara',
      '/?s=saqqara&feed=rss2',
      '/wp-json/wp/v2/brodfest-held-pages?per_page=100',
    ]) {
      const text = await (await visitor.request.get(path)).text();
      expect(text, path).not.toContain('Saqqara');
      expect(text, path).not.toContain('CAN SAKHARA STORY');
    }
    for (const path of ['/wp-json/wp/v2/pages?search=saqqara', '/wp-json/wp/v2/search?search=saqqara']) {
      expect(await (await visitor.request.get(path)).json(), `${path} finds nothing`).toEqual([]);
    }
    const pages = await (await visitor.request.get('/wp-json/wp/v2/pages?per_page=100')).json();
    for (const one of pages) {
      expect(await (await visitor.request.get(`/wp-json/wp/v2/pages/${one.id}`)).text(), one.slug).not.toContain('Saqqara');
    }
    for (const kind of ['revisions', 'autosaves']) {
      expect([401, 403, 404]).toContain((await visitor.request.get(`/wp-json/wp/v2/pages/${pages[0].id}/${kind}`)).status());
    }
    expect(await (await visitor.request.get('/')).text()).toContain('brodfest-site-save-the-date');
  } finally {
    await visitor.close();
  }
}

test.beforeAll(() => installFaults());
test.afterAll(() => removeFaults());

// Whatever a test did, the site ends on the Save the Date with nothing held.
test.afterEach(async ({ page }) => {
  fault(null);
  const admin = await adminFor(page);
  await admin.act('alterOnWrite', 0);
  await admin.act('unlock');
  await admin.act('expire');
  await chooseSite(admin, 'save-the-date');
  await admin.act('expire');
  await page.request.get('/');
  expect((await admin.act('state')).synced).toBe('save-the-date');
});

test('nobody can read the Invite at any moment of a switch before it is done', async ({ page }) => {
  const admin = await adminFor(page);
  fault({ watch: true });
  await chooseSite(admin, 'invite');
  const seen = report();
  fault(null);
  expect(seen.looks.length, 'the switch was watched').toBeGreaterThan(5);
  expect(seen.early ?? []).toEqual([]);
  expect((await admin.act('state')).synced).toBe('invite');
  expect((await admin.page('recommendations')).raw).toContain(LATE_BLOCK);
});

test('a switch that fails part way shows nobody the Invite, changes nothing, and is finished later', async ({ page, browser }) => {
  const admin = await adminFor(page);
  const before = await admin.stored();
  fault({ watch: true, onPostWrite: LATE_BLOCK });
  await chooseSite(admin, 'invite');

  expect(report().early ?? [], 'read by a visitor during the failed switch').toEqual([]);
  expect(await admin.stored(), 'everything is exactly as it was').toEqual(before);
  await expectNoInvite(browser);
  await page.goto('/wp-admin/edit.php?post_type=page');
  await expect(page.getByText('The live site could not be switched')).toBeVisible();

  // The next try, after the delay, finishes it.
  fault(null);
  await admin.act('expire');
  await page.request.get('/');
  expect((await admin.act('state')).synced).toBe('invite');
  expect((await admin.page('recommendations')).raw).toContain(LATE_BLOCK);
  await page.goto('/wp-admin/edit.php?post_type=page');
  await expect(page.getByText('The live site could not be switched')).toHaveCount(0);

  await chooseSite(admin, 'save-the-date');
  expect(contents(await admin.stored()), 'and switching back restores it all').toEqual(contents(before));
});

test('a page the database stored differently is put back before the switch gives up', async ({ page, browser }) => {
  const admin = await adminFor(page);
  const before = await admin.stored();
  await admin.act('alterOnWrite', (await admin.page('celebrate')).id);
  await chooseSite(admin, 'invite');

  expect(await admin.stored(), 'everything is exactly as it was').toEqual(before);
  await expectNoInvite(browser);
});

test('a plugin that rewrites pages as they are saved cannot change the words a switch moves', async ({ page }) => {
  const admin = await adminFor(page);
  const before = await admin.stored();
  const invite = (await admin.held('Celebration')).content.raw;
  fault({ rewriteOnSave: true });
  await chooseSite(admin, 'invite');
  expect((await admin.page('celebrate')).raw).toBe(invite);
  await chooseSite(admin, 'save-the-date');
  expect(contents(await admin.stored())).toEqual(contents(before));
});

test('a switch cut off part way leaves the site as it was, and the next try finishes it', async ({ page, browser }) => {
  const admin = await adminFor(page);
  const before = await admin.stored();
  const invite = (await admin.held('Ibiza Hot List')).content.raw;
  const celebrate = await admin.page('celebrate');
  expect(invite).toContain(LATE_BLOCK);

  // The request that saves the choice ends in the middle of the switch.
  fault({ onPostWrite: LATE_BLOCK, crash: true });
  await admin.raw('POST', '/brodfest-test/v1/do', { what: 'site', value: 'invite' });

  // Before anything is tried again, the site is exactly as it was.
  fault({ noRetry: true });
  expect(await admin.stored()).toEqual(before);
  await expectNoInvite(browser);

  fault(null);
  await admin.act('unlock');
  await admin.act('expire');
  await page.request.get('/');

  const state = await admin.act('state');
  expect(state.synced).toBe('invite');
  expect((await admin.page('recommendations')).raw).toBe(invite);
  expect((await admin.held('Celebration')).content.raw).toBe(celebrate.raw);
  expect(state.posts.filter((p) => p.post_title.startsWith('Recovery')), 'nothing left lying about').toEqual([]);

  await chooseSite(admin, 'save-the-date');
  expect(contents(await admin.stored())).toEqual(contents(before));
  await expectNoInvite(browser);
});

test('a save is checked against the swap count as it is once the lock is held', async ({ page }) => {
  const admin = await adminFor(page);
  // The count has to be there to be changed: one switch there and back.
  await chooseSite(admin, 'invite');
  await chooseSite(admin, 'save-the-date');
  const celebrate = await admin.page('celebrate');
  expect(celebrate.count).toBeGreaterThan(0);

  fault({ switchedWhileWaiting: celebrate.id });
  const stale = await admin.raw('POST', `/wp/v2/pages/${celebrate.id}`, { title: 'Celebration' }, { 'X-Brodfest-Swap-Count': String(celebrate.count) });
  fault(null);
  expect(stale.status).toBe(409);
  expect(stale.body.code).toBe('brodfest_site_switched');
  expect((await admin.page('celebrate')).raw).toBe(celebrate.raw);
});

test('restoring a revision holds the lock, and waits its turn behind a switch', async ({ page }) => {
  const admin = await adminFor(page);
  const celebrate = await admin.page('celebrate');
  const edited = celebrate.raw.replace('"title":"CELEBRATION"', '"title":"CELEBRATION REVISED"');
  await admin.raw('POST', `/wp/v2/pages/${celebrate.id}`, { content: edited });
  await admin.raw('POST', `/wp/v2/pages/${celebrate.id}`, { content: celebrate.raw });
  const revisions = (await admin.raw('GET', `/wp/v2/pages/${celebrate.id}/revisions?per_page=5&context=edit`)).body;
  const old = revisions.find((r) => r.content.raw === edited);
  const restore = async () => page.request.get(`/wp-admin/revision.php?revision=${old.id}&action=restore&_wpnonce=${await admin.act('restoreNonce', old.id)}`, { maxRedirects: 0 });

  try {
    // Somebody else's switch is running: nothing is restored.
    await admin.act('lock');
    const refused = await restore();
    expect(refused.status()).toBe(409);
    expect((await admin.page('celebrate')).raw).toBe(celebrate.raw);
    await admin.act('unlock');

    // Otherwise it goes through, with the lock held throughout and let go after.
    fault({});
    expect((await restore()).status()).toBe(302);
    expect((await admin.page('celebrate')).raw).toBe(edited);
    expect(report().lockDuringRestore).toEqual([true]);
    expect((await admin.act('state')).lock).toBeNull();
  } finally {
    await admin.act('unlock');
    await admin.raw('POST', `/wp/v2/pages/${celebrate.id}`, { content: celebrate.raw });
  }
});

test('a restore uses the revision as it is once the lock is held', async ({ page }) => {
  const admin = await adminFor(page);
  const celebrate = await admin.page('celebrate');
  const fresh = celebrate.raw.replace('"title":"CELEBRATION"', '"title":"CELEBRATION RESTORED"');

  // An autosave of the Invite's words, left from when the Invite was live.
  await chooseSite(admin, 'invite');
  const invite = (await admin.page('celebrate')).raw.replace('"title":"DRESS CODE"', '"title":"DRESS CODE PRIVATE"');
  const { id } = (await admin.raw('POST', `/wp/v2/pages/${celebrate.id}/autosaves`, { content: invite, title: 'Celebration' })).body;
  await chooseSite(admin, 'save-the-date');

  // It is written over for the Save the Date while the restore waits for the lock.
  const nonce = await admin.act('restoreNonce', id);
  fault({ autosaveReplaced: { id, content: fresh, site: 'save-the-date' } });
  try {
    await page.request.get(`/wp-admin/revision.php?revision=${id}&action=restore&_wpnonce=${nonce}`, { maxRedirects: 0 });
    fault(null);
    const now = (await admin.page('celebrate')).raw;
    expect(now, 'no Invite words on the Save the Date').not.toContain('DRESS CODE PRIVATE');
    expect(now).toBe(fresh);
  } finally {
    fault(null);
    await admin.raw('POST', `/wp/v2/pages/${celebrate.id}`, { content: celebrate.raw });
  }
});

test('a switch that has lost its lock is not committed', async ({ page }) => {
  const admin = await adminFor(page);
  const before = await admin.stored();
  fault({ lockTakenOver: true });
  await chooseSite(admin, 'invite');
  const seen = report();
  fault({ noRetry: true });
  expect(await admin.stored()).toEqual(before);
  // MySQL shows a transaction an old copy of the row unless it is asked for like this.
  expect(seen.lockRead).toHaveLength(1);
  expect(seen.lockRead[0]).toContain('FOR UPDATE');
});

test('a restore WordPress would refuse does not wait for the lock or take it', async ({ page, browser }) => {
  const admin = await adminFor(page);
  const celebrate = await admin.page('celebrate');
  await admin.raw('POST', `/wp/v2/pages/${celebrate.id}`, { content: celebrate.raw.replace('"title":"CELEBRATION"', '"title":"CELEBRATION AGAIN"') });
  await admin.raw('POST', `/wp/v2/pages/${celebrate.id}`, { content: celebrate.raw });
  const [revision] = (await admin.raw('GET', `/wp/v2/pages/${celebrate.id}/revisions?per_page=1`)).body;
  const path = `/wp-admin/revision.php?revision=${revision.id}&action=restore`;
  const login = { user: 'brodfest-test-reader', pass: 'R3ader-test-pass-5127!' };
  const old = (await admin.raw('GET', `/wp/v2/users?search=${login.user}&context=edit`)).body;
  for (const one of old) await admin.raw('DELETE', `/wp/v2/users/${one.id}?force=true&reassign=1`);
  const made = (await admin.raw('POST', '/wp/v2/users', { username: login.user, email: 'brodfest-test-reader@example.com', password: login.pass, roles: ['author'] })).body;
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL });

  try {
    await admin.act('lock');
    // No nonce: WordPress's own refusal, not ours.
    expect((await page.request.get(path, { maxRedirects: 0 })).status()).toBe(403);
    // Not allowed to edit the page: sent away by WordPress.
    const reader = await context.newPage();
    await loginQuietly(reader, test.info().project.use.baseURL, login);
    expect((await reader.request.get(path, { maxRedirects: 0 })).status()).toBe(302);
  } finally {
    await admin.act('unlock');
    await context.close();
    await admin.raw('DELETE', `/wp/v2/users/${made.id}?force=true&reassign=1`);
  }
});

test('a switch cut off just after it was made is announced by a later request', async ({ page }) => {
  const admin = await adminFor(page);
  const before = await admin.stored();
  const ids = [];
  for (const slug of ['home', 'celebrate', 'recommendations']) ids.push((await admin.page(slug)).id);
  for (const title of ['Home', 'Celebration', 'Ibiza Hot List']) ids.push((await admin.held(title)).id);

  fault({ crashAfterCommit: true });
  await admin.raw('POST', '/brodfest-test/v1/do', { what: 'site', value: 'invite' });
  fault({ noRetry: true });
  expect((await admin.act('state')).synced, 'the switch itself is done').toBe('invite');
  await admin.act('unlock');

  // Any later request tells WordPress, and so every cache, what changed, once.
  fault({ noteSaves: true });
  await page.request.get('/');
  const told = report().saves ?? [];
  expect(told).toEqual(expect.arrayContaining(ids));
  expect(new Set(told).size).toBe(told.length);
  await page.request.get('/celebration/');
  expect(report().saves).toEqual(told);

  fault(null);
  await chooseSite(admin, 'save-the-date');
  expect(contents(await admin.stored())).toEqual(contents(before));
});

test('an automatic switch cut off just after it was made is announced at once, not after the retry delay', async ({ page }) => {
  const admin = await adminFor(page);
  const id = (await admin.page('celebrate')).id;

  // A switch that could not run, then the retry of it, which is cut off.
  await admin.act('lock');
  await chooseSite(admin, 'invite');
  await admin.act('unlock');
  await admin.act('expire');
  fault({ crashAfterCommit: true });
  await page.request.get('/').catch(() => {});

  fault({ noteSaves: true });
  await page.request.get('/');
  const told = report().saves ?? [];
  expect(told).toContain(id);
  expect(new Set(told).size).toBe(told.length);
  expect((await admin.act('state')).synced).toBe('invite');
});

test('clearing up after a switch does not trust a cache from before it', async ({ page }) => {
  const admin = await adminFor(page);
  const { id } = await admin.page('celebrate');

  fault({ noteSaves: true, crashAfterCommit: true });
  await admin.raw('POST', '/brodfest-test/v1/do', { what: 'site', value: 'invite' });
  fault({ noRetry: true });
  await admin.act('unlock');
  fault({ noteSaves: true, staleCleanup: true });
  await page.request.get('/');
  expect(report().saves ?? []).toContain(id);
});

for (const tidied of [false, true]) test(`an autosave whose words are not replaced keeps the site they are for${tidied ? ', though WordPress tidies them' : ''}`, async ({ page }) => {
  const admin = await adminFor(page);
  const celebrate = await admin.page('celebrate');
  const autosave = async (data) => (await admin.raw('POST', `/wp/v2/pages/${celebrate.id}/autosaves`, data)).body.id;

  await chooseSite(admin, 'invite');
  const invite = (await admin.page('celebrate')).raw.replace('"title":"DRESS CODE"', '"title":"DRESS CODE PRIVATE"');
  const id = await autosave({ content: invite, title: 'Celebration' });
  await chooseSite(admin, 'save-the-date');

  try {
    if (tidied) fault({ rewriteAutosaves: true });
    expect(await autosave({ title: 'Celebrate, renamed' }), 'WordPress used the same autosave again').toBe(id);
    fault(null);
    const nonce = await admin.act('restoreNonce', id);
    const restored = await page.request.get(`/wp-admin/revision.php?revision=${id}&action=restore&_wpnonce=${nonce}`, { maxRedirects: 0 });
    expect((await admin.page('celebrate')).raw, 'no Invite words on the Save the Date').toBe(celebrate.raw);
    expect(restored.status()).toBe(409);
  } finally {
    await admin.raw('POST', `/wp/v2/pages/${celebrate.id}`, { content: celebrate.raw, title: 'Celebration' });
  }
});

for (const refused of [false, true]) test(refused ? 'a revision refused in an XML-RPC request does not stop the rest' : 'two revisions restored in one XML-RPC request are both restored', async ({ page }) => {
  const admin = await adminFor(page);
  const originals = [];
  const restores = [];

  if (refused) {
    // One of the Invite's, first in the request.
    await chooseSite(admin, 'invite');
    const { id } = await admin.page('celebrate');
    restores.push((await admin.raw('GET', `/wp/v2/pages/${id}/revisions?per_page=1`)).body[0].id);
    await chooseSite(admin, 'save-the-date');
  }

  for (const slug of ['celebrate', 'enquiries']) {
    const found = await admin.page(slug);
    originals.push({ slug, ...found });
    await admin.raw('POST', `/wp/v2/pages/${found.id}`, { content: `${found.raw}<!-- wp:brodfest/text-section {"title":"EXTRA"} /-->` });
    const [revision] = (await admin.raw('GET', `/wp/v2/pages/${found.id}/revisions?per_page=1`)).body;
    await admin.raw('POST', `/wp/v2/pages/${found.id}`, { content: found.raw });
    restores.push(revision.id);
  }
  const value = (v) => (typeof v === 'number' ? `<value><int>${v}</int></value>` : `<value><string>${v}</string></value>`);
  const call = (id) =>
    `<value><struct><member><name>methodName</name><value><string>wp.restoreRevision</string></value></member><member><name>params</name><value><array><data>${[1, process.env.WP_ADMIN_USER || 'admin', process.env.WP_ADMIN_PASS || 'admin', id].map(value).join('')}</data></array></value></member></struct></value>`;
  const body = `<?xml version="1.0"?><methodCall><methodName>system.multicall</methodName><params><param><value><array><data>${restores.map(call).join('')}</data></array></value></param></params></methodCall>`;

  try {
    const response = await (await page.request.post('/xmlrpc.php', { headers: { 'Content-Type': 'text/xml' }, data: body })).text();
    expect((response.match(/<int>409<\/int>/g) ?? []).length).toBe(refused ? 1 : 0);
    expect((response.match(/<boolean>1<\/boolean>/g) ?? []).length).toBe(2);
    for (const { slug } of originals) expect((await admin.page(slug)).raw, slug).toContain('"title":"EXTRA"');
    expect((await admin.act('state')).lock).toBeNull();
  } finally {
    for (const { id, raw } of originals) await admin.raw('POST', `/wp/v2/pages/${id}`, { content: raw });
  }
});

test('an autosave WordPress uses again is tagged with the site it is now for', async ({ page }) => {
  const admin = await adminFor(page);
  const celebrate = await admin.page('celebrate');
  const autosave = async (content) => (await admin.raw('POST', `/wp/v2/pages/${celebrate.id}/autosaves`, { content, title: 'Celebration' })).body.id;
  const restored = async (id) => (await page.request.get(`/wp-admin/revision.php?revision=${id}&action=restore`)).status();

  const first = await autosave(celebrate.raw.replace('"title":"CELEBRATION"', '"title":"CELEBRATION ONE"'));
  expect(await restored(first)).not.toBe(409);

  await chooseSite(admin, 'invite');
  // Made on the Save the Date: not for this page now.
  expect(await restored(first)).toBe(409);
  const invite = (await admin.page('celebrate')).raw;
  const again = await autosave(invite.replace('"title":"DRESS CODE"', '"title":"DRESS CODE TWO"'));
  expect(again, 'WordPress used the same autosave again').toBe(first);
  expect(await restored(again), 'an Invite autosave restores on the Invite').not.toBe(409);

  await chooseSite(admin, 'save-the-date');
  expect(await restored(again), 'and not on the Save the Date').toBe(409);
});

test('an update whose page setup did not finish is tried again, with no switch of site', async ({ page }) => {
  const admin = await adminFor(page);
  const celebrate = await admin.page('celebrate');
  const held = await admin.held('Celebration');
  const { version } = await admin.act('state');

  // An update finds one page not set up, but something else has the lock.
  await admin.raw('DELETE', `/wp/v2/brodfest-held-pages/${held.id}?force=true`);
  await admin.act('lock');
  await admin.act('expire');
  await admin.act('version', '0.0.1');
  await page.request.get('/');
  const after = (await admin.act('state')).version;

  // The delay passes, and the setup finishes by itself.
  await admin.act('unlock');
  await admin.act('expire');
  await page.request.get('/');
  const finished = await admin.held('Celebration');
  await admin.act('version', version);
  expect(finished, 'the held-back page is back').toBeDefined();
  expect(after, 'not recorded as done while it was not').toBe('0.0.1');
  expect((await admin.page('celebrate')).raw).toBe(celebrate.raw);
});

test('choosing the Invite before the pages have ever been set up shows nobody the Invite', async ({ page, browser }) => {
  const admin = await adminFor(page);
  // The lock first, so nothing can finish the setup in between.
  await admin.act('lock');
  await admin.act('neverSynced');
  await chooseSite(admin, 'invite');
  await expectNoInvite(browser);
});

// The Invite's pages as the plugin made them before V6.01.
const BEFORE = (name) => readFileSync(new URL(`./fixtures/invite-before-v601/${name}.html`, import.meta.url), 'utf8');

test('a site set up before V6.01 gets the new Invite pages, but a page someone has changed is left alone', async ({ page }) => {
  const admin = await adminFor(page);
  const hotList = await admin.held('Ibiza Hot List');
  const celebrate = await admin.held('Celebration');
  const fresh = hotList.content.raw;
  expect(fresh).toContain('wp:brodfest/venue-group');

  // One section added to Celebrate, as an editor would.
  const mine = BEFORE('celebrate') + '<!-- wp:brodfest/text-section {"title":"MY OWN WORDS"} /-->';
  try {
    // As the plugin made them before: the Hot List untouched (under its old name), Celebrate with a change.
    await admin.act('setPost', { id: hotList.id, title: 'Ibiza Recommendations (Invite, not live)', content: BEFORE('recommendations') });
    await admin.act('setPost', { id: celebrate.id, title: celebrate.title.raw, content: mine });
    await admin.act('resetInviteRefresh');

    await page.request.get('/');

    const after = await admin.held('Ibiza Hot List');
    expect(after, 'its name is the new one').toBeTruthy();
    expect(after.content.raw).toBe(fresh);
    expect((await admin.held('Celebration')).content.raw, 'a page someone changed is kept').toBe(mine);

    // A Hot List with one word changed, left as it is.
    const edited = BEFORE('recommendations').replace('BEACH CLUBS', 'MY BEACH CLUBS');
    expect(edited).not.toBe(BEFORE('recommendations'));
    await admin.act('setPost', { id: hotList.id, title: after.title.raw, content: edited });
    await admin.act('resetInviteRefresh');
    await page.request.get('/');
    expect((await admin.held('Ibiza Hot List')).content.raw, 'an edited Hot List is kept').toBe(edited);

    // And it is not done again.
    await admin.act('setPost', { id: hotList.id, title: after.title.raw, content: BEFORE('recommendations') });
    await page.request.get('/');
    expect((await admin.held('Ibiza Hot List')).content.raw, 'done once').toBe(BEFORE('recommendations'));
  } finally {
    await admin.act('setPost', { id: hotList.id, title: hotList.title.raw, content: fresh });
    await admin.act('setPost', { id: celebrate.id, title: celebrate.title.raw, content: celebrate.content.raw });
    await admin.act('resetInviteRefresh');
    await page.request.get('/');
  }
});

test('the refresh keeps a title someone wrote, and finishes a page a save filter had changed', async ({ page }) => {
  const admin = await adminFor(page);
  const hotList = await admin.held('Ibiza Hot List');
  const celebrate = await admin.held('Celebration');
  const fresh = hotList.content.raw;
  const freshCelebrate = celebrate.content.raw;

  try {
    // A title someone wrote is kept, though it holds the old name.
    await admin.act('setPost', { id: hotList.id, title: 'Our Ibiza Recommendations for Guests (Invite, not live)', content: BEFORE('recommendations') });
    // Celebrate: every write to it is changed by the database, the put-back too.
    await admin.act('setPost', { id: celebrate.id, title: celebrate.title.raw, content: BEFORE('celebrate') });
    await admin.act('alterOnWrite', celebrate.id);
    await admin.act('resetInviteRefresh');
    await page.request.get('/');

    expect((await admin.held('Celebration')).content.raw, 'left changed, not marked done').toContain('ALTERED');
    expect((await admin.act('getOption', 'brodfest_invite_v601')).value, 'not marked done').toBeFalsy();

    // The change stops: the next visit finishes the page.
    await admin.act('alterOnWrite', 0);
    await page.request.get('/');
    expect((await admin.held('Celebration')).content.raw).toBe(freshCelebrate);
    const kept = await admin.held('Our Ibiza Recommendations for Guests');
    expect(kept, 'the title is theirs').toBeTruthy();
    expect(kept.content.raw).toBe(fresh);
  } finally {
    await admin.act('alterOnWrite', 0);
    await admin.act('setPost', { id: hotList.id, title: hotList.title.raw, content: fresh });
    await admin.act('setPost', { id: celebrate.id, title: celebrate.title.raw, content: freshCelebrate });
    await admin.act('resetInviteRefresh');
    await page.request.get('/');
  }
});

test('a title with a note of its own is kept, and a title a save filter changed is renamed on the next visit', async ({ page }) => {
  const admin = await adminFor(page);
  const hotList = await admin.held('Ibiza Hot List');
  const fresh = hotList.content.raw;

  try {
    await admin.act('setPost', { id: hotList.id, title: 'Ibiza Recommendations (Guest Picks)', content: BEFORE('recommendations') });
    await admin.act('resetInviteRefresh');
    await page.request.get('/');
    const mine = await admin.held('Ibiza Recommendations');
    expect(mine, 'the title is theirs').toBeTruthy();
    expect(mine.title.raw).toBe('Ibiza Recommendations (Guest Picks)');
    expect(mine.content.raw, 'its blocks are still brought up to date').toBe(fresh);

    // Every write to the title is changed, the put-back too.
    await admin.act('setPost', { id: hotList.id, title: 'Ibiza Recommendations (Invite, not live)', content: BEFORE('recommendations') });
    await admin.act('alterTitleOnWrite', hotList.id);
    await admin.act('resetInviteRefresh');
    await page.request.get('/');
    expect((await admin.act('getOption', 'brodfest_invite_v601')).value, 'not marked done').toBeFalsy();

    // The change stops: the next visit renames it.
    await admin.act('alterTitleOnWrite', 0);
    await page.request.get('/');
    expect((await admin.held('Ibiza Hot List'))?.title.raw).toBe('Ibiza Hot List (Invite, not live)');
  } finally {
    await admin.act('alterTitleOnWrite', 0);
    await admin.act('setPost', { id: hotList.id, title: hotList.title.raw, content: fresh });
    await admin.act('resetInviteRefresh');
    await page.request.get('/');
  }
});

test('a title changed again by every write is still renamed once the changing stops', async ({ page }) => {
  const admin = await adminFor(page);
  const hotList = await admin.held('Ibiza Hot List');
  const fresh = hotList.content.raw;

  try {
    await admin.act('setPost', { id: hotList.id, title: 'Ibiza Recommendations (Invite, not live)', content: BEFORE('recommendations') });
    await admin.act('alterTitleEveryWrite', hotList.id);
    await admin.act('resetInviteRefresh');
    // Several tries, each changing the title again.
    for (let i = 0; i < 3; i++) await page.request.get('/');
    expect((await admin.act('getOption', 'brodfest_invite_v601')).value, 'not marked done').toBeFalsy();

    await admin.act('alterTitleEveryWrite', 0);
    await page.request.get('/');
    expect((await admin.held('Ibiza Hot List'))?.title.raw).toBe('Ibiza Hot List (Invite, not live)');
  } finally {
    await admin.act('alterTitleEveryWrite', 0);
    await admin.act('setPost', { id: hotList.id, title: hotList.title.raw, content: fresh });
    await admin.act('resetInviteRefresh');
    await page.request.get('/');
  }
});

test('a retry noted by the previous revision (post id => md5) is still finished after the update', async ({ page }) => {
  const admin = await adminFor(page);
  const celebrate = await admin.held('Celebration');
  const freshCelebrate = celebrate.content.raw;
  // What a database change left on the page, as the earlier revision recorded it.
  const altered = BEFORE('celebrate') + 'ALTERED';

  try {
    await admin.act('setPost', { id: celebrate.id, title: celebrate.title.raw, content: altered });
    await admin.act('setOption', { name: 'brodfest_invite_v601_left', value: { [celebrate.id]: createHash('md5').update(altered).digest('hex') } });
    await admin.act('resetInviteRefresh');
    await page.request.get('/');

    expect((await admin.held('Celebration')).content.raw, 'the pending page is finished').toBe(freshCelebrate);
    expect((await admin.act('getOption', 'brodfest_invite_v601_left')).value, 'nothing left over').toBeFalsy();
  } finally {
    await admin.act('setPost', { id: celebrate.id, title: celebrate.title.raw, content: freshCelebrate });
    await admin.act('resetInviteRefresh');
    await page.request.get('/');
  }
});

// The Invite's pages as the plugin made them just before Mark's changes of 14 Dec.
const BEFORE_14DEC = (name) => readFileSync(new URL(`./fixtures/invite-before-14dec/${name}.html`, import.meta.url), 'utf8');

test('a site with the pages as they were gets Mark\'s 14 Dec words, and a sentence someone rewrote is kept', async ({ page }) => {
  const admin = await adminFor(page);
  const celebrate = await admin.held('Celebration');
  const story = await admin.held('Can Sakhara Story');
  const hotList = await admin.held('Ibiza Hot List');
  const freshCelebrate = celebrate.content.raw;
  const freshStory = story.content.raw;
  const freshHotList = hotList.content.raw;

  // Someone rewrote the second paragraph of the story; the other two are as they were.
  const rewritten = BEFORE_14DEC('can-sakhara-story').replace(/Can Sakhara, modern Ibiza\. On the island named in honour of Bes[^"]*/, 'MY OWN PARAGRAPH.');
  expect(rewritten).not.toBe(BEFORE_14DEC('can-sakhara-story'));

  try {
    await admin.act('setPost', { id: celebrate.id, title: celebrate.title.raw, content: BEFORE_14DEC('celebrate') });
    await admin.act('setPost', { id: story.id, title: story.title.raw, content: rewritten });
    await admin.act('setPost', { id: hotList.id, title: hotList.title.raw, content: BEFORE_14DEC('recommendations') });
    await admin.act('resetCopyRefresh');

    await page.request.get('/');

    // Only the sentences Mark changed were changed; the page is otherwise what the plugin starts with now.
    expect((await admin.held('Celebration')).content.raw).toBe(freshCelebrate);
    expect((await admin.held('Ibiza Hot List')).content.raw, 'Hot List words and photo descriptions').toBe(freshHotList);
    const storyAfter = (await admin.held('Can Sakhara Story')).content.raw;
    expect(storyAfter).toContain('MY OWN PARAGRAPH.');
    expect(storyAfter, 'the first paragraph is Mark\'s').toContain('rises from the desert sands of north Africa. The Saqqara step pyramid is designed to make an unmissable, colossal');
    expect(storyAfter).toContain('Unique, yet true to its architectural roots.');
    expect(storyAfter).not.toContain('Unique. True to its architectural self.');

    // Done once: the old words put back are not changed again.
    await admin.act('setPost', { id: celebrate.id, title: celebrate.title.raw, content: BEFORE_14DEC('celebrate') });
    await page.request.get('/');
    expect((await admin.held('Celebration')).content.raw, 'done once').toBe(BEFORE_14DEC('celebrate'));

    // A photo someone put in themselves is not given the words for ours.
    const ownPhoto = BEFORE_14DEC('recommendations').replace(/("name":"Lavanda".*?"image":")[^"]*/, '$1https://example.com/own.jpg');
    expect(ownPhoto).toContain('own.jpg');
    await admin.act('setPost', { id: hotList.id, title: hotList.title.raw, content: ownPhoto });
    await admin.act('resetCopyRefresh');
    await page.request.get('/');
    const hotListAfter = (await admin.held('Ibiza Hot List')).content.raw;
    expect(hotListAfter, 'the refresh ran').toContain('A welcoming, vibey spot');
    const venue = hotListAfter.match(/\{"name":"Lavanda"[^}]*\}/)[0];
    expect(venue).toContain('own.jpg');
    expect(venue).toContain('"imageDecorative":true');
  } finally {
    await admin.act('setPost', { id: celebrate.id, title: celebrate.title.raw, content: freshCelebrate });
    await admin.act('setPost', { id: story.id, title: story.title.raw, content: freshStory });
    await admin.act('setPost', { id: hotList.id, title: hotList.title.raw, content: freshHotList });
    await admin.act('resetCopyRefresh');
    await page.request.get('/');
  }
});

// Luke, 14 Dec 2026: swapping in another video must need no code.
test('a video added to the Invite\'s home page video section replaces the ones that ship', async ({ page }) => {
  const admin = await adminFor(page);
  const home = await admin.held('Home');
  const fresh = home.content.raw;
  expect(fresh).toContain('wp:brodfest/hero-video');
  expect(fresh, 'no video chosen on the page yet').toMatch(/<!-- wp:brodfest\/hero-video \/-->/);

  try {
    const own = fresh.replace(
      '<!-- wp:brodfest/hero-video /-->',
      `<!-- wp:brodfest/hero-video ${JSON.stringify({ videos: [{ src: 'https://example.com/invite-wide.mp4', media: '(min-width: 768px)' }, { src: 'https://example.com/invite-square.mp4', media: '' }] })} /-->`
    );
    await admin.act('setPost', { id: home.id, title: home.title.raw, content: own });
    await page.goto('/?brodfest-site=invite');
    const sources = page.locator('.bf-hero__video source');
    await expect(sources).toHaveCount(2);
    await expect(sources.nth(0)).toHaveAttribute('src', 'https://example.com/invite-wide.mp4');
    await expect(sources.nth(0)).toHaveAttribute('media', '(min-width: 768px)');
    await expect(sources.nth(1)).toHaveAttribute('src', 'https://example.com/invite-square.mp4');
  } finally {
    await admin.act('setPost', { id: home.id, title: home.title.raw, content: fresh });
  }
});
