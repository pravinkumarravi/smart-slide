import type { ChangeEvent } from 'react';
import { useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import type { GlobalSettings, TemplateItem } from '../../types/smart-slide';
import type { OverviewModalType } from './OverviewMenu';

interface OverviewModalsProps {
	modal: OverviewModalType;
	globals: GlobalSettings;
	templates: TemplateItem[];
	onClose: () => void;
	onChangeGlobals: ( next: GlobalSettings ) => void;
	onSaveGlobals: ( customCss: string ) => void;
	onSelectTemplate: ( tpl: TemplateItem ) => void;
	onImportFile: ( e: ChangeEvent<HTMLInputElement> ) => void;
}

export default function OverviewModals( {
	modal,
	globals,
	templates,
	onClose,
	onChangeGlobals,
	onSaveGlobals,
	onSelectTemplate,
	onImportFile,
}: OverviewModalsProps ) {
	const cssEditorRef = useRef<HTMLTextAreaElement | null>( null );
	const codeMirrorRef = useRef<{ codemirror: { getValue: () => string; toTextArea: () => void } } | null>( null );

	useEffect( () => {
		if ( modal === 'globals' && cssEditorRef.current && window.wp?.codeEditor ) {
			const instance = window.wp.codeEditor.initialize( cssEditorRef.current, {
				codemirror: { mode: 'css', lineNumbers: true, theme: 'default' },
			} );
			codeMirrorRef.current = instance;
			return () => {
				instance?.codemirror?.toTextArea();
				codeMirrorRef.current = null;
			};
		}
		return undefined;
	}, [ modal ] );

	if ( ! modal ) return null;

	if ( modal === 'globals' ) {
		const handleSave = () => {
			const css = codeMirrorRef.current?.codemirror
				? codeMirrorRef.current.codemirror.getValue()
				: globals.customCss;
			onSaveGlobals( css );
		};

		return (
			<div className="ss-modal">
				<div className="ss-modal__dialog">
					<div className="ss-modal__header">
						<h3><i className="material-icons">settings</i> { __( 'Global Settings', 'smart-slide' ) }</h3>
						<button type="button" className="ss-modal__close" onClick={ onClose }><i className="material-icons">close</i></button>
					</div>
					<div className="ss-modal__body">
						<div className="ss-form-grid">
							<label className="ss-field"><span>{ __( 'Desktop Width (px)', 'smart-slide' ) }</span><input type="number" value={ globals.gridDesktop } onChange={ ( e ) => onChangeGlobals( { ...globals, gridDesktop: Number( e.target.value ) } ) } /></label>
							<label className="ss-field"><span>{ __( 'Notebook Width (px)', 'smart-slide' ) }</span><input type="number" value={ globals.gridNotebook } onChange={ ( e ) => onChangeGlobals( { ...globals, gridNotebook: Number( e.target.value ) } ) } /></label>
							<label className="ss-field"><span>{ __( 'Tablet Width (px)', 'smart-slide' ) }</span><input type="number" value={ globals.gridTablet } onChange={ ( e ) => onChangeGlobals( { ...globals, gridTablet: Number( e.target.value ) } ) } /></label>
							<label className="ss-field"><span>{ __( 'Mobile Width (px)', 'smart-slide' ) }</span><input type="number" value={ globals.gridMobile } onChange={ ( e ) => onChangeGlobals( { ...globals, gridMobile: Number( e.target.value ) } ) } /></label>
						</div>
						<label className="ss-checkbox-row">
							<input type="checkbox" checked={ !! globals.lazyLoad } onChange={ ( e ) => onChangeGlobals( { ...globals, lazyLoad: e.target.checked } ) } />
							<span>{ __( 'Enable Lazy Loading for Slide Images', 'smart-slide' ) }</span>
						</label>
						<label className="ss-field-block">
							<span>{ __( 'Global Custom CSS (CodeMirror)', 'smart-slide' ) }</span>
							<textarea ref={ cssEditorRef } rows={ 6 } defaultValue={ globals.customCss } />
						</label>
					</div>
					<div className="ss-modal__footer">
						<button type="button" className="basic_action_button" onClick={ onClose }>{ __( 'Cancel', 'smart-slide' ) }</button>
						<button type="button" className="basic_action_coloredbutton" onClick={ handleSave }>{ __( 'Save Global Settings', 'smart-slide' ) }</button>
					</div>
				</div>
			</div>
		);
	}

	if ( modal === 'templates' ) {
		return (
			<div className="ss-modal">
				<div className="ss-modal__dialog ss-modal__dialog--wide">
					<div className="ss-modal__header">
						<h3><i className="material-icons">style</i> { __( 'New Module from Template', 'smart-slide' ) }</h3>
						<button type="button" className="ss-modal__close" onClick={ onClose }><i className="material-icons">close</i></button>
					</div>
					<div className="ss-modal__body">
						<div className="ss-templates-grid">
							{ templates.map( ( tpl ) => (
								<div key={ tpl.id } className="ss-template-card" onClick={ () => onSelectTemplate( tpl ) }>
									<div className="ss-template-card__preview" style={ { background: tpl.bg } }>{ tpl.headline }</div>
									<div className="ss-template-card__info">
										<strong>{ tpl.title }</strong>
										<span>{ tpl.category }</span>
									</div>
								</div>
							) ) }
						</div>
					</div>
				</div>
			</div>
		);
	}

	if ( modal === 'import' ) {
		return (
			<div className="ss-modal">
				<div className="ss-modal__dialog">
					<div className="ss-modal__header">
						<h3><i className="material-icons">file_upload</i> { __( 'Manual Import (JSON)', 'smart-slide' ) }</h3>
						<button type="button" className="ss-modal__close" onClick={ onClose }><i className="material-icons">close</i></button>
					</div>
					<div className="ss-modal__body">
						<p>{ __( 'Select a Smart Slide JSON export file to import.', 'smart-slide' ) }</p>
						<input type="file" accept=".json,application/json" onChange={ onImportFile } />
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="ss-modal">
			<div className="ss-modal__dialog">
				<div className="ss-modal__header">
					<h3><i className="material-icons">extension</i> { __( 'Built-In Engine Modules', 'smart-slide' ) }</h3>
					<button type="button" className="ss-modal__close" onClick={ onClose }><i className="material-icons">close</i></button>
				</div>
				<div className="ss-modal__body">
					<div className="ss-sys-row"><i className="material-icons">done</i><span><strong>GSAP 3</strong> — Timeline &amp; SplitText Engine (Active)</span></div>
					<div className="ss-sys-row"><i className="material-icons">done</i><span><strong>Three.js WebGL</strong> — 3D Cube &amp; Flip Transitions (Active)</span></div>
					<div className="ss-sys-row"><i className="material-icons">done</i><span><strong>WaveSurfer.js</strong> — Audio Layer Waveform Studio (Active)</span></div>
					<div className="ss-sys-row"><i className="material-icons">done</i><span><strong>CodeMirror</strong> — WordPress Native CSS Editor (Active)</span></div>
				</div>
			</div>
		</div>
	);
}
