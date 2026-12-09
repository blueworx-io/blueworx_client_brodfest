<?php
/**
 * One group of venues on the Ibiza Hot List, drawn on the server. Figma: Venue
 * group (Cards 1 to 6, with an optional introduction).
 *
 * A small centred label, an optional introduction, then the venues as cards:
 * picture, name, a few words and an INFO button when it has a link. On
 * desktop the cards wrap onto rows of three; on a phone they swipe, with dots,
 * as the hotels do. A group with no venues draws only its label; with nothing
 * at all, nothing.
 *
 * @package Brodfest
 *
 * @var array $attributes The block's attributes.
 */

defined( 'ABSPATH' ) || exit;

$brodfest_name   = brodfest_attr( $attributes, 'name' );
$brodfest_intro  = brodfest_attr( $attributes, 'intro' );
$brodfest_venues = array_slice( brodfest_list( $attributes, 'venues' ), 0, 6 );

if ( '' === $brodfest_name && '' === $brodfest_intro && array() === $brodfest_venues ) {
	return;
}
?>
<section class="bf-venues">
	<?php if ( '' !== $brodfest_name ) : ?>
		<p class="bf-venues__label"><?php echo esc_html( $brodfest_name ); ?></p>
	<?php endif; ?>
	<?php if ( '' !== $brodfest_intro ) : ?>
		<p class="bf-body bf-venues__intro"><?php echo brodfest_text( $brodfest_intro ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by brodfest_text(). ?></p>
	<?php endif; ?>
	<?php
	brodfest_print_cards(
		$brodfest_venues,
		array(
			'label' => '' !== $brodfest_name ? $brodfest_name : __( 'Venues', 'blueworx-client-brodfest' ),
			'level' => 3,
			'wrap'  => true,
		)
	);
	?>
</section>
