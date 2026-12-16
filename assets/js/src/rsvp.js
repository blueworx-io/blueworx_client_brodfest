// Shows dietary, the partner question and the accessibility tick only to someone
// who says they are coming (Mark, 12 Nov and 15 Dec 2026), and the partner's
// fields only once they say they are bringing one. Allergies shows only for the
// dietary choice "Other", and can be left blank (Luke, 16 Dec 2026). SEND cannot
// be pressed until they say whether they are coming. Whatever else shows must be
// filled in; whatever is hidden is switched off, so it is neither checked nor
// sent. Without
// JavaScript every field shows, which still works: the server checks the same
// things. Runs on the RSVP page, and on the form each time the RSVP panel
// loads it.

export function initRsvp(root = document) {
	const form = root.querySelector('[data-bf-rsvp]');
	// Everything asked only of someone coming, but not the partner's fields:
	// those are [data-bf-guest], which only shows to someone coming anyway.
	const attending = form ? [...form.querySelectorAll('[data-bf-attending]')] : [];
	const guest = form?.querySelector('[data-bf-guest]');
	if (!attending.length || !guest) {
		return;
	}

	// Each person's allergies box, with the dietary choice it depends on.
	const allergies = [...form.querySelectorAll('[data-bf-allergies]')].map((box) => ({
		box,
		field: box.querySelector('input'),
		dietary: box.parentElement.querySelector('select[name$="dietary"]'),
	}));
	const send = form.querySelector('[type="submit"]');
	const checked = (selector) => form.querySelector(selector)?.checked ?? false;

	const sync = () => {
		const coming = checked('[data-bf-attending-toggle][value="yes"]');
		const bringing = coming && checked('[data-bf-guest-toggle][value="yes"]');

		attending.forEach((part) => {
			part.hidden = !coming;
			part.querySelectorAll('input, select').forEach((field) => {
				field.disabled = !coming;
				// The accessibility tick is the one thing nobody has to answer.
				field.required = coming && field.type !== 'checkbox';
			});
		});

		guest.hidden = !bringing;
		guest.querySelectorAll('input, select').forEach((field) => {
			field.disabled = !bringing;
			field.required = bringing;
		});

		allergies.forEach(({ box, field, dietary }) => {
			const other = !dietary.disabled && dietary.value === 'other';
			box.hidden = !other;
			field.disabled = !other;
			field.required = false;
		});

		send.disabled = !checked('[data-bf-attending-toggle]:checked');
	};

	form.querySelectorAll('[data-bf-attending-toggle], [data-bf-guest-toggle]').forEach((radio) => radio.addEventListener('change', sync));
	allergies.forEach(({ dietary }) => dietary.addEventListener('change', sync));
	// Coming back to the page, a browser may put the old answers back in after
	// this has run.
	if (root === document) {
		window.addEventListener('pageshow', sync);
	}
	sync();
}
