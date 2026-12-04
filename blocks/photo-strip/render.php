<?php
/**
 * The photo strip, drawn on the server: a wide photo across the page, or up to
 * five pictures side by side (Figma: Celebration's image strip).
 *
 * The pictures are a list, each with its alt text. A strip saved before the
 * list existed holds one picture in `image`, and still draws as it did.
 *
 * @package Brodfest
 *
 * @var array $attributes The block's attributes.
 */

defined( 'ABSPATH' ) || exit;

$brodfest_pictures = array();

foreach ( array_slice( array_filter( brodfest_list( $attributes, 'images' ), 'is_array' ), 0, 5 ) as $brodfest_item ) {
	$brodfest_src = brodfest_media_url( $brodfest_item['image'] ?? '', $brodfest_item['imageId'] ?? 0 );

	if ( '' !== $brodfest_src ) {
		$brodfest_pictures[] = array(
			'src' => $brodfest_src,
			'alt' => brodfest_alt( $brodfest_item['imageAlt'] ?? '', ! empty( $brodfest_item['imageDecorative'] ) ),
		);
	}
}

// The single picture of a strip saved before the list.
if ( array() === $brodfest_pictures ) {
	$brodfest_src = brodfest_media_url( $attributes['image'] ?? '', $attributes['imageId'] ?? 0 );

	if ( '' !== $brodfest_src ) {
		$brodfest_pictures[] = array(
			'src' => $brodfest_src,
			'alt' => brodfest_alt( $attributes['imageAlt'] ?? '', ! empty( $attributes['imageDecorative'] ) ),
		);
	}
}

// No photo, no strip.
if ( array() === $brodfest_pictures ) {
	return;
}
?>
<div class="bf-strip<?php echo count( $brodfest_pictures ) > 1 ? ' bf-strip--many' : ''; ?>">
	<?php foreach ( $brodfest_pictures as $brodfest_picture ) : ?>
		<img src="<?php echo esc_url( $brodfest_picture['src'] ); ?>" alt="<?php echo $brodfest_picture['alt']; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by brodfest_alt(). ?>" />
	<?php endforeach; ?>
</div>
