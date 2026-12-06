<?php
/**
 * One group of hotspots (beach clubs, restaurants, nightclubs…), drawn on the
 * server: its name, a picture and introduction when it has them, and its
 * places as cards, each with a Book and an Info link when it has an address
 * for them. Without places, only the name (and picture and introduction) show.
 *
 * @package Brodfest
 *
 * @var array $attributes The block's attributes.
 */

defined( 'ABSPATH' ) || exit;

$brodfest_name  = brodfest_attr( $attributes, 'name' );
$brodfest_level = max( 2, min( 5, (int) ( $attributes['headingLevel'] ?? 2 ) ) );
$brodfest_image = brodfest_media_url( $attributes['image'] ?? '', $attributes['imageId'] ?? 0 );
$brodfest_intro = brodfest_attr( $attributes, 'intro' );

if ( '' === $brodfest_name ) {
	return;
}
?>
<section class="bf-category">
	<h<?php echo (int) $brodfest_level; ?> class="bf-area__name"><?php echo esc_html( $brodfest_name ); ?></h<?php echo (int) $brodfest_level; ?>>
	<?php if ( '' !== $brodfest_image ) : ?>
		<div class="bf-banner">
			<img src="<?php echo esc_url( $brodfest_image ); ?>" alt="<?php echo brodfest_alt( $attributes['imageAlt'] ?? '', ! empty( $attributes['imageDecorative'] ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by brodfest_alt(). ?>" loading="lazy" />
		</div>
	<?php endif; ?>
	<?php if ( '' !== $brodfest_intro ) : ?>
		<p class="bf-body bf-area__intro"><?php echo brodfest_text( $brodfest_intro ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by brodfest_text(). ?></p>
	<?php endif; ?>
	<?php
	brodfest_print_cards(
		brodfest_list( $attributes, 'places' ),
		array(
			'label'  => $brodfest_name,
			'level'  => $brodfest_level + 1,
			'book'   => brodfest_attr( $attributes, 'bookLabel' ),
			'info'   => brodfest_attr( $attributes, 'infoLabel' ),
			'layout' => brodfest_attr( $attributes, 'layout' ),
		)
	);
	?>
</section>
