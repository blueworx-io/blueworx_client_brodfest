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
 * The option that remembers a page this refresh wrote to but could not put right
 * when a save filter changed the words (post id => md5 of what was left there).
 */
const BRODFEST_INVITE_REFRESH_LEFT_OPTION = 'brodfest_invite_v601_left';

/**
 * Whether a page still holds exactly the blocks it was first set up with, or
 * what this refresh itself left on it after a failed try.
 *
 * @param int    $post_id The post.
 * @param string $slug    The page.
 * @param string $content The page's blocks.
 * @return bool
 */
function brodfest_is_untouched_invite_page( $post_id, $slug, $content ) {
	$old  = brodfest_invite_old_layouts();
	$left = (array) get_option( BRODFEST_INVITE_REFRESH_LEFT_OPTION, array() );
	$hash = md5( (string) $content );

	if ( isset( $left[ $post_id ] ) && hash_equals( (string) $left[ $post_id ], $hash ) ) {
		return true;
	}

	return isset( $old[ $slug ] ) && hash_equals( $old[ $slug ], $hash );
}

/**
 * Notes what a failed try left on a page, so a later request still knows the
 * page is the refresh's own to finish; or forgets it once the page is put back.
 *
 * @param int    $post_id The post.
 * @param string $before  The blocks it held before the try.
 * @return void
 */
function brodfest_note_refresh_leftover( $post_id, $before ) {
	clean_post_cache( $post_id );

	$now  = (string) get_post_field( 'post_content', $post_id, 'raw' );
	$left = (array) get_option( BRODFEST_INVITE_REFRESH_LEFT_OPTION, array() );

	$hash = md5( $now );

	// Put back exactly as it was before this try. That is the old layout, unless
	// it was already what an earlier try left (still the refresh's to finish).
	if ( $now === $before && ! ( isset( $left[ $post_id ] ) && hash_equals( (string) $left[ $post_id ], $hash ) ) ) {
		unset( $left[ $post_id ] );
	} else {
		$left[ $post_id ] = $hash;
	}

	if ( array() === $left ) {
		delete_option( BRODFEST_INVITE_REFRESH_LEFT_OPTION );
	} else {
		update_option( BRODFEST_INVITE_REFRESH_LEFT_OPTION, $left, false );
	}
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
				$now    = (string) get_post_field( 'post_content', $post_id, 'raw' );

				if ( $post_id === $target && $fresh !== $now && brodfest_is_untouched_invite_page( $post_id, $slug, $now ) ) {
					$before['post_content'] = $now;
					$fields['post_content'] = $fresh;
				}

				// The Hot List was called Ibiza Recommendations, as the plugin named it
				// (a held-back page adds its own note in brackets); a title someone
				// wrote is theirs.
				if ( 'recommendations' === $slug && 1 === preg_match( '/^Ibiza Recommendations( \([^)]*\))?$/', $title ) ) {
					$before['post_title'] = $title;
					$fields['post_title'] = str_replace( 'Ibiza Recommendations', 'Ibiza Hot List', $title );
				}

				if ( array() !== $fields && ! brodfest_write_post( $post_id, $fields ) ) {
					// A save filter changed what was written: put the page back as
					// it was, so a later request finds it as it was and tries again.
					brodfest_write_post( $post_id, $before );

					// And if even that was changed, remember what is left there, so
					// a later request still finishes this page.
					if ( isset( $before['post_content'] ) ) {
						brodfest_note_refresh_leftover( $post_id, $before['post_content'] );
					}

					return;
				}
			}
		}

		delete_option( BRODFEST_INVITE_REFRESH_LEFT_OPTION );
		update_option( BRODFEST_INVITE_REFRESH_OPTION, BRODFEST_VERSION );
	} finally {
		brodfest_sync_unlock();
	}
}
add_action( 'init', 'brodfest_refresh_invite_pages', 35 );
