/**
 * The venue group in the block editor: a label, an optional introduction and
 * up to six venue cards. How it looks on the site is decided by render.php.
 */
( function () {
	'use strict';

	var E = window.brodfestEditor;
	var el = E.el;

	function Edit( props ) {
		var a = props.attributes;
		var set = props.setAttributes;

		return E.section(
			E.__( 'Venue group' ),
			E.__( 'A group of places to go, as cards.' ),
			el(
				E.Fragment,
				null,
				E.text( E.__( 'Label' ), a.name, function ( v ) { set( { name: v } ); } ),
				E.text( E.__( 'Introduction (optional)' ), a.intro, function ( v ) { set( { intro: v } ); }, { multiline: true, rows: 4 } ),
				E.list( {
					label: E.__( 'Venues' ),
					items: a.venues,
					min: 1,
					max: 6,
					addLabel: E.__( 'Add a venue' ),
					blank: function () { return { name: '', text: '', infoUrl: '', image: '', imageId: 0, imageAlt: '', imageDecorative: false }; },
					title: function ( item, i ) { return item.name || E.__( 'Venue' ) + ' ' + ( i + 1 ); },
					fields: function ( item, i, update ) {
						return el(
							E.Fragment,
							null,
							E.text( E.__( 'Name' ), item.name, function ( v ) { update( { name: v } ); } ),
							E.text( E.__( 'About the venue (put **double stars** round words to make them bold)' ), item.text, function ( v ) { update( { text: v } ); }, { multiline: true, rows: 6 } ),
							E.text( E.__( 'Info link (leave empty for no Info button)' ), item.infoUrl, function ( v ) { update( { infoUrl: v } ); }, { type: 'url' } ),
							E.image( E.__( 'Photo' ), item, update, { url: 'image', id: 'imageId', alt: 'imageAlt', decorative: 'imageDecorative' } )
						);
					},
					onChange: function ( items ) { set( { venues: items } ); },
				} )
			)
		);
	}

	E.register( 'brodfest/venue-group', Edit );
}() );
