/**
 * The headings list in the block editor: a title and its headings as a list
 * (beaches, activities, landmarks). A heading links only if it has an address.
 */
( function () {
	'use strict';

	var E = window.brodfestEditor;
	var el = E.el;

	function Edit( props ) {
		var a = props.attributes;
		var set = props.setAttributes;

		return E.section(
			E.__( 'Headings list' ),
			E.__( 'A title and a plain list of headings.' ),
			el(
				E.Fragment,
				null,
				E.text( E.__( 'Title' ), a.name, function ( v ) { set( { name: v } ); } ),
				E.choice(
					E.__( 'Heading level' ),
					String( a.headingLevel ),
					[
						{ label: E.__( 'Heading 2' ), value: '2' },
						{ label: E.__( 'Heading 3 (when a Heading 2 sits above it)' ), value: '3' },
					],
					function ( v ) { set( { headingLevel: parseInt( v, 10 ) } ); }
				),
				E.list( {
					label: E.__( 'Headings' ),
					items: a.items,
					min: 0,
					max: 24,
					addLabel: E.__( 'Add a heading' ),
					blank: function () { return { name: '', url: '' }; },
					title: function ( item, i ) { return item.name || E.__( 'Heading' ) + ' ' + ( i + 1 ); },
					fields: function ( item, i, update ) {
						return el(
							E.Fragment,
							null,
							E.text( E.__( 'Heading' ), item.name, function ( v ) { update( { name: v } ); } ),
							E.text( E.__( 'Link (optional)' ), item.url, function ( v ) { update( { url: v } ); }, { type: 'url' } )
						);
					},
					onChange: function ( items ) { set( { items: items } ); },
				} )
			)
		);
	}

	E.register( 'brodfest/heading-list', Edit );
}() );
