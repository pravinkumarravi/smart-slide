import './frontend.css';
import { animateSlideLayers, resetProgressBar } from './animations';

[ 'ss-slider', 'ss-slide', 'ss-layers', 'ss-txt', 'ss-btn', 'ss-img', 'ss-shp', 'ss-vid', 'ss-aud' ].forEach( ( tag ) => {
	if ( ! window.customElements.get( tag ) ) {
		window.customElements.define( tag, class extends HTMLElement {} );
	}
} );

function initSlider( slider: HTMLElement ): void {
	const slides = slider.querySelectorAll( 'ss-slide' );
	const bullets = slider.querySelectorAll<HTMLElement>( '.ss-bullet' );
	const prevBtn = slider.querySelector<HTMLButtonElement>( '.ss-arrow--prev' );
	const nextBtn = slider.querySelector<HTMLButtonElement>( '.ss-arrow--next' );
	const progressBar = slider.querySelector<HTMLElement>( '.ss-progress__bar' );

	const baseW = parseInt( slider.dataset.baseWidth || '1240', 10 );
	const scaleLayers = (): void => {
		const w = slider.clientWidth || baseW;
		const scale = Math.min( 1, w / baseW );
		slider.querySelectorAll<HTMLElement>( 'ss-layers' ).forEach( ( stage ) => {
			stage.style.transform = `scale(${ scale })`;
		} );
	};

	if ( window.ResizeObserver ) {
		new window.ResizeObserver( scaleLayers ).observe( slider );
	}
	scaleLayers();

	if ( slides[ 0 ] ) {
		animateSlideLayers( slides[ 0 ] );
	}

	if ( slides.length <= 1 ) return;

	let current = 0;
	let timer: ReturnType<typeof setInterval> | null = null;
	let inView = true;
	const autoplay = slider.dataset.autoplay === 'true';
	const delay = parseInt( slider.dataset.delay || '6000', 10 );
	const pauseHover = slider.dataset.pauseHover === 'true';
	const transition = slider.dataset.transition || 'fade';

	const goTo = ( index: number ): void => {
		const prevIdx = current;
		const nextIdx = ( index + slides.length ) % slides.length;
		if ( prevIdx === nextIdx ) return;

		if ( ( transition === 'cube' || transition === 'flip' ) && window.SmartSlideWebGL ) {
			window.SmartSlideWebGL.transition( slides[ prevIdx ], slides[ nextIdx ], transition, slider );
		}

		slides[ prevIdx ].classList.remove( 'is-active' );
		slides[ prevIdx ].setAttribute( 'aria-hidden', 'true' );
		if ( bullets[ prevIdx ] ) bullets[ prevIdx ].classList.remove( 'is-active' );

		current = nextIdx;
		slides[ current ].classList.add( 'is-active' );
		slides[ current ].setAttribute( 'aria-hidden', 'false' );
		if ( bullets[ current ] ) bullets[ current ].classList.add( 'is-active' );

		animateSlideLayers( slides[ current ] );
		resetProgressBar( progressBar, autoplay, inView, delay );
	};

	const stopAutoplay = (): void => {
		if ( timer ) {
			clearInterval( timer );
			timer = null;
		}
	};

	const startAutoplay = (): void => {
		if ( ! autoplay || ! inView ) return;
		stopAutoplay();
		resetProgressBar( progressBar, autoplay, inView, delay );
		timer = setInterval( () => goTo( current + 1 ), delay );
	};

	if ( window.IntersectionObserver ) {
		new window.IntersectionObserver(
			( entries ) => {
				inView = entries[ 0 ]?.isIntersecting ?? true;
				if ( inView ) startAutoplay();
				else stopAutoplay();
			},
			{ threshold: 0.1 }
		).observe( slider );
	}

	prevBtn?.addEventListener( 'click', () => { goTo( current - 1 ); startAutoplay(); } );
	nextBtn?.addEventListener( 'click', () => { goTo( current + 1 ); startAutoplay(); } );
	bullets.forEach( ( b ) => b.addEventListener( 'click', () => { goTo( parseInt( b.dataset.index || '0', 10 ) ); startAutoplay(); } ) );

	if ( pauseHover ) {
		slider.addEventListener( 'mouseenter', stopAutoplay );
		slider.addEventListener( 'mouseleave', startAutoplay );
	}

	if ( slider.dataset.keyboard === 'true' ) {
		slider.addEventListener( 'keydown', ( e ) => {
			if ( e.key === 'ArrowLeft' ) { goTo( current - 1 ); startAutoplay(); }
			if ( e.key === 'ArrowRight' ) { goTo( current + 1 ); startAutoplay(); }
		} );
	}

	if ( slider.dataset.touch === 'true' ) {
		let startX = 0;
		slider.addEventListener( 'touchstart', ( e ) => { startX = e.changedTouches[ 0 ].clientX; }, { passive: true } );
		slider.addEventListener( 'touchend', ( e ) => {
			const diff = e.changedTouches[ 0 ].clientX - startX;
			if ( Math.abs( diff ) > 40 ) {
				goTo( diff > 0 ? current - 1 : current + 1 );
				startAutoplay();
			}
		}, { passive: true } );
	}

	startAutoplay();
}

document.querySelectorAll<HTMLElement>( 'ss-slider' ).forEach( initSlider );
