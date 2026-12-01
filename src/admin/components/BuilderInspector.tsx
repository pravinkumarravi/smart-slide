import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import WaveSurfer from 'wavesurfer.js';
import type {
	BootstrapData,
	DeviceKey,
	Layer,
	NavSettings,
	Slide,
	SlideParams,
	Slider,
	SliderParams,
	TransitionType,
} from '../../types/smart-slide';

export type InspectorTab = 'module' | 'nav' | 'slide' | 'layer';

interface SubTabDef {
	key: string;
	icon: string;
}

const TAB_TITLES: Record<InspectorTab, string> = {
	module: 'MODULE GENERAL OPTIONS',
	nav: 'NAVIGATION OPTIONS',
	slide: 'SLIDE OPTIONS',
	layer: 'LAYER OPTIONS',
};

const SUB_TABS: Record<InspectorTab, SubTabDef[]> = {
	module: [
		{ key: 'Title', icon: 'title' },
		{ key: 'Layout', icon: 'aspect_ratio' },
		{ key: 'Content', icon: 'view_quilt' },
		{ key: 'Defaults', icon: 'tune' },
		{ key: 'General', icon: 'build' },
		{ key: 'On Scroll', icon: 'swap_vert' },
		{ key: 'Spinner', icon: 'autorenew' },
		{ key: 'Addons', icon: 'extension' },
		{ key: 'Advanced', icon: 'trending_up' },
		{ key: 'CSS/jQuery', icon: 'code' },
		{ key: 'As Modal', icon: 'picture_in_picture' },
		{ key: 'Skin', icon: 'palette' },
	],
	nav: [
		{ key: 'Progress', icon: 'linear_scale' },
		{ key: 'Arrows', icon: 'compare_arrows' },
		{ key: 'Bullets', icon: 'more_horiz' },
		{ key: 'Tabs', icon: 'tab' },
		{ key: 'Thumbs', icon: 'view_carousel' },
		{ key: 'Scrubber', icon: 'tune' },
		{ key: 'Prev Size', icon: 'photo_size_select_large' },
		{ key: 'Touch', icon: 'touch_app' },
		{ key: 'Keyboard', icon: 'keyboard' },
		{ key: 'Mouse', icon: 'mouse' },
		{ key: 'Nav Editor', icon: 'edit' },
	],
	slide: [
		{ key: 'Background', icon: 'wallpaper' },
		{ key: 'Thumbnail', icon: 'photo' },
		{ key: 'Animation', icon: 'movie_filter' },
		{ key: 'Filters', icon: 'blur_on' },
		{ key: 'Progress', icon: 'linear_scale' },
		{ key: 'Pub. Rules', icon: 'schedule' },
		{ key: 'Tags & Link', icon: 'link' },
		{ key: 'Params', icon: 'list_alt' },
		{ key: 'Loop Layers', icon: 'loop' },
		{ key: 'On Scroll', icon: 'swap_vert' },
		{ key: 'Source', icon: 'storage' },
	],
	layer: [
		{ key: 'Content', icon: 'text_fields' },
		{ key: 'Style', icon: 'format_color_text' },
		{ key: 'Size & Pos', icon: 'open_with' },
		{ key: 'Adv. Style', icon: 'style' },
		{ key: 'Animation', icon: 'animation' },
		{ key: 'Loop Layer', icon: 'loop' },
		{ key: 'Hover', icon: 'ads_click' },
		{ key: 'On Scroll', icon: 'swap_vert' },
		{ key: 'Actions', icon: 'bolt' },
		{ key: 'Visibility', icon: 'visibility' },
		{ key: 'Attributes', icon: 'code' },
		{ key: 'Accessibility', icon: 'accessibility_new' },
	],
};

interface BuilderInspectorProps {
	tab: InspectorTab;
	slider: Slider;
	slide: Slide;
	activeLayer: Layer | null;
	bootstrap: BootstrapData;
	saving: boolean;
	onChangeTab: ( tab: InspectorTab ) => void;
	onChangeSliderMeta: ( patch: Partial<Slider> ) => void;
	onChangeSliderParam: <K extends keyof SliderParams>( key: K, value: SliderParams[ K ] ) => void;
	onChangeSize: ( dev: DeviceKey, axis: 'width' | 'height', value: number ) => void;
	onChangeNav: <K extends keyof NavSettings>( key: K, value: boolean ) => void;
	onChangeSlideParam: <K extends keyof SlideParams>( key: K, value: SlideParams[ K ] ) => void;
	onChangeLayer: ( patch: Partial<Layer>, recordHistory?: boolean ) => void;
	onPickMedia: ( onSelect: ( url: string ) => void ) => void;
	onPreview: () => void;
	onSave: () => void;
}

export default function BuilderInspector( props: BuilderInspectorProps ) {
	const { tab, slider, slide, activeLayer, bootstrap, saving } = props;
	const [ subTab, setSubTab ] = useState<string>( SUB_TABS[ tab ][ 0 ].key );
	const waveContainerRef = useRef<HTMLDivElement | null>( null );
	const waveInstanceRef = useRef<WaveSurfer | null>( null );

	useEffect( () => {
		setSubTab( SUB_TABS[ tab ][ 0 ].key );
	}, [ tab ] );

	useEffect( () => {
		if ( waveInstanceRef.current ) {
			waveInstanceRef.current.destroy();
			waveInstanceRef.current = null;
		}
		if ( activeLayer?.type === 'audio' && activeLayer.src && waveContainerRef.current ) {
			waveInstanceRef.current = WaveSurfer.create( {
				container: waveContainerRef.current,
				waveColor: '#38bdf8',
				progressColor: '#006dd2',
				height: 44,
				url: activeLayer.src,
			} );
		}
		return () => {
			waveInstanceRef.current?.destroy();
			waveInstanceRef.current = null;
		};
	}, [ activeLayer?.id, activeLayer?.type, activeLayer?.src ] );

	const sp = slide.params || ( {} as SlideParams );

	return (
		<aside id="ss_inspector">
			{/* 4 Icon-Only Primary Tabs (matching RevSlider v6.8.2) */}
			<div className="ss-inspector-tabs">
				{ ( [
					[ 'module', 'settings', 'Module General Options' ],
					[ 'nav', 'gamepad', 'Navigation Options' ],
					[ 'slide', 'burst_mode', 'Slide Options' ],
					[ 'layer', 'layers', 'Layer Options' ],
				] as [ InspectorTab, string, string ][] ).map( ( [ k, icon, title ] ) => (
					<button
						key={ k }
						type="button"
						className={ `ss-tab-btn ${ tab === k ? 'is-active' : '' }` }
						onClick={ () => props.onChangeTab( k ) }
						title={ title }
					>
						<i className="material-icons">{ icon }</i>
					</button>
				) ) }
			</div>

			<div className="ss-inspector-titlebar">{ TAB_TITLES[ tab ] }</div>

			{/* 4-Column Icon+Label Sub-tabs */}
			<div className="ss-subtab-grid">
				{ SUB_TABS[ tab ].map( ( st ) => (
					<button
						key={ st.key }
						type="button"
						className={ `ss-subtab-btn ${ subTab === st.key ? 'is-active' : '' }` }
						onClick={ () => setSubTab( st.key ) }
					>
						<i className="material-icons">{ st.icon }</i>
						<span>{ st.key }</span>
					</button>
				) ) }
			</div>

			<div className="ss-inspector-body">
				{ tab === 'module' && (
					<div className="ss-tab-pane">
						{ ( subTab === 'Title' || subTab === 'Content' ) && (
							<>
								<div className="ss-section-bar"><i className="material-icons">title</i><span>{ __( 'Module Naming', 'smart-slide' ) }</span></div>
								<div className="ss-form-rows">
									<label className="ss-row-field"><span>{ __( 'Title', 'smart-slide' ) }</span><input type="text" value={ slider.title } onChange={ ( e ) => props.onChangeSliderMeta( { title: e.target.value } ) } /></label>
									<label className="ss-row-field"><span>{ __( 'Alias', 'smart-slide' ) }</span><input type="text" value={ slider.alias } onChange={ ( e ) => props.onChangeSliderMeta( { alias: e.target.value } ) } /></label>
									<label className="ss-row-field"><span>{ __( 'Shortcode', 'smart-slide' ) }</span><input type="text" readOnly value={ `[smart_slide alias="${ slider.alias }"]` } /></label>
									<button
										type="button"
										className="basic_action_button"
										style={ { width: '100%', justifyContent: 'center', marginTop: 4 } }
										onClick={ () => navigator.clipboard?.writeText( `[smart_slide alias="${ slider.alias }"]` ) }
									>
										<i className="material-icons">content_copy</i>{ __( 'Copy Shortcode', 'smart-slide' ) }
									</button>
								</div>
							</>
						) }

						{ subTab === 'Layout' && (
							<>
								<div className="ss-section-bar"><i className="material-icons">aspect_ratio</i><span>{ __( 'Layout & Grid Sizes', 'smart-slide' ) }</span></div>
								<div className="ss-form-rows">
									<label className="ss-row-field">
										<span>{ __( 'Type', 'smart-slide' ) }</span>
										<select value={ slider.params.layoutType } onChange={ ( e ) => props.onChangeSliderParam( 'layoutType', e.target.value as SliderParams['layoutType'] ) }>
											<option value="fullwidth">{ __( 'Full-Width', 'smart-slide' ) }</option>
											<option value="auto">{ __( 'Auto', 'smart-slide' ) }</option>
											<option value="fullscreen">{ __( 'Full-Screen', 'smart-slide' ) }</option>
										</select>
									</label>
									{ ( [ 'd', 'n', 't', 'm' ] as DeviceKey[] ).map( ( dev ) => (
										<div key={ dev } className="ss-form-grid" style={ { marginBottom: 6 } }>
											<label className="ss-field"><span>{ dev.toUpperCase() } Width</span><input type="number" value={ slider.params.sizes[ dev ].width } onChange={ ( e ) => props.onChangeSize( dev, 'width', Number( e.target.value ) ) } /></label>
											<label className="ss-field"><span>{ dev.toUpperCase() } Height</span><input type="number" value={ slider.params.sizes[ dev ].height } onChange={ ( e ) => props.onChangeSize( dev, 'height', Number( e.target.value ) ) } /></label>
										</div>
									) ) }
								</div>
							</>
						) }

						{ ( subTab === 'General' || subTab === 'Defaults' ) && (
							<>
								<div className="ss-section-bar"><i className="material-icons">build</i><span>{ __( 'Slideshow & Transitions', 'smart-slide' ) }</span></div>
								<div className="ss-form-rows">
									<label className="ss-row-field">
										<span>{ __( 'Transition', 'smart-slide' ) }</span>
										<select value={ slider.params.transition } onChange={ ( e ) => props.onChangeSliderParam( 'transition', e.target.value as TransitionType ) }>
											<option value="fade">{ __( 'Fade', 'smart-slide' ) }</option>
											<option value="slide">{ __( 'Slide Horizontal', 'smart-slide' ) }</option>
											<option value="zoom">{ __( 'Zoom', 'smart-slide' ) }</option>
											<option value="cube">{ __( '3D WebGL Cube', 'smart-slide' ) }</option>
											<option value="flip">{ __( '3D WebGL Flip', 'smart-slide' ) }</option>
										</select>
									</label>
									<label className="ss-row-field"><span>{ __( 'Delay (ms)', 'smart-slide' ) }</span><input type="number" step="100" value={ slider.params.delay } onChange={ ( e ) => props.onChangeSliderParam( 'delay', Number( e.target.value ) ) } /></label>
									<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.autoplay } onChange={ ( e ) => props.onChangeSliderParam( 'autoplay', e.target.checked ) } /><span>{ __( 'Autoplay Slideshow', 'smart-slide' ) }</span></label>
									<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.pauseOnHover } onChange={ ( e ) => props.onChangeSliderParam( 'pauseOnHover', e.target.checked ) } /><span>{ __( 'Pause on Hover', 'smart-slide' ) }</span></label>
								</div>
							</>
						) }

						{ ( subTab === 'CSS/jQuery' || subTab === 'Advanced' || subTab === 'On Scroll' || subTab === 'Spinner' || subTab === 'Addons' || subTab === 'As Modal' || subTab === 'Skin' ) && (
							<>
								<div className="ss-section-bar"><i className="material-icons">code</i><span>{ subTab }</span></div>
								<div className="ss-form-rows">
									<label className="ss-field"><span>{ __( 'Custom CSS', 'smart-slide' ) }</span><textarea rows={ 4 } value={ slider.params.customCss || '' } onChange={ ( e ) => props.onChangeSliderParam( 'customCss', e.target.value ) } /></label>
									<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.onScrollParallax } onChange={ ( e ) => props.onChangeSliderParam( 'onScrollParallax', e.target.checked ) } /><span>{ __( 'Scroll Parallax', 'smart-slide' ) }</span></label>
									<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.asModal } onChange={ ( e ) => props.onChangeSliderParam( 'asModal', e.target.checked ) } /><span>{ __( 'Modal Mode', 'smart-slide' ) }</span></label>
								</div>
							</>
						) }
					</div>
				) }

				{ tab === 'nav' && (
					<div className="ss-tab-pane">
						<div className="ss-section-bar"><i className="material-icons">gamepad</i><span>{ subTab }</span></div>
						<div className="ss-form-rows">
							<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.nav.progress } onChange={ ( e ) => props.onChangeNav( 'progress', e.target.checked ) } /><span>{ __( 'Enable Progress Bar', 'smart-slide' ) }</span></label>
							<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.nav.arrows } onChange={ ( e ) => props.onChangeNav( 'arrows', e.target.checked ) } /><span>{ __( 'Enable Arrows', 'smart-slide' ) }</span></label>
							<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.nav.bullets } onChange={ ( e ) => props.onChangeNav( 'bullets', e.target.checked ) } /><span>{ __( 'Enable Bullets', 'smart-slide' ) }</span></label>
							<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.nav.tabs } onChange={ ( e ) => props.onChangeNav( 'tabs', e.target.checked ) } /><span>{ __( 'Enable Tabs', 'smart-slide' ) }</span></label>
							<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.nav.thumbs } onChange={ ( e ) => props.onChangeNav( 'thumbs', e.target.checked ) } /><span>{ __( 'Enable Thumbnails', 'smart-slide' ) }</span></label>
							<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.nav.touch } onChange={ ( e ) => props.onChangeNav( 'touch', e.target.checked ) } /><span>{ __( 'Enable Touch / Swipe', 'smart-slide' ) }</span></label>
							<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.nav.keyboard } onChange={ ( e ) => props.onChangeNav( 'keyboard', e.target.checked ) } /><span>{ __( 'Enable Keyboard Navigation', 'smart-slide' ) }</span></label>
							<label className="ss-checkbox-row"><input type="checkbox" checked={ !! slider.params.nav.mouseWheel } onChange={ ( e ) => props.onChangeNav( 'mouseWheel', e.target.checked ) } /><span>{ __( 'Enable Mouse Wheel', 'smart-slide' ) }</span></label>
						</div>
					</div>
				) }

				{ tab === 'slide' && (
					<div className="ss-tab-pane">
						<div className="ss-section-bar"><i className="material-icons">wallpaper</i><span>{ subTab }</span></div>
						<div className="ss-form-rows">
							<label className="ss-row-field"><span>{ __( 'Title', 'smart-slide' ) }</span><input type="text" value={ sp.title || '' } onChange={ ( e ) => props.onChangeSlideParam( 'title', e.target.value ) } /></label>
							<label className="ss-row-field">
								<span>{ __( 'BG Type', 'smart-slide' ) }</span>
								<select value={ sp.bgType || 'transparent' } onChange={ ( e ) => props.onChangeSlideParam( 'bgType', e.target.value as SlideParams['bgType'] ) }>
									<option value="transparent">{ __( 'Transparent', 'smart-slide' ) }</option>
									<option value="color">{ __( 'Solid Color', 'smart-slide' ) }</option>
									<option value="gradient">{ __( 'Gradient', 'smart-slide' ) }</option>
									<option value="image">{ __( 'Image', 'smart-slide' ) }</option>
								</select>
							</label>
							<label className="ss-row-field"><span>{ __( 'BG Color', 'smart-slide' ) }</span><input type="color" value={ sp.bgColor || '#1e3a8a' } onChange={ ( e ) => props.onChangeSlideParam( 'bgColor', e.target.value ) } /></label>
							<label className="ss-row-field"><span>{ __( 'Gradient', 'smart-slide' ) }</span><input type="text" value={ sp.bgGradient || '' } onChange={ ( e ) => props.onChangeSlideParam( 'bgGradient', e.target.value ) } /></label>
							<label className="ss-row-field">
								<span>{ __( 'Image', 'smart-slide' ) }</span>
								<div className="ss-media-row">
									<input type="text" value={ sp.bgImage || '' } onChange={ ( e ) => props.onChangeSlideParam( 'bgImage', e.target.value ) } />
									<button type="button" className="basic_action_button" onClick={ () => props.onPickMedia( ( url ) => props.onChangeSlideParam( 'bgImage', url ) ) }>{ __( 'Media', 'smart-slide' ) }</button>
								</div>
							</label>
							<label className="ss-row-field"><span>{ __( 'Duration', 'smart-slide' ) }</span><input type="number" step="100" value={ sp.duration || 6000 } onChange={ ( e ) => props.onChangeSlideParam( 'duration', Number( e.target.value ) ) } /></label>
						</div>
					</div>
				) }

				{ tab === 'layer' && (
					<div className="ss-tab-pane">
						<div className="ss-section-bar"><i className="material-icons">layers</i><span>{ subTab }</span></div>
						<div className="ss-form-rows">
							{ ! activeLayer ? (
								<p>{ __( 'Select a layer on the canvas to edit.', 'smart-slide' ) }</p>
							) : (
								<>
									{ ( subTab === 'Content' || subTab === 'Actions' ) && (
										<>
											{ [ 'text', 'button', 'svg' ].includes( activeLayer.type ) && (
												<label className="ss-row-field"><span>{ __( 'Text', 'smart-slide' ) }</span><textarea rows={ 2 } value={ activeLayer.text || '' } onChange={ ( e ) => props.onChangeLayer( { text: e.target.value }, false ) } /></label>
											) }
											{ [ 'image', 'video', 'audio' ].includes( activeLayer.type ) && (
												<label className="ss-row-field">
													<span>{ __( 'Media', 'smart-slide' ) }</span>
													<div className="ss-media-row">
														<input type="text" value={ activeLayer.src || '' } onChange={ ( e ) => props.onChangeLayer( { src: e.target.value }, false ) } />
														<button type="button" className="basic_action_button" onClick={ () => props.onPickMedia( ( url ) => props.onChangeLayer( { src: url }, true ) ) }>{ __( 'Media', 'smart-slide' ) }</button>
													</div>
												</label>
											) }
											{ activeLayer.type === 'audio' && (
												<div style={ { marginBottom: 12, padding: 8, background: '#1e2022', borderRadius: 4 } }>
													<div style={ { fontSize: 11, marginBottom: 4 } }>{ __( 'WaveSurfer.js Waveform', 'smart-slide' ) }</div>
													<div ref={ waveContainerRef } />
												</div>
											) }
											<label className="ss-row-field"><span>{ __( 'Link URL', 'smart-slide' ) }</span><input type="text" value={ activeLayer.url || '' } onChange={ ( e ) => props.onChangeLayer( { url: e.target.value }, false ) } /></label>
										</>
									) }

									{ ( subTab === 'Style' || subTab === 'Adv. Style' || subTab === 'Hover' ) && (
										<>
											<label className="ss-row-field">
												<span>{ __( 'Font', 'smart-slide' ) }</span>
												<select value={ activeLayer.fontFamily || 'Roboto' } onChange={ ( e ) => props.onChangeLayer( { fontFamily: e.target.value } ) }>
													{ ( bootstrap.googleFonts || [ 'Roboto' ] ).map( ( f ) => <option key={ f } value={ f }>{ f }</option> ) }
												</select>
											</label>
											<label className="ss-row-field"><span>{ __( 'Size (px)', 'smart-slide' ) }</span><input type="number" value={ activeLayer.fontSize || 18 } onChange={ ( e ) => props.onChangeLayer( { fontSize: Number( e.target.value ) }, false ) } /></label>
											<label className="ss-row-field"><span>{ __( 'Color', 'smart-slide' ) }</span><input type="color" value={ activeLayer.color || '#ffffff' } onChange={ ( e ) => props.onChangeLayer( { color: e.target.value }, false ) } /></label>
											<label className="ss-row-field"><span>{ __( 'Bg Color', 'smart-slide' ) }</span><input type="text" value={ activeLayer.bgColor || 'transparent' } onChange={ ( e ) => props.onChangeLayer( { bgColor: e.target.value }, false ) } /></label>
											<label className="ss-row-field"><span>{ __( 'Radius', 'smart-slide' ) }</span><input type="number" value={ activeLayer.radius || 0 } onChange={ ( e ) => props.onChangeLayer( { radius: Number( e.target.value ) }, false ) } /></label>
										</>
									) }

									{ subTab === 'Size & Pos' && (
										<>
											<label className="ss-row-field"><span>Pos X</span><input type="number" value={ activeLayer.x || 0 } onChange={ ( e ) => props.onChangeLayer( { x: Number( e.target.value ) }, false ) } /></label>
											<label className="ss-row-field"><span>Pos Y</span><input type="number" value={ activeLayer.y || 0 } onChange={ ( e ) => props.onChangeLayer( { y: Number( e.target.value ) }, false ) } /></label>
											<label className="ss-row-field"><span>Z-Index</span><input type="number" value={ activeLayer.zIndex || 1 } onChange={ ( e ) => props.onChangeLayer( { zIndex: Number( e.target.value ) }, false ) } /></label>
											<label className="ss-row-field"><span>Padding</span><input type="text" value={ activeLayer.padding || '0px' } onChange={ ( e ) => props.onChangeLayer( { padding: e.target.value }, false ) } /></label>
										</>
									) }

									{ ( subTab === 'Animation' || subTab === 'Loop Layer' || subTab === 'On Scroll' ) && (
										<>
											{ activeLayer.type === 'text' && (
												<label className="ss-row-field">
													<span>{ __( 'SplitText', 'smart-slide' ) }</span>
													<select value={ activeLayer.splitText || 'none' } onChange={ ( e ) => props.onChangeLayer( { splitText: e.target.value as Layer['splitText'] } ) }>
														<option value="none">{ __( 'None', 'smart-slide' ) }</option>
														<option value="words">{ __( 'Words', 'smart-slide' ) }</option>
														<option value="chars">{ __( 'Chars', 'smart-slide' ) }</option>
													</select>
												</label>
											) }
											<label className="ss-row-field"><span>{ __( 'Delay', 'smart-slide' ) }</span><input type="number" step="50" value={ activeLayer.delay || 0 } onChange={ ( e ) => props.onChangeLayer( { delay: Number( e.target.value ) }, false ) } /></label>
											<label className="ss-row-field"><span>{ __( 'Duration', 'smart-slide' ) }</span><input type="number" step="50" value={ activeLayer.duration || 600 } onChange={ ( e ) => props.onChangeLayer( { duration: Number( e.target.value ) }, false ) } /></label>
										</>
									) }

									{ subTab === 'Visibility' && (
										<div className="ss-vis-grid">
											{ ( [ [ 'd', 'Desktop' ], [ 'n', 'Notebook' ], [ 't', 'Tablet' ], [ 'm', 'Mobile' ] ] as [ DeviceKey, string ][] ).map( ( [ k, lbl ] ) => (
												<label key={ k } className="ss-checkbox-row">
													<input
														type="checkbox"
														checked={ activeLayer.visibility?.[ k ] !== false }
														onChange={ ( e ) => props.onChangeLayer( { visibility: { ...activeLayer.visibility, [ k ]: e.target.checked } } ) }
													/>
													<span>{ lbl }</span>
												</label>
											) ) }
										</div>
									) }

									{ ( subTab === 'Attributes' || subTab === 'Accessibility' ) && (
										<>
											<label className="ss-row-field"><span>{ __( 'Class', 'smart-slide' ) }</span><input type="text" value={ activeLayer.customClass || '' } onChange={ ( e ) => props.onChangeLayer( { customClass: e.target.value }, false ) } /></label>
											<label className="ss-row-field"><span>{ __( 'ID', 'smart-slide' ) }</span><input type="text" value={ activeLayer.customId || '' } onChange={ ( e ) => props.onChangeLayer( { customId: e.target.value }, false ) } /></label>
											<label className="ss-row-field"><span>{ __( 'ARIA', 'smart-slide' ) }</span><input type="text" value={ activeLayer.ariaLabel || '' } onChange={ ( e ) => props.onChangeLayer( { ariaLabel: e.target.value }, false ) } /></label>
										</>
									) }
								</>
							) }
						</div>
					</div>
				) }
			</div>

			{/* 50/50 Bottom Save (blue) & Preview (dark) Bar */}
			<div className="ss-inspector-footer">
				<button type="button" className="ss-footer-save" onClick={ props.onSave } disabled={ saving }>
					<i className="material-icons">save</i>{ saving ? __( 'Saving...', 'smart-slide' ) : __( 'Save', 'smart-slide' ) }
				</button>
				<button type="button" className="ss-footer-preview" onClick={ props.onPreview }>
					<i className="material-icons">search</i>{ __( 'Preview', 'smart-slide' ) }
				</button>
			</div>
		</aside>
	);
}
