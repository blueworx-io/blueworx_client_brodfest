<?php
/**
 * The Invite's menu, as a normal WordPress menu (Appearance › Menus).
 *
 * Which pages the Invite's header lists, in what order and under what name, is
 * set in that menu, not in code. The plugin makes the menu once, with the five
 * pages of Mark's V6.01 design, and assigns it to the "Invite menu" location.
 * With no menu there (it was removed, or the theme changed) the header falls
 * back to the same five pages, so the site is never left without a menu.
 *
 * The Save the Date keeps its own built-in menu: it is retired at go-live.
 *
 * @package Brodfest
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** The menu location the Invite's header reads. */
const BRODFEST_MENU_LOCATION = 'brodfest-invite';

/** Option: the menu has been made, so it is never made again. */
const BRODFEST_MENU_MADE_OPTION = 'brodfest_menu_made';

/**
 * Registers the menu location, which also turns on Appearance › Menus.
 *
 * @return void
 */
function brodfest_register_menu_location() {
	register_nav_menus(
		array(
			BRODFEST_MENU_LOCATION => __( 'Invite menu (Brodfest)', 'blueworx-client-brodfest' ),
		)
	);
}
add_action( 'after_setup_theme', 'brodfest_register_menu_location', 20 );

/**
 * Makes the Invite's menu once, with its five pages, and assigns it.
 *
 * A menu someone has already assigned to the location is theirs, and is left
 * alone. Once made it is never made again, even if it is deleted: removing it
 * is a choice, and the header then falls back to the five pages.
 *
 * @return void
 */
function brodfest_make_invite_menu() {
	if ( get_option( BRODFEST_MENU_MADE_OPTION ) ) {
		return;
	}

	$ids  = brodfest_page_ids();
	$keys = brodfest_menu( BRODFEST_SITE_INVITE );

	foreach ( $keys as $slug ) {
		if ( ! isset( $ids[ $slug ] ) ) {
			return;
		}
	}

	if ( ! brodfest_sync_lock() ) {
		return;
	}

	try {
		if ( ! has_nav_menu( BRODFEST_MENU_LOCATION ) ) {
			$menu_id = brodfest_create_invite_menu( $keys, $ids );

			if ( $menu_id <= 0 ) {
				return;
			}

			$locations                           = (array) get_theme_mod( 'nav_menu_locations', array() );
			$locations[ BRODFEST_MENU_LOCATION ] = $menu_id;
			set_theme_mod( 'nav_menu_locations', $locations );
		}

		update_option( BRODFEST_MENU_MADE_OPTION, BRODFEST_VERSION );
	} finally {
		brodfest_sync_unlock();
	}
}
add_action( 'init', 'brodfest_make_invite_menu', 40 );

/**
 * Creates the menu and its items, or reuses a menu of the same name that a
 * try that stopped half way left behind (it is emptied and filled again).
 *
 * @param string[]           $keys The pages, in order.
 * @param array<string, int> $ids  Page ids by key.
 * @return int The menu's id, or 0.
 */
function brodfest_create_invite_menu( $keys, $ids ) {
	$name     = __( 'Brodfest Invite menu', 'blueworx-client-brodfest' );
	$existing = wp_get_nav_menu_object( $name );
	$menu_id  = $existing ? (int) $existing->term_id : (int) wp_create_nav_menu( $name );

	if ( $menu_id <= 0 ) {
		return 0;
	}

	foreach ( (array) wp_get_nav_menu_items( $menu_id, array( 'post_status' => 'any' ) ) as $item ) {
		wp_delete_post( (int) $item->ID, true );
	}

	foreach ( $keys as $position => $slug ) {
		$item = wp_update_nav_menu_item(
			$menu_id,
			0,
			array(
				'menu-item-object-id' => (int) $ids[ $slug ],
				'menu-item-object'    => 'page',
				'menu-item-type'      => 'post_type',
				'menu-item-title'     => brodfest_invite_menu_label( $slug ),
				'menu-item-position'  => $position + 1,
				'menu-item-status'    => 'publish',
			)
		);

		if ( is_wp_error( $item ) || ! $item ) {
			return 0;
		}
	}

	return $menu_id;
}

/**
 * The links in the header's menu, for the site this request shows.
 *
 * @return array<int, array{url: string, label: string, current: bool}>
 */
function brodfest_menu_links() {
	$links = brodfest_is_invite() ? brodfest_wordpress_menu_links() : array();

	if ( array() !== $links ) {
		return $links;
	}

	$here = (string) brodfest_document( 'slug' );

	foreach ( brodfest_menu() as $slug ) {
		$links[] = array(
			'url'     => brodfest_page_url( $slug ),
			'label'   => brodfest_menu_label( $slug ),
			'current' => $slug === $here,
		);
	}

	return $links;
}

/**
 * The top-level links of the menu assigned to the Invite's location, or none.
 *
 * @return array<int, array{url: string, label: string, current: bool}>
 */
function brodfest_wordpress_menu_links() {
	$locations = get_nav_menu_locations();
	$menu_id   = (int) ( $locations[ BRODFEST_MENU_LOCATION ] ?? 0 );

	if ( $menu_id <= 0 ) {
		return array();
	}

	$items   = wp_get_nav_menu_items( $menu_id, array( 'update_post_term_cache' => false ) );
	$preview = brodfest_preview_site();
	$here    = get_queried_object_id();
	$home    = home_url( '/' );
	$links   = array();

	foreach ( is_array( $items ) ? $items : array() as $item ) {
		// A page in the bin, and anything in a submenu, are not shown.
		if ( ! empty( $item->_invalid ) || (int) $item->menu_item_parent > 0 ) {
			continue;
		}

		$url = (string) $item->url;

		// An editor previewing the Invite stays in it as they click around.
		if ( '' !== $preview && 0 === strpos( $url, $home ) ) {
			$url = add_query_arg( BRODFEST_PREVIEW_ARG, $preview, $url );
		}

		$links[] = array(
			'url'     => $url,
			'label'   => html_entity_decode( wp_strip_all_tags( (string) $item->title ), ENT_QUOTES, 'UTF-8' ),
			'current' => 'post_type' === $item->type && $here > 0 && (int) $item->object_id === $here,
		);
	}

	return $links;
}
