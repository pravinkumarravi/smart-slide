import { useCallback, useRef } from '@wordpress/element';
import type { PointerEvent as ReactPointerEvent } from 'react';

export interface DragModifiers {
	shiftKey: boolean;
	altKey: boolean;
	ctrlKey: boolean;
	metaKey: boolean;
}

export interface DragSessionState {
	pointerId: number;
	startX: number;
	startY: number;
	currentX: number;
	currentY: number;
	deltaX: number;
	deltaY: number;
	modifiers: DragModifiers;
}

export interface UseDragOptions< TContext = undefined > {
	onStart?: ( session: DragSessionState, e: ReactPointerEvent< HTMLElement > ) => TContext | false;
	onMove?: ( session: DragSessionState, ctx: TContext ) => void;
	onEnd?: ( session: DragSessionState, ctx: TContext ) => void;
	onCancel?: ( session: DragSessionState, ctx: TContext ) => void;
}

export interface UseDragBindings {
	onPointerDown: ( e: ReactPointerEvent< HTMLElement > ) => void;
	onPointerMove: ( e: ReactPointerEvent< HTMLElement > ) => void;
	onPointerUp: ( e: ReactPointerEvent< HTMLElement > ) => void;
	onPointerCancel: ( e: ReactPointerEvent< HTMLElement > ) => void;
}

function readModifiers( e: ReactPointerEvent< HTMLElement > ): DragModifiers {
	return {
		shiftKey: e.shiftKey,
		altKey: e.altKey,
		ctrlKey: e.ctrlKey,
		metaKey: e.metaKey,
	};
}

/**
 * Central Pointer Events + setPointerCapture + requestAnimationFrame drag hook.
 * Keeps drag state in refs so 60fps pointermove updates never trigger React re-renders;
 * commits once on pointerup.
 */
export function useDrag< TContext = undefined >(
	options: UseDragOptions< TContext >
): UseDragBindings {
	const optionsRef = useRef( options );
	optionsRef.current = options;

	const activeRef = useRef< {
		session: DragSessionState;
		ctx: TContext;
		rafId: number | null;
	} | null >( null );

	const onPointerDown = useCallback( ( e: ReactPointerEvent< HTMLElement > ) => {
		if ( e.button !== 0 ) return;
		e.stopPropagation();

		const session: DragSessionState = {
			pointerId: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			currentX: e.clientX,
			currentY: e.clientY,
			deltaX: 0,
			deltaY: 0,
			modifiers: readModifiers( e ),
		};

		const startResult = optionsRef.current.onStart?.( session, e );
		if ( startResult === false ) {
			return;
		}

		if ( typeof e.currentTarget.setPointerCapture === 'function' ) {
			try {
				e.currentTarget.setPointerCapture( e.pointerId );
			} catch {
				// Ignore capture errors in synthetic test environments.
			}
		}

		activeRef.current = {
			session,
			ctx: startResult as TContext,
			rafId: null,
		};
	}, [] );

	const onPointerMove = useCallback( ( e: ReactPointerEvent< HTMLElement > ) => {
		const active = activeRef.current;
		if ( ! active || active.session.pointerId !== e.pointerId ) return;

		active.session.currentX = e.clientX;
		active.session.currentY = e.clientY;
		active.session.deltaX = e.clientX - active.session.startX;
		active.session.deltaY = e.clientY - active.session.startY;
		active.session.modifiers = readModifiers( e );

		if ( active.rafId !== null ) {
			cancelAnimationFrame( active.rafId );
		}
		active.rafId = requestAnimationFrame( () => {
			const current = activeRef.current;
			if ( ! current ) return;
			current.rafId = null;
			optionsRef.current.onMove?.( current.session, current.ctx );
		} );
	}, [] );

	const finish = useCallback(
		( e: ReactPointerEvent< HTMLElement >, cancelled: boolean ) => {
			const active = activeRef.current;
			if ( ! active || active.session.pointerId !== e.pointerId ) return;

			if ( active.rafId !== null ) {
				cancelAnimationFrame( active.rafId );
			}

			active.session.currentX = e.clientX;
			active.session.currentY = e.clientY;
			active.session.deltaX = e.clientX - active.session.startX;
			active.session.deltaY = e.clientY - active.session.startY;
			active.session.modifiers = readModifiers( e );

			if (
				typeof e.currentTarget.hasPointerCapture === 'function' &&
				e.currentTarget.hasPointerCapture( e.pointerId )
			) {
				e.currentTarget.releasePointerCapture( e.pointerId );
			}

			activeRef.current = null;
			if ( cancelled ) {
				optionsRef.current.onCancel?.( active.session, active.ctx );
			} else {
				optionsRef.current.onEnd?.( active.session, active.ctx );
			}
		},
		[]
	);

	const onPointerUp = useCallback(
		( e: ReactPointerEvent< HTMLElement > ) => finish( e, false ),
		[ finish ]
	);

	const onPointerCancel = useCallback(
		( e: ReactPointerEvent< HTMLElement > ) => finish( e, true ),
		[ finish ]
	);

	return {
		onPointerDown,
		onPointerMove,
		onPointerUp,
		onPointerCancel,
	};
}
