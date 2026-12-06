<?php
/**
 * Brings the Invite's pages up to Mark's V6.01 design on a site that already
 * has them.
 *
 * A page is given its starting words once and never overwritten (see
 * includes/seed.php), so a site that was set up before V6.01 still holds the
 * Invite's placeholders. This replaces such a page's Invite blocks, once, with
 * the V6.01 content, and only when the page is still exactly as it was set up: a
 * page someone has changed in any way is left exactly as it is.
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
 * What each Invite page held when it was first set up, before V6.01: the md5 of
 * its blocks, as the starting words made them.
 *
 * A page counts as untouched only when its blocks are exactly these. One word,
 * picture or section changed or added by a person, and the page is theirs.
 *
 * @return string[] Page slug => md5 of the old blocks.
 */
function brodfest_invite_old_layouts() {
	return array(
		'home'              => 'cabc2fbe855c609cb73293e35309eea9',
		'celebrate'         => 'd309404e3c3c4ba5f527746ef7e0cac1',
		'can-sakhara-story' => '0b74e7a31cf1b4247552611934c99e06',
		'accommodation'     => '82ee1490fff146e4a04fde3be9241b43',
		'recommendations'   => 'aa2c91f03a53015334187879411aef8c',
		'enquiries'         => '98fd07bf2d78b44e8a0ddb1f9c948645',
		'rsvp'              => '8627c737884642a8241ce41a0644d054',
	);
}

/**
 * Whether a page still holds exactly the blocks it was first set up with.
 *
 * @param string $slug    The page.
 * @param string $content The page's blocks.
 * @return bool
 */
function brodfest_is_untouched_invite_page( $slug, $content ) {
	$old = brodfest_invite_old_layouts();

	return isset( $old[ $slug ] ) && hash_equals( $old[ $slug ], md5( (string) $content ) );
}

/**
 * Replaces each untouched Invite page with its V6.01 content.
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
				$before = array();
				$title  = (string) get_post_field( 'post_title', $post_id, 'raw' );

				if ( $post_id === $target && $fresh !== (string) get_post_field( 'post_content', $post_id, 'raw' ) && brodfest_is_untouched_invite_page( $slug, (string) get_post_field( 'post_content', $post_id, 'raw' ) ) ) {
					$before['post_content'] = (string) get_post_field( 'post_content', $post_id, 'raw' );
					$fields['post_content'] = $fresh;
				}

				// The Hot List was called Ibiza Recommendations.
				if ( 'recommendations' === $slug && false !== strpos( $title, 'Ibiza Recommendations' ) ) {
					$before['post_title'] = $title;
					$fields['post_title'] = str_replace( 'Ibiza Recommendations', 'Ibiza Hot List', $title );
				}

				if ( array() !== $fields && ! brodfest_write_post( $post_id, $fields ) ) {
					// A save filter changed what was written: put the page back as
					// it was, so a later request finds it as it was and tries again.
					brodfest_write_post( $post_id, $before );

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
