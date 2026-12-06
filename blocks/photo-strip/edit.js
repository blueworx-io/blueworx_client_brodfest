/**
 * The photo strip in the block editor: a strip of five pictures, each with its
 * alt text. A strip saved with one wide photo keeps it until the list is used.
 */
( function () {
	'use strict';

	var E = window.brodfestEditor;
	var el = E.el;

	function Edit( props ) {
		var a = props.attributes;
		var set = props.setAttributes;
		// The wide photo shows until a list picture is chosen, so its controls stay
		// while the list has only empty slots.
		var filled = ( a.images || [] ).some( function ( item ) { return item && item.image; } );
		var single = ! filled && a.image;

		return E.section(
			E.__( 'Photo strip' ),
			E.__( 'Five pictures side by side across the page.' ),
			el(
				E.Fragment,
				null,
				single ? E.image( E.__( 'Single wide photo (the older strip)' ), a, set, { url: 'image', id: 'imageId', alt: 'imageAlt', decorative: 'imageDecorative' } ) : null,
				E.list( {
					label: E.__( 'Pictures' ),
					items: a.images,
					min: 5,
					max: 5,
					addLabel: E.__( 'Add a picture' ),
					blank: function () { return { image: '', imageId: 0, imageAlt: '', imageDecorative: false }; },
					title: function ( item, i ) { return E.__( 'Picture' ) + ' ' + ( i + 1 ); },
					fields: function ( item, i, update ) {
						return E.image( E.__( 'Photo' ), item, update, { url: 'image', id: 'imageId', alt: 'imageAlt', decorative: 'imageDecorative' } );
					},
					onChange: function ( items ) { set( { images: items } ); },
				} )
			)
		);
	}

	E.register( 'brodfest/photo-strip', Edit );
}() );
