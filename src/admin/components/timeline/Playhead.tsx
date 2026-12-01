import { useRef } from '@wordpress/element';
import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react';
import { __ } from '@wordpress/i18n';
import { formatTimecode, pxToTime, timeToPx } from './timelineMath';

interface PlayheadProps {
	currentTimeMs: number;
	durationMs: number;
	zoom: number;
	onScrub: ( ms: number ) => void;
}

export function Playhead( {
	currentTimeMs,
	durationMs,
	zoom,
	onScrub,
}: PlayheadProps ): ReactElement {
	const dragRef = useRef< { startClientX: number; startTimeMs: number; rafId: number | null } | null >(
		null
	);

	const xPx = timeToPx( currentTimeMs, zoom );
	const label = formatTimecode( currentTimeMs );

	const handlePointerDown = ( e: ReactPointerEvent< HTMLDivElement > ): void => {
		if ( e.button !== 0 ) return;
		e.stopPropagation();
		e.currentTarget.setPointerCapture( e.pointerId );
		dragRef.current = {
			startClientX: e.clientX,
			startTimeMs: currentTimeMs,
			rafId: null,
		};
	};

	const handlePointerMove = ( e: ReactPointerEvent< HTMLDivElement > ): void => {
		const drag = dragRef.current;
		if ( ! drag ) return;
		const deltaPx = e.clientX - drag.startClientX;
		const nextMs = Math.min(
			durationMs,
			Math.max( 0, Math.round( drag.startTimeMs + pxToTime( deltaPx, zoom ) ) )
		);
		if ( drag.rafId !== null ) {
			cancelAnimationFrame( drag.rafId );
		}
		drag.rafId = requestAnimationFrame( () => {
			onScrub( nextMs );
		} );
	};

	const handlePointerUp = ( e: ReactPointerEvent< HTMLDivElement > ): void => {
		const drag = dragRef.current;
		if ( ! drag ) return;
		if ( drag.rafId !== null ) {
			cancelAnimationFrame( drag.rafId );
		}
		if ( e.currentTarget.hasPointerCapture( e.pointerId ) ) {
			e.currentTarget.releasePointerCapture( e.pointerId );
		}
		dragRef.current = null;
	};

	return (
		<div className="ss-tl-playhead" style={ { transform: `translateX(${ xPx }px)` } }>
			<div
				className="ss-tl-playhead-flag"
				onPointerDown={ handlePointerDown }
				onPointerMove={ handlePointerMove }
				onPointerUp={ handlePointerUp }
				role="slider"
				tabIndex={ 0 }
				aria-label={ __( 'Playhead position', 'smart-slide' ) }
				aria-valuemin={ 0 }
				aria-valuemax={ durationMs }
				aria-valuenow={ currentTimeMs }
				aria-valuetext={ label }
			>
				{ label }
			</div>
			<div className="ss-tl-playhead-line" />
			<span className="ss-tl-sr-only" aria-live="polite">
				{ label }
			</span>
		</div>
	);
}
