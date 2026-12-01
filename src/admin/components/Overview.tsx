import type { ChangeEvent } from 'react';
import { useEffect, useMemo, useState } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { __, sprintf } from '@wordpress/i18n';
import type { BootstrapData, GlobalSettings, Slider, TemplateItem } from '../../types/smart-slide';
import OverviewMenu, { OverviewModalType } from './OverviewMenu';
import OverviewModals from './OverviewModals';

interface OverviewProps {
	bootstrap: BootstrapData;
	onEditSlider: ( id: number ) => void;
}

export default function Overview( { bootstrap, onEditSlider }: OverviewProps ) {
	const [ sliders, setSliders ] = useState<Slider[]>( [] );
	const [ folders, setFolders ] = useState<string[]>( [] );
	const [ activeFolder, setActiveFolder ] = useState<string>( 'all' );
	const [ loading, setLoading ] = useState<boolean>( true );
	const [ search, setSearch ] = useState<string>( '' );
	const [ sortBy, setSortBy ] = useState<string>( 'datedesc' );
	const [ filterBy, setFilterBy ] = useState<string>( 'all' );
	const [ perPage, setPerPage ] = useState<number>( 8 );
	const [ page, setPage ] = useState<number>( 1 );
	const [ modal, setModal ] = useState<OverviewModalType>(
		bootstrap.page === 'smart-slide-templates'
			? 'templates'
			: bootstrap.page === 'smart-slide-globals'
				? 'globals'
				: null
	);
	const [ globals, setGlobals ] = useState<GlobalSettings>( {
		gridDesktop: 1240,
		gridNotebook: 1024,
		gridTablet: 778,
		gridMobile: 480,
		lazyLoad: true,
		customCss: '',
	} );
	const [ toast, setToast ] = useState<string>( '' );

	const notify = ( msg: string ) => {
		setToast( msg );
		setTimeout( () => setToast( '' ), 2600 );
	};

	useEffect( () => {
		apiFetch<Slider[]>( { path: '/smart-slide/v1/sliders' } )
			.then( ( res ) => setSliders( Array.isArray( res ) ? res : [] ) )
			.finally( () => setLoading( false ) );

		apiFetch<GlobalSettings>( { path: '/smart-slide/v1/globals' } ).then( ( res ) => {
			if ( res ) setGlobals( res );
		} );
	}, [] );

	const greeting =
		bootstrap.hour < 12
			? __( 'Good Morning ', 'smart-slide' )
			: bootstrap.hour < 17
				? __( 'Good Afternoon ', 'smart-slide' )
				: __( 'Good Evening ', 'smart-slide' );

	const filtered = useMemo( () => {
		const q = search.toLowerCase().trim();
		const list = sliders.filter( ( s ) => {
			const matchText =
				! q ||
				( s.title || '' ).toLowerCase().includes( q ) ||
				( s.alias || '' ).toLowerCase().includes( q );
			const layout = s.params?.layoutType || 'fullwidth';
			const folder = s.params?.folder || 'all';
			return (
				matchText &&
				( filterBy === 'all' || layout === filterBy ) &&
				( activeFolder === 'all' || folder === activeFolder )
			);
		} );

		list.sort( ( a, b ) => {
			if ( sortBy === 'date' ) return a.id - b.id;
			if ( sortBy === 'title' ) return ( a.title || '' ).localeCompare( b.title || '' );
			if ( sortBy === 'titledesc' ) return ( b.title || '' ).localeCompare( a.title || '' );
			return b.id - a.id;
		} );
		return list;
	}, [ sliders, search, sortBy, filterBy, activeFolder ] );

	const totalPages = Math.max( 1, Math.ceil( filtered.length / perPage ) );
	const currentPage = Math.min( page, totalPages );
	const pageItems = filtered.slice( ( currentPage - 1 ) * perPage, currentPage * perPage );

	const createBlank = async () => {
		const title = window.prompt( __( 'Module Title:', 'smart-slide' ), 'New Smart Slider' );
		if ( ! title ) return;
		const res = await apiFetch<{ id: number }>( {
			path: '/smart-slide/v1/sliders',
			method: 'POST',
			data: { title },
		} );
		if ( res?.id ) onEditSlider( res.id );
	};

	const createFromTemplate = async ( tpl: TemplateItem ) => {
		const res = await apiFetch<{ id: number }>( {
			path: '/smart-slide/v1/sliders',
			method: 'POST',
			data: {
				title: tpl.title,
				params: { transition: tpl.transition || 'fade' },
				slides: [
					{
						params: { title: 'Slide 1', bgType: 'gradient', bgGradient: tpl.bg },
						layers: [
							{
								id: 'layer-1', type: 'text', alias: 'Headline', text: tpl.headline,
								fontFamily: 'Roboto', splitText: 'words', x: 80, y: 160, fontSize: 52,
								fontWeight: '700', color: '#ffffff', bgColor: 'transparent', padding: '0px',
								radius: 0, delay: 150, duration: 700, visibility: { d: true, n: true, t: true, m: true },
							},
							{
								id: 'layer-2', type: 'text', alias: 'Subtext', text: tpl.subtext,
								fontFamily: 'Roboto', splitText: 'none', x: 80, y: 245, fontSize: 20,
								fontWeight: '400', color: '#e2e8f0', bgColor: 'transparent', padding: '0px',
								radius: 0, delay: 350, duration: 700, visibility: { d: true, n: true, t: true, m: true },
							},
							{
								id: 'layer-3', type: 'button', alias: 'CTA Button', text: tpl.cta,
								fontFamily: 'Roboto', x: 80, y: 315, fontSize: 16, fontWeight: '600',
								color: '#ffffff', bgColor: '#006dd2', padding: '14px 28px', radius: 6,
								url: '#', delay: 550, duration: 600, visibility: { d: true, n: true, t: true, m: true },
							},
						],
					},
				],
			},
		} );
		if ( res?.id ) onEditSlider( res.id );
	};

	const duplicateSlider = async ( id: number ) => {
		const res = await apiFetch<Slider[]>( { path: `/smart-slide/v1/sliders/${ id }/duplicate`, method: 'POST' } );
		setSliders( res );
		notify( __( 'Module duplicated.', 'smart-slide' ) );
	};

	const deleteSlider = async ( id: number ) => {
		if ( ! window.confirm( __( 'Delete this module permanently?', 'smart-slide' ) ) ) return;
		const res = await apiFetch<Slider[]>( { path: `/smart-slide/v1/sliders/${ id }`, method: 'DELETE' } );
		setSliders( res );
		notify( __( 'Module deleted.', 'smart-slide' ) );
	};

	const exportSlider = ( s: Slider ) => {
		const blob = new Blob( [ JSON.stringify( s, null, 2 ) ], { type: 'application/json' } );
		const a = document.createElement( 'a' );
		a.href = URL.createObjectURL( blob );
		a.download = `${ s.alias || 'smart-slide' }.json`;
		a.click();
	};

	const handleImport = ( e: ChangeEvent<HTMLInputElement> ) => {
		const file = e.target.files?.[ 0 ];
		if ( ! file ) return;
		const reader = new FileReader();
		reader.onload = async ( ev ) => {
			try {
				const parsed = JSON.parse( String( ev.target?.result || '{}' ) );
				const res = await apiFetch<Slider[]>( { path: '/smart-slide/v1/sliders/import', method: 'POST', data: parsed } );
				setSliders( res );
				setModal( null );
				notify( __( 'Module imported.', 'smart-slide' ) );
			} catch {
				notify( __( 'Invalid JSON file.', 'smart-slide' ) );
			}
		};
		reader.readAsText( file );
	};

	const saveGlobals = async ( customCss: string ) => {
		const updated = await apiFetch<GlobalSettings>( {
			path: '/smart-slide/v1/globals',
			method: 'POST',
			data: { ...globals, customCss },
		} );
		setGlobals( updated );
		setModal( null );
		notify( __( 'Global settings saved.', 'smart-slide' ) );
	};

	const addFolder = () => {
		const name = window.prompt( __( 'Folder Name:', 'smart-slide' ), 'Hero Sliders' );
		if ( ! name || folders.includes( name ) ) return;
		setFolders( [ ...folders, name ] );
	};

	if ( bootstrap.page === 'smart-slide-documentation' || bootstrap.page === 'smart-slide-help-center' || bootstrap.page === 'smart-slide-support' ) {
		const title =
			bootstrap.page === 'smart-slide-help-center'
				? __( 'Smart Slide Help Center', 'smart-slide' )
				: bootstrap.page === 'smart-slide-support'
					? __( 'Smart Slide Support', 'smart-slide' )
					: __( 'Getting Started with Smart Slide', 'smart-slide' );
		return (
			<div className="ss-info-wrap">
				<div className="ss-info-card">
					<h1>{ title }</h1>
					<p>{ __( 'Create responsive hero sliders, carousels, and layered presentations using GSAP, Three.js WebGL, WaveSurfer.js, and WordPress React.', 'smart-slide' ) }</p>
					<ol>
						<li>{ __( 'Open Overview and create a Blank Module or select a Template.', 'smart-slide' ) }</li>
						<li>{ __( 'Use the Visual Builder to add Text, Image, Button, Shape, Video, and Audio layers across Desktop, Notebook, Tablet, and Mobile.', 'smart-slide' ) }</li>
						<li>{ __( 'Embed with [smart_slide alias="your-alias"] or the Smart Slide Gutenberg block.', 'smart-slide' ) }</li>
					</ol>
					<a className="basic_action_coloredbutton" href={ bootstrap.adminUrl }>{ __( 'Open Overview', 'smart-slide' ) }</a>
				</div>
			</div>
		);
	}

	return (
		<>
			{ toast && <div className="ss-toast">{ toast }</div> }

			<OverviewModals
				modal={ modal }
				globals={ globals }
				templates={ bootstrap.templates || [] }
				onClose={ () => setModal( null ) }
				onChangeGlobals={ setGlobals }
				onSaveGlobals={ saveGlobals }
				onSelectTemplate={ createFromTemplate }
				onImportFile={ handleImport }
			/>

			<OverviewMenu sliderCount={ sliders.length } onOpenModal={ setModal } />

			<div id="rs_overview" className="rs_overview">
				<div id="rs_welcome_header_area">
					<h2 id="rs_welcome_h2">{ greeting }{ bootstrap.userName }!</h2>
					<h3 id="rs_welcome_h3">{ sprintf( __( 'You are running Smart Slide %s', 'smart-slide' ), bootstrap.version ) }</h3>
				</div>

				<div id="sr67-versionbadge">
					<i className="material-icons sr67-badgeicon">bolt</i>
					<div>
						<div className="simpletext">{ __( 'Frontend Engine', 'smart-slide' ) }</div>
						<div id="sr67-engine">SS2 (GSAP + WebGL)</div>
					</div>
				</div>

				<div id="add_new_slider_wrap">
					<div className="new_slider_block" onClick={ createBlank }>
						<i className="material-icons">movie_filter</i>
						<span className="nsb_title">{ __( 'New Blank Module', 'smart-slide' ) }</span>
					</div>
					<div className="new_slider_block" onClick={ () => setModal( 'templates' ) }>
						<i className="material-icons">style</i>
						<span className="nsb_title">{ __( 'New Module from Template', 'smart-slide' ) }</span>
						<span className="new_elements_available">+ { ( bootstrap.templates || [] ).length }</span>
					</div>
					<div className="new_slider_block" onClick={ () => setModal( 'import' ) }>
						<i className="material-icons">file_upload</i>
						<span className="nsb_title">{ __( 'Manual Import', 'smart-slide' ) }</span>
					</div>
					<div className="new_slider_block" onClick={ () => setModal( 'addons' ) }>
						<i className="material-icons">extension</i>
						<span className="nsb_title">{ __( 'AddOns', 'smart-slide' ) }</span>
						<span className="new_elements_available">4</span>
					</div>
				</div>

				<div id="existing_sliders" className="overview_wrap">
					<div className="overview_header">
						<div className="rs_fh_left">
							<input className="flat_input" type="text" value={ search } onChange={ ( e ) => { setSearch( e.target.value ); setPage( 1 ); } } placeholder={ __( 'Search Modules...', 'smart-slide' ) } />
						</div>
						<div className="rs_fh_right">
							<select className="ss-select" value={ sortBy } onChange={ ( e ) => setSortBy( e.target.value ) }>
								<option value="datedesc">{ __( 'Sort by Creation', 'smart-slide' ) }</option>
								<option value="date">{ __( 'Creation Ascending', 'smart-slide' ) }</option>
								<option value="title">{ __( 'Sort by Title', 'smart-slide' ) }</option>
								<option value="titledesc">{ __( 'Title Descending', 'smart-slide' ) }</option>
							</select>
							<select className="ss-select" value={ filterBy } onChange={ ( e ) => { setFilterBy( e.target.value ); setPage( 1 ); } }>
								<option value="all">{ __( 'Show all Modules', 'smart-slide' ) }</option>
								<option value="fullwidth">{ __( 'Full-Width', 'smart-slide' ) }</option>
								<option value="auto">{ __( 'Auto Layout', 'smart-slide' ) }</option>
								<option value="fullscreen">{ __( 'Full-Screen', 'smart-slide' ) }</option>
							</select>
							{ folders.length > 0 && (
								<select className="ss-select" value={ activeFolder } onChange={ ( e ) => setActiveFolder( e.target.value ) }>
									<option value="all">{ __( 'All Folders', 'smart-slide' ) }</option>
									{ folders.map( ( f ) => <option key={ f } value={ f }>{ f }</option> ) }
								</select>
							) }
							<button type="button" className="basic_action_button" onClick={ addFolder }><i className="material-icons">add</i>{ __( 'Add Folder', 'smart-slide' ) }</button>
						</div>
						<div className="tp-clearfix" />
					</div>

					<div className="overview_elements">
						{ loading && <p>{ __( 'Loading modules...', 'smart-slide' ) }</p> }
						{ ! loading && ! pageItems.length && <p>{ __( 'No modules found.', 'smart-slide' ) }</p> }
						{ pageItems.map( ( s ) => (
							<div key={ s.id } className="ss-module-card">
								<div className="ss-module-card__thumb">
									<span>{ s.title }</span>
									<div className="ss-module-card__overlay">
										<button type="button" className="ss-icon-btn" onClick={ () => onEditSlider( s.id ) } title={ __( 'Edit', 'smart-slide' ) }><i className="material-icons">edit</i></button>
										<button type="button" className="ss-icon-btn" onClick={ () => { navigator.clipboard?.writeText( `[smart_slide alias="${ s.alias }"]` ); notify( __( 'Shortcode copied!', 'smart-slide' ) ); } } title={ __( 'Copy Shortcode', 'smart-slide' ) }><i className="material-icons">code</i></button>
										<button type="button" className="ss-icon-btn" onClick={ () => exportSlider( s ) } title={ __( 'Export JSON', 'smart-slide' ) }><i className="material-icons">file_download</i></button>
										<button type="button" className="ss-icon-btn" onClick={ () => duplicateSlider( s.id ) } title={ __( 'Duplicate', 'smart-slide' ) }><i className="material-icons">content_copy</i></button>
										<button type="button" className="ss-icon-btn ss-icon-btn--danger" onClick={ () => deleteSlider( s.id ) } title={ __( 'Delete', 'smart-slide' ) }><i className="material-icons">delete</i></button>
									</div>
								</div>
								<div className="ss-module-card__meta">
									<p className="ss-module-card__title">{ s.title }</p>
									<div className="ss-module-card__sub">
										<span>[smart_slide alias=&quot;{ s.alias }&quot;]</span>
										<span>{ s.slide_count } { __( 'slide(s)', 'smart-slide' ) }</span>
									</div>
								</div>
							</div>
						) ) }
					</div>

					<div className="overview_header_footer">
						<div className="rs_fh_right">
							<div className="ov-pagination">
								{ Array.from( { length: totalPages }, ( _, i ) => i + 1 ).map( ( p ) => (
									<button key={ p } type="button" className={ `ss-page-btn ${ p === currentPage ? 'is-active' : '' }` } onClick={ () => setPage( p ) }>{ p }</button>
								) ) }
							</div>
							<select className="ss-select" value={ perPage === 9999 ? 'all' : perPage } onChange={ ( e ) => { setPerPage( e.target.value === 'all' ? 9999 : Number( e.target.value ) ); setPage( 1 ); } }>
								<option value={ 4 }>4</option>
								<option value={ 8 }>8</option>
								<option value={ 16 }>16</option>
								<option value={ 32 }>32</option>
								<option value={ 64 }>64</option>
								<option value="all">{ __( 'Show All', 'smart-slide' ) }</option>
							</select>
						</div>
						<div className="tp-clearfix" />
					</div>
				</div>

				<div className="div60" />

				<div id="plugin_update_row" className="plugin_inforow">
					<div>
						<h3 className="pli_title">{ __( 'Plugin Updates & System Requirements', 'smart-slide' ) }</h3>
						<div className="ss-sys-row"><i className="material-icons">flag</i><span>{ __( 'Installed Version:', 'smart-slide' ) } <strong>{ bootstrap.version }</strong></span></div>
						<div className="ss-sys-row"><i className="material-icons">cloud_download</i><span>{ __( 'Available Version:', 'smart-slide' ) } <strong>{ bootstrap.version }</strong></span></div>
						<div className="ss-sys-row"><i className="material-icons">done</i><span>{ __( 'PHP Version:', 'smart-slide' ) } <strong>{ bootstrap.phpVersion }</strong></span></div>
						<div className="ss-sys-row"><i className="material-icons">done</i><span>{ __( 'Memory Limit:', 'smart-slide' ) } <strong>{ bootstrap.memoryLimit }</strong></span></div>
						<div className="ss-sys-row"><i className="material-icons">done</i><span>{ __( 'Upload Max Filesize:', 'smart-slide' ) } <strong>{ bootstrap.uploadMax }</strong></span></div>
					</div>
					<div id="plugin_license_row">
						<h3 className="pli_title">{ __( 'Open Source License & Shortcode Usage', 'smart-slide' ) }</h3>
						<div className="ss-sys-row"><i className="material-icons">public</i><span>{ __( 'License: GPLv2 or later (100% Open Source — All Features Unlocked)', 'smart-slide' ) }</span></div>
						<code className="ss-code-box">[smart_slide alias=&quot;welcome-hero&quot;]</code>
						<code className="ss-code-box">&lt;?php echo do_shortcode( &apos;[smart_slide alias=&quot;welcome-hero&quot;]&apos; ); ?&gt;</code>
					</div>
				</div>

				<div className="div60" />

				<div id="plugin_news_row" className="plugin_inforow">
					<div>
						<h3 className="pli_title">{ __( 'Smart Slide News & Changelog', 'smart-slide' ) }</h3>
						<p><strong>v2.0.0:</strong> { __( 'Modular TypeScript + WordPress React, REST API, GSAP 3, Three.js WebGL 3D transitions, WaveSurfer.js audio waveforms, and Google Fonts.', 'smart-slide' ) }</p>
					</div>
					<div>
						<h3 className="pli_title">{ __( 'Engine Stack', 'smart-slide' ) }</h3>
						<p>{ __( 'TypeScript + React + GSAP 3 + Three.js WebGL + WaveSurfer.js + CodeMirror + Gutenberg Block.', 'smart-slide' ) }</p>
					</div>
				</div>
			</div>
		</>
	);
}
