<?php
/**
 * A title and a plain list of headings, drawn on the server: beaches,
 * activities and landmarks on the Hotspots page. A heading is a link only when
 * it has an address. With no headings, only the title shows; with no title,
 * nothing does.
 *
 * @package Brodfest
 *
 * @var array $attributes The block's attributes.
 */

defined( 'ABSPATH' ) || exit;

$brodfest_name  = brodfest_attr( $attributes, 'name' );
$brodfest_level = max( 2, min( 5, (int) ( $attributes['headingLevel'] ?? 2 ) ) );
$brodfest_items = array_values(
	array_filter(
		brodfest_list( $attributes, 'items' ),
		static function ( $item ) {
			return is_array( $item ) && '' !== trim( (string) ( $item['name'] ?? '' ) );
		}
	)
);

if ( '' === $brodfest_name ) {
	return;
}
?>
<section class="bf-headings">
	<h<?php echo (int) $brodfest_level; ?> class="bf-area__name"><?php echo esc_html( $brodfest_name ); ?></h<?php echo (int) $brodfest_level; ?>>
	<?php if ( array() !== $brodfest_items ) : ?>
		<ul class="bf-headings__list" aria-label="<?php echo esc_attr( $brodfest_name ); ?>">
			<?php foreach ( $brodfest_items as $brodfest_item ) : ?>
				<li class="bf-headings__item">
					<?php if ( '' !== trim( (string) ( $brodfest_item['url'] ?? '' ) ) ) : ?>
						<a href="<?php echo esc_url( (string) $brodfest_item['url'] ); ?>"><?php echo esc_html( (string) $brodfest_item['name'] ); ?></a>
					<?php else : ?>
						<?php echo esc_html( (string) $brodfest_item['name'] ); ?>
					<?php endif; ?>
				</li>
			<?php endforeach; ?>
		</ul>
	<?php endif; ?>
</section>
