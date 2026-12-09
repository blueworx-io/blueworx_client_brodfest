<?php
/**
 * The story banner, drawn on the server: Mark's photo across the top of the
 * Can Sakhara Story page (Figma, 8 Dec 2026: a pyramid, a ship under sail and
 * the rock at sunset). The photo is the plugin's own.
 *
 * @package Brodfest
 *
 * @var array $attributes The block's attributes.
 */

defined( 'ABSPATH' ) || exit;

// Decorative unless someone gives it alt text and turns decorative off.
$brodfest_decorative = ! isset( $attributes['decorative'] ) || $attributes['decorative'];
?>
<div class="bf-story-banner">
	<img src="<?php echo esc_url( BRODFEST_URL . 'assets/img/story-banner.jpg' ); ?>" alt="<?php echo brodfest_alt( $attributes['alt'] ?? '', $brodfest_decorative ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by brodfest_alt(). ?>" />
</div>
