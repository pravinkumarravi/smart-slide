import gsap from 'gsap';

export type AnimPreset =
	| 'none'
	| 'fade'
	| 'slideL'
	| 'slideR'
	| 'slideU'
	| 'slideD'
	| 'zoom'
	| 'rotate'
	| 'back'
	| 'flipX'
	| 'flipY'
	| 'bounce';

export type LoopAnim = 'none' | 'float' | 'pulse' | 'spin';

interface AnimVars {
	from: gsap.TweenVars;
	to: gsap.TweenVars;
}

const ANIM_PRESETS: Record<AnimPreset, AnimVars> = {
	none: { from: {}, to: {} },
	fade: { from: { opacity: 0 }, to: { opacity: 1 } },
	slideL: { from: { opacity: 0, x: -60 }, to: { opacity: 1, x: 0 } },
	slideR: { from: { opacity: 0, x: 60 }, to: { opacity: 1, x: 0 } },
	slideU: { from: { opacity: 0, y: -60 }, to: { opacity: 1, y: 0 } },
	slideD: { from: { opacity: 0, y: 60 }, to: { opacity: 1, y: 0 } },
	zoom: { from: { opacity: 0, scale: 0.6 }, to: { opacity: 1, scale: 1 } },
	rotate: { from: { opacity: 0, rotation: -90 }, to: { opacity: 1, rotation: 0 } },
	back: {
		from: { opacity: 0, scale: 0.7 },
		to: { opacity: 1, scale: 1, ease: 'back.out( 1.7 )' },
	},
	flipX: {
		from: { opacity: 0, rotationX: -90, transformPerspective: 600 },
		to: { opacity: 1, rotationX: 0, transformPerspective: 600 },
	},
	flipY: {
		from: { opacity: 0, rotationY: -90, transformPerspective: 600 },
		to: { opacity: 1, rotationY: 0, transformPerspective: 600 },
	},
	bounce: {
		from: { opacity: 0, y: -80 },
		to: { opacity: 1, y: 0, ease: 'bounce.out' },
	},
};

export function getAnimPreset( preset: string ): AnimVars {
	return ANIM_PRESETS[ preset as AnimPreset ] || ANIM_PRESETS.fade;
}

function startLoopAnim( layer: HTMLElement, loop: LoopAnim ): void {
	if ( loop === 'none' ) return;
	if ( loop === 'float' ) {
		gsap.to( layer, { y: '+=14', duration: 1.6, ease: 'sine.inOut', repeat: -1, yoyo: true } );
	} else if ( loop === 'pulse' ) {
		gsap.to( layer, { scale: '+=0.08', duration: 1.2, ease: 'sine.inOut', repeat: -1, yoyo: true } );
	} else if ( loop === 'spin' ) {
		gsap.to( layer, { rotation: '+=360', duration: 4, ease: 'none', repeat: -1 } );
	}
}

export function animateSlideLayers( slide: Element ): void {
	const layers = slide.querySelectorAll<HTMLElement>( '.ss-layer' );
	layers.forEach( ( layer ) => {
		const delay = parseInt( layer.dataset.delay || '0', 10 ) / 1000;
		const duration = parseInt( layer.dataset.duration || '600', 10 ) / 1000;
		const split = layer.dataset.split || 'none';
		const animIn = ( layer.dataset.animIn || 'fade' ) as AnimPreset;
		const loop = ( layer.dataset.loopAnim || 'none' ) as LoopAnim;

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

		if ( animIn === 'none' ) {
			startLoopAnim( layer, loop );
			return;
		}

		const preset = getAnimPreset( animIn );
		const units = layer.querySelectorAll( '.ss-split-unit' );
		const targets = units.length ? Array.from( units ) : layer;

		const tween = gsap.fromTo(
			targets,
			{ ...preset.from },
			{
				...preset.to,
				duration,
				delay,
				stagger: units.length ? 0.035 : 0,
				force3D: true,
				onComplete: () => startLoopAnim( layer, loop ),
			}
		);
		layer.dataset.animTweenId = String( gsap.getTweensOf( targets ).indexOf( tween ) );
	} );
}

export function animateSlideOut( slide: Element ): Promise<void> {
	const layers = slide.querySelectorAll<HTMLElement>( '.ss-layer' );
	const tweens: Promise<void>[] = [];
	layers.forEach( ( layer ) => {
		const animOut = layer.dataset.animOut || '';
		if ( ! animOut || animOut === 'none' ) return;
		const preset = getAnimPreset( animOut );
		const reverse = { ...preset.from };
		gsap.killTweensOf( layer );
		tweens.push(
			new Promise<void>( ( resolve ) => {
				gsap.to( layer, {
					...reverse,
					duration: 0.3,
					ease: 'power2.in',
					onComplete: () => resolve(),
				} );
			} )
		);
	} );
	return Promise.all( tweens ).then( () => undefined );
}

export function resetProgressBar( progressBar: HTMLElement | null, autoplay: boolean, inView: boolean, delay: number ): void {
	if ( ! progressBar ) return;
	gsap.killTweensOf( progressBar );
	gsap.set( progressBar, { width: '0%' } );
	if ( autoplay && inView ) {
		gsap.to( progressBar, { width: '100%', duration: delay / 1000, ease: 'none' } );
	}
}
