<?php
/**
 * The pages' names and addresses from Mark's V6.01 design, on a site that was
 * set up before them, and the old addresses sending visitors on.
 *
 * Celebrate became Celebration (/celebration/), Accommodation became
 * Information (/information/), and Ibiza Recommendations became the Ibiza Hot
 * List (/ibiza-hot-list/). The pages keep the key they are stamped with (see
 * brodfest_pages()); only the address and title a visitor sees move.
 *
 * Moved once, and only what is still exactly as the plugin set it: an address
 * or title someone changed is theirs, and an address another page already has
 * is left to that page.
 *
 * @package Brodfest
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The option that says the addresses have been moved.
 */
const BRODFEST_ADDRESSES_OPTION = 'brodfest_page_addresses';

/**
 * A page's address, without slashes: its `path`, or else its key.
 *
 * @param string $slug Owned-page key.
 * @return string
 */
function brodfest_page_path( $slug ) {
	return (string) ( brodfest_pages()[ $slug ]['path'] ?? $slug );
}

/**
 * The addresses pages had before, and the page each now belongs to.
 *
 * Hotspots was the Hot List's name on the Forge card before Mark's V6.01, and
 * may have been passed around.
 *
 * @return array<string, string> Old address => owned-page key.
 */
function brodfest_old_addresses() {
	return array(
		'celebrate'       => 'celebrate',
		'accommodation'   => 'accommodation',
		'recommendations' => 'recommendations',
		'hotspots'        => 'recommendations',
	);
}

/**
 * The titles the plugin gave pages before V6.01, by key.
 *
 * The Hot List's old title is renamed by includes/invite-refresh.php.
 *
 * @return array<string, string>
 */
function brodfest_old_page_titles() {
	return array(
		'celebrate'     => 'Celebrate',
		'accommodation' => 'Accommodation',
	);
}

/**
 * Moves each renamed page to its new address and title, once.
 *
 * @return void
 */
function brodfest_move_page_addresses() {
	if ( get_option( BRODFEST_ADDRESSES_OPTION ) ) {
		return;
	}

	// The pages and their held-back pages must exist first (the setup that
	// follows an update makes them); this is looked at again on a later request.
	$ids = brodfest_page_ids();

	foreach ( array_keys( brodfest_pages() ) as $slug ) {
		if ( ! isset( $ids[ $slug ] ) || brodfest_held_id( $ids[ $slug ] ) <= 0 ) {
			return;
		}
	}

	if ( ! brodfest_sync_lock() ) {
		return;
	}

	try {
		foreach ( brodfest_pages() as $slug => $page ) {
			if ( ! brodfest_move_page_address( $slug, (int) $ids[ $slug ] ) ) {
				// Tried again on a later request; what was done stays done.
				return;
			}
		}

		update_option( BRODFEST_ADDRESSES_OPTION, BRODFEST_VERSION );
	} finally {
		brodfest_sync_unlock();
	}
}
add_action( 'init', 'brodfest_move_page_addresses', 36 );

/**
 * Moves one page, and its held-back page's title, if they are still the
 * plugin's own.
 *
 * @param string $slug    Owned-page key.
 * @param int    $page_id The page.
 * @return bool Whether every write that was needed was stored exactly.
 */
function brodfest_move_page_address( $slug, $page_id ) {
	$path   = brodfest_page_path( $slug );
	$fields = array();
	$page   = get_post( $page_id );

	if ( ! $page ) {
		return true;
	}

	// Still at the address the plugin gave it, and the new one is free.
	if ( $path !== $slug && $page->post_name === $slug && wp_unique_post_slug( $path, $page_id, $page->post_status, 'page', (int) $page->post_parent ) === $path ) {
		$fields['post_name'] = $path;
	}

	$old = brodfest_old_page_titles()[ $slug ] ?? '';
	$new = brodfest_pages()[ $slug ]['title'];

	if ( '' !== $old && $page->post_title === $old ) {
		$fields['post_title'] = $new;
	}

	if ( array() !== $fields && ! brodfest_write_post( $page_id, $fields ) ) {
		return false;
	}

	// The held-back page is named after the page: "Celebrate (Invite, not live)".
	$held_id = brodfest_held_id( $page_id );

	if ( '' === $old || $held_id <= 0 ) {
		return true;
	}

	$site  = (string) get_post_meta( $held_id, BRODFEST_CONTENT_SITE_META, true );
	$title = (string) get_post_field( 'post_title', $held_id, 'raw' );

	foreach ( array( BRODFEST_SITE_INVITE => __( 'Invite', 'blueworx-client-brodfest' ), BRODFEST_SITE_STD => __( 'Save the Date', 'blueworx-client-brodfest' ) ) as $name ) {
		/* translators: 1: page name, 2: the site its blocks are for (Invite or Save the Date). */
		if ( sprintf( __( '%1$s (%2$s, not live)', 'blueworx-client-brodfest' ), $old, $name ) === $title ) {
			return brodfest_write_post( $held_id, array( 'post_title' => brodfest_held_title( $slug, '' !== $site ? $site : BRODFEST_SITE_INVITE ) ) );
		}
	}

	return true;
}

/**
 * Sends an old address on to the page that now has it, keeping the query
 * string (an editor's Invite preview).
 *
 * Only when nothing else answers at that address: a page someone made there
 * is theirs. Runs before WordPress guesses at a 404 itself.
 *
 * @return void
 */
function brodfest_redirect_old_addresses() {
	if ( ! is_404() || ! isset( $_SERVER['REQUEST_URI'] ) ) {
		return;
	}

	$request = (string) wp_parse_url( esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ), PHP_URL_PATH );
	$home    = (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH );
	$path    = trim( (string) substr( $request, strlen( rtrim( $home, '/' ) ) ), '/' );
	$moves   = brodfest_old_addresses();

	if ( ! isset( $moves[ $path ] ) || 0 !== strpos( $request, rtrim( $home, '/' ) . '/' ) ) {
		return;
	}

	$ids = brodfest_page_ids();
	$key = $moves[ $path ];

	if ( ! isset( $ids[ $key ] ) || 'publish' !== get_post_status( $ids[ $key ] ) ) {
		return;
	}

	$target = (string) get_permalink( $ids[ $key ] );
	$query  = (string) wp_parse_url( esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ), PHP_URL_QUERY );

	if ( '' === $target || untrailingslashit( (string) wp_parse_url( $target, PHP_URL_PATH ) ) === untrailingslashit( $request ) ) {
		return;
	}

	wp_safe_redirect( '' !== $query ? $target . '?' . $query : $target, 301 );
	exit;
}
add_action( 'template_redirect', 'brodfest_redirect_old_addresses', 5 );
