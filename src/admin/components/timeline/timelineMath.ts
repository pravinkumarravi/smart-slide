import type { Clip, LayerTiming } from '../../../schema';

export const MIN_CLIP_DURATION_MS = 50;

export interface RulerTick {
	timeMs: number;
	xPx: number;
	major: boolean;
	label: string;
}

export interface SnapResult {
	snappedMs: number;
	guideMs: number | null;
}

export interface ClampedTiming {
	enterStartMs: number;
	enterDurationMs: number;
	holdUntilMs: number;
	exitDurationMs: number;
}

/**
 * Converts a timeline timestamp in milliseconds to pixels at the given zoom (px/sec).
 */
export function timeToPx( ms: number, zoomPxPerSec: number ): number {
	return ( ms / 1000 ) * zoomPxPerSec;
}

/**
 * Converts a pixel offset to milliseconds at the given zoom (px/sec).
 */
export function pxToTime( px: number, zoomPxPerSec: number ): number {
	if ( zoomPxPerSec <= 0 ) return 0;
	return ( px / zoomPxPerSec ) * 1000;
}

/**
 * Formats milliseconds as MM:SS:CS (centiseconds) — e.g. 9000 -> "00:09:00".
 */
export function formatTimecode( ms: number ): string {
	const clamped = Math.max( 0, Math.round( ms ) );
	const totalCentiseconds = Math.floor( clamped / 10 );
	const cs = totalCentiseconds % 100;
	const totalSeconds = Math.floor( totalCentiseconds / 100 );
	const sec = totalSeconds % 60;
	const min = Math.floor( totalSeconds / 60 );
	const pad = ( n: number ): string => String( n ).padStart( 2, '0' );
	return `${ pad( min ) }:${ pad( sec ) }:${ pad( cs ) }`;
}

export const formatTime = formatTimecode;

export interface ClampedClipBounds {
	startMs: number;
	durationMs: number;
	clampedToSlideEnd: boolean;
}

/**
 * Pixel-threshold wrapper around resolveSnap().
 */
export function snapTime(
	timeMs: number,
	targetsMs: number[],
	thresholdPx: number,
	zoomPxPerSec: number
): SnapResult {
	const thresholdMs = pxToTime( thresholdPx, zoomPxPerSec );
	return resolveSnap( timeMs, targetsMs, thresholdMs );
}

/**
 * Clamps a clip's startMs and durationMs to [0, slideDurationMs] with >= minDurationMs.
 */
export function clampClip(
	startMs: number,
	durationMs: number,
	slideDurationMs: number,
	minDurationMs = MIN_CLIP_DURATION_MS
): ClampedClipBounds {
	const safeDur = Math.max( minDurationMs, Math.round( durationMs ) );
	const safeStart = Math.max( 0, Math.round( startMs ) );
	if ( safeStart + safeDur > slideDurationMs ) {
		const maxStart = Math.max( 0, slideDurationMs - safeDur );
		if ( safeStart > maxStart ) {
			return {
				startMs: maxStart,
				durationMs: Math.min( safeDur, Math.max( minDurationMs, slideDurationMs ) ),
				clampedToSlideEnd: true,
			};
		}
		return {
			startMs: safeStart,
			durationMs: Math.max( minDurationMs, slideDurationMs - safeStart ),
			clampedToSlideEnd: true,
		};
	}
	return {
		startMs: safeStart,
		durationMs: safeDur,
		clampedToSlideEnd: false,
	};
}

/**
 * Picks an adaptive major/minor tick interval based on zoom (px/sec)
 * and generates ticks within [viewStartMs, viewEndMs].
 */
export function generateTicks(
	durationMs: number,
	zoomPxPerSec: number,
	viewStartMs = 0,
	viewEndMs = durationMs
): RulerTick[] {
	const candidates = [ 100, 250, 500, 1000, 2000, 5000, 10000 ];
	let majorStepMs = 1000;
	for ( const step of candidates ) {
		if ( timeToPx( step, zoomPxPerSec ) >= 64 ) {
			majorStepMs = step;
			break;
		}
		majorStepMs = step;
	}
	const minorStepMs = majorStepMs >= 1000 ? majorStepMs / 5 : majorStepMs / 2;

	const start = Math.max( 0, Math.floor( viewStartMs / minorStepMs ) * minorStepMs );
	const end = Math.min( durationMs, Math.ceil( viewEndMs / minorStepMs ) * minorStepMs );
	const ticks: RulerTick[] = [];

	for ( let t = start; t <= end; t += minorStepMs ) {
		const rounded = Math.round( t );
		const isMajor = rounded % majorStepMs === 0;
		const label = isMajor
			? rounded >= 1000
				? `${ ( rounded / 1000 ).toFixed( rounded % 1000 === 0 ? 0 : 1 ) }s`
				: `${ rounded }ms`
			: '';
		ticks.push( {
			timeMs: rounded,
			xPx: timeToPx( rounded, zoomPxPerSec ),
			major: isMajor,
			label,
		} );
	}
	return ticks;
}

/**
 * Resolves snapping of a candidate timestamp against target snap points
 * (playhead, other clip edges, second ticks, slide end).
 */
export function resolveSnap(
	candidateMs: number,
	targets: number[],
	thresholdMs: number
): SnapResult {
	let bestMs = candidateMs;
	let bestDist = thresholdMs + 1;
	let guideMs: number | null = null;

	for ( const target of targets ) {
		const dist = Math.abs( candidateMs - target );
		if ( dist <= thresholdMs && dist < bestDist ) {
			bestDist = dist;
			bestMs = target;
			guideMs = target;
		}
	}

	return {
		snappedMs: Math.max( 0, Math.round( bestMs ) ),
		guideMs,
	};
}

/**
 * Clamps Enter + Hold + Exit segments to valid non-overlapping bounds and >= MIN_CLIP_DURATION_MS.
 */
export function clampEnterExitSegments(
	input: {
		enterStartMs: number;
		enterDurationMs: number;
		holdUntilMs: number | 'slideEnd';
		exitDurationMs: number;
	},
	slideDurationMs: number,
	minDurationMs = MIN_CLIP_DURATION_MS
): ClampedTiming {
	const enterDurationMs = Math.max( minDurationMs, Math.round( input.enterDurationMs ) );
	const exitDurationMs = Math.max( minDurationMs, Math.round( input.exitDurationMs ) );
	const maxEnterStart = Math.max( 0, slideDurationMs - enterDurationMs );
	const enterStartMs = Math.min( maxEnterStart, Math.max( 0, Math.round( input.enterStartMs ) ) );
	const enterEndMs = enterStartMs + enterDurationMs;

	const rawHoldUntil =
		input.holdUntilMs === 'slideEnd'
			? Math.max( enterEndMs, slideDurationMs - exitDurationMs )
			: Math.round( input.holdUntilMs );

	const maxHoldUntil = Math.max( enterEndMs, slideDurationMs - exitDurationMs );
	const holdUntilMs = Math.min( maxHoldUntil, Math.max( enterEndMs, rawHoldUntil ) );

	return {
		enterStartMs,
		enterDurationMs,
		holdUntilMs,
		exitDurationMs,
	};
}

/**
 * Converts a LayerTiming segment model into keyframe Clips for 'enter' and 'exit' sequences,
 * preserving existing keyframe property values where present.
 */
export function timingToClips(
	timing: LayerTiming,
	slideDurationMs: number,
	existingClips: Record< string, Clip[] > = {}
): Record< string, Clip[] > {
	const next: Record< string, Clip[] > = { ...existingClips };

	if ( timing.enter ) {
		const prevEnter = existingClips.enter?.[ 0 ];
		const startMs = Math.max( 0, timing.enter.startMs );
		const dur = Math.max( MIN_CLIP_DURATION_MS, timing.enter.durationMs );
		const fromValues = prevEnter?.keyframes[ 0 ]?.values ?? { opacity: 0, y: 20 };
		const toValues = prevEnter?.keyframes[ prevEnter.keyframes.length - 1 ]?.values ?? {
			opacity: 1,
			y: 0,
		};

		next.enter = [
			{
				id: prevEnter?.id ?? 'clip-enter',
				sequenceId: 'enter',
				facet: prevEnter?.facet ?? 'layer',
				startMs,
				keyframes: [
					{ id: 'kf-enter-from', values: fromValues, durationMs: 0, easing: 'linear' },
					{
						id: 'kf-enter-to',
						values: toValues,
						durationMs: dur,
						easing: timing.enter.easing,
					},
				],
			},
		];
	}

	if ( timing.exit ) {
		const prevExit = existingClips.exit?.[ 0 ];
		const dur = Math.max( MIN_CLIP_DURATION_MS, timing.exit.durationMs );
		const startMs =
			timing.holdUntilMs === 'slideEnd' || timing.holdUntilMs === undefined
				? Math.max( 0, slideDurationMs - dur )
				: Math.max( 0, timing.holdUntilMs );
		const fromValues = prevExit?.keyframes[ 0 ]?.values ?? { opacity: 1, y: 0 };
		const toValues = prevExit?.keyframes[ prevExit.keyframes.length - 1 ]?.values ?? {
			opacity: 0,
			y: -20,
		};

		next.exit = [
			{
				id: prevExit?.id ?? 'clip-exit',
				sequenceId: 'exit',
				facet: prevExit?.facet ?? 'layer',
				startMs,
				keyframes: [
					{ id: 'kf-exit-from', values: fromValues, durationMs: 0, easing: 'linear' },
					{
						id: 'kf-exit-to',
						values: toValues,
						durationMs: dur,
						easing: timing.exit.easing,
					},
				],
			},
		];
	}

	return next;
}

/**
 * Derives a LayerTiming segment representation from keyframe Clips.
 */
export function clipsToTiming(
	clips: Record< string, Clip[] >,
	slideDurationMs: number
): LayerTiming {
	const enterClip = clips.enter?.[ 0 ];
	const exitClip = clips.exit?.[ 0 ];

	const result: LayerTiming = {
		holdUntilMs: exitClip ? Math.min( slideDurationMs, Math.max( 0, exitClip.startMs ) ) : 'slideEnd',
	};

	if ( enterClip ) {
		const dur = Math.max(
			MIN_CLIP_DURATION_MS,
			enterClip.keyframes.reduce( ( sum, k ) => sum + k.durationMs, 0 )
		);
		const lastKf = enterClip.keyframes[ enterClip.keyframes.length - 1 ];
		result.enter = {
			startMs: enterClip.startMs,
			durationMs: dur,
			easing: lastKf?.easing ?? 'power2.out',
		};
	}

	if ( exitClip ) {
		const dur = Math.max(
			MIN_CLIP_DURATION_MS,
			exitClip.keyframes.reduce( ( sum, k ) => sum + k.durationMs, 0 )
		);
		const lastKf = exitClip.keyframes[ exitClip.keyframes.length - 1 ];
		result.exit = {
			durationMs: dur,
			easing: lastKf?.easing ?? 'power2.in',
		};
	}

	return result;
}
