import { useState } from '@wordpress/element';
import type { ReactElement } from 'react';
import { __ } from '@wordpress/i18n';
import { useEditorStore, type PlaybackRate, type TimelineFilter } from '../../../store';
import {
	CloseIcon,
	FolderGroupIcon,
	LayersIcon,
	ListDensityIcon,
	LoopIcon,
	MagnetIcon,
	MarqueeIcon,
	PauseIcon,
	PlayIcon,
	StopwatchIcon,
	ZoomInIcon,
	ZoomOutIcon,
} from './icons';

interface TimelineToolbarProps {
	onFitZoom: () => void;
}

export function TimelineToolbar( { onFitZoom }: TimelineToolbarProps ): ReactElement {
	const [ timingOpen, setTimingOpen ] = useState( false );
	const [ staggerMs, setStaggerMs ] = useState( 150 );

	const layersDockOpen = useEditorStore( ( s ) => s.panelState.openDocks.layers );
	const selectionCount = useEditorStore( ( s ) => s.selection.length );
	const isPlaying = useEditorStore( ( s ) => s.isPlaying );
	const timeline = useEditorStore( ( s ) => s.timeline );

	const toggleDock = useEditorStore( ( s ) => s.toggleDock );
	const toggleTimeline = useEditorStore( ( s ) => s.toggleTimeline );
	const groupLayers = useEditorStore( ( s ) => s.groupLayers );
	const setIsPlaying = useEditorStore( ( s ) => s.setIsPlaying );
	const setTimelineState = useEditorStore( ( s ) => s.setTimelineState );
	const startAtSameTime = useEditorStore( ( s ) => s.startAtSameTime );
	const staggerSelectedClips = useEditorStore( ( s ) => s.staggerSelectedClips );

	return (
		<div className="ss-tl-toolbar" role="toolbar" aria-label={ __( 'Timeline controls', 'smart-slide' ) }>
			<div className="ss-tl-toolbar-group">
				<button
					type="button"
					className={ `ss-tl-icon-btn ${ layersDockOpen ? 'is-active' : '' }` }
					onClick={ () => toggleDock( 'layers' ) }
					aria-label={ __( 'Toggle layers panel', 'smart-slide' ) }
					aria-pressed={ layersDockOpen }
					title={ __( 'Toggle layers panel', 'smart-slide' ) }
				>
					<LayersIcon />
				</button>

				<button
					type="button"
					className={ `ss-tl-icon-btn ${ timeline.rowHeight === 28 ? 'is-active' : '' }` }
					onClick={ () =>
						setTimelineState( { rowHeight: timeline.rowHeight === 36 ? 28 : 36 } )
					}
					aria-label={ __( 'Toggle compact row height', 'smart-slide' ) }
					aria-pressed={ timeline.rowHeight === 28 }
					title={ __( 'Compact / standard row height', 'smart-slide' ) }
				>
					<ListDensityIcon />
				</button>

				<button
					type="button"
					className="ss-tl-icon-btn"
					disabled={ selectionCount === 0 }
					onClick={ () => groupLayers() }
					aria-label={ __( 'Group selected layers', 'smart-slide' ) }
					title={ __( 'Group selected layers', 'smart-slide' ) }
				>
					<FolderGroupIcon />
				</button>

				<button
					type="button"
					className={ `ss-tl-icon-btn ${ timeline.marqueeMode ? 'is-active' : '' }` }
					onClick={ () => setTimelineState( { marqueeMode: ! timeline.marqueeMode } ) }
					aria-label={ __( 'Marquee multi-select clips', 'smart-slide' ) }
					aria-pressed={ timeline.marqueeMode }
					title={ __( 'Marquee multi-select mode', 'smart-slide' ) }
				>
					<MarqueeIcon />
				</button>

				<button
					type="button"
					className={ `ss-tl-icon-btn ${ timeline.snapEnabled ? 'is-active' : '' }` }
					onClick={ () => setTimelineState( { snapEnabled: ! timeline.snapEnabled } ) }
					aria-label={ __( 'Toggle timeline snapping', 'smart-slide' ) }
					aria-pressed={ timeline.snapEnabled }
					title={ __( 'Snap to playhead, ticks & clips', 'smart-slide' ) }
				>
					<MagnetIcon />
				</button>

				<button
					type="button"
					className={ `ss-tl-icon-btn ${ timingOpen ? 'is-active' : '' }` }
					onClick={ () => setTimingOpen( ( v ) => ! v ) }
					aria-label={ __( 'Timing and ripple tools', 'smart-slide' ) }
					aria-expanded={ timingOpen }
					title={ __( 'Playback speed & ripple tools', 'smart-slide' ) }
				>
					<StopwatchIcon />
				</button>

				{ timingOpen && (
					<div className="ss-tl-popover" role="dialog" aria-label={ __( 'Timing options', 'smart-slide' ) }>
						<div className="ss-tl-popover-row">
							<span>{ __( 'Speed', 'smart-slide' ) }</span>
							<select
								className="ss-tl-select"
								aria-label={ __( 'Playback speed', 'smart-slide' ) }
								value={ timeline.playbackRate }
								onChange={ ( e ) =>
									setTimelineState( {
										playbackRate: Number( e.target.value ) as PlaybackRate,
									} )
								}
							>
								<option value={ 0.25 }>0.25x</option>
								<option value={ 0.5 }>0.5x</option>
								<option value={ 1 }>1x</option>
								<option value={ 2 }>2x</option>
							</select>
						</div>
						<button
							type="button"
							className="ss-tl-popover-action"
							onClick={ () => {
								startAtSameTime();
								setTimingOpen( false );
							} }
						>
							{ __( 'Start selected at same time', 'smart-slide' ) }
						</button>
						<div className="ss-tl-popover-row">
							<input
								type="number"
								className="ss-tl-search"
								style={ { width: 70 } }
								value={ staggerMs }
								min={ 0 }
								step={ 50 }
								aria-label={ __( 'Stagger step in ms', 'smart-slide' ) }
								onChange={ ( e ) => setStaggerMs( Math.max( 0, Number( e.target.value ) ) ) }
							/>
							<button
								type="button"
								className="ss-tl-popover-action"
								onClick={ () => {
									staggerSelectedClips( staggerMs );
									setTimingOpen( false );
								} }
							>
								{ __( 'Stagger (ms)', 'smart-slide' ) }
							</button>
						</div>
					</div>
				) }

				<button
					type="button"
					className={ `ss-tl-icon-btn ${ isPlaying ? 'is-active' : '' }` }
					onClick={ () => setIsPlaying( ! isPlaying ) }
					aria-label={ isPlaying ? __( 'Pause', 'smart-slide' ) : __( 'Play', 'smart-slide' ) }
					title={ isPlaying ? __( 'Pause (Space)', 'smart-slide' ) : __( 'Play (Space)', 'smart-slide' ) }
				>
					{ isPlaying ? <PauseIcon /> : <PlayIcon /> }
				</button>

				<button
					type="button"
					className={ `ss-tl-icon-btn ${ timeline.loop ? 'is-active' : '' }` }
					onClick={ () => setTimelineState( { loop: ! timeline.loop } ) }
					aria-label={ __( 'Toggle loop playback', 'smart-slide' ) }
					aria-pressed={ timeline.loop }
					title={ __( 'Loop playback', 'smart-slide' ) }
				>
					<LoopIcon />
				</button>

				<button
					type="button"
					className={ `ss-tl-chip-btn ${ timeline.timelineMode === 'preview-loop' ? 'is-preview' : '' }` }
					onClick={ () =>
						setTimelineState( {
							timelineMode: timeline.timelineMode === 'edit' ? 'preview-loop' : 'edit',
						} )
					}
					aria-label={ __( 'Switch timeline mode', 'smart-slide' ) }
					title={ __( 'Switch between Edit and Preview-loop mode', 'smart-slide' ) }
				>
					{ timeline.timelineMode === 'edit'
						? __( 'Edit', 'smart-slide' )
						: __( 'Preview-loop', 'smart-slide' ) }
				</button>
			</div>

			<div className="ss-tl-toolbar-group">
				<select
					className="ss-tl-select"
					aria-label={ __( 'Filter tracks', 'smart-slide' ) }
					value={ timeline.filter }
					onChange={ ( e ) =>
						setTimelineState( { filter: e.target.value as TimelineFilter } )
					}
				>
					<option value="all">{ __( 'All layers', 'smart-slide' ) }</option>
					<option value="selected">{ __( 'Selected', 'smart-slide' ) }</option>
					<option value="animated">{ __( 'Animated', 'smart-slide' ) }</option>
				</select>

				<input
					type="search"
					className="ss-tl-search"
					placeholder={ __( 'Search tracks…', 'smart-slide' ) }
					aria-label={ __( 'Search tracks', 'smart-slide' ) }
					value={ timeline.search }
					onChange={ ( e ) => setTimelineState( { search: e.target.value } ) }
				/>

				<button
					type="button"
					className="ss-tl-icon-btn"
					onClick={ () => setTimelineState( { zoom: timeline.zoom * 0.8 } ) }
					aria-label={ __( 'Zoom out timeline', 'smart-slide' ) }
					title={ __( 'Zoom out', 'smart-slide' ) }
				>
					<ZoomOutIcon />
				</button>

				<button
					type="button"
					className="ss-tl-chip-btn"
					onClick={ onFitZoom }
					aria-label={ __( 'Fit timeline to slide duration', 'smart-slide' ) }
					title={ __( 'Fit to slide', 'smart-slide' ) }
				>
					{ Math.round( timeline.zoom ) }px/s
				</button>

				<button
					type="button"
					className="ss-tl-icon-btn"
					onClick={ () => setTimelineState( { zoom: timeline.zoom * 1.25 } ) }
					aria-label={ __( 'Zoom in timeline', 'smart-slide' ) }
					title={ __( 'Zoom in', 'smart-slide' ) }
				>
					<ZoomInIcon />
				</button>

				<button
					type="button"
					className="ss-tl-icon-btn"
					onClick={ () => toggleTimeline( false ) }
					aria-label={ __( 'Collapse timeline dock', 'smart-slide' ) }
					title={ __( 'Collapse timeline', 'smart-slide' ) }
				>
					<CloseIcon />
				</button>
			</div>
		</div>
	);
}
