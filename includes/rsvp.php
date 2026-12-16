<?php
/**
 * RSVP replies: the form and its handler.
 *
 * Each reply is kept as people in the WordPress Users list (guests.php), and
 * the site's admin email is told about each one.
 *
 * @package Brodfest
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Where replies were kept before they became users; guests.php carries any
// still there across.
const BRODFEST_RSVP_TYPE   = 'brodfest_rsvp';
const BRODFEST_RSVP_ACTION = 'brodfest_rsvp';

/**
 * The dietary choices offered in the form.
 *
 * @return array<string, string>
 */
function brodfest_rsvp_dietary_options() {
	return array(
		'none'        => __( 'No requirements', 'blueworx-client-brodfest' ),
		'vegetarian'  => __( 'Vegetarian', 'blueworx-client-brodfest' ),
		'vegan'       => __( 'Vegan', 'blueworx-client-brodfest' ),
		'pescatarian' => __( 'Pescatarian', 'blueworx-client-brodfest' ),
		'gluten-free' => __( 'Gluten free', 'blueworx-client-brodfest' ),
		'dairy-free'  => __( 'Dairy free', 'blueworx-client-brodfest' ),
		'other'       => __( 'Other (tell us under allergies)', 'blueworx-client-brodfest' ),
	);
}

/**
 * The country codes a phone number can start with, +44 first as most guests'
 * and the rest in number order. One entry per code, as the field shows only
 * the code.
 *
 * @return string[]
 */
function brodfest_rsvp_dial_codes() {
	$codes = array( 1, 7, 20, 27, 30, 31, 32, 33, 34, 36, 39, 40, 41, 43, 45, 46, 47, 48, 49, 51, 52, 54, 55, 56, 57, 60, 61, 62, 63, 64, 65, 66, 81, 82, 84, 86, 90, 91, 92, 94, 212, 216, 233, 234, 254, 255, 256, 260, 263, 351, 352, 353, 354, 356, 357, 358, 359, 370, 371, 372, 376, 377, 380, 381, 385, 386, 420, 421, 423, 852, 886, 961, 962, 965, 966, 968, 971, 972, 973, 974 );

	return array_merge( array( '+44' ), array_map( static fn( $code ) => '+' . $code, $codes ) );
}

/**
 * The person fields of one submission, cleaned.
 *
 * @param array  $source The posted data.
 * @param string $prefix '' or 'guest_'.
 * @return array<string, string>
 */
function brodfest_rsvp_person( $source, $prefix ) {
	$get     = static function ( $key ) use ( $source, $prefix ) {
		return isset( $source[ $prefix . $key ] ) ? sanitize_text_field( wp_unslash( $source[ $prefix . $key ] ) ) : '';
	};
	$dietary = $get( 'dietary' );
	$number  = trim( preg_replace( '/[^0-9 ]/', '', $get( 'phone' ) ) );

	return array(
		'name'      => mb_substr( $get( 'name' ), 0, 120 ),
		// No number, no phone: a country code on its own is not an answer.
		'phone'     => '' === $number ? '' : trim( preg_replace( '/[^0-9+ ]/', '', $get( 'phone_prefix' ) . ' ' . $number ) ),
		'email'     => sanitize_email( $get( 'email' ) ),
		'dietary'   => isset( brodfest_rsvp_dietary_options()[ $dietary ] ) ? $dietary : '',
		'allergies' => mb_substr( $get( 'allergies' ), 0, 300 ),
	);
}

/**
 * Whether every one of a person's answers is filled in (Mark, 12 Nov 2026).
 * What they can eat is only asked of someone coming (Mark, 15 Dec 2026), and
 * allergies can always be left blank (Luke, 16 Dec 2026).
 *
 * @param array<string, string> $person From brodfest_rsvp_person().
 * @param bool                  $coming Whether they are coming.
 * @return bool
 */
function brodfest_rsvp_person_complete( $person, $coming = true ) {
	$needed = array( 'name', 'phone', 'email' );

	if ( $coming ) {
		$needed[] = 'dietary';
	}

	foreach ( $needed as $key ) {
		if ( '' === $person[ $key ] ) {
			return false;
		}
	}

	return (bool) is_email( $person['email'] );
}

/**
 * Turns a posted form into a reply, or null when it is incomplete.
 * Pure, so it can be tested without WordPress saving anything.
 *
 * Every field but allergies is needed. The partner question, the partner and the
 * accessibility tick are only asked of someone who is coming, so a "no"
 * carries none of them (Mark, 12 Nov 2026).
 *
 * @param array $source The posted data.
 * @return array|null
 */
function brodfest_rsvp_from_post( $source ) {
	$attending = isset( $source['attending'] ) && in_array( $source['attending'], array( 'yes', 'no' ), true ) ? $source['attending'] : '';
	$coming    = 'yes' === $attending;
	$with      = $coming && isset( $source['with_guest'] ) && in_array( $source['with_guest'], array( 'yes', 'no' ), true ) ? $source['with_guest'] : '';
	$reply     = array(
		'person'        => brodfest_rsvp_person( $source, '' ),
		'attending'     => $attending,
		'with_guest'    => 'yes' === $with ? 'yes' : 'no',
		'guest'         => 'yes' === $with ? brodfest_rsvp_person( $source, 'guest_' ) : null,
		'accessibility' => $coming && ! empty( $source['accessibility'] ),
	);

	if ( '' === $attending || ! brodfest_rsvp_person_complete( $reply['person'], $coming ) ) {
		return null;
	}

	if ( $coming && ( '' === $with || ( $reply['guest'] && ! brodfest_rsvp_person_complete( $reply['guest'] ) ) ) ) {
		return null;
	}

	return $reply;
}

/**
 * The reply written out as plain lines, for the email.
 *
 * @param array $reply A reply from brodfest_rsvp_from_post().
 * @return string
 */
function brodfest_rsvp_summary( $reply ) {
	$diet  = brodfest_rsvp_dietary_options();
	$lines = array();
	$add   = static function ( $who, $p ) use ( &$lines, $diet ) {
		$lines[] = $who . ': ' . $p['name'];
		$lines[] = 'Email: ' . $p['email'];
		$lines[] = 'Phone: ' . $p['phone'];
		$lines[] = 'Dietary: ' . ( '' === $p['dietary'] ? '—' : $diet[ $p['dietary'] ] );
		$lines[] = 'Allergies: ' . ( '' === $p['allergies'] ? '—' : $p['allergies'] );
	};

	$lines[] = 'Attending: ' . ucfirst( $reply['attending'] );
	$lines[] = 'With a guest: ' . ucfirst( $reply['with_guest'] );
	$lines[] = 'Accessibility requirements: ' . ( $reply['accessibility'] ? 'Yes' : 'No' );
	$lines[] = '';
	$add( 'Name', $reply['person'] );

	if ( $reply['guest'] ) {
		$lines[] = '';
		$add( 'Guest', $reply['guest'] );
	}

	return implode( "\n", $lines );
}

/**
 * Whether this visitor has sent too many replies in the last hour. Counts the
 * attempt as it checks. The address is hashed, never stored.
 *
 * @return bool
 */
function brodfest_rsvp_rate_limited() {
	$ip    = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$key   = 'brodfest_rsvp_' . substr( wp_hash( $ip ), 0, 20 );
	$count = (int) get_transient( $key );

	/**
	 * Filters how many replies one address may send in an hour. It was five,
	 * which quietly dropped replies past the fifth while thanking the guest
	 * for them: eight test replies from one office left three people
	 * (12 Nov 2026). A household, or a venue's shared connection, sends more.
	 *
	 * @param int $limit Replies per hour.
	 */
	if ( $count >= (int) apply_filters( 'brodfest_rsvp_hourly_limit', 30 ) ) {
		return true;
	}

	set_transient( $key, $count + 1, HOUR_IN_SECONDS );

	return false;
}

/**
 * The RSVP page is never cached: its form carries a nonce, and a cached copy
 * outlives it, after which every genuine reply would be turned away.
 *
 * @return void
 */
function brodfest_rsvp_no_cache() {
	// Every page that shows the form, not only the RSVP page.
	if ( is_singular( 'page' ) && brodfest_has_visible_block( 'brodfest/rsvp-form', brodfest_page_blocks( get_queried_object_id(), get_post() ) ) ) {
		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true );
		}
		nocache_headers();
	}
}
add_action( 'template_redirect', 'brodfest_rsvp_no_cache', 1 );

/**
 * Where a guest goes back to after sending the form: the page that showed it
 * (the form says which), when that is a published page that still has the form,
 * otherwise the RSVP page. Only picks the address of a page; nothing is trusted
 * beyond that.
 *
 * @return string
 */
function brodfest_rsvp_return_url() {
	// Only picks which page to go back to; the nonce is checked by the caller before anything is kept.
	// phpcs:ignore WordPress.Security.NonceVerification.Missing
	$id   = isset( $_POST['brodfest_return'] ) ? absint( wp_unslash( $_POST['brodfest_return'] ) ) : 0;
	$post = $id > 0 ? get_post( $id ) : null;

	if ( $post && 'page' === $post->post_type && 'publish' === $post->post_status && ! post_password_required( $post ) && brodfest_has_visible_block( 'brodfest/rsvp-form', $post->post_content ) ) {
		return brodfest_page_is_ours( $id ) ? brodfest_page_url( brodfest_page_slug( $id ) ) : (string) get_permalink( $id );
	}

	return brodfest_page_url( 'rsvp' );
}

/**
 * Handles the RSVP form: checks it, saves it, emails the site, sends the
 * visitor back to the RSVP page with a message.
 *
 * The form posts to the RSVP page itself rather than to admin-post.php: the
 * Enhance theme closes wp-admin to signed-out visitors, which is everyone
 * replying to an invitation.
 *
 * @return void
 */
function brodfest_handle_rsvp() {
	// The nonce is checked below, once we know this is our form.
	// phpcs:ignore WordPress.Security.NonceVerification.Missing
	if ( ! isset( $_SERVER['REQUEST_METHOD'] ) || 'POST' !== $_SERVER['REQUEST_METHOD'] || ! isset( $_POST['brodfest_action'] ) || BRODFEST_RSVP_ACTION !== $_POST['brodfest_action'] ) {
		return;
	}

	$back = brodfest_rsvp_return_url();

	if ( ! isset( $_POST['brodfest_rsvp_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['brodfest_rsvp_nonce'] ) ), BRODFEST_RSVP_ACTION ) ) {
		wp_safe_redirect( add_query_arg( 'rsvp', 'expired', $back ) );
		exit;
	}

	// Filled in only by bots. Pretend it worked so they learn nothing.
	if ( ! empty( $_POST['website'] ) ) {
		wp_safe_redirect( add_query_arg( 'rsvp', 'sent', $back ) );
		exit;
	}

	$reply = brodfest_rsvp_from_post( $_POST );

	if ( null === $reply ) {
		wp_safe_redirect( add_query_arg( 'rsvp', 'error', $back ) );
		exit;
	}

	// Only complete replies count towards the limit, so a guest fixing a
	// mistake is never locked out. A real guest past it is told so, never
	// thanked for a reply that was not kept.
	if ( brodfest_rsvp_rate_limited() ) {
		wp_safe_redirect( add_query_arg( 'rsvp', 'busy', $back ) );
		exit;
	}

	$summary = brodfest_rsvp_summary( $reply );

	if ( is_wp_error( brodfest_guests_store_reply( $reply ) ) ) {
		wp_safe_redirect( add_query_arg( 'rsvp', 'error', $back ) );
		exit;
	}

	/**
	 * Filters who is told about each RSVP. Return '' to send nothing.
	 *
	 * @param string $to Email address.
	 */
	$to = (string) apply_filters( 'brodfest_rsvp_notify', get_option( 'admin_email' ) );

	if ( '' !== $to ) {
		/* translators: %s: the invitee's name. */
		wp_mail( $to, sprintf( __( 'New RSVP: %s', 'blueworx-client-brodfest' ), $reply['person']['name'] ), $summary );
	}

	wp_safe_redirect( add_query_arg( 'rsvp', 'sent', $back ) );
	exit;
}
add_action( 'template_redirect', 'brodfest_handle_rsvp', 5 );
