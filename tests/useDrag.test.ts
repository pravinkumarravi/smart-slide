import { createElement, createRoot } from '@wordpress/element';
import { act, type PointerEvent as ReactPointerEvent } from 'react';

( globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean } ).IS_REACT_ACT_ENVIRONMENT = true;
import {
	clampClip,
	formatTime,
	snapTime,
} from '../src/admin/components/timeline/timelineMath';
import { useDrag, type UseDragBindings, type UseDragOptions } from '../src/admin/components/timeline/useDrag';

function mountUseDrag< T >( options: UseDragOptions< T > ): {
	getBindings: () => UseDragBindings;
	unmount: () => void;
} {
	let currentBindings: UseDragBindings | null = null;
	const container = document.createElement( 'div' );
	document.body.appendChild( container );
	const root = createRoot( container );

	function Harness(): null {
		currentBindings = useDrag( options );
		return null;
	}

	act( () => {
		root.render( createElement( Harness ) );
	} );

	return {
		getBindings: () => currentBindings!,
		unmount: () => {
			act( () => {
				root.unmount();
			} );
			container.remove();
		},
	};
}

function makePointerEvent(
	overrides: Partial< {
		button: number;
		pointerId: number;
		clientX: number;
		clientY: number;
		shiftKey: boolean;
		altKey: boolean;
		ctrlKey: boolean;
		metaKey: boolean;
		setPointerCapture: jest.Mock;
		hasPointerCapture: jest.Mock;
		releasePointerCapture: jest.Mock;
	} > = {}
): ReactPointerEvent< HTMLElement > {
	const setPointerCapture = overrides.setPointerCapture ?? jest.fn();
	const hasPointerCapture = overrides.hasPointerCapture ?? jest.fn().mockReturnValue( true );
	const releasePointerCapture = overrides.releasePointerCapture ?? jest.fn();

	return {
		button: overrides.button ?? 0,
		pointerId: overrides.pointerId ?? 1,
		clientX: overrides.clientX ?? 100,
		clientY: overrides.clientY ?? 50,
		shiftKey: overrides.shiftKey ?? false,
		altKey: overrides.altKey ?? false,
		ctrlKey: overrides.ctrlKey ?? false,
		metaKey: overrides.metaKey ?? false,
		stopPropagation: jest.fn(),
		currentTarget: {
			setPointerCapture,
			hasPointerCapture,
			releasePointerCapture,
		} as unknown as HTMLElement,
	} as unknown as ReactPointerEvent< HTMLElement >;
}

describe( 'Timeline Drag Helpers & useDrag Hook (Phase A)', () => {
	test( '1. snapTime converts thresholdPx using zoomPxPerSec', () => {
		expect( snapTime( 940, [ 0, 1000, 2000 ], 10, 100 ) ).toEqual( {
			snappedMs: 1000,
			guideMs: 1000,
		} );
		expect( snapTime( 940, [ 0, 1000, 2000 ], 10, 200 ) ).toEqual( {
			snappedMs: 940,
			guideMs: null,
		} );
	} );

	test( '2. clampClip enforces min 50ms duration and slideDuration bounds', () => {
		expect( clampClip( -40, 20, 6000 ) ).toEqual( {
			startMs: 0,
			durationMs: 50,
			clampedToSlideEnd: false,
		} );
		expect( clampClip( 5800, 500, 6000 ) ).toEqual( {
			startMs: 5500,
			durationMs: 500,
			clampedToSlideEnd: true,
		} );
	} );

	test( '3. formatTime formats MM:SS:CS', () => {
		expect( formatTime( 2430 ) ).toBe( '00:02:43' );
	} );

	test( '4. useDrag captures pointer, batches move via rAF, and commits once on pointerup', () => {
		const rafQueue: FrameRequestCallback[] = [];
		const origRaf = global.requestAnimationFrame;
		const origCancel = global.cancelAnimationFrame;
		global.requestAnimationFrame = ( cb: FrameRequestCallback ): number => {
			rafQueue.push( cb );
			return rafQueue.length;
		};
		global.cancelAnimationFrame = jest.fn();

		const onStart = jest.fn( () => ( { initialStartMs: 500 } ) );
		const onMove = jest.fn();
		const onEnd = jest.fn();

		const mounted = mountUseDrag( { onStart, onMove, onEnd } );

		const downEv = makePointerEvent( { clientX: 100, pointerId: 7 } );
		act( () => {
			mounted.getBindings().onPointerDown( downEv );
		} );
		expect( downEv.currentTarget.setPointerCapture ).toHaveBeenCalledWith( 7 );
		expect( onStart ).toHaveBeenCalledTimes( 1 );

		act( () => {
			mounted.getBindings().onPointerMove( makePointerEvent( { clientX: 130, pointerId: 7 } ) );
			mounted.getBindings().onPointerMove(
				makePointerEvent( { clientX: 165, pointerId: 7, altKey: true } )
			);
		} );
		expect( onMove ).not.toHaveBeenCalled();

		act( () => {
			rafQueue[ rafQueue.length - 1 ]( 16 );
		} );
		expect( onMove ).toHaveBeenCalledTimes( 1 );
		expect( onMove.mock.calls[ 0 ][ 0 ].deltaX ).toBe( 65 );
		expect( onMove.mock.calls[ 0 ][ 0 ].modifiers.altKey ).toBe( true );
		expect( onMove.mock.calls[ 0 ][ 1 ] ).toEqual( { initialStartMs: 500 } );

		const upEv = makePointerEvent( { clientX: 180, pointerId: 7 } );
		act( () => {
			mounted.getBindings().onPointerUp( upEv );
		} );
		expect( onEnd ).toHaveBeenCalledTimes( 1 );
		expect( onEnd.mock.calls[ 0 ][ 0 ].deltaX ).toBe( 80 );
		expect( upEv.currentTarget.releasePointerCapture ).toHaveBeenCalledWith( 7 );

		mounted.unmount();
		global.requestAnimationFrame = origRaf;
		global.cancelAnimationFrame = origCancel;
	} );

	test( '5. useDrag aborts when onStart returns false and invokes onCancel on pointercancel', () => {
		const onEnd = jest.fn();
		const onCancel = jest.fn();
		const blocked = mountUseDrag( { onStart: () => false, onEnd } );
		act( () => {
			blocked.getBindings().onPointerDown( makePointerEvent( { clientX: 50 } ) );
			blocked.getBindings().onPointerUp( makePointerEvent( { clientX: 90 } ) );
		} );
		expect( onEnd ).not.toHaveBeenCalled();
		blocked.unmount();

		const cancellable = mountUseDrag( { onCancel } );
		act( () => {
			cancellable.getBindings().onPointerDown( makePointerEvent( { pointerId: 3 } ) );
			cancellable.getBindings().onPointerCancel( makePointerEvent( { pointerId: 3 } ) );
		} );
		expect( onCancel ).toHaveBeenCalledTimes( 1 );
		cancellable.unmount();
	} );
} );
