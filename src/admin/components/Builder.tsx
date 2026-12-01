import type { CSSProperties } from 'react';
import { useCallback, useEffect, useState } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { __ } from '@wordpress/i18n';
import type {
	BootstrapData,
	DeviceKey,
	Layer,
	LayerType,
	NavSettings,
	Slide,
	SlideParams,
	Slider,
	SliderParams,
} from '../../types/smart-slide';
import BuilderToolbar from './BuilderToolbar';
import BuilderStage from './BuilderStage';
import BuilderInspector, { InspectorTab } from './BuilderInspector';
import BuilderTimeline from './BuilderTimeline';

interface BuilderProps {
	sliderId: number;
	bootstrap: BootstrapData;
	onBack: () => void;
}

export default function Builder( { sliderId, bootstrap, onBack }: BuilderProps ) {
	const [ slider, setSlider ] = useState<Slider | null>( null );
	const [ slides, setSlides ] = useState<Slide[]>( [] );
	const [ activeSlideIdx, setActiveSlideIdx ] = useState<number>( 0 );
	const [ selectedLayerIdx, setSelectedLayerIdx ] = useState<number>( -1 );
	const [ device, setDevice ] = useState<DeviceKey>( 'd' );
	const [ tab, setTab ] = useState<InspectorTab>( 'module' );
	const [ zoom, setZoom ] = useState<number>( 1 );
	const [ showGrid, setShowGrid ] = useState<boolean>( false );
	const [ history, setHistory ] = useState<Slide[][]>( [] );
	const [ future, setFuture ] = useState<Slide[][]>( [] );
	const [ saving, setSaving ] = useState<boolean>( false );
	const [ toast, setToast ] = useState<string>( '' );
	const [ previewOpen, setPreviewOpen ] = useState<boolean>( false );

	// Hide WordPress Admin Sidebar & Admin Bar while in Visual Builder (1:1 RevSlider parity).
	useEffect( () => {
		document.body.classList.add( 'ss-builder-mode' );
		return () => {
			document.body.classList.remove( 'ss-builder-mode' );
		};
	}, [] );

	const notify = ( msg: string ) => {
		setToast( msg );
		setTimeout( () => setToast( '' ), 2400 );
	};

	useEffect( () => {
		apiFetch<{ slider: Slider; slides: Slide[] }>( { path: `/smart-slide/v1/sliders/${ sliderId }` } ).then( ( res ) => {
			if ( res?.slider ) {
				setSlider( res.slider );
				setSlides(
					res.slides?.length
						? res.slides
						: [ { id: 0, params: { title: 'Slide 1', bgType: 'transparent', bgColor: 'transparent' }, layers: [] } ]
				);
			}
		} );
	}, [ sliderId ] );

	const pushHistory = useCallback(
		( nextSlides: Slide[] ) => {
			setHistory( ( h ) => [ ...h.slice( -29 ), JSON.parse( JSON.stringify( slides ) ) ] );
			setFuture( [] );
			setSlides( nextSlides );
		},
		[ slides ]
	);

	const undo = () => {
		if ( ! history.length ) return;
		const prev = history[ history.length - 1 ];
		setFuture( ( f ) => [ JSON.parse( JSON.stringify( slides ) ), ...f ] );
		setHistory( ( h ) => h.slice( 0, -1 ) );
		setSlides( prev );
	};

	const redo = () => {
		if ( ! future.length ) return;
		const next = future[ 0 ];
		setHistory( ( h ) => [ ...h, JSON.parse( JSON.stringify( slides ) ) ] );
		setFuture( ( f ) => f.slice( 1 ) );
		setSlides( next );
	};

	const activeSlide: Slide = slides[ activeSlideIdx ] || { id: 0, params: { title: 'Slide 1', bgType: 'color', bgColor: '#1e3a8a' }, layers: [] };
	const activeLayer: Layer | null = activeSlide.layers?.[ selectedLayerIdx ] || null;

	const updateSliderParam = <K extends keyof SliderParams>( key: K, value: SliderParams[ K ] ) => {
		setSlider( ( prev ) => ( prev ? { ...prev, params: { ...prev.params, [ key ]: value } } : prev ) );
	};

	const updateSize = ( dev: DeviceKey, axis: 'width' | 'height', val: number ) => {
		setSlider( ( prev ) =>
			prev
				? {
						...prev,
						params: {
							...prev.params,
							sizes: { ...prev.params.sizes, [ dev ]: { ...prev.params.sizes[ dev ], [ axis ]: val } },
						},
				  }
				: prev
		);
	};

	const updateNav = <K extends keyof NavSettings>( key: K, val: boolean ) => {
		setSlider( ( prev ) =>
			prev ? { ...prev, params: { ...prev.params, nav: { ...prev.params.nav, [ key ]: val } } } : prev
		);
	};

	const updateSlideParam = <K extends keyof SlideParams>( key: K, val: SlideParams[ K ] ) => {
		pushHistory(
			slides.map( ( s, i ) => ( i === activeSlideIdx ? { ...s, params: { ...s.params, [ key ]: val } } : s ) )
		);
	};

	const updateLayer = ( patch: Partial<Layer>, recordHistory = true, targetIdx = selectedLayerIdx ) => {
		if ( targetIdx < 0 ) return;
		const next = slides.map( ( s, i ) => {
			if ( i !== activeSlideIdx ) return s;
			const layers = s.layers.map( ( l, li ) => ( li === targetIdx ? { ...l, ...patch } : l ) );
			return { ...s, layers };
		} );
		if ( recordHistory ) pushHistory( next );
		else setSlides( next );
	};

	const addSlide = () => {
		const next: Slide[] = [
			...slides,
			{ id: 0, params: { title: `Slide ${ slides.length + 1 }`, bgType: 'transparent', bgColor: 'transparent' }, layers: [] },
		];
		pushHistory( next );
		setActiveSlideIdx( next.length - 1 );
		setSelectedLayerIdx( -1 );
	};

	const duplicateSlide = () => {
		const copy: Slide = JSON.parse( JSON.stringify( activeSlide ) );
		copy.id = 0;
		copy.params.title = `${ copy.params?.title || 'Slide' } Copy`;
		const next = [ ...slides.slice( 0, activeSlideIdx + 1 ), copy, ...slides.slice( activeSlideIdx + 1 ) ];
		pushHistory( next );
		setActiveSlideIdx( activeSlideIdx + 1 );
		setSelectedLayerIdx( -1 );
	};

	const deleteSlide = () => {
		if ( slides.length <= 1 ) return;
		pushHistory( slides.filter( ( _, i ) => i !== activeSlideIdx ) );
		setActiveSlideIdx( Math.max( 0, activeSlideIdx - 1 ) );
		setSelectedLayerIdx( -1 );
	};

	const addLayer = ( type: LayerType ) => {
		const layers = activeSlide.layers || [];
		const newLayer: Layer = {
			id: `layer-${ Date.now() }`,
			type,
			alias: `${ type.charAt( 0 ).toUpperCase() + type.slice( 1 ) } ${ layers.length + 1 }`,
			text: type === 'button' ? 'Click Here' : type === 'svg' ? '★' : 'New Text Layer',
			fontFamily: 'Roboto',
			splitText: 'none',
			x: 100,
			y: 120,
			zIndex: layers.length + 1,
			fontSize: type === 'button' ? 16 : 32,
			fontWeight: type === 'button' ? '600' : '700',
			color: '#ffffff',
			bgColor: type === 'button' ? '#006dd2' : type === 'shape' ? '#5e35b1' : 'transparent',
			padding: type === 'button' ? '12px 24px' : '0px',
			radius: type === 'button' ? 6 : 0,
			delay: 250,
			duration: 600,
			locked: false,
			hiddenInEditor: false,
			visibility: { d: true, n: true, t: true, m: true },
		};
		pushHistory(
			slides.map( ( s, i ) => ( i === activeSlideIdx ? { ...s, layers: [ ...layers, newLayer ] } : s ) )
		);
		setSelectedLayerIdx( layers.length );
		setTab( 'layer' );
	};

	const duplicateLayer = () => {
		if ( ! activeLayer ) return;
		const copy: Layer = {
			...JSON.parse( JSON.stringify( activeLayer ) ),
			id: `layer-${ Date.now() }`,
			alias: `${ activeLayer.alias || 'Layer' } Copy`,
			x: ( activeLayer.x || 0 ) + 20,
			y: ( activeLayer.y || 0 ) + 20,
		};
		const layers = [ ...activeSlide.layers, copy ];
		pushHistory( slides.map( ( s, i ) => ( i === activeSlideIdx ? { ...s, layers } : s ) ) );
		setSelectedLayerIdx( layers.length - 1 );
	};

	const deleteLayer = () => {
		if ( selectedLayerIdx < 0 ) return;
		pushHistory(
			slides.map( ( s, i ) =>
				i === activeSlideIdx ? { ...s, layers: s.layers.filter( ( _, li ) => li !== selectedLayerIdx ) } : s
			)
		);
		setSelectedLayerIdx( -1 );
	};

	const pickMedia = ( onSelect: ( url: string ) => void ) => {
		if ( ! window.wp?.media ) return;
		const frame = window.wp.media( { title: __( 'Select Media', 'smart-slide' ), multiple: false } );
		frame.on( 'select', () => {
			const att = frame.state().get( 'selection' ).first().toJSON();
			onSelect( att.url );
		} );
		frame.open();
	};

	const saveAll = async () => {
		if ( ! slider ) return;
		setSaving( true );
		try {
			const res = await apiFetch<{ slider: Slider; slides: Slide[] }>( {
				path: `/smart-slide/v1/sliders/${ slider.id }`,
				method: 'POST',
				data: { title: slider.title, alias: slider.alias, params: slider.params, slides },
			} );
			if ( res?.slider ) {
				setSlider( res.slider );
				setSlides( res.slides );
				notify( __( 'Module saved successfully.', 'smart-slide' ) );
			}
		} finally {
			setSaving( false );
		}
	};

	if ( ! slider ) {
		return <div style={ { padding: 40 } }>{ __( 'Loading Visual Studio...', 'smart-slide' ) }</div>;
	}

	const dim = slider.params?.sizes?.[ device ] || { width: 1240, height: 600 };
	const sp = activeSlide.params;
	const canvasBg: CSSProperties =
		sp.bgType === 'gradient' && sp.bgGradient
			? { background: sp.bgGradient }
			: sp.bgType === 'image' && sp.bgImage
				? { background: `url(${ sp.bgImage }) center/cover no-repeat` }
				: sp.bgType === 'color' && sp.bgColor
					? { backgroundColor: sp.bgColor }
					: { backgroundColor: 'transparent' };

	return (
		<div id="builderView">
			{ toast && <div className="ss-toast">{ toast }</div> }

			{ previewOpen && (
				<div className="ss-modal">
					<div className="ss-modal__dialog ss-modal__dialog--wide">
						<div className="ss-modal__header">
							<h3><i className="material-icons">play_circle_outline</i> { __( 'Live Preview', 'smart-slide' ) }</h3>
							<button type="button" className="ss-modal__close" onClick={ () => setPreviewOpen( false ) }><i className="material-icons">close</i></button>
						</div>
						<div className="ss-modal__body">
							<div style={ { position: 'relative', width: '100%', height: 460, overflow: 'hidden', ...canvasBg } }>
								{ ( activeSlide.layers || [] ).map( ( l ) => (
									<div
										key={ l.id }
										style={ {
											position: 'absolute', left: l.x, top: l.y, zIndex: l.zIndex || 1,
											fontFamily: l.fontFamily || 'Roboto', fontSize: l.fontSize,
											fontWeight: l.fontWeight, color: l.color, backgroundColor: l.bgColor,
											padding: l.padding, borderRadius: l.radius,
										} }
									>
										{ l.type === 'image' ? <img src={ l.src } alt="" style={ { maxWidth: 260 } } /> : l.text }
									</div>
								) ) }
							</div>
						</div>
					</div>
				</div>
			) }

			{/* Left Column (Toolbar + Stage + Timeline) */}
			<div className="ss-builder-left">
				<BuilderToolbar
					slides={ slides }
					activeSlideIdx={ activeSlideIdx }
					activeSlide={ activeSlide }
					activeLayer={ activeLayer }
					activeTab={ tab }
					device={ device }
					dim={ dim }
					zoom={ zoom }
					showGrid={ showGrid }
					canUndo={ history.length > 0 }
					canRedo={ future.length > 0 }
					onBack={ onBack }
					onSelectSlide={ ( i ) => { setActiveSlideIdx( i ); setSelectedLayerIdx( -1 ); } }
					onAddSlide={ addSlide }
					onDuplicateSlide={ duplicateSlide }
					onDeleteSlide={ deleteSlide }
					onRenameSlide={ ( title ) => updateSlideParam( 'title', title ) }
					onAddLayer={ addLayer }
					onRenameLayer={ ( alias ) => updateLayer( { alias }, false ) }
					onDuplicateLayer={ duplicateLayer }
					onDeleteLayer={ deleteLayer }
					onToggleLock={ () => activeLayer && updateLayer( { locked: ! activeLayer.locked } ) }
					onToggleVisibility={ () => activeLayer && updateLayer( { hiddenInEditor: ! activeLayer.hiddenInEditor } ) }
					onMoveZ={ ( d ) => activeLayer && updateLayer( { zIndex: Math.max( 1, ( activeLayer.zIndex || 1 ) + d ) } ) }
					onUndo={ undo }
					onRedo={ redo }
					onToggleGrid={ () => setShowGrid( ! showGrid ) }
					onChangeZoom={ setZoom }
					onChangeDevice={ setDevice }
					onShowHelp={ () => notify( __( 'Tip: Drag layers directly on the canvas, or switch Desktop/Notebook/Tablet/Mobile above.', 'smart-slide' ) ) }
				/>

				<BuilderStage
					slide={ activeSlide }
					activeSlideIdx={ activeSlideIdx }
					selectedLayerIdx={ selectedLayerIdx }
					device={ device }
					dim={ dim }
					nav={ slider.params.nav }
					zoom={ zoom }
					showGrid={ showGrid }
					canvasBg={ canvasBg }
					onDeselect={ () => setSelectedLayerIdx( -1 ) }
					onSelectLayer={ ( idx ) => { setSelectedLayerIdx( idx ); setTab( 'layer' ); } }
					onMoveLayer={ ( idx, x, y ) => updateLayer( { x, y }, true, idx ) }
					onResizeLayer={ ( idx, patch ) => updateLayer( patch, true, idx ) }
				/>

				<BuilderTimeline
					layers={ activeSlide.layers || [] }
					selectedLayerIdx={ selectedLayerIdx }
					slideDuration={ sp.duration || 6000 }
					onSelectLayer={ ( idx ) => { setSelectedLayerIdx( idx ); setTab( 'layer' ); } }
					onPlayPreview={ () => setPreviewOpen( true ) }
				/>
			</div>

			{/* Right Column (Full 100vh Height Inspector + Bottom Save/Preview) */}
			<BuilderInspector
				tab={ tab }
				slider={ slider }
				slide={ activeSlide }
				activeLayer={ activeLayer }
				bootstrap={ bootstrap }
				saving={ saving }
				onChangeTab={ setTab }
				onChangeSliderMeta={ ( patch ) => setSlider( { ...slider, ...patch } ) }
				onChangeSliderParam={ updateSliderParam }
				onChangeSize={ updateSize }
				onChangeNav={ updateNav }
				onChangeSlideParam={ updateSlideParam }
				onChangeLayer={ updateLayer }
				onPickMedia={ pickMedia }
				onPreview={ () => setPreviewOpen( true ) }
				onSave={ saveAll }
			/>
		</div>
	);
}
