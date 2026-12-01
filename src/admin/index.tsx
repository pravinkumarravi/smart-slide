import { createRoot, useState } from '@wordpress/element';
import './admin.css';
import type { BootstrapData } from '../types/smart-slide';
import Overview from './components/Overview';
import Builder from './components/Builder';

function App() {
	const bootstrap: BootstrapData = window.SmartSlideBootstrap || ( {} as BootstrapData );
	const [ activeId, setActiveId ] = useState<number>(
		bootstrap.view === 'slide' && bootstrap.sliderId ? Number( bootstrap.sliderId ) : 0
	);

	const openBuilder = ( id: number ) => {
		const url = `${ bootstrap.adminUrl }&view=slide&id=${ id }`;
		window.history.pushState( {}, '', url );
		setActiveId( Number( id ) );
	};

	const backToOverview = () => {
		window.history.pushState( {}, '', bootstrap.adminUrl );
		setActiveId( 0 );
	};

	if ( activeId > 0 ) {
		return <Builder sliderId={ activeId } bootstrap={ bootstrap } onBack={ backToOverview } />;
	}

	return <Overview bootstrap={ bootstrap } onEditSlider={ openBuilder } />;
}

const rootEl = document.getElementById( 'smart-slide-root' );
if ( rootEl ) {
	createRoot( rootEl ).render( <App /> );
}
