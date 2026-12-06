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
 * The option that remembers what a failed try left behind when a save filter
 * changed the words or the title and the put-back too. Its two lists:
 * 'content' (page slug => md5 of the blocks left there, which follow the Invite
 * from one post to the other when the live site is switched) and 'title'
 * (post id => the title it held, and the md5 of what is there now).
 */
const BRODFEST_INVITE_REFRESH_LEFT_OPTION = 'brodfest_invite_v601_left';

/**
 * What the refresh left behind, with both lists present.
 *
 * @return array[]
 */
function brodfest_refresh_leftovers() {
	$left    = (array) get_option( BRODFEST_INVITE_REFRESH_LEFT_OPTION, array() );
	$content = (array) ( $left['content'] ?? array() );

	// An earlier revision kept these as post id => md5 of the blocks left there.
	// A try that failed under that revision is still pending: read each such
	// entry as the page that post belongs to, so it is still finished.
	$legacy = array_filter(
		$left,
		static function ( $hash, $key ) {
			return is_int( $key ) && is_string( $hash );
		},
		ARRAY_FILTER_USE_BOTH
	);

	if ( array() !== $legacy ) {
		foreach ( (array) brodfest_page_ids() as $slug => $page_id ) {
			foreach ( array( (int) $page_id, (int) brodfest_held_id( (int) $page_id ) ) as $post_id ) {
				if ( isset( $legacy[ $post_id ] ) && ! isset( $content[ $slug ] ) ) {
					$content[ $slug ] = $legacy[ $post_id ];
				}
			}
		}
	}

	return array(
		'content' => $content,
		'title'   => (array) ( $left['title'] ?? array() ),
	);
}

/**
 * Keeps the leftovers, or forgets them all when there are none.
 *
 * @param array[] $left The two lists.
 * @return void
 */
function brodfest_save_refresh_leftovers( $left ) {
	if ( array() === $left['content'] && array() === $left['title'] ) {
		delete_option( BRODFEST_INVITE_REFRESH_LEFT_OPTION );
	} else {
		update_option( BRODFEST_INVITE_REFRESH_LEFT_OPTION, $left, false );
	}
}

/**
 * Whether a page still holds exactly the blocks it was first set up with, or
 * what this refresh itself left on it after a failed try.
 *
 * @param string $slug    The page.
 * @param string $content The page's blocks.
 * @return bool
 */
function brodfest_is_untouched_invite_page( $slug, $content ) {
	$old  = brodfest_invite_old_layouts();
	$left = brodfest_refresh_leftovers();
	$hash = md5( (string) $content );

	if ( isset( $left['content'][ $slug ] ) && hash_equals( (string) $left['content'][ $slug ], $hash ) ) {
		return true;
	}

	return isset( $old[ $slug ] ) && hash_equals( $old[ $slug ], $hash );
}

/**
 * Notes what a failed try left on a page's blocks, so a later request still
 * knows the page is the refresh's own to finish; or forgets it once the page is
 * put back as it was.
 *
 * @param string $slug    The page.
 * @param int    $post_id The post the blocks are in.
 * @param string $before  The blocks it held before the try.
 * @return void
 */
function brodfest_note_refresh_leftover( $slug, $post_id, $before ) {
	clean_post_cache( $post_id );

	$now  = (string) get_post_field( 'post_content', $post_id, 'raw' );
	$left = brodfest_refresh_leftovers();
	$hash = md5( $now );

	// Put back exactly as it was before this try. That is the old layout, unless
	// it was already what an earlier try left (still the refresh's to finish).
	if ( $now === $before && ! ( isset( $left['content'][ $slug ] ) && hash_equals( (string) $left['content'][ $slug ], $hash ) ) ) {
		unset( $left['content'][ $slug ] );
	} else {
		$left['content'][ $slug ] = $hash;
	}

	brodfest_save_refresh_leftovers( $left );
}

/**
 * The titles the Hot List had before it was renamed, exactly as the plugin
 * wrote them: the page's, and the held-back page's.
 *
 * @return string[]
 */
function brodfest_old_hot_list_titles() {
	$titles = array( 'Ibiza Recommendations' );

	foreach ( array( __( 'Invite', 'blueworx-client-brodfest' ), __( 'Save the Date', 'blueworx-client-brodfest' ) ) as $name ) {
		/* translators: 1: page name, 2: the site its blocks are for (Invite or Save the Date). */
		$titles[] = sprintf( __( '%1$s (%2$s, not live)', 'blueworx-client-brodfest' ), 'Ibiza Recommendations', $name );
	}

	return $titles;
}

/**
 * The new title for a Hot List post whose title is still the plugin's old one,
 * or what an earlier failed try left there; otherwise an empty string, because
 * a title someone wrote is theirs.
 *
 * @param int    $post_id The post.
 * @param string $title   Its title now.
 * @return string
 */
function brodfest_new_hot_list_title( $post_id, $title ) {
	$left = brodfest_refresh_leftovers();
	$from = $title;

	if ( isset( $left['title'][ $post_id ] ) && hash_equals( (string) $left['title'][ $post_id ]['now'], md5( $title ) ) ) {
		$from = (string) $left['title'][ $post_id ]['was'];
	}

	if ( ! in_array( $from, brodfest_old_hot_list_titles(), true ) ) {
		return '';
	}

	return str_replace( 'Ibiza Recommendations', 'Ibiza Hot List', $from );
}

/**
 * Notes what a failed try left in a title, or forgets it once the title is back.
 *
 * @param int    $post_id The post.
 * @param string $was     The title before the try.
 * @return void
 */
function brodfest_note_refresh_title_leftover( $post_id, $was ) {
	clean_post_cache( $post_id );

	$now  = (string) get_post_field( 'post_title', $post_id, 'raw' );
	$left = brodfest_refresh_leftovers();

	// The title as the plugin wrote it: what an earlier failed try noted, however
	// many times the title has been changed since, or else what it held just now.
	$original = isset( $left['title'][ $post_id ] ) ? (string) $left['title'][ $post_id ]['was'] : $was;

	if ( $now === $original ) {
		unset( $left['title'][ $post_id ] );
	} else {
		$left['title'][ $post_id ] = array(
			'was' => $original,
			'now' => md5( $now ),
		);
	}

	brodfest_save_refresh_leftovers( $left );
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

				if ( $post_id === $target && $fresh !== $now && brodfest_is_untouched_invite_page( $slug, $now ) ) {
					$before['post_content'] = $now;
					$fields['post_content'] = $fresh;
				}

				// The Hot List was called Ibiza Recommendations. Only the plugin's own
				// title is renamed; a title someone wrote is theirs.
				$new_title = 'recommendations' === $slug ? brodfest_new_hot_list_title( $post_id, $title ) : '';

				if ( '' !== $new_title && $new_title !== $title ) {
					$before['post_title'] = $title;
					$fields['post_title'] = $new_title;
				}

				if ( array() !== $fields && ! brodfest_write_post( $post_id, $fields ) ) {
					// A save filter changed what was written: put the page back as
					// it was, so a later request finds it as it was and tries again.
					brodfest_write_post( $post_id, $before );

					// And if even that was changed, remember what is left there, so
					// a later request still finishes this page.
					if ( isset( $before['post_content'] ) ) {
						brodfest_note_refresh_leftover( $slug, $post_id, $before['post_content'] );
					}

					if ( isset( $before['post_title'] ) ) {
						brodfest_note_refresh_title_leftover( $post_id, $before['post_title'] );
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
