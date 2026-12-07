/**
 * The hotspots section in the block editor: a group's name, its picture and
 * introduction, and its places as a list (up to nine; with none, only the name
 * shows), each with a Book and an Info link.
 */
( function () {
	'use strict';

	var E = window.brodfestEditor;
	var el = E.el;

	function Edit( props ) {
		var a = props.attributes;
		var set = props.setAttributes;

		return E.section(
			E.__( 'Hotspots section' ),
			E.__( 'A group of places, such as beach clubs, restaurants or nightclubs.' ),
			el(
				E.Fragment,
				null,
				E.text( E.__( 'Group name' ), a.name, function ( v ) { set( { name: v } ); } ),
				E.choice(
					E.__( 'Heading level' ),
					String( a.headingLevel ),
					[
						{ label: E.__( 'Heading 2' ), value: '2' },
						{ label: E.__( 'Heading 3 (when a Heading 2 sits above it)' ), value: '3' },
					],
					function ( v ) { set( { headingLevel: parseInt( v, 10 ) } ); }
				),
				E.image( E.__( 'Picture' ), a, set, { url: 'image', id: 'imageId', alt: 'imageAlt', decorative: 'imageDecorative' } ),
				E.text( E.__( 'Introduction' ), a.intro, function ( v ) { set( { intro: v } ); }, { multiline: true, rows: 6 } ),
				E.choice(
					E.__( 'Cards' ),
					a.layout || 'carousel',
					[
						{ label: E.__( 'In a row that swipes on a phone' ), value: 'carousel' },
						{ label: E.__( 'In a grid' ), value: 'grid' },
					],
					function ( v ) { set( { layout: v } ); }
				),
				E.text( E.__( 'Book button words' ), a.bookLabel, function ( v ) { set( { bookLabel: v } ); }, { placeholder: 'BOOK' } ),
				E.text( E.__( 'Info button words' ), a.infoLabel, function ( v ) { set( { infoLabel: v } ); }, { placeholder: 'INFO' } ),
				E.list( {
					label: E.__( 'Places' ),
					items: a.places,
					min: 0,
					max: 9,
					addLabel: E.__( 'Add a place' ),
					blank: function () { return { name: '', text: '', url: '', infoUrl: '', image: '', imageId: 0, imageAlt: '', imageDecorative: false }; },
					title: function ( item, i ) { return item.name || E.__( 'Place' ) + ' ' + ( i + 1 ); },
					fields: function ( item, i, update ) {
						return el(
							E.Fragment,
							null,
							E.text( E.__( 'Name' ), item.name, function ( v ) { update( { name: v } ); } ),
							E.text( E.__( 'About the place' ), item.text, function ( v ) { update( { text: v } ); }, { multiline: true, rows: 6 } ),
							E.text( E.__( 'Booking link (leave empty for no Book button)' ), item.url, function ( v ) { update( { url: v } ); }, { type: 'url' } ),
							E.text( E.__( 'Info link (leave empty for no Info button)' ), item.infoUrl, function ( v ) { update( { infoUrl: v } ); }, { type: 'url' } ),
							E.image( E.__( 'Photo' ), item, update, { url: 'image', id: 'imageId', alt: 'imageAlt', decorative: 'imageDecorative' } )
						);
					},
					onChange: function ( items ) { set( { places: items } ); },
				} )
			)
		);
	}

	E.register( 'brodfest/category', Edit );
}() );
