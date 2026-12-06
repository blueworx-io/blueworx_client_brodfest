<?php
/**
 * Brings the Invite's pages up to Mark's V6.01 design on a site that already
 * has them.
 *
 * A page is given its starting words once and never overwritten (see
 * includes/seed.php), so a site that was set up before V6.01 still holds the
 * Invite's placeholders. This replaces such a page's Invite blocks, once, with
 * the V6.01 content, and only when the page still holds a placeholder: a page
 * someone has written their own words into is left exactly as it is.
 *
 * It runs under the same lock as the switch between the two sites and the
 * starting blocks, on whichever post holds the Invite's blocks (the page itself
 * when the Invite is live, otherwise its held-back page). Nothing is marked done
 * until every page has been looked at and each write was stored exactly, so a
 * try that fails is simply made again on a later request.
 *
 * @package Brodfest
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The option that says this has been done.
 */
const BRODFEST_INVITE_REFRESH_OPTION = 'brodfest_invite_v601';

/**
 * The placeholder words of the Invite before V6.01, one of which every
 * untouched Invite page still holds.
 *
 * @return string[]
 */
function brodfest_invite_placeholder_marks() {
	return array(
		'Lorem ipsum',
		'PICTURE OF ',
		'INFO ON ',
		'NIGHT TIME VILLA SHOT',
		'Please RSVP to confirm attendance',
		'wp:brodfest/category',
		'HOTEL NAME',
	);
}

/**
 * Whether serialised blocks still hold one of the old placeholders.
 *
 * @param string $content A page's blocks.
 * @return bool
 */
function brodfest_has_invite_placeholder( $content ) {
	foreach ( brodfest_invite_placeholder_marks() as $mark ) {
		if ( false !== strpos( (string) $content, $mark ) ) {
			return true;
		}
	}

	return false;
}

/**
 * Replaces the untouched Invite pages' placeholders with the V6.01 content.
 *
 * @return void
 */
function brodfest_refresh_invite_pages() {
	if ( get_option( BRODFEST_INVITE_REFRESH_OPTION ) ) {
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
			if ( ! in_array( BRODFEST_SITE_INVITE, $page['sites'], true ) ) {
				continue;
			}

			$page_id = (int) $ids[ $slug ];
			$held_id = brodfest_held_id( $page_id );
			$target  = BRODFEST_SITE_INVITE === get_post_meta( $page_id, BRODFEST_CONTENT_SITE_META, true ) ? $page_id : $held_id;
			$fresh   = brodfest_seed_content( $slug, BRODFEST_SITE_INVITE );

			if ( '' === $fresh ) {
				continue;
			}

			foreach ( array( $page_id, $held_id ) as $post_id ) {
				$fields = array();
				$title  = (string) get_post_field( 'post_title', $post_id, 'raw' );

				if ( $post_id === $target && brodfest_has_invite_placeholder( (string) get_post_field( 'post_content', $post_id, 'raw' ) ) ) {
					$fields['post_content'] = $fresh;
				}

				// The Hot List was called Ibiza Recommendations.
				if ( 'recommendations' === $slug && false !== strpos( $title, 'Ibiza Recommendations' ) ) {
					$fields['post_title'] = str_replace( 'Ibiza Recommendations', 'Ibiza Hot List', $title );
				}

				if ( array() !== $fields && ! brodfest_write_post( $post_id, $fields ) ) {
					return;
				}
			}
		}

		update_option( BRODFEST_INVITE_REFRESH_OPTION, BRODFEST_VERSION );
	} finally {
		brodfest_sync_unlock();
	}
}
add_action( 'init', 'brodfest_refresh_invite_pages', 35 );
