import gsap from 'gsap';

export function animateSlideLayers( slide: Element ): void {
	const layers = slide.querySelectorAll<HTMLElement>( '.ss-layer' );
	layers.forEach( ( layer ) => {
		const delay = parseInt( layer.dataset.delay || '0', 10 ) / 1000;
		const duration = parseInt( layer.dataset.duration || '600', 10 ) / 1000;
		const split = layer.dataset.split || 'none';

		if ( split !== 'none' && layer.tagName === 'SS-TXT' && ! layer.dataset.splitDone ) {
			const raw = layer.textContent || '';
			const parts = split === 'chars' ? raw.split( '' ) : raw.split( /(\s+)/ );
			layer.textContent = '';
			parts.forEach( ( part ) => {
				if ( /^\s+$/.test( part ) ) {
					layer.appendChild( document.createTextNode( part ) );
				} else {
					const span = document.createElement( 'span' );
					span.className = 'ss-split-unit';
					span.textContent = part;
					layer.appendChild( span );
				}
			} );
			layer.dataset.splitDone = '1';
		}

		const units = layer.querySelectorAll( '.ss-split-unit' );
		if ( units.length ) {
			gsap.fromTo(
				units,
				{ opacity: 0, y: 18 },
				{ opacity: 1, y: 0, duration, delay, stagger: 0.035, ease: 'power3.out', force3D: true }
			);
		} else {
			gsap.fromTo(
				layer,
				{ opacity: 0, y: 18 },
				{ opacity: 1, y: 0, duration, delay, ease: 'power3.out', force3D: true }
			);
		}
	} );
}

export function resetProgressBar( progressBar: HTMLElement | null, autoplay: boolean, inView: boolean, delay: number ): void {
	if ( ! progressBar ) return;
	gsap.killTweensOf( progressBar );
	gsap.set( progressBar, { width: '0%' } );
	if ( autoplay && inView ) {
		gsap.to( progressBar, { width: '100%', duration: delay / 1000, ease: 'none' } );
	}
}
