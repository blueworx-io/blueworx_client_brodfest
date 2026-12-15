<?php
/**
 * What the sections need that is not their own words: the event itself and
 * the home video's sources.
 *
 * The words of every page live in the page, as section blocks (blocks/), and
 * their starting content is in includes/seed.php.
 *
 * @package Brodfest
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The event itself: what Add to Calendar and the home page show.
 *
 * It runs 7pm to 4am Ibiza time, which is 6pm to 3am in the UK (client, 9 Nov
 * 2026). Its note is the Celebration page's sentence about the party, on both
 * sites.
 *
 * @return array{title: string, date: string, time: string, timezone: string, end: string, location: string, description: string}
 */
function brodfest_event() {
	return (array) apply_filters(
		'brodfest_event',
		array(
			'title'       => 'Brodfest Ibiza',
			'date'        => '2027-06-05',
			'time'        => '19:00',
			'timezone'    => 'Europe/Madrid',
			'end'         => '2027-06-06 04:00',
			'location'    => 'Ibiza',
			'description' => 'To celebrate Peter’s birthday in 2027, Brodfest arrives at Can Sakhara, his home on the iconic island of Ibiza. (7pm to 4am CEST)',
		)
	);
}

/**
 * The video an editor chose for the current site on the settings screen, or
 * ''.
 *
 * @return string URL.
 */
function brodfest_hero_video() {
	return (string) apply_filters( 'brodfest_hero_video', '', brodfest_site() );
}

/**
 * A site's home video as the plugin ships it: wide from tablets up (Luke, 6 Nov
 * 2026); on phones square for the Save the Date and 1080 by 1350 for the Invite
 * (Mark, 14 Dec 2026). Mark's Invite files are about 70 MB each, so the ones
 * here are the same videos made smaller.
 *
 * @param string $site Which site.
 * @return array<int, array{src: string, media: string}>
 */
function brodfest_shipped_videos( $site = BRODFEST_SITE_STD ) {
	$files = BRODFEST_SITE_INVITE === $site
		? array( 'BF_INVITE_VIDEO_1920X840_V4.04', 'BF_INVITE_VIDEO_1080X1350_V1.01' )
		: array( 'BF_SAVE_THE_DATE_1920X840_V3.01', 'BF_SAVE_THE_DATE_1080X1080_V3.01' );

	return array(
		array(
			'src'   => BRODFEST_PLUGIN_IMAGE . 'assets/video/' . $files[0] . '.mp4',
			'media' => '(min-width: 768px)',
		),
		array(
			'src'   => BRODFEST_PLUGIN_IMAGE . 'assets/video/' . $files[1] . '.mp4',
			'media' => '',
		),
	);
}

/**
 * The hero video's sources, widest first: the editor's choice on the settings
 * screen when there is one; otherwise the files on the home video block. The
 * Invite's block lists none, so it shows the videos that ship with the plugin.
 *
 * @param array<int, array{src?: string, media?: string}> $block_videos The files listed on the block.
 * @return array<int, array{src: string, media: string}>
 */
function brodfest_hero_videos( $block_videos = array() ) {
	$chosen = brodfest_hero_video();

	if ( '' !== $chosen ) {
		$videos = array(
			array(
				'src'   => $chosen,
				'media' => '',
			),
		);
	} else {
		$videos = array();

		if ( array() === (array) $block_videos && brodfest_is_invite() ) {
			$block_videos = brodfest_shipped_videos( BRODFEST_SITE_INVITE );
		}

		foreach ( (array) $block_videos as $video ) {
			$src = is_array( $video ) ? brodfest_media_url( $video['src'] ?? '' ) : '';

			if ( '' !== $src ) {
				$videos[] = array(
					'src'   => $src,
					'media' => trim( (string) ( $video['media'] ?? '' ) ),
				);
			}
		}
	}

	return (array) apply_filters( 'brodfest_hero_videos', $videos, brodfest_site() );
}
