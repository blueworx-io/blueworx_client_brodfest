// Keeps each card carousel's dots in step with the card in view, and marks a
// desktop row that no longer fits the window, which then swipes and shows its
// dots. The swiping itself is plain CSS scroll-snap.

export function initCarousels() {
	document.querySelectorAll('[data-bf-carousel]').forEach((carousel) => {
		const track = carousel.querySelector('[data-bf-track]');
		const dots = [...carousel.querySelectorAll('[data-bf-dots] > *')];
		if (!track || dots.length === 0) {
			return;
		}

		const fit = () => {
			const overflowing = track.scrollWidth > track.clientWidth + 1;
			carousel.classList.toggle('is-overflowing', overflowing);
			// A row that swipes can be reached and scrolled from the keyboard.
			if (overflowing) {
				track.setAttribute('tabindex', '0');
			} else {
				track.removeAttribute('tabindex');
			}
		};
		new ResizeObserver(fit).observe(track);
		fit();

		const cards = [...track.children];
		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						const index = cards.indexOf(entry.target);
						dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
					}
				});
			},
			{ root: track, threshold: 0.6 }
		);

		cards.forEach((card) => observer.observe(card));
	});
}
