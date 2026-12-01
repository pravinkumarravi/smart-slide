import {
	useCallback,
	useEffect,
	useRef,
	useState,
} from '@wordpress/element';
import type {
	PointerEvent as ReactPointerEvent,
	ReactElement,
	ReactNode,
	WheelEvent as ReactWheelEvent,
} from 'react';
import { __ } from '@wordpress/i18n';
import { useEditorStore } from '../../../store';
import { Playhead } from './Playhead';
import { TimeRuler } from './TimeRuler';
import { TimelineToolbar } from './TimelineToolbar';
import { formatTimecode, pxToTime, timeToPx } from './timelineMath';
import './timeline.css';

interface TimelineDockProps {
	theme?: 'dark' | 'light';
	trackListSlot?: ReactNode;
	lanesSlot?: ReactNode;
}

export function TimelineDock( {
	theme = 'dark',
	trackListSlot,
	lanesSlot,
}: TimelineDockProps ): ReactElement | null {
	const timelineOpen = useEditorStore( ( s ) => s.panelState.timelineOpen );
	const timeline = useEditorStore( ( s ) => s.timeline );
	const currentTime = useEditorStore( ( s ) => s.currentTime );
	const activeSlide = useEditorStore( ( s ) =>
		s.doc.slides.find( ( slide ) => slide.id === s.activeSlideId )
	);

	const setTimelineState = useEditorStore( ( s ) => s.setTimelineState );
	const toggleTimeline = useEditorStore( ( s ) => s.toggleTimeline );
	const setCurrentTime = useEditorStore( ( s ) => s.setCurrentTime );

	const viewportRef = useRef< HTMLDivElement | null >( null );
	const [ ghostTimeMs, setGhostTimeMs ] = useState< number | null >( null );
	const [ zoomToast, setZoomToast ] = useState< string | null >( null );
	const [ spaceDown, setSpaceDown ] = useState( false );
	const [ isResizingDock, setIsResizingDock ] = useState( false );

	const panRef = useRef< { startX: number; startY: number; scrollLeft: number; scrollTop: number } | null >(
		null
	);

	const slideDuration = activeSlide?.duration ?? 6000;
	const totalWidthPx = Math.max( 800, timeToPx( slideDuration, timeline.zoom ) + 120 );

	useEffect( () => {
		const onKeyDown = ( e: KeyboardEvent ): void => {
			if ( e.code === 'Space' && ! ( e.target instanceof HTMLInputElement ) && ! ( e.target instanceof HTMLTextAreaElement ) ) {
				setSpaceDown( true );
			}
		};
		const onKeyUp = ( e: KeyboardEvent ): void => {
			if ( e.code === 'Space' ) {
				setSpaceDown( false );
			}
		};
		window.addEventListener( 'keydown', onKeyDown );
		window.addEventListener( 'keyup', onKeyUp );
		return () => {
			window.removeEventListener( 'keydown', onKeyDown );
			window.removeEventListener( 'keyup', onKeyUp );
		};
	}, [] );

	const showZoomToast = useCallback( ( zoomPxPerSec: number ): void => {
		setZoomToast( `${ Math.round( zoomPxPerSec ) } px/s` );
	}, [] );

	useEffect( () => {
		if ( ! zoomToast ) return;
		const t = setTimeout( () => setZoomToast( null ), 900 );
		return () => clearTimeout( t );
	}, [ zoomToast ] );

	const handleFitZoom = useCallback( (): void => {
		const vpWidth = viewportRef.current?.clientWidth ?? 700;
		const usable = Math.max( 200, vpWidth - 40 );
		const nextZoom = Math.min( 800, Math.max( 20, ( usable / slideDuration ) * 1000 ) );
		setTimelineState( { zoom: nextZoom, scrollX: 0 } );
		if ( viewportRef.current ) {
			viewportRef.current.scrollLeft = 0;
		}
		showZoomToast( nextZoom );
	}, [ slideDuration, setTimelineState, showZoomToast ] );

	const handleTopResizePointerDown = ( e: ReactPointerEvent< HTMLDivElement > ): void => {
		e.preventDefault();
		const startY = e.clientY;
		const startH = timeline.dockHeight;
		setIsResizingDock( true );

		const onMove = ( ev: PointerEvent ): void => {
			const maxH = Math.round( ( window.innerHeight || 900 ) * 0.6 );
			const nextH = Math.min( maxH, Math.max( 120, startH + ( startY - ev.clientY ) ) );
			setTimelineState( { dockHeight: nextH } );
		};

		const onUp = (): void => {
			setIsResizingDock( false );
			window.removeEventListener( 'pointermove', onMove );
			window.removeEventListener( 'pointerup', onUp );
		};

		window.addEventListener( 'pointermove', onMove );
		window.addEventListener( 'pointerup', onUp );
	};

	const handleSidebarResizePointerDown = ( e: ReactPointerEvent< HTMLDivElement > ): void => {
		e.preventDefault();
		const startX = e.clientX;
		const startW = timeline.trackListWidth;

		const onMove = ( ev: PointerEvent ): void => {
			const nextW = Math.min( 460, Math.max( 180, startW + ( ev.clientX - startX ) ) );
			setTimelineState( { trackListWidth: nextW } );
		};

		const onUp = (): void => {
			window.removeEventListener( 'pointermove', onMove );
			window.removeEventListener( 'pointerup', onUp );
		};

		window.addEventListener( 'pointermove', onMove );
		window.addEventListener( 'pointerup', onUp );
	};

	const handleWheel = ( e: ReactWheelEvent< HTMLDivElement > ): void => {
		if ( ! ( e.ctrlKey || e.metaKey ) ) return;
		e.preventDefault();
		const vp = viewportRef.current;
		if ( ! vp ) return;
		const rect = vp.getBoundingClientRect();
		const cursorOffsetPx = e.clientX - rect.left + vp.scrollLeft;
		const cursorTimeMs = pxToTime( cursorOffsetPx, timeline.zoom );
		const factor = e.deltaY < 0 ? 1.15 : 0.87;
		const nextZoom = Math.min( 800, Math.max( 20, timeline.zoom * factor ) );
		setTimelineState( { zoom: nextZoom } );
		showZoomToast( nextZoom );
		requestAnimationFrame( () => {
			if ( viewportRef.current ) {
				const newCursorPx = timeToPx( cursorTimeMs, nextZoom );
				viewportRef.current.scrollLeft = Math.max( 0, newCursorPx - ( e.clientX - rect.left ) );
			}
		} );
	};

	const handleViewportPointerDown = ( e: ReactPointerEvent< HTMLDivElement > ): void => {
		const isMiddle = e.button === 1;
		if ( ! ( isMiddle || ( spaceDown && e.button === 0 ) ) ) return;
		const vp = viewportRef.current;
		if ( ! vp ) return;
		e.preventDefault();
		panRef.current = {
			startX: e.clientX,
			startY: e.clientY,
			scrollLeft: vp.scrollLeft,
			scrollTop: vp.scrollTop,
		};
	};

	const handleViewportPointerMove = ( e: ReactPointerEvent< HTMLDivElement > ): void => {
		const pan = panRef.current;
		const vp = viewportRef.current;
		if ( pan && vp ) {
			vp.scrollLeft = pan.scrollLeft - ( e.clientX - pan.startX );
			vp.scrollTop = pan.scrollTop - ( e.clientY - pan.startY );
			return;
		}
		if ( vp ) {
			const rect = vp.getBoundingClientRect();
			const x = Math.max( 0, e.clientX - rect.left + vp.scrollLeft );
			const ms = Math.min( slideDuration, Math.max( 0, Math.round( pxToTime( x, timeline.zoom ) ) ) );
			setGhostTimeMs( ms );
		}
	};

	const handleViewportPointerUp = (): void => {
		panRef.current = null;
	};

	if ( ! timelineOpen ) {
		return null;
	}

	return (
		<section
			className={ `ss-tl-dock ${ theme === 'light' ? 'ss-tl-light' : '' }` }
			style={ { height: timeline.dockHeight } }
			aria-label={ __( 'Animation timeline dock', 'smart-slide' ) }
		>
			<div
				className={ `ss-tl-resize-top ${ isResizingDock ? 'is-dragging' : '' }` }
				onPointerDown={ handleTopResizePointerDown }
				onDoubleClick={ () => toggleTimeline( false ) }
				title={ __( 'Drag to resize, double-click to collapse', 'smart-slide' ) }
			/>

			<TimelineToolbar onFitZoom={ handleFitZoom } />

			<div className="ss-tl-body">
				<aside
					className="ss-tl-sidebar"
					style={ { width: timeline.trackListWidth } }
					aria-label={ __( 'Timeline tracks', 'smart-slide' ) }
				>
					<div className="ss-tl-sidebar-header">
						<span>{ __( 'Tracks', 'smart-slide' ) }</span>
						<span>{ formatTimecode( slideDuration ) }</span>
					</div>
					{ trackListSlot }
					<div
						className="ss-tl-sidebar-resize"
						onPointerDown={ handleSidebarResizePointerDown }
						title={ __( 'Drag to resize track list', 'smart-slide' ) }
					/>
				</aside>

				<div
					ref={ viewportRef }
					className="ss-tl-viewport"
					style={ { cursor: spaceDown ? 'grab' : undefined } }
					onWheel={ handleWheel }
					onScroll={ ( e ) =>
						setTimelineState( {
							scrollX: e.currentTarget.scrollLeft,
							scrollY: e.currentTarget.scrollTop,
						} )
					}
					onPointerDown={ handleViewportPointerDown }
					onPointerMove={ handleViewportPointerMove }
					onPointerUp={ handleViewportPointerUp }
					onPointerLeave={ () => {
						panRef.current = null;
						setGhostTimeMs( null );
					} }
				>
					<TimeRuler
						durationMs={ slideDuration }
						zoom={ timeline.zoom }
						totalWidthPx={ totalWidthPx }
						onJumpToTime={ setCurrentTime }
						onHoverTime={ setGhostTimeMs }
					/>

					<Playhead
						currentTimeMs={ Math.min( slideDuration, currentTime ) }
						durationMs={ slideDuration }
						zoom={ timeline.zoom }
						onScrub={ setCurrentTime }
					/>

					{ ghostTimeMs !== null && (
						<div
							className="ss-tl-ghost-playhead"
							style={ { transform: `translateX(${ timeToPx( ghostTimeMs, timeline.zoom ) }px)` } }
						>
							<span className="ss-tl-ghost-tooltip">
								{ formatTimecode( ghostTimeMs ) }
							</span>
						</div>
					) }

					{ lanesSlot ?? (
						<div
							className="ss-tl-lanes-placeholder"
							style={ { width: totalWidthPx } }
						/>
					) }
				</div>
			</div>

			{ zoomToast && <div className="ss-tl-zoom-toast">{ zoomToast }</div> }
		</section>
	);
}
