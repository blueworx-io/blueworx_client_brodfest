/**
 * The text block in the block editor: a few paragraphs with no title.
 */
( function () {
	'use strict';

	var E = window.brodfestEditor;

	function Edit( props ) {
		var a = props.attributes;
		var set = props.setAttributes;

		return E.section(
			E.__( 'Text block' ),
			E.__( 'A few paragraphs with no title.' ),
			E.el(
				E.Fragment,
				null,
				E.toggle( E.__( 'No gap between paragraphs' ), !! a.tight, function ( v ) { set( { tight: v } ); } ),
				E.list( {
					label: E.__( 'Paragraphs' ),
					items: a.paragraphs,
					min: 0,
					max: 4,
					addLabel: E.__( 'Add a paragraph' ),
					blank: '',
					title: function ( item, i ) { return E.__( 'Paragraph' ) + ' ' + ( i + 1 ) + ': ' + String( item ).slice( 0, 32 ); },
					fields: function ( item, i, update ) {
						return E.text( E.__( 'Words' ), item, function ( v ) { update( v ); }, {
							multiline: true,
							rows: 6,
							help: E.__( 'An email address in the words becomes a link.' ),
						} );
					},
					onChange: function ( items ) { set( { paragraphs: items } ); },
				} )
			)
		);
	}

	E.register( 'brodfest/text-block', Edit );
}() );
