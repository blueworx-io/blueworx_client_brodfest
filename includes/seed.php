<?php
/**
 * The starting content of every page, as section blocks.
 *
 * This is the site as it is today, written out once as the blocks a page
 * holds: the Save the Date's real copy (the client's, 5 Nov 2026) and the
 * Invite's, from Mark's signed-off V6.01 design (4 Dec 2026). A page gets its starting content when it is first
 * created or first moved onto blocks (see includes/pages.php) and is never
 * overwritten after that: from then on the words live in the page, and an
 * editor changes them in WordPress.
 *
 * Images the plugin ships are written as `plugin:path` (see
 * brodfest_media_url()), so the content holds no site address.
 *
 * @package Brodfest
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A block, in the form serialize_blocks() takes.
 *
 * @param string $name   Block name without the namespace.
 * @param array  $attrs  Attributes.
 * @param array  $inner  Blocks inside it.
 * @return array
 */
function brodfest_seed_block( $name, $attrs = array(), $inner = array() ) {
	return array(
		'blockName'    => 'brodfest/' . $name,
		'attrs'        => $attrs,
		'innerBlocks'  => $inner,
		'innerHTML'    => '',
		'innerContent' => array_fill( 0, count( $inner ), null ),
	);
}

/**
 * The Save the Date site's copy, as the client sent it (5 Nov 2026).
 *
 * @param string $key Which piece.
 * @return mixed
 */
function brodfest_seed_copy( $key ) {
	$copy = array(
		'celebrate'  => array(
			'Ibiza is calling. From Surrey to the Mediterranean…welcome to Brodfest, the Ibiza edition.',
			'To celebrate Peter’s birthday in 2027, Brodfest arrives at Can Sakhara, his home on the iconic island of Ibiza. A stunningly contemporary villa, Can Sakhara carries a quiet echo of something far more historic, with subtle design references drawn from ancient cultures. The night will be a glorious celebration of your host, the island’s vibrant spirit and Can Sakhara’s timeless roots.',
		),
		'invitation' => 'Your invitation and the full Brodfest Ibiza website will land before Christmas',
		'dress_code' => 'Black, Gold & Ibiza Bold',
		'story'      => array(
			'Saqqara, ancient Egypt. The first pyramid in history, and the world’s oldest complete monumental stone structure, rises from the desert sands of north Africa. The Saqqara step pyramid is designed to make an unmissable, colossal architectural statement to the far horizon. But its true purpose is only revealed by crossing into the interior, which serves to preserve the pharaoh’s deeply personal treasures for the afterlife within the iconic stepped walls.',
			'Can Sakhara, modern Ibiza. On the island named Ibosim in honour of Bes, the Egyptian god of music and dance, an imposing, angular house is carved high into the diagonal line of a prominent, pyramid-shaped hill. Also visible from miles around, it exudes its own brand of bold, Balearic bravado. But as with its Egyptian namesake, the strong architectural bones conceal a more nuanced, personal story within.',
			'Welcome to Can Sakhara, Peter’s home in Ibiza. Unique, yet true to its architectural roots. Completely comfortable in its own unorthodox skin. Can Sakhara is Balearic rock ’n roll... with a fine art soul.',
		),
		'transport'  => 'To make your evening as effortless as possible (and to make sure the neighbours don’t alert the police!), it’s essential that we provide transfers to and from the party. Guests are warmly invited to join a vehicle from any of our recommended hotels below, and our guest liaison team will be in touch in due course to make personal arrangements with you. There will be no vehicle access or parking at the house on the evening of the party, so we ask that guests do not arrive in private cars or by taxi. If you are staying elsewhere on the island, simply take a taxi to the nearest listed hotel and join one of our organised transfers from there. We look forward to welcoming you.',
		'stay'       => 'If you’re looking for somewhere to stay, we’ve gathered a few of our favourite hotels across three of the island’s loveliest areas, each chosen for its comfort, character and easy connection to the celebration.',
		'enquiries'  => 'Should you have any questions about the celebration, or wish to share further details with us, please email info@brodfest.net. Our guest liaison team will be happy to help in any way they can.',
		'concierge'  => 'Should you need a helping hand with the smooth running of your Ibiza stay, whether that’s childcare, restaurant recommendations and reservations, club bookings or private transport, please contact concierge@brodfest.net. Concierge services are offered privately and charged directly to guests. Our team can provide full details on request.',
	);

	return $copy[ $key ] ?? '';
}

/**
 * The hotels, with the client's photos (6 Nov 2026). Each: area key, name,
 * text, link, photo file, alt text and optionally the offer line.
 *
 * @return array<string, array<int, array>>
 */
function brodfest_seed_hotels() {
	$offer = 'For up to 25% discount on bookings made before 15/02/2027, quote BRODFEST';
	$hotel = static function ( $name, $text, $url, $photo, $alt, $discount = '' ) {
		return array(
			'name'            => $name,
			'text'            => $text,
			'url'             => $url,
			'image'           => BRODFEST_PLUGIN_IMAGE . 'assets/img/hotels/' . $photo . '.jpg',
			'imageId'         => 0,
			'imageAlt'        => $alt,
			'imageDecorative' => false,
			'offer'           => $discount,
		);
	};

	return array(
		'bossa'     => array(
			$hotel( 'BLESS IBIZA', 'BLESS Ibiza redefines Mediterranean luxury. A dazzling five-star hotel that opened in 2026, it features interiors by Lázaro Rosa-Violán. Guests can indulge in breathtaking sea views, curated gastronomy, a rooftop bar, a Natura Bissé spa, and restaurants including COYA, all making for a glamorous stay in a coastal paradise.', 'https://www.thesiteibiza.com/en/hotels/bless-ibiza-the-site/', 'bless', 'BLESS Ibiza hotel' ),
			$hotel( 'TORRE DEL MAR', 'Hotel Torre del Mar offers the best of both worlds. Situated on a prime beachfront stretch, this polished resort marries energetic island life with serene downtime. Highlights include spectacular sea views, the impressive Sal Rossa Spa, and an iconic infinity pool wrapped around a historic stone tower.', 'https://www.hoteltorredelmar.com/en', 'torre-del-mar', 'Hotel Torre del Mar' ),
			$hotel( 'AMA IBIZA', 'AMA Ibiza Suites is an adults only, beachfront hideaway right on the sands of Playa d’en Bossa. Its stylish suites come with kitchenettes and private balconies or terraces, many with garden or sea views. Days revolve around the outdoor pool overlooking the beach, with DJ sessions setting a laid back rhythm, while the beach club and Mediterranean restaurant make it easy to stay put from breakfast until sunset.', 'https://www.amaibiza.com/', 'ama', 'AMA Ibiza Suites' ),
		),
		'talamanca' => array(
			$hotel( 'NOBU HOTEL', 'Nobu Hotel Ibiza Bay brings effortless beachfront luxury to the shores of Talamanca Bay. This five-star resort combines Nobu’s famous Japanese cuisine, immersive wellness treatments, and sleek pool decks, making for long, indulgent days by the water and elegant evenings.', 'https://www.nobuhotelibizabay.com/', 'nobu', 'Nobu Hotel Ibiza Bay' ),
			$hotel( 'HOTEL SIMBAD', 'Hotel Simbad is a restful four-star retreat on the quiet north end of the bay. This refined hotel matches easy access to Ibiza Town with a peaceful coastal atmosphere. Just steps from the beach it features an indoor spa, fine dining terraces, and panoramic sea-facing rooms.', 'https://www.hotelsimbad.com/en/hotel-simbad-playa-talamanca-ibiza', 'simbad', 'Hotel Simbad' ),
			$hotel( 'HOTEL LUX ISLA', 'Hotel Lux Isla offers an intimate boutique experience inside a simple yet charming complex. Emphasising personal service, well-tended garden spaces, private terraces, and a relaxing ambience, this hideaway is a tranquil oasis a short stroll from the bay.', 'https://www.luxisla.com/', 'lux-isla', 'Hotel Lux Isla' ),
		),
		'cala'      => array(
			$hotel( 'HYDE IBIZA', 'Hyde Ibiza is a high-concept, bohemian hotel above the bay, with warm, natural interiors and balconies overlooking either the hills or the shores of Cala Llonga. This sprawling property is a compelling, vibrant lifestyle destination, designed for spending your days between the pools and beach club, with Mexican dining at Cuyo and music setting the mood.', 'https://hydehotels.com/ibiza/', 'hyde', 'Hyde Ibiza', $offer ),
			$hotel( 'MONDRIAN', 'Mondrian Ibiza stands as a striking, design-led haven, blending mid-century style with a contemporary Mediterranean feel. Overlooking a sweeping bay, this property brings clean architectural geometry together with organic textures and a museum-quality art collection. Featuring wellness programmes, acclaimed Japanese dining, and pristine infinity pools, it’s a culturally rich island escape.', 'https://www.mondrianhotels.com/ibiza', 'mondrian', 'Mondrian Ibiza', $offer ),
		),
	);
}

/**
 * The Save the Date's area blocks. Areas sit under "Where to stay" (heading
 * 2), so they are heading 3 and their hotels heading 4.
 *
 * @param bool $offer_on_all Give every hotel the offer line (the Invite's
 *                           Information does; the Save the Date's only the
 *                           Cala Llonga hotels).
 * @return array[]
 */
function brodfest_seed_std_areas( $offer_on_all = false ) {
	$hotels = brodfest_seed_hotels();
	$offer  = 'For up to 25% discount on bookings made before 15/02/2027, quote BRODFEST';

	if ( $offer_on_all ) {
		foreach ( $hotels as $key => $list ) {
			foreach ( $list as $i => $hotel ) {
				$hotels[ $key ][ $i ]['offer'] = $offer;
			}
		}
	}

	$area = static function ( $name, $distance, $file, $alt, $intro, $cards ) {
		return brodfest_seed_block(
			'area',
			array(
				'name'            => $name,
				'headingLevel'    => 3,
				'distance'        => $distance,
				'image'           => BRODFEST_PLUGIN_IMAGE . 'assets/img/areas/' . $file . '-desktop.jpg',
				'imagePhone'      => BRODFEST_PLUGIN_IMAGE . 'assets/img/areas/' . $file . '-mobile.jpg',
				'imageAlt'        => $alt,
				'imageDecorative' => false,
				'intro'           => $intro,
				'hotels'          => $cards,
			)
		);
	};

	return array(
		$area( 'PLAYA D’EN BOSSA', '(15 mins away)', 'bossa', 'Playa d’en Bossa, Ibiza', 'Playa d’en Bossa features Ibiza’s longest beachfront, lined with upscale beach clubs and open-air dining, making it ideal for anyone seeking high-energy days and sophisticated evening entertainment. This buzzing strip, close to Ibiza Town, balances premium relaxation with world-class nightlife venues, ensuring a spirited atmosphere right at your doorstep.', $hotels['bossa'] ),
		$area( 'TALAMANCA', '(20 mins away)', 'talamanca', 'Talamanca Bay, Ibiza', 'Talamanca is a relaxed beachside escape just minutes from the smart Marina Botafoch and the heart of Ibiza Town. Its shallow, calm bay is lined with excellent waterfront restaurants and stylish lounges. Easygoing by day and close to the action by night, it’s the ideal mix of beach time and nightlife.', $hotels['talamanca'] ),
		$area( 'CALA LLONGA', '(25 mins away)', 'cala-llonga', 'Cala Llonga, Ibiza', 'Cala Llonga, on the island’s east coast, is a sheltered, pine-fringed bay that pairs a stunning natural landscape with a thriving culinary and social scene. It offers a perfect blend of peaceful seclusion and a vibrant, upscale resort lifestyle, making it a fantastic base for those who love great food and beautiful views.', $hotels['cala'] ),
	);
}

/**
 * The Ibiza Hot List, word for word from Mark's V6.01 design (4 Dec 2026), in
 * page order. Each item is a text section ('text', heading level, title,
 * paragraphs, and any more attributes), a text block ('block', paragraphs, and
 * true for no gap between them) or a venue group ('venues',
 * label, introduction, venues as name and words). Each venue's photo and INFO
 * link are in brodfest_seed_venue_media().
 *
 * @return array[]
 */
function brodfest_seed_hot_list_items() {
	return array(
		array( 'text', 1, 'IBIZA HOT LIST', array( 'Our little black book of Ibiza favourites. From long, leisurely lunches and beautiful dinner spots to casual bites and beach-day essentials, here’s our pick of places to eat, drink, party and explore around our three recommended accommodation areas and beyond.' ) ),
		array( 'text', 2, 'CALA LLONGA', array( 'Beyond the restaurants at the Hyde and Mondrian hotels, which are all very good, there are some other excellent dining spots around Cala Llonga that we recommend.' ) ),
		array(
			'venues',
			'For something a little special',
			'',
			array(
				array( 'Nūn', 'Right on Cala Llonga Beach, this stylish, relaxed restaurant specialises in wood-fired Mediterranean cooking, with fresh seafood, grilled meats and seasonal vegetables. Lovely for lunch or dinner overlooking the sea.' ),
				array( 'Shanti', 'A contemporary take on Indian and Asian flavours, with fragrant spices, traditional tandoor cooking and inventive cocktails. A beautifully styled garden setting makes it a great choice for an evening out.' ),
				array( 'Amante', 'Perched on the cliffs overlooking the stunning bay of Sol d’en Serra, Amante serves contemporary Mediterranean cuisine in one of Ibiza’s most spectacular settings. Perfect for a long lunch or a romantic dinner under the stars.' ),
			),
		),
		array(
			'venues',
			'Casual bites & beach eats',
			'',
			array(
				array( 'MOOS', 'A great little spot for fresh salads, sourdough sandwiches, açaí bowls and smoothies, just a stone’s throw from the beach. Perfect for a healthy lunch or a takeaway to enjoy on the sand.' ),
				array( 'Can Nuts', 'Hippy vibes and quality home-made food makes this relaxed spot ideal for a coffee or a casual bite. Ask for “para llevar” (pronounced para ye-var) if you want it ‘to go’.' ),
			),
		),
		array( 'text', 2, 'TALAMANCA', array( 'Of course, Nobu at the Nobu Hotel Ibiza Bay never disappoints, but beyond the doors of our recommended hotels, Talamanca has some fantastic restaurants to discover.' ) ),
		array(
			'venues',
			'For something a little special',
			'',
			array(
				array( 'Lavanda', 'A welcoming, vibey spot right on Talamanca Beach, with genuinely good service, delicious food and an authentic Ibiza feel. Perfect for a leisurely lunch or dinner by the sea.' ),
				array( 'Sa Punta', 'At the far end of Talamanca Beach, this wonderful fine-dining restaurant boasts beautiful views across the bay towards Dalt Vila, Ibiza’s historic Old Town.' ),
				array( 'Patchwork', 'The colourful Lebanese rooftop restaurant at Sa Punta. A great alternative for sharing plates, cocktails and spectacular views.' ),
			),
		),
		array(
			'venues',
			'Local favourites',
			'',
			array(
				array( 'Fish Shack', 'Perched on the rocks at the far end of Talamanca, this unpretentious little gem serves some of the best seafood on the island. If you can get a table, it’s well worth it. They don’t take reservations, so it’s strictly first come, first served.' ),
				array( 'Hostal Talamanca', 'A much-loved, classic Ibiza institution, right on Talamanca Beach. Unpretentious and full of local character, it’s a great spot for a leisurely paella, a glass of something chilled and a little people-watching.' ),
				array( 'Il Giardinetto', 'If you’re craving a little comfort food, take a short stroll to Marina Botafoch, where you’ll find this Ibiza stalwart. A classic Italian restaurant serving homemade pasta and delicious daily specials.' ),
			),
		),
		array( 'text', 2, 'PLAYA D’EN BOSSA', array( 'Playa d’en Bossa has a surprisingly impressive collection of high-end restaurants, from exciting culinary experiences to sophisticated beachfront dining.' ) ),
		array(
			'venues',
			'For something a little special',
			'',
			array(
				array( 'StreetXO Ibiza', 'From acclaimed Michelin-starred chef Dabiz Muñoz, this exciting addition to Ibiza’s dining scene is a feast for all the senses. Bold, theatrical and highly stylised, it’s anything but conventional.' ),
				array( 'Minami', 'Located at Ushuaïa, Minami serves contemporary Japanese cuisine and sushi in a sophisticated setting.' ),
			),
		),
		array(
			'venues',
			'Dining & beach clubs',
			'',
			array(
				array( 'Beachouse', 'Effortlessly stylish beachfront dining with a relaxed, barefoot Ibiza vibe. Perfect for a long, leisurely lunch.' ),
				array( 'Coco Beach', 'A sophisticated spot towards the southern end of Playa d’en Bossa, where the beach tends to be a little quieter, away from the buzz of the central strip.' ),
				array( 'Nassau', 'Glamorous beachfront dining, cocktails, Mediterranean cuisine and a lively soundtrack.' ),
				array( 'Tanit Beach', 'Stylish surroundings, Mediterranean and Asian-inspired cuisine and a more laid-back beach club experience.' ),
				array( 'Playa Soleil', 'A beautifully styled beach club combining barefoot luxury, contemporary Mediterranean cuisine and an excellent musical offering.' ),
				array( 'Passion Café', 'For a great smoothie, fresh juice or healthy snack, it’s hard to beat Passion Café on the main Playa d’en Bossa strip.' ),
			),
		),
		array( 'block', array( 'If you fancy making a day of it, we strongly recommend booking your sunbeds or daybeds in advance.' ) ),
		array( 'text', 2, 'REST OF IBIZA', array( 'No trip to Ibiza would be complete without a long lunch by the sea. If you fancy venturing a little further afield, here are some of our recommendations for a fabulous day on the island. Think beautiful bays, exceptional food, chilled rosé and, quite possibly, lunch that rolls into the evening.' ) ),
		array(
			'venues',
			'Island beach clubs & restaurants',
			'',
			array(
				array( 'Aiyanna', '**Cala Nova.** Overlooking the turquoise waters of Cala Nova on the island’s east coast, Aiyanna combines colourful bohemian styling with fresh, contemporary Mediterranean cuisine.' ),
				array( 'Cala Bassa Club', '**Cala Bassa.** Set on one of the island’s most beautiful sandy bays, surrounded by ancient sabina trees and crystal-clear waters. With several dining options, from Mediterranean seafood and paella to sushi and more casual bites, this is a great choice for an entire day at the beach.' ),
				array( 'Blue Marlin', '**Cala Jondal.** One of Ibiza’s best-known beach clubs. Expect a glamorous crowd, yachts anchored in the bay, DJs, cocktails and a livelier atmosphere as the afternoon progresses. If you’re looking for the full, high-energy Ibiza beach club experience, this is one to consider.' ),
				array( 'Tropicana', '**Cala Jondal.** A long-established Ibiza favourite offering a more relaxed, traditional beach club experience than some of its glamorous neighbours. Excellent for fresh fish, seafood and classic Spanish rice dishes, with friendly service and an easy-going atmosphere. A lovely spot to while away an afternoon.' ),
			),
		),
		array( 'block', array( 'The Brodfest tip: If you’re planning to spend the day at the beach, we recommend booking your sunbeds or daybeds in advance, as well as your restaurant table. Check directly with each venue for beach reservations, prices and any minimum spend requirements.' ) ),
		array( 'text', 2, 'IBIZA TOWN & DALT VILA', array( 'Away from the beaches, Ibiza Town (Eivissa) has a charm entirely of its own. A wonderful mix of Mediterranean street life, independent boutiques, bustling squares, art galleries and museums, stylish bars and restaurants; all overlooked by the spectacular fortified old town of Dalt Vila, a UNESCO World Heritage Site.', 'It’s well worth dedicating an afternoon or evening to exploring the town, soaking up the atmosphere and discovering a different side of Ibiza.' ) ),
		array(
			'venues',
			'Cocktails & aperitifs',
			'',
			array(
				array( 'Room Service', 'Tucked away near the port, this intimate, stylish little hideaway has a fabulous cocktail offering and eclectic, vintage-inspired interiors. A very cool spot to start or finish an evening.' ),
				array( 'UP', 'Head to the rooftop of The Standard Hotel for cocktails, great music and wonderful views of Dalt Vila. Particularly lovely as the sun goes down.' ),
				array( 'Jara', 'Downstairs at The Standard, Jara is a buzzy, stylish meeting place with outdoor seating on Vara de Rey, perfect for a pre-dinner drink and a spot of people-watching.' ),
				array( 'Montesol', 'One of Ibiza’s most iconic hotels and the first in Ibiza Town, opened in 1933. Now beautifully reinvented by the Experimental Group, its rooftop cocktail bar offers stunning views across the old town and harbour.' ),
			),
		),
		array(
			'venues',
			'Where to eat',
			'',
			array(
				array( 'El Náutico', 'Just beside the ferry port, this excellent Spanish restaurant serves traditional Mediterranean dishes with an Ibizan influence, showcasing local and seasonal produce. Wonderful views across the harbour towards Dalt Vila.' ),
				array( 'La Oliva', 'A longstanding Dalt Vila favourite serving Mediterranean cuisine with international influences. Grab a table on its cobbled street terrace and enjoy the theatre of the old town unfolding around you.' ),
				array( 'La Dispensa', 'Quirky, creative and full of character, with wonderfully eclectic interiors and an imaginative fusion menu. A lovely choice for dinner in the heart of Dalt Vila.' ),
			),
		),
		array(
			'venues',
			'Plaça del Sol',
			'One of our favourite little corners of Dalt Vila, this charming square offers beautiful views over the rooftops and harbour of Ibiza Town. There are several lovely spots in and around the square to enjoy a drink or something to eat.',
			array(
				array( 'Plaza del Sol', 'A beautiful, leafy terrace with panoramic views and a varied Mediterranean menu. Particularly atmospheric for an alfresco dinner under the stars.' ),
				array( 'Ca’n Raio', 'A more informal spot for tapas, sharing plates and a relaxed drink.' ),
				array( 'S’Escalinata', 'Just off the square, this wonderfully laid-back bar has colourful cushions and beanbags scattered along the historic stone steps. Great for cocktails, casual bites and a little bohemian Ibiza magic.' ),
			),
		),
		array( 'block', array( 'Beyond our recommendations, Dalt Vila is simply wonderful for exploring. Lose yourself amongst the winding cobbled streets, discover hidden squares and little boutiques, and take your pick from the many restaurants, bars and ice cream parlours along the way.', 'The Brodfest tip: Leave the heels at home for this one – those beautiful cobbled streets can be quite a challenge!' ), true ),
		array( 'text', 2, 'IBIZA NIGHTCLUBS', array( 'Ibiza is synonymous with dance music and is home to some of the most iconic clubs in the world. From legendary dancefloors and intimate venues to spectacular open-air parties and vast, technologically advanced superclubs, there’s something for every kind of clubber.' ) ),
		array(
			'venues',
			'Ibiza Town & Marina Botafoch',
			'',
			array(
				array( 'Pacha', 'The quintessential Ibiza club. With its iconic cherries, glamorous crowd and history dating back to 1973, Pacha remains an institution and an essential part of the island’s clubbing heritage.' ),
				array( 'Chinois', 'Located within the Ibiza Gran Hotel complex, Chinois offers a more intimate, sophisticated clubbing experience. Opulent interiors, an impressive sound system and a brilliantly curated musical offering.' ),
			),
		),
		array(
			'venues',
			'San Rafael',
			'',
			array(
				array( 'Amnesia', 'One of the original Ibiza superclubs, Amnesia celebrated its 50th anniversary in 2026. Famous for its legendary Terrace and Main Room, it’s a true institution of electronic music, where dancing until the early hours is practically a rite of passage.' ),
				array( '[UNVRS]', '(Universe) Built on the site of the former Privilege nightclub, this next-generation ‘hyperclub’ takes clubbing to another level. Expect extraordinary production, cutting-edge technology, immersive visuals and some of the biggest names in electronic music.' ),
			),
		),
		array(
			'venues',
			'Playa d’en Bossa',
			'',
			array(
				array( 'Hï Ibiza', 'A world-class superclub with spectacular sound and light production, multiple dancefloors and international DJ talent. Even the toilets have their own DJ!' ),
				array( 'Ushuaïa', 'Ibiza’s iconic open-air daytime party venue. Huge stage productions, superstar DJs and thousands of people dancing under the Ibiza sky, from late afternoon into the evening.' ),
			),
		),
		array(
			'venues',
			'San Antonio area',
			'',
			array(
				array( '528 Ibiza', 'Nestled amongst the pine-covered hills of Benimussa, on the outskirts of San Antonio, 528 offers a wonderfully different setting for dancing. With open-air spaces and indoor dancefloors, it’s a fabulous place to party away from the main resort areas.' ),
				array( 'Pikes', 'Part of the same family as 528, the legendary Pikes is arguably one of the most characterful party destinations on the island. Steeped in rock ’n’ roll history, this wonderfully eccentric boutique hotel is home to the intimate Freddies nightclub. A little slice of authentic, anything-goes Ibiza.' ),
			),
		),
		array( 'text', 2, 'WHAT’S ON?', array( 'Each club has its own weekly programme of parties, promoters, DJ residencies and special guests, so the music and atmosphere can vary enormously from one night to the next.', 'For the full rundown of who’s playing where during your stay, we recommend checking out the Ibiza Spotlight Party Calendar: https://www.ibiza-spotlight.com/night/events', 'The Brodfest tip: Choose your night based on the music you love, not just the club itself. We recommend booking tickets in advance for the more popular parties.' ), array( 'bodyStyle' => 'tight' ) ),
		array( 'text', 2, 'MAKE IBIZA YOUR OWN', array( 'If you’d like a little help creating your perfect Ibiza itinerary around Brodfest, our concierge is on hand to assist. From restaurant reservations and beach club bookings to VIP tables, transport and any other services you might need during your stay, we can help you make the most of your time on the island.', 'Simply get in touch with the Brodfest team at concierge@brodfest.net' ) ),
	);
}

/**
 * Each Hot List venue's photo and INFO link, from Mark's Figma (8 Dec 2026).
 * The photo is a file in assets/img/venues/; Fish Shack has no link.
 *
 * @return array[] Venue name => array( photo file name, link ).
 */
function brodfest_seed_venue_media() {
	return array(
		'Nūn'              => array( 'nun', 'https://nunibiza.com' ),
		'Shanti'           => array( 'shanti', 'https://shantiibiza.com' ),
		'Amante'           => array( 'amante', 'https://www.amanteibiza.com' ),
		'MOOS'             => array( 'moos', 'https://moosibiza.com' ),
		'Can Nuts'         => array( 'cafe-nuit', 'https://www.instagram.com/cannutsibiza/' ),
		'Lavanda'          => array( 'lavanda', 'https://www.lavandaibiza.com' ),
		'Sa Punta'         => array( 'sa-punta', 'https://www.sapuntaibiza.com/en' ),
		'Patchwork'        => array( 'patchwork', 'https://www.sapuntaibiza.com/en' ),
		'Fish Shack'       => array( 'fish-shack', '' ),
		'Hostal Talamanca' => array( 'hostal-talamanca', 'https://hostaltalamanca.com' ),
		'Il Giardinetto'   => array( 'il-giardinetto', 'https://www.instagram.com/ilgiardinettoibiza/' ),
		'StreetXO Ibiza'   => array( 'streetxo-ibiza', 'https://streetxo.com/ibiza/en' ),
		'Minami'           => array( 'minami', 'https://www.theushuaiaexperience.com/en/hotels/gastronomy/minami' ),
		'Beachouse'        => array( 'beachouse', 'https://www.beachouseibiza.com' ),
		'Coco Beach'       => array( 'coco-beach', 'https://www.cocobeachibiza.com/en' ),
		'Nassau'           => array( 'nassau', 'https://www.nassaubeachclub.com' ),
		'Tanit Beach'      => array( 'tanit-beach', 'https://www.tanitbeachibiza.com' ),
		'Playa Soleil'     => array( 'playa-soleil', 'https://www.instagram.com/playasoleilibiza/' ),
		'Passion Café'     => array( 'passion-cafe', 'https://passioncafe.com' ),
		'Aiyanna'          => array( 'aiyanna', 'https://www.aiyannaibiza.com' ),
		'Cala Bassa Club'  => array( 'cala-bassa-club', 'https://cbbcgroup.com/cbbc-cala-bassa-beach-club/en/' ),
		'Blue Marlin'      => array( 'blue-marlin', 'https://www.bluemarlinibiza.com' ),
		'Tropicana'        => array( 'tropicana', 'https://www.tropicanaibiza.com/en/' ),
		'Room Service'     => array( 'room-service', 'https://www.roomserviceibiza.com' ),
		'UP'               => array( 'up', 'https://www.hyatt.com/the-standard/en-US/ibzsi-the-standard-ibiza/dining' ),
		'Jara'             => array( 'jara', 'https://www.hyatt.com/the-standard/en-US/ibzsi-the-standard-ibiza/dining' ),
		'Montesol'         => array( 'montesol', 'https://www.montesolexperimental.com' ),
		'El Náutico'       => array( 'el-nautico', 'https://www.elnauticoibiza.com' ),
		'La Oliva'         => array( 'la-oliva', 'https://www.laolivaibiza.com/en/' ),
		'La Dispensa'      => array( 'la-dispensa', 'https://ladispensaibiza.com/en/' ),
		'Plaza del Sol'    => array( 'plaza-del-sol', 'https://plazadelsolibiza.com/en/' ),
		'Ca’n Raio'        => array( 'ca-n-raio', 'https://www.instagram.com/canraio/' ),
		'S’Escalinata'     => array( 's-escalinata', 'https://sescalinata.com' ),
		'Pacha'            => array( 'pacha', 'https://pacha.com' ),
		'Chinois'          => array( 'chinois', 'https://chinois.com' ),
		'Amnesia'          => array( 'amnesia', 'https://www.amnesia.es' ),
		'[UNVRS]'          => array( 'unvrs', 'https://www.unvrs.com' ),
		'Hï Ibiza'         => array( 'hi-ibiza', 'https://www.hiibiza.com' ),
		'Ushuaïa'          => array( 'ushuaia', 'https://www.theushuaiaexperience.com/club/en' ),
		'528 Ibiza'        => array( '528-ibiza', 'https://www.528ibiza.com' ),
		'Pikes'            => array( 'pikes', 'https://www.pikesibiza.com' ),
	);
}

/**
 * What each Hot List venue's photo shows, for people who cannot see it (the
 * photos are Mark's, 8 Dec 2026). Each is the venue's name and what is in the
 * picture.
 *
 * @return array<string, string> Venue name => alt text.
 */
function brodfest_seed_venue_alts() {
	return array(
		'Nūn'              => 'Nūn: a long dining table laid on a wooden terrace above the beach at golden hour',
		'Shanti'           => 'Shanti: the restaurant’s pale pink wall with its name on it, framed by palm leaves',
		'Amante'           => 'Amante: white sunbeds on the sand of a sheltered cove beneath a rocky cliff',
		'MOOS'             => 'MOOS: the café counter, with a neon “Fresh & Healthy” sign above it',
		'Can Nuts'         => 'Can Nuts: colourful tables and chairs under bright parasols on the café’s terrace',
		'Lavanda'          => 'Lavanda: the whitewashed restaurant with its sign, tables outside and a tall palm tree',
		'Sa Punta'         => 'Sa Punta: diners on the open-sided terrace beside the bay at sunset',
		'Patchwork'        => 'Patchwork: set tables and patterned cushions on the rooftop terrace, with the bay behind',
		'Fish Shack'       => 'Fish Shack: a thatched shack on the rocks above the deep blue sea',
		'Hostal Talamanca' => 'Hostal Talamanca: a table laid for dinner on the beachfront terrace as the sun sets over the bay',
		'Il Giardinetto'   => 'Il Giardinetto: restaurant tables under large parasols, with bright pink bougainvillea',
		'StreetXO Ibiza'   => 'StreetXO Ibiza: the red-lit bar and bold, theatrical dining room',
		'Minami'           => 'Minami: a chef working flames on a glowing teppanyaki counter',
		'Beachouse'        => 'Beachouse: thatched beachfront terrace with wooden tables and cushioned seating',
		'Coco Beach'       => 'Coco Beach: a view through the open front of the restaurant to parasols on the beach',
		'Nassau'           => 'Nassau: tables and chairs on a shaded terrace with views over the sea',
		'Tanit Beach'      => 'Tanit Beach: round tables laid with glasses on the covered terrace, beside a large sculpted face',
		'Playa Soleil'     => 'Playa Soleil: long tables beneath woven canopies at the beach club',
		'Passion Café'     => 'Passion Café: the café’s doorway, with a table and chairs inside',
		'Aiyanna'          => 'Aiyanna: dining tables on a wooden deck under palm trees, beside a sandy cove',
		'Cala Bassa Club'  => 'Cala Bassa Club: white sunbeds and parasols on the sandy beach',
		'Blue Marlin'      => 'Blue Marlin: a crowd dancing beneath pine trees at sunset',
		'Tropicana'        => 'Tropicana: round tables laid for lunch on the sand, under thatched parasols',
		'Room Service'     => 'Room Service: a dark, stylish bar lined with bottles, with high stools at the counter',
		'UP'               => 'UP: tables, chairs and parasols on the sunny rooftop terrace',
		'Jara'             => 'Jara: a curved white bar and dining room, with an orange ring light and plants',
		'Montesol'         => 'Montesol: rooftop tables glowing at dusk, with the white old town of Dalt Vila behind',
		'El Náutico'       => 'El Náutico: wine glasses and a lamp on a table, with harbour lights blurred behind',
		'La Oliva'         => 'La Oliva: a whitewashed street terrace with tables laid and the restaurant’s sign above',
		'La Dispensa'      => 'La Dispensa: the eclectic dining room, with shelves of jars and bottles up the walls',
		'Plaza del Sol'    => 'Plaza del Sol: wooden tables and crates of lemons on the terrace, against whitewashed walls',
		'Ca’n Raio'        => 'Ca’n Raio: tables set outside beside a carved wooden door and blue-framed windows',
		'S’Escalinata'     => 'S’Escalinata: colourful cushions and beanbags along the white stone steps',
		'Pacha'            => 'Pacha: a packed dancefloor under pink and teal lights',
		'Chinois'          => 'Chinois: dancers in front of the DJ, under a mirror ball and warm orange lights',
		'Amnesia'          => 'Amnesia: a huge crowd under purple lights in the vaulted main room',
		'[UNVRS]'          => 'UNVRS: a DJ with arms raised in front of a vast crowd in a dark arena',
		'Hï Ibiza'         => 'Hï Ibiza: a crowd beneath a rig of blue laser light',
		'Ushuaïa'          => 'Ushuaïa: the open-air stage and its arch, above a dancing crowd',
		'528 Ibiza'        => '528 Ibiza: a crowd at an open-air party among the trees, at sunset',
		'Pikes'            => 'Pikes: dancers around a mirror ball in a whitewashed room',
	);
}

/**
 * The Ibiza Hot List's blocks.
 *
 * @return array[]
 */
function brodfest_seed_hot_list() {
	$blocks = array();
	$media  = brodfest_seed_venue_media();
	$alts   = brodfest_seed_venue_alts();

	foreach ( brodfest_seed_hot_list_items() as $item ) {
		if ( 'text' === $item[0] ) {
			$blocks[] = brodfest_seed_text(
				$item[2],
				$item[3],
				array_merge(
					1 === $item[1] ? array() : array(
						'headingLevel' => $item[1],
						'titleStyle'   => 'subtitle',
					),
					$item[4] ?? array()
				)
			);
		} elseif ( 'block' === $item[0] ) {
			$blocks[] = brodfest_seed_block( 'text-block', array_merge( array( 'paragraphs' => $item[1] ), empty( $item[2] ) ? array() : array( 'tight' => true ) ) );
		} else {
			$blocks[] = brodfest_seed_block(
				'venue-group',
				array(
					'name'   => $item[1],
					'intro'  => $item[2],
					'venues' => array_map(
						static function ( $venue ) use ( $media, $alts ) {
							$photo = $media[ $venue[0] ][0] ?? '';

							return array(
								'name'            => $venue[0],
								'text'            => $venue[1],
								'image'           => '' === $photo ? '' : BRODFEST_PLUGIN_IMAGE . 'assets/img/venues/' . $photo . '.jpg',
								'imageId'         => 0,
								'imageAlt'        => $alts[ $venue[0] ] ?? '',
								'imageDecorative' => ! isset( $alts[ $venue[0] ] ),
								'infoUrl'         => $media[ $venue[0] ][1] ?? '',
							);
						},
						$item[3]
					),
				)
			);
		}
	}

	return $blocks;
}

/**
 * One text section.
 *
 * @param string   $title      Title.
 * @param string[] $paragraphs Paragraphs.
 * @param array    $more       More attributes (headingLevel, titleStyle, email, note).
 * @return array
 */
function brodfest_seed_text( $title, $paragraphs = array(), $more = array() ) {
	return brodfest_seed_block(
		'text-section',
		array_merge(
			array(
				'title'      => $title,
				'paragraphs' => array_values( $paragraphs ),
			),
			$more
		)
	);
}

/**
 * The blocks of one page on one site.
 *
 * @param string $slug Owned-page slug.
 * @param string $site BRODFEST_SITE_STD or BRODFEST_SITE_INVITE.
 * @return array[] Blocks, empty when the page is not part of that site.
 */
function brodfest_seed_blocks( $slug, $site ) {
	$invite = BRODFEST_SITE_INVITE === $site;
	$sub    = array(
		'headingLevel' => 2,
		'titleStyle'   => 'subtitle',
	);

	if ( ! in_array( $site, brodfest_pages()[ $slug ]['sites'] ?? array(), true ) ) {
		return array();
	}

	switch ( $slug ) {
		case 'home':
			return array(
				brodfest_seed_block( 'opening' ),
				brodfest_seed_block(
					'hero-video',
					$invite ? array() : array( 'videos' => brodfest_shipped_videos() )
				),
				brodfest_seed_block(
					'home-lettering',
					array(
						'artwork' => $invite ? 'invitation' : 'save-the-date',
						// Two lines, breaking after "Ibiza" (client, 6 Nov 2026).
						'note'    => $invite ? '' : str_replace( 'Brodfest Ibiza ', "Brodfest Ibiza\n", brodfest_seed_copy( 'invitation' ) ),
					),
					// Hidden for now (Luke, 9 Nov 2026); see brodfest_show_calendar().
					array( brodfest_seed_block( 'add-to-calendar' ) )
				),
			);

		case 'celebrate':
			if ( $invite ) {
				$copy = brodfest_seed_copy( 'celebrate' );
				// A space after the dots (Mark, 14 Dec 2026); the Save the Date keeps the client's words.
				$copy[0] = str_replace( 'Mediterranean…welcome', 'Mediterranean… welcome', $copy[0] );

				return array(
					brodfest_seed_block(
						'photo-strip',
						array(
							'image'    => BRODFEST_PLUGIN_IMAGE . 'assets/img/celebration-strip.jpg',
							'imageAlt' => 'A strip of five photographs: a woman in a golden crown and gold armour, an aerialist in white silk above golden smoke, a woman in a golden veil and jewellery, the aerialist again, and a woman in a gold beaded gown',
						)
					),
					// Desktop breaks the second paragraph after its first sentence, as Mark's design does.
					brodfest_seed_text( 'CELEBRATION', array( $copy[0], preg_replace( '/island of Ibiza\.[\s\x{00A0}]+(?=A[\s\x{00A0}]stunningly)/u', "island of Ibiza.\n", $copy[1], 1 ) ) ),
					brodfest_seed_text( 'DRESS CODE', array( brodfest_seed_copy( 'dress_code' ) ), $sub ),
				);
			}

			return array(
				brodfest_seed_text( 'CELEBRATION', brodfest_seed_copy( 'celebrate' ), array( 'note' => brodfest_seed_copy( 'invitation' ) ) ),
				brodfest_seed_text( 'DRESS CODE', array( brodfest_seed_copy( 'dress_code' ) ), $sub ),
			);

		case 'can-sakhara-story':
			return array(
				brodfest_seed_block( 'story-banner' ),
				brodfest_seed_text( 'CAN SAKHARA STORY', brodfest_seed_copy( 'story' ), array( 'bodyStyle' => 'story' ) ),
				brodfest_seed_block(
					'feature-image',
					array(
						'image'    => BRODFEST_PLUGIN_IMAGE . 'assets/img/story-villa.jpg',
						'imageAlt' => 'Can Sakhara at night from above, its terraces, pool and rooms lit up against the dark hillside',
					)
				),
			);

		case 'accommodation':
			// V6.01's Information is the live page's copy and hotels, with the
			// discount line on every hotel.
			return array_merge(
				array(
					brodfest_seed_text( 'INFORMATION' ),
					brodfest_seed_text( 'TRANSPORT', array( brodfest_seed_copy( 'transport' ) ), $sub ),
					brodfest_seed_text( 'WHERE TO STAY', array( brodfest_seed_copy( 'stay' ) ), $sub ),
					// The client's wide map on desktop, and their squarer one on mobile.
					brodfest_seed_block(
						'map',
						array(
							'imageDesktop'  => BRODFEST_PLUGIN_IMAGE . 'assets/img/map-desktop.png',
							'desktopWidth'  => 1564,
							'desktopHeight' => 782,
							'imageMobile'   => BRODFEST_PLUGIN_IMAGE . 'assets/img/map.png',
							'mobileWidth'   => 782,
							'mobileHeight'  => 600,
							'alt'           => 'Map of Ibiza showing Brodfest and the three hotel areas: Playa d’en Bossa, Talamanca and Cala Llonga',
						)
					),
				),
				brodfest_seed_std_areas( $invite )
			);

		case 'recommendations':
			return brodfest_seed_hot_list();

		case 'enquiries':
			return array(
				// The emails are in the copy, as links (client, 6 Nov 2026).
				brodfest_seed_text( 'ENQUIRIES', array( brodfest_seed_copy( 'enquiries' ) ) ),
				brodfest_seed_text( 'PRIVATE CONCIERGE', array( brodfest_seed_copy( 'concierge' ) ), $sub ),
			);

		case 'rsvp':
			return array( brodfest_seed_block( 'rsvp-form' ) );
	}

	return array();
}

/**
 * The serialised content of one page on one site, as WordPress stores it.
 *
 * @param string $slug Owned-page slug.
 * @param string $site BRODFEST_SITE_STD or BRODFEST_SITE_INVITE.
 * @return string
 */
function brodfest_seed_content( $slug, $site ) {
	return serialize_blocks( brodfest_seed_blocks( $slug, $site ) );
}
