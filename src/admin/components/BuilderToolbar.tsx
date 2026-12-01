import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import type { DeviceKey, DeviceSize, Layer, LayerType, Slide } from '../../types/smart-slide';
import type { InspectorTab } from './BuilderInspector';

interface BuilderToolbarProps {
	slides: Slide[];
	activeSlideIdx: number;
	activeSlide: Slide;
	activeLayer: Layer | null;
	activeTab: InspectorTab;
	device: DeviceKey;
	dim: DeviceSize;
	zoom: number;
	showGrid: boolean;
	canUndo: boolean;
	canRedo: boolean;
	onBack: () => void;
	onSelectSlide: ( idx: number ) => void;
	onAddSlide: () => void;
	onDuplicateSlide: () => void;
	onDeleteSlide: () => void;
	onRenameSlide: ( title: string ) => void;
	onAddLayer: ( type: LayerType ) => void;
	onRenameLayer: ( alias: string ) => void;
	onDuplicateLayer: () => void;
	onDeleteLayer: () => void;
	onToggleLock: () => void;
	onToggleVisibility: () => void;
	onMoveZ: ( delta: number ) => void;
	onUndo: () => void;
	onRedo: () => void;
	onToggleGrid: () => void;
	onChangeZoom: ( zoom: number ) => void;
	onChangeDevice: ( dev: DeviceKey ) => void;
	onShowHelp: () => void;
}

export default function BuilderToolbar( props: BuilderToolbarProps ) {
	const {
		slides,
		activeSlideIdx,
		activeSlide,
		activeLayer,
		activeTab,
		device,
		dim,
		zoom,
		showGrid,
		canUndo,
		canRedo,
	} = props;

	const [ wpMenuOpen, setWpMenuOpen ] = useState( false );

	useEffect( () => {
		document.body.classList.toggle( 'ss-wp-menu-open', wpMenuOpen );
		return () => {
			document.body.classList.remove( 'ss-wp-menu-open' );
		};
	}, [ wpMenuOpen ] );

	const deviceIcon =
		device === 'n'
			? 'laptop'
			: device === 't'
				? 'tablet_mac'
				: device === 'm'
					? 'phone_iphone'
					: 'desktop_windows';

	return (
		<div id="main_hor_toolbar">
			<button
				type="button"
				id="rb_editor_logo"
				className={ wpMenuOpen ? 'is-active' : '' }
				onClick={ () => setWpMenuOpen( ( v ) => ! v ) }
				aria-label={ __( 'Toggle WordPress side menu', 'smart-slide' ) }
				aria-expanded={ wpMenuOpen }
				title={ __( 'Toggle WordPress side menu', 'smart-slide' ) }
			>
				<span className="dashicons dashicons-wordpress-alt" />
			</button>

			<button type="button" className="toolbar_btn" onClick={ props.onBack }>
				<i className="material-icons">view_module</i>
				<span>{ __( 'Back', 'smart-slide' ) }</span>
			</button>

			<div className="toolbar_btn tool_drop">
				<i className="material-icons">burst_mode</i>
				<span>{ __( 'Slides', 'smart-slide' ) }</span>
				<div className="tool_dd_wrap">
					<div className="toolbar_listelement" onClick={ props.onAddSlide }><i className="material-icons">add</i> { __( 'Add Blank Slide', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ props.onDuplicateSlide }><i className="material-icons">content_copy</i> { __( 'Duplicate Slide', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ props.onDeleteSlide }><i className="material-icons">delete</i> { __( 'Delete Slide', 'smart-slide' ) }</div>
					{ slides.map( ( s, i ) => (
						<div
							key={ i }
							className={ `toolbar_listelement ${ i === activeSlideIdx ? 'is-active' : '' }` }
							onClick={ () => props.onSelectSlide( i ) }
						>
							<span>#{ i + 1 } { s.params?.title || `Slide ${ i + 1 }` }</span>
						</div>
					) ) }
				</div>
			</div>

			<div className="toolbar_btn tool_drop">
				<i className="material-icons">library_add</i>
				<span>{ __( 'Add Layer', 'smart-slide' ) }</span>
				<div className="tool_dd_wrap">
					<div className="toolbar_listelement" onClick={ () => props.onAddLayer( 'text' ) }><i className="material-icons">title</i> { __( 'Text', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ () => props.onAddLayer( 'image' ) }><i className="material-icons">filter_hdr</i> { __( 'Image', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ () => props.onAddLayer( 'button' ) }><i className="material-icons">radio_button_checked</i> { __( 'Button', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ () => props.onAddLayer( 'shape' ) }><i className="material-icons">crop_landscape</i> { __( 'Shape', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ () => props.onAddLayer( 'video' ) }><i className="material-icons">live_tv</i> { __( 'Video', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ () => props.onAddLayer( 'audio' ) }><i className="material-icons">audiotrack</i> { __( 'Audio', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ () => props.onAddLayer( 'svg' ) }><i className="material-icons">filter_drama</i> { __( 'Icon / SVG', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ () => props.onAddLayer( 'row' ) }><i className="material-icons">reorder</i> { __( 'Row', 'smart-slide' ) }</div>
					<div className="toolbar_listelement" onClick={ () => props.onAddLayer( 'group' ) }><i className="material-icons">format_shapes</i> { __( 'Group', 'smart-slide' ) }</div>
				</div>
			</div>

			{ ( activeTab === 'module' || activeTab === 'nav' ) && (
				<div className="ss-toolbar-context">
					<i className="material-icons">{ deviceIcon }</i>
					<span>{ dim.width }px</span>
					<span>&times;</span>
					<span>{ dim.height }px</span>
				</div>
			) }

			{ activeTab === 'slide' && (
				<div className="ss-toolbar-layer-bar">
					<i className="material-icons" style={ { marginRight: 4 } }>burst_mode</i>
					<input
						type="text"
						className="ss-toolbar-input"
						value={ activeSlide.params?.title || '' }
						onChange={ ( e ) => props.onRenameSlide( e.target.value ) }
					/>
					<button type="button" className="toolbar_btn" onClick={ props.onDuplicateSlide } title={ __( 'Duplicate Slide', 'smart-slide' ) }><i className="material-icons">content_copy</i></button>
					<button type="button" className="toolbar_btn" onClick={ props.onDeleteSlide } title={ __( 'Delete Slide', 'smart-slide' ) }><i className="material-icons">delete</i></button>
				</div>
			) }

			{ activeTab === 'layer' && (
				<div className="ss-toolbar-layer-bar">
					<input
						type="text"
						className="ss-toolbar-input"
						value={ activeLayer?.alias || '' }
						disabled={ ! activeLayer }
						placeholder={ __( 'No Layers Selected', 'smart-slide' ) }
						onChange={ ( e ) => props.onRenameLayer( e.target.value ) }
					/>
					<button type="button" className="toolbar_btn" onClick={ props.onDuplicateLayer } disabled={ ! activeLayer } title={ __( 'Duplicate Layer', 'smart-slide' ) }><i className="material-icons">content_copy</i></button>
					<button type="button" className="toolbar_btn" onClick={ props.onDeleteLayer } disabled={ ! activeLayer } title={ __( 'Delete Layer', 'smart-slide' ) }><i className="material-icons">delete</i></button>
					<button type="button" className="toolbar_btn" onClick={ props.onToggleLock } disabled={ ! activeLayer } title={ __( 'Lock / Unlock', 'smart-slide' ) }>
						<i className="material-icons">{ activeLayer?.locked ? 'lock' : 'lock_open' }</i>
					</button>
					<button type="button" className="toolbar_btn" onClick={ props.onToggleVisibility } disabled={ ! activeLayer } title={ __( 'Show / Hide', 'smart-slide' ) }>
						<i className="material-icons">{ activeLayer?.hiddenInEditor ? 'visibility_off' : 'visibility' }</i>
					</button>
					<button type="button" className="toolbar_btn" onClick={ () => props.onMoveZ( -1 ) } disabled={ ! activeLayer } title={ __( 'Send Backward', 'smart-slide' ) }><i className="material-icons">arrow_drop_down</i></button>
					<button type="button" className="toolbar_btn" onClick={ () => props.onMoveZ( 1 ) } disabled={ ! activeLayer } title={ __( 'Bring Forward', 'smart-slide' ) }><i className="material-icons">arrow_drop_up</i></button>
				</div>
			) }

			<div className="ss-toolbar-right">
				<button type="button" className="toolbar_btn" onClick={ props.onShowHelp } title={ __( 'Help', 'smart-slide' ) }>
					<i className="material-icons">help_outline</i>
				</button>

				<div className="toolbar_btn tool_drop ss-zoom-btn" title={ __( 'Zoom', 'smart-slide' ) }>
					<i className="material-icons">search</i>
					<span className="ss-zoom-label">{ Math.round( zoom * 100 ) }%</span>
					<div className="tool_dd_wrap" style={ { left: 'auto', right: 0, minWidth: 110 } }>
						{ [ 0.5, 0.75, 1, 1.25 ].map( ( z ) => (
							<div key={ z } className={ `toolbar_listelement ${ zoom === z ? 'is-active' : '' }` } onClick={ () => props.onChangeZoom( z ) }>
								{ Math.round( z * 100 ) }%
							</div>
						) ) }
					</div>
				</div>

				<button type="button" className="toolbar_btn" onClick={ props.onToggleGrid } title={ __( 'Toggle Grid Guides', 'smart-slide' ) }>
					<i className="material-icons" style={ { transform: 'scaleX(-1)' } }>near_me</i>
				</button>

				<button type="button" className="toolbar_btn" onClick={ props.onUndo } disabled={ ! canUndo } title={ __( 'Undo', 'smart-slide' ) }>
					<i className="material-icons">replay</i>
				</button>

				<div className="toolbar_btn tool_drop" title={ __( 'Responsive View', 'smart-slide' ) }>
					<i className="material-icons">{ deviceIcon }</i>
					<div className="tool_dd_wrap" style={ { left: 'auto', right: 0, minWidth: 150 } }>
						{ ( [
							[ 'd', 'desktop_windows', 'Desktop' ],
							[ 'n', 'laptop', 'Notebook' ],
							[ 't', 'tablet_mac', 'Tablet' ],
							[ 'm', 'phone_iphone', 'Mobile' ],
						] as [ DeviceKey, string, string ][] ).map( ( [ key, icon, label ] ) => (
							<div key={ key } className={ `toolbar_listelement ${ device === key ? 'is-active' : '' }` } onClick={ () => props.onChangeDevice( key ) }>
								<i className="material-icons">{ icon }</i> { label }
							</div>
						) ) }
					</div>
				</div>
			</div>
		</div>
	);
}
