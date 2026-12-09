<?php
/**
 * A few centred paragraphs with no title, drawn on the server. Figma: Text
 * block. Empty paragraphs are left out, and with none the block draws nothing.
 *
 * @package Brodfest
 *
 * @var array $attributes The block's attributes.
 */

defined( 'ABSPATH' ) || exit;

$brodfest_paragraphs = array_filter(
	array_map( 'strval', array_filter( brodfest_list( $attributes, 'paragraphs' ), 'is_scalar' ) ),
	static function ( $text ) {
		return '' !== trim( $text );
	}
);

if ( array() === $brodfest_paragraphs ) {
	return;
}
?>
<div class="bf-text-block<?php echo empty( $attributes['tight'] ) ? '' : ' bf-text-block--tight'; ?>">
	<?php foreach ( $brodfest_paragraphs as $brodfest_p ) : ?>
		<p class="bf-body"><?php echo brodfest_copy( $brodfest_p ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by brodfest_text(); the links are built from addresses already in it. ?></p>
	<?php endforeach; ?>
</div>
