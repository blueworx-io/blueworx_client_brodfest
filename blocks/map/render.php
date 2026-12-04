<?php
/**
 * The map, drawn on the server: the client's wide map on desktop and their
 * squarer one on mobile, or the placeholder label while it is still to come.
 *
 * @package Brodfest
 *
 * @var array $attributes The block's attributes.
 */

defined( 'ABSPATH' ) || exit;

$brodfest_desktop = brodfest_media_url( $attributes['imageDesktop'] ?? '', $attributes['imageDesktopId'] ?? 0 );
$brodfest_mobile  = brodfest_media_url( $attributes['imageMobile'] ?? '', $attributes['imageMobileId'] ?? 0 );
$brodfest_label   = brodfest_attr( $attributes, 'placeholderLabel' );
$brodfest_pins    = array_values( array_filter( brodfest_list( $attributes, 'pins' ), static function ( $pin ) {
	return is_array( $pin ) && '' !== trim( (string) ( $pin['name'] ?? '' ) );
} ) );

// One picture alone serves both sizes.
if ( '' === $brodfest_mobile ) {
	$brodfest_mobile = $brodfest_desktop;
}
if ( '' === $brodfest_desktop ) {
	$brodfest_desktop = $brodfest_mobile;
}

/**
 * A picture's width and height attributes, or nothing when they are not known.
 *
 * @param array  $attributes The block's attributes.
 * @param string $which      'desktop' or 'mobile'.
 * @return string
 */
$brodfest_size = static function ( $attributes, $which ) {
	$width  = (int) ( $attributes[ $which . 'Width' ] ?? 0 );
	$height = (int) ( $attributes[ $which . 'Height' ] ?? 0 );

	return $width > 0 && $height > 0 ? ' width="' . $width . '" height="' . $height . '"' : '';
};

if ( '' !== $brodfest_mobile ) :
	?>
<?php if ( array() !== $brodfest_pins ) : ?>
<div class="bf-map bf-map--image bf-map--pinned">
	<picture>
	<source media="(min-width: 1024px)" srcset="<?php echo esc_url( $brodfest_desktop ); ?>"<?php echo $brodfest_size( $attributes, 'desktop' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Whole numbers only. ?> />
	<img src="<?php echo esc_url( $brodfest_mobile ); ?>"<?php echo $brodfest_size( $attributes, 'mobile' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Whole numbers only. ?> alt="<?php echo brodfest_alt( $attributes['alt'] ?? '', ! empty( $attributes['decorative'] ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by brodfest_alt(). ?>" />
</picture>
	<ul class="bf-map__pins">
		<?php foreach ( $brodfest_pins as $brodfest_pin ) : ?>
			<?php
			// Positions are a share of the map's width and height, kept inside it.
			$brodfest_x   = max( 0, min( 100, round( (float) ( $brodfest_pin['x'] ?? 0 ), 2 ) ) );
			$brodfest_y   = max( 0, min( 100, round( (float) ( $brodfest_pin['y'] ?? 0 ), 2 ) ) );
			$brodfest_url = trim( (string) ( $brodfest_pin['url'] ?? '' ) );
			?>
			<li class="bf-map__pin" style="left:<?php echo esc_attr( (string) $brodfest_x ); ?>%;top:<?php echo esc_attr( (string) $brodfest_y ); ?>%">
				<?php if ( '' !== $brodfest_url ) : ?>
					<a href="<?php echo esc_url( $brodfest_url ); ?>"><?php echo esc_html( (string) $brodfest_pin['name'] ); ?></a>
				<?php else : ?>
					<span><?php echo esc_html( (string) $brodfest_pin['name'] ); ?></span>
				<?php endif; ?>
			</li>
		<?php endforeach; ?>
	</ul>
</div>
<?php else : ?>
<picture class="bf-map bf-map--image">
	<source media="(min-width: 1024px)" srcset="<?php echo esc_url( $brodfest_desktop ); ?>"<?php echo $brodfest_size( $attributes, 'desktop' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Whole numbers only. ?> />
	<img src="<?php echo esc_url( $brodfest_mobile ); ?>"<?php echo $brodfest_size( $attributes, 'mobile' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Whole numbers only. ?> alt="<?php echo brodfest_alt( $attributes['alt'] ?? '', ! empty( $attributes['decorative'] ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by brodfest_alt(). ?>" />
</picture>
<?php endif; ?>
<?php elseif ( '' !== $brodfest_label ) : ?>
<div class="bf-map">
	<span class="bf-placeholder-label"><?php echo esc_html( $brodfest_label ); ?></span>
</div>
<?php endif; ?>
