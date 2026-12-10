<?php
/**
 * Which of the two Brodfest sites is showing: Save the Date or the Invite.
 *
 * Both are one plugin and one set of pages. The Invite adds pages (the Can
 * Sakhara story, recommendations) and changes others (the home lettering, the
 * Celebrate page). Which one visitors see is a single stored setting.
 *
 * @package Brodfest
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const BRODFEST_SITE_STD    = 'save-the-date';
const BRODFEST_SITE_INVITE = 'invite';

/**
 * The query argument an editor adds to preview the other site.
 */
const BRODFEST_PREVIEW_ARG = 'brodfest-site';

/**
 * The site the administrator chose on the settings screen.
 *
 * @return string
 */
function brodfest_wanted_site() {
	return BRODFEST_SITE_INVITE === brodfest_saved_site() ? BRODFEST_SITE_INVITE : BRODFEST_SITE_STD;
}

/**
 * The site visitors see, before any preview.
 *
 * This is the site the pages were last moved onto, not the one just chosen:
 * choosing a site only takes effect once the pages hold its blocks (see
 * brodfest_sync_live_content()). A switch that fails therefore leaves the
 * website, and the public REST API, on the site they were on. Until the pages
 * have been moved for the first time it is the Save the Date, which is what
 * they hold, so choosing the Invite cannot show it early.
 *
 * @return string
 */
function brodfest_live_site() {
	return BRODFEST_SITE_INVITE === get_option( 'brodfest_synced_site', '' ) ? BRODFEST_SITE_INVITE : BRODFEST_SITE_STD;
}

/**
 * The site this request previews, or ''.
 *
 * Someone with the private link (includes/private-link.php) sees the Invite.
 * Otherwise only people who can edit pages get a preview, of the site they ask
 * for with ?brodfest-site=; everyone else sees the live site whatever the URL
 * says.
 *
 * @return string
 */
function brodfest_preview_site() {
	if ( brodfest_has_private_link() ) {
		return BRODFEST_SITE_INVITE;
	}

	// Read-only display switch, no state is changed, so no nonce.
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended
	$asked = isset( $_GET[ BRODFEST_PREVIEW_ARG ] ) ? sanitize_key( wp_unslash( $_GET[ BRODFEST_PREVIEW_ARG ] ) ) : '';

	if ( '' === $asked || ! current_user_can( 'edit_pages' ) ) {
		return '';
	}

	return in_array( $asked, array( BRODFEST_SITE_STD, BRODFEST_SITE_INVITE ), true ) ? $asked : '';
}

/**
 * A link on this site, keeping whoever follows it in the preview they are in.
 *
 * @param string $url The link.
 * @return string
 */
function brodfest_keep_preview( $url ) {
	if ( brodfest_has_private_link() ) {
		return add_query_arg( BRODFEST_PRIVATE_ARG, brodfest_private_key(), $url );
	}

	$preview = brodfest_preview_site();

	return '' !== $preview ? add_query_arg( BRODFEST_PREVIEW_ARG, $preview, $url ) : $url;
}

/**
 * The site this request shows.
 *
 * @return string
 */
function brodfest_site() {
	$preview = brodfest_preview_site();

	return '' !== $preview ? $preview : brodfest_live_site();
}

/**
 * Whether this request shows the Invite.
 *
 * @return bool
 */
function brodfest_is_invite() {
	return BRODFEST_SITE_INVITE === brodfest_site();
}

/**
 * The built-in menu for a site, as owned-page slugs in order.
 *
 * The Invite's header reads its WordPress menu instead (includes/menu.php):
 * this is what that menu is first made from, and what the header falls back
 * to when no menu is assigned.
 *
 * Transport was removed from both menus: its copy moves into Accommodation.
 *
 * @param string $site Optional. The site; the one this request shows by default.
 * @return string[]
 */
function brodfest_menu( $site = '' ) {
	if ( BRODFEST_SITE_INVITE === ( '' !== $site ? $site : brodfest_site() ) ) {
		return array( 'celebrate', 'can-sakhara-story', 'accommodation', 'recommendations', 'enquiries' );
	}

	return array( 'celebrate', 'accommodation', 'enquiries' );
}

/**
 * A page's name in the Invite's menu, as Mark's V6.01 design names it.
 *
 * @param string $slug Page slug.
 * @return string
 */
function brodfest_invite_menu_label( $slug ) {
	$invite = array(
		'celebrate'       => __( 'Celebration', 'blueworx-client-brodfest' ),
		'accommodation'   => __( 'Information', 'blueworx-client-brodfest' ),
		'recommendations' => __( 'Ibiza Hot List', 'blueworx-client-brodfest' ),
	);

	return $invite[ $slug ] ?? ( brodfest_pages()[ $slug ]['title'] ?? '' );
}

/**
 * A page's name in the menu. The Save the Date names two of its pages as the
 * client asked; otherwise it is the page's title.
 *
 * @param string $slug Page slug.
 * @return string
 */
function brodfest_menu_label( $slug ) {
	$std = array(
		'celebrate'     => __( 'Celebration', 'blueworx-client-brodfest' ),
		'accommodation' => __( 'Information', 'blueworx-client-brodfest' ),
	);

	if ( brodfest_is_invite() ) {
		return brodfest_invite_menu_label( $slug );
	}

	if ( ! brodfest_is_invite() && isset( $std[ $slug ] ) ) {
		// The name from Brodfest › Site › Header words, when one is saved.
		return (string) brodfest_setting( 'menu_' . $slug, $std[ $slug ] );
	}

	return brodfest_pages()[ $slug ]['title'] ?? '';
}

/**
 * Sends a page the current site does not have to the home page.
 *
 * Invite-only pages exist all along so their links are stable, but while the
 * Save the Date is live they are not part of it.
 *
 * @return void
 */
function brodfest_redirect_other_site_pages() {
	if ( ! brodfest_is_owned_request() ) {
		return;
	}

	$slug = brodfest_page_slug( get_queried_object_id() );

	if ( ! in_array( brodfest_site(), brodfest_pages()[ $slug ]['sites'], true ) ) {
		wp_safe_redirect( brodfest_page_url( 'home' ) );
		exit;
	}
}
add_action( 'template_redirect', 'brodfest_redirect_other_site_pages' );

/**
 * The owned pages that are not part of the live site.
 *
 * @return int[] Page ids.
 */
function brodfest_hidden_page_ids() {
	$ids  = (array) get_option( 'brodfest_page_ids', array() );
	$live = brodfest_live_site();
	$out  = array();

	foreach ( brodfest_pages() as $slug => $page ) {
		if ( ! in_array( $live, $page['sites'], true ) && ! empty( $ids[ $slug ] ) ) {
			$out[] = (int) $ids[ $slug ];
		}
	}

	return $out;
}

/**
 * Keeps the Invite's pages out of the sitemap until the Invite is live, so
 * search engines do not find them early.
 *
 * @param array  $args      Sitemap query arguments.
 * @param string $post_type Post type.
 * @return array
 */
function brodfest_sitemap_hide_other_site( $args, $post_type ) {
	if ( 'page' !== $post_type ) {
		return $args;
	}

	$hidden = brodfest_hidden_page_ids();

	if ( $hidden ) {
		$args['post__not_in'] = array_merge( (array) ( $args['post__not_in'] ?? array() ), $hidden );
	}

	return $args;
}
add_filter( 'wp_sitemaps_posts_query_args', 'brodfest_sitemap_hide_other_site', 10, 2 );
