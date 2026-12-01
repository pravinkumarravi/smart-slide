import { useMemo } from '@wordpress/element';
import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react';
import { __ } from '@wordpress/i18n';
import { generateTicks, pxToTime, timeToPx } from './timelineMath';

interface TimeRulerProps {
	durationMs: number;
	zoom: number;
	totalWidthPx: number;
	onJumpToTime: ( ms: number ) => void;
	onHoverTime: ( ms: number | null ) => void;
}

export function TimeRuler( {
	durationMs,
	zoom,
	totalWidthPx,
	onJumpToTime,
	onHoverTime,
}: TimeRulerProps ): ReactElement {
	const ticks = useMemo(
		() => generateTicks( durationMs, zoom, 0, durationMs ),
		[ durationMs, zoom ]
	);

	const slideEndX = timeToPx( durationMs, zoom );

	const handlePointerDown = ( e: ReactPointerEvent< HTMLDivElement > ): void => {
		if ( e.button !== 0 ) return;
		const rect = e.currentTarget.getBoundingClientRect();
		const x = Math.max( 0, e.clientX - rect.left );
		const ms = Math.min( durationMs, Math.max( 0, Math.round( pxToTime( x, zoom ) ) ) );
		onJumpToTime( ms );
	};

	const handlePointerMove = ( e: ReactPointerEvent< HTMLDivElement > ): void => {
		const rect = e.currentTarget.getBoundingClientRect();
		const x = Math.max( 0, e.clientX - rect.left );
		const ms = Math.min( durationMs, Math.max( 0, Math.round( pxToTime( x, zoom ) ) ) );
		onHoverTime( ms );
	};

	return (
		<div
			className="ss-tl-ruler"
			style={ { width: totalWidthPx } }
			onPointerDown={ handlePointerDown }
			onPointerMove={ handlePointerMove }
			onPointerLeave={ () => onHoverTime( null ) }
			role="slider"
			aria-label={ __( 'Timeline ruler', 'smart-slide' ) }
			aria-valuemin={ 0 }
			aria-valuemax={ durationMs }
		>
			{ ticks.map( ( tick ) => (
				<div
					key={ tick.timeMs }
					className={ `ss-tl-tick ${ tick.major ? 'is-major' : 'is-minor' }` }
					style={ { left: tick.xPx } }
				>
					{ tick.major && tick.label && (
						<span className="ss-tl-tick-label">{ tick.label }</span>
					) }
				</div>
			) ) }
			<div
				className="ss-tl-slide-end-marker"
				style={ { left: slideEndX } }
				title={ __( 'Slide end', 'smart-slide' ) }
			/>
		</div>
	);
}
