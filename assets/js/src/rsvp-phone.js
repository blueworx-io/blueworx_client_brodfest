// The RSVP form on a phone (Luke, 16 Dec 2026): tapping into it never zooms the
// page, and whatever the guest is on sits in the middle of the screen they can
// see, above the keyboard. The header stays at the top of it throughout.

const PHONE_WIDTH = 767;

// The head script in render.php draws phones at this fixed width.
const tags = () => [...document.querySelectorAll('meta[name="viewport"]')];
const isPhone = () => tags().some((tag) => tag.content.startsWith(`width=${PHONE_WIDTH}`));

// A phone zooms in on a box with small lettering. Held at the size that fits the
// page to the screen, it has nothing to zoom to. Only while the form is up, so
// a guest can still pinch to zoom everywhere else.
let held = false;

function hold() {
	const wide = window.matchMedia('(orientation: landscape)').matches;
	const { width, height } = window.screen;
	const across = wide ? Math.max(width, height) : Math.min(width, height);
	// Rounded up: a hair too small would draw the page wider than the screen.
	const scale = Math.ceil((across / PHONE_WIDTH) * 1000) / 1000;
	tags().forEach((tag) => tag.setAttribute('content', `width=${PHONE_WIDTH}, maximum-scale=${scale}`));
}

function onTurn() {
	if (held) {
		hold();
	}
}

// True while the form is up on a phone.
export const isFormUp = () => held;

// The keyboard can move the screen down the page, which leaves anything fixed to
// the top out of sight above it. The header, and RSVP under it, go with it.
function keepHeaderUp() {
	const down = held ? Math.max(0, Math.round(window.visualViewport?.offsetTop ?? 0)) : 0;
	document.querySelectorAll('[data-bf-header], .bf-rsvp-panel').forEach((part) => {
		part.style.translate = down ? `0 ${down}px` : '';
	});
}

export function holdZoom() {
	if (held || !isPhone()) {
		return;
	}
	held = true;
	hold();
	window.visualViewport?.addEventListener('scroll', keepHeaderUp);
	window.visualViewport?.addEventListener('resize', keepHeaderUp);
	window.matchMedia('(orientation: landscape)').addEventListener('change', onTurn);
}

export function releaseZoom() {
	if (!held) {
		return;
	}
	held = false;
	window.visualViewport?.removeEventListener('scroll', keepHeaderUp);
	window.visualViewport?.removeEventListener('resize', keepHeaderUp);
	keepHeaderUp();
	window.matchMedia('(orientation: landscape)').removeEventListener('change', onTurn);
	tags().forEach((tag) => tag.setAttribute('content', `width=${PHONE_WIDTH}`));
}

// Moves the piece of the form that holds this element to the middle of what the
// guest can see: under the header, and above the keyboard when it is up.
function centre(element) {
	const piece = element.closest('.bf-field, .bf-radios, .bf-check, .bf-button--send');
	if (!piece) {
		return;
	}
	const view = window.visualViewport;
	const header = document.querySelector('[data-bf-header]')?.getBoundingClientRect().bottom ?? 0;
	const top = Math.max(view?.offsetTop ?? 0, header);
	const bottom = view ? view.offsetTop + view.height : window.innerHeight;
	const box = piece.getBoundingClientRect();
	const by = box.top + box.height / 2 - (top + bottom) / 2;
	const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	(piece.closest('.bf-rsvp-panel') ?? window).scrollBy({ top: by, behavior: calm ? 'auto' : 'smooth' });
}

export function centreFields(form) {
	if (!isPhone()) {
		return;
	}
	form.addEventListener('focusin', (event) => centre(event.target));
	// An iPhone gives a tapped Yes or No no focus, only a change.
	form.addEventListener('change', (event) => {
		if (event.target.matches('[type="radio"], [type="checkbox"]')) {
			centre(event.target);
		}
	});
	// Again once the keyboard has come up and taken its share of the screen.
	// The form gets that much room under it, so its last boxes can reach the
	// middle too.
	window.visualViewport?.addEventListener('resize', () => {
		if (!form.isConnected) {
			return;
		}
		const keyboard = Math.round(window.innerHeight - window.visualViewport.height);
		form.style.marginBottom = keyboard > 100 ? `${keyboard}px` : '';
		if (form.contains(document.activeElement)) {
			centre(document.activeElement);
		}
	});
}
