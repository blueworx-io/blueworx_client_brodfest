<?php
/**
 * Brings the Invite's words up to Mark's changes of 14 Dec 2026 on a site that
 * already has its pages.
 *
 * A page is given its starting words once and never overwritten (see
 * includes/seed.php), so a site set up before 14 Dec still holds the old words
 * and the old photo descriptions. This changes only the exact words Mark
 * changed, wherever they are still as the plugin wrote them: a sentence an
 * editor has since written differently is left exactly as it is, and so is
 * every other word on the page.
 *
 * It runs under the same lock as the switch between the two sites, on whichever
 * post holds the Invite's blocks (the page itself when the Invite is live,
 * otherwise its held-back page), and only once the V6.01 refresh has run
 * (includes/invite-refresh.php). Nothing is marked done until every page has
 * been looked at and each write was stored exactly, so a try that fails is
 * simply made again on a later request.
 *
 * @package Brodfest
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The option that says this has been done.
 */
const BRODFEST_COPY_REFRESH_OPTION = 'brodfest_copy_14dec';

/**
 * The words Mark changed, by page: each old piece of text and what replaces it.
 * An old piece is looked for inside every text of the page, so it needs only
 * be long enough to be that one place.
 *
 * @return array<string, array<string, string>> Page slug => old text => new text.
 */
function brodfest_copy_edits() {
	return array(
		'celebrate'         => array(
			'Mediterranean…welcome' => 'Mediterranean… welcome',
		),
		'can-sakhara-story' => array(
			// Mark's new villa photo (same file name) shows the house at night, from above.
			'Can Sakhara at dusk, its lit terraces and pool beneath the pyramid-shaped hill' => 'Can Sakhara at night from above, its terraces, pool and rooms lit up against the dark hillside',
			'Saqqara, ancient Egypt. The first pyramid in history and the world’s oldest complete monumental stone structure rises from the desert sands of north Africa. The Saqqara step pyramid is designed to make an unmissable, colossal architectural statement to the far horizon. But the true purpose is only revealed by crossing into the interior, which serves to protect and preserve the pharaoh’s deeply personal treasures for the afterlife within its stepped walls.' => 'Saqqara, ancient Egypt. The first pyramid in history, and the world’s oldest complete monumental stone structure, rises from the desert sands of north Africa. The Saqqara step pyramid is designed to make an unmissable, colossal architectural statement to the far horizon. But its true purpose is only revealed by crossing into the interior, which serves to preserve the pharaoh’s deeply personal treasures for the afterlife within the iconic stepped walls.',
			'Can Sakhara, modern Ibiza. On the island named in honour of Bes, the Egyptian god of music and dance, an imposing, angular house is carved high into the diagonal of a prominent, pyramid-shaped hill. Visible from miles around, it exudes its own brand of bold, Balearic architectural bravado. But as with its Egyptian namesake the strong architectural bones conceal a more nuanced, personal and creative story which unfolds within.' => 'Can Sakhara, modern Ibiza. On the island named Ibosim in honour of Bes, the Egyptian god of music and dance, an imposing, angular house is carved high into the diagonal line of a prominent, pyramid-shaped hill. Also visible from miles around, it exudes its own brand of bold, Balearic bravado. But as with its Egyptian namesake, the strong architectural bones conceal a more nuanced, personal story within.',
			'Welcome to Can Sakhara, Peter’s home in Ibiza. Unique. True to its architectural self. Completely comfortable in its own unorthodox skin. Can Sakhara is Balearic rock ’n roll…with a fine art soul.' => 'Welcome to Can Sakhara, Peter’s home in Ibiza. Unique, yet true to its architectural roots. Completely comfortable in its own unorthodox skin. Can Sakhara is Balearic rock ’n roll... with a fine art soul.',
		),
		'recommendations'   => array(
			'A cool, vibey spot right on Talamanca Beach, with genuinely good service, delicious food and a contemporary Ibiza feel.' => 'A welcoming, vibey spot right on Talamanca Beach, with genuinely good service, delicious food and an authentic Ibiza feel.',
			'Island Beach Clubs & Restaurants' => 'Island beach clubs & restaurants',
			'(Cala Nova) Overlooking'          => '**Cala Nova.** Overlooking',
			'(Cala Bassa) Set on'              => '**Cala Bassa.** Set on',
			'(Cala Jondal) One of Ibiza’s'     => '**Cala Jondal.** One of Ibiza’s',
			'(Cala Jondal) A long-established' => '**Cala Jondal.** A long-established',
			'IBIZA NIGHT CLUBS'                => 'IBIZA NIGHTCLUBS',
			'independent boutiques, bustling squares, stylish bars and restaurants, all overlooked by' => 'independent boutiques, bustling squares, art galleries and museums, stylish bars and restaurants; all overlooked by',
		),
	);
}

/**
 * One block attribute, with the changed words put in wherever they are found.
 *
 * @param mixed                $value The attribute: text, or a list of them.
 * @param array<string,string> $edits Old text => new text.
 * @param array<string,string> $alts  Venue name => what its photo shows.
 * @return mixed
 */
function brodfest_copy_edit_value( $value, $edits, $alts ) {
	if ( is_string( $value ) ) {
		return str_replace( array_keys( $edits ), array_values( $edits ), $value );
	}

	if ( ! is_array( $value ) ) {
		return $value;
	}

	// A venue whose photo was left marked as decoration, with no words, is given
	// its description. One an editor described, chose to keep decorative by
	// adding words, or put a photo of their own in, is theirs.
	if ( isset( $value['name'], $value['imageDecorative'] ) && true === $value['imageDecorative'] && '' === ( $value['imageAlt'] ?? '' ) && isset( $alts[ $value['name'] ] ) && 0 === strpos( (string) ( $value['image'] ?? '' ), BRODFEST_PLUGIN_IMAGE ) && empty( $value['imageId'] ) ) {
		$value['imageAlt']        = $alts[ $value['name'] ];
		$value['imageDecorative'] = false;
	}

	foreach ( $value as $key => $item ) {
		$value[ $key ] = brodfest_copy_edit_value( $item, $edits, $alts );
	}

	return $value;
}

/**
 * Blocks with the changed words put in.
 *
 * @param array[]              $blocks As parse_blocks() gives them.
 * @param array<string,string> $edits  Old text => new text.
 * @param array<string,string> $alts   Venue name => what its photo shows.
 * @return array[]
 */
function brodfest_copy_edit_blocks( $blocks, $edits, $alts ) {
	foreach ( $blocks as $i => $block ) {
		if ( is_array( $block['attrs'] ?? null ) ) {
			$blocks[ $i ]['attrs'] = brodfest_copy_edit_value( $block['attrs'], $edits, $alts );
		}

		if ( ! empty( $block['innerBlocks'] ) ) {
			$blocks[ $i ]['innerBlocks'] = brodfest_copy_edit_blocks( $block['innerBlocks'], $edits, $alts );
		}
	}

	return $blocks;
}

/**
 * A page's blocks with Mark's changes made, or the same text back when there is
 * nothing to change.
 *
 * @param string $slug    The page.
 * @param string $content Its blocks.
 * @return string
 */
function brodfest_copy_edited_content( $slug, $content ) {
	$edits = brodfest_copy_edits()[ $slug ] ?? array();
	$alts  = 'recommendations' === $slug ? brodfest_seed_venue_alts() : array();

	if ( '' === $content || ( array() === $edits && array() === $alts ) ) {
		return $content;
	}

	$blocks = parse_blocks( $content );
	$edited = brodfest_copy_edit_blocks( $blocks, $edits, $alts );

	// Only a page where something changed is written again.
	return $edited === $blocks ? $content : serialize_blocks( $edited );
}

/**
 * Changes the Invite's words as Mark asked on 14 Dec 2026, on a site that
 * already has its pages.
 *
 * @return void
 */
function brodfest_refresh_copy_14dec() {
	// Not before the V6.01 refresh, which may still replace a whole page.
	if ( get_option( BRODFEST_COPY_REFRESH_OPTION ) || ! get_option( BRODFEST_INVITE_REFRESH_OPTION ) ) {
		return;
	}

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
		foreach ( array( 'celebrate', 'can-sakhara-story', 'recommendations' ) as $slug ) {
			$page_id = (int) $ids[ $slug ];
			$target  = BRODFEST_SITE_INVITE === get_post_meta( $page_id, BRODFEST_CONTENT_SITE_META, true ) ? $page_id : brodfest_held_id( $page_id );
			$now     = (string) get_post_field( 'post_content', $target, 'raw' );
			$edited  = brodfest_copy_edited_content( $slug, $now );

			if ( $edited !== $now && ! brodfest_write_post( $target, array( 'post_content' => $edited ) ) ) {
				// A save filter changed what was written: put the page back as it
				// was and try again on a later request.
				brodfest_write_post( $target, array( 'post_content' => $now ) );
				return;
			}
		}

		update_option( BRODFEST_COPY_REFRESH_OPTION, BRODFEST_VERSION );
	} finally {
		brodfest_sync_unlock();
	}
}
add_action( 'init', 'brodfest_refresh_copy_14dec', 36 );
