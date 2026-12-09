# Invite pages and WordPress menu (Forge task 15) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Invite's pages carry their V6.01 names and addresses, old addresses redirect, and the Invite's menu is a normal WordPress menu.

**Architecture:** Page keys (`celebrate`, `accommodation`, `recommendations`) stay as the plugin's internal ids, because they are stamped on the pages. Only each page's title and address change, done once by an upgrade step. The header reads a registered menu location for the Invite and falls back to the built-in list when no menu is assigned.

**Tech Stack:** WordPress plugin (PHP), Playwright tests on the local WordPress harness.

**Spec:** Forge task 15 (`wrk_0660b22fcae77b7ce95f2cb811`). Calls made by Claude while Luke was away are listed at the end.

## Global Constraints

- New addresses: `/celebration/`, `/information/`, `/ibiza-hot-list/`. Titles: Celebration, Information, Ibiza Hot List.
- Old addresses `/celebrate/`, `/accommodation/`, `/recommendations/`, `/hotspots/` send a 301 to the new ones, keeping the query string (`?brodfest-site=invite` previews).
- Invite menu order: Celebration, Can Sakhara Story, Information, Ibiza Hot List, Enquiries.
- The Save the Date's menu is not changed (it is removed at go-live, task 18).
- A title or address someone changed by hand is theirs: never overwritten.
- Version 0.19.0 (minor), changelog updated.

## Review Focus

- Another page already uses `/celebration/` (or the others): ours keeps its old address rather than taking `celebration-2`.
- The menu has been deleted or unassigned, or the theme changed: the header falls back to the built-in list, never an empty menu.
- A menu item points at a page in the bin or a custom link: the bin item is skipped, the custom link shown as written.
- An editor previewing the Invite (`?brodfest-site=invite`) clicks a menu link: they stay in the preview.
- An old address with a deeper path (`/celebrate/foo/`) is left to WordPress's 404.

---

### Task 1: New page names and addresses, old ones redirect

**Files:**
- Create: `includes/page-addresses.php` (rename once, redirect old addresses)
- Modify: `includes/pages.php` (`brodfest_pages()` gains `path`; install uses it), `blueworx-client-brodfest.php` (require)
- Test: `tests/page-addresses.spec.js`; update old slugs in existing specs

**Interfaces:**
- Produces: `brodfest_pages()[ $key ]['path']` (string, optional; defaults to the key); `brodfest_old_addresses(): array<string,string>` (old path => page key); option `brodfest_page_addresses` (version when done).

- [ ] Write failing tests: `/celebration/`, `/information/`, `/ibiza-hot-list/` (Invite preview) return 200 with the right page title; `/celebrate/?brodfest-site=invite` 301s to `/celebration/?brodfest-site=invite`; same for `/accommodation/`, `/recommendations/`, `/hotspots/`; REST `pages?slug=celebration` finds the page stamped `celebrate`.
- [ ] Run, see them fail.
- [ ] Implement `brodfest_rename_pages()` (init 36, under the sync lock, once): page `post_name` moves from key to `path` only if it is still the key and `wp_unique_post_slug()` gives `path` back; page title and held-back title move only if still the plugin's old wording. Implement `brodfest_redirect_old_addresses()` (template_redirect 5, only on 404, single-segment path).
- [ ] Run, see them pass; update existing specs that look pages up by old slug.
- [ ] Commit.

### Task 2: The Invite's menu is a WordPress menu

**Files:**
- Create: `includes/menu.php`
- Modify: `includes/site.php` (`brodfest_menu()` stays as the fallback), `blocks/site-header/render.php`
- Test: `tests/menu.spec.js`

**Interfaces:**
- Produces: location `brodfest-invite`; `brodfest_menu_links(): array<int, array{url: string, label: string, current: bool}>`; option `brodfest_menu_made`.

- [ ] Write failing tests: after setup a menu is assigned to `brodfest-invite` with the five items in order; the Invite header shows those labels in capitals; renaming an item in WordPress and removing another changes the header; unassigning the menu brings back the built-in five; the Save the Date header still shows its three.
- [ ] Run, see them fail.
- [ ] Implement: register the location (after_setup_theme); make the menu once (init 40, after the pages exist; reuse a menu with the same name); `brodfest_menu_links()` reads the location on the Invite (top-level items, skip `_invalid`, keep preview arg, `current` by object id), else builds from `brodfest_menu()`; header loops over it.
- [ ] Run, see them pass. Commit.

### Task 3: Header RSVP button and footer mark on every Invite page

- [ ] Test: every Invite page (7) at 1440 shows the RSVP pill and the footer mountain; at 375 the pill shows (mobile has no mountain, by design).
- [ ] Run; fix only if it fails. Commit.

### Task 4: Finish

- [ ] Compare header, menu and renamed pages against Figma at 1440, 768, 375.
- [ ] Version 0.19.0 in package.json, plugin header and constant; changelog.
- [ ] Full test suite in the background; linter once; report findings, do not fix.
- [ ] PR. No merge, no tag.

## Calls made while Luke was away

- Addresses change for the live Save the Date too (pages are shared). Its menu already says Celebration and Information; old addresses redirect.
- Hot List address is `/ibiza-hot-list/` (from the V6.01 title; the card's `/hotspots/` predates the rename and redirects).
- Only the Invite reads the WordPress menu. The Save the Date keeps its built-in menu until go-live removes it.
