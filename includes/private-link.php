<?php
/**
 * The private link: shows the Invite to anyone who has it, without signing in,
 * while the Save the Date stays live for everyone else.
 *
 * Off until it is turned on at Brodfest › Site. Turning it on makes a new
 * random key; turning it off deletes the key, so a link already shared never
 * works again. The key travels in the address, never in a cookie: a page cache
 * in front of the site keeps one copy per address, so it cannot hand the Invite
 * to a visitor who does not have the link.
 *
 * @package Brodfest
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The query argument that carries the key.
 */
const BRODFEST_PRIVATE_ARG = 'brodfest-preview';

/**
 * The option the key is kept in.
 */
const BRODFEST_PRIVATE_KEY_OPTION = 'brodfest_private_key';

/**
 * The key, or '' while the private link is off.
 *
 * @return string
 */
function brodfest_private_key() {
	return brodfest_setting( 'private_link', false ) ? (string) get_option( BRODFEST_PRIVATE_KEY_OPTION, '' ) : '';
}

/**
 * The link to share, or '' while it is off.
 *
 * @return string
 */
function brodfest_private_link() {
	$key = brodfest_private_key();

	return '' !== $key ? add_query_arg( BRODFEST_PRIVATE_ARG, $key, home_url( '/' ) ) : '';
}

/**
 * Whether this request came with the right key.
 *
 * @return bool
 */
function brodfest_has_private_link() {
	// Read-only display switch, no state is changed, so no nonce. Compared as it was sent, never stored or printed.
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
	$given = isset( $_GET[ BRODFEST_PRIVATE_ARG ] ) ? wp_unslash( $_GET[ BRODFEST_PRIVATE_ARG ] ) : '';

	if ( ! is_string( $given ) || '' === $given ) {
		return false;
	}

	$key = brodfest_private_key();

	return '' !== $key && hash_equals( $key, $given );
}

/**
 * Makes the key when the link is turned on, and deletes it when it is turned off.
 *
 * @return void
 */
function brodfest_keep_private_key() {
	if ( ! brodfest_setting( 'private_link', false ) ) {
		delete_option( BRODFEST_PRIVATE_KEY_OPTION );
	} elseif ( '' === (string) get_option( BRODFEST_PRIVATE_KEY_OPTION, '' ) ) {
		update_option( BRODFEST_PRIVATE_KEY_OPTION, wp_generate_password( 32, false ), false );
	}
}
add_action( 'update_option_' . BRODFEST_SETTINGS_OPTION, 'brodfest_keep_private_key', 5 );
add_action( 'add_option_' . BRODFEST_SETTINGS_OPTION, 'brodfest_keep_private_key', 5 );

/**
 * A page opened with the key is never cached, never listed by a search engine,
 * and its address is never passed on to another site.
 *
 * @return void
 */
function brodfest_private_link_headers() {
	if ( ! brodfest_has_private_link() ) {
		return;
	}

	if ( ! defined( 'DONOTCACHEPAGE' ) ) {
		define( 'DONOTCACHEPAGE', true );
	}

	nocache_headers();
	header( 'Referrer-Policy: same-origin' );
	add_filter( 'wp_robots', 'wp_robots_no_robots' );
}
add_action( 'template_redirect', 'brodfest_private_link_headers', 1 );
