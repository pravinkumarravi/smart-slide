import { __ } from '@wordpress/i18n';

export type OverviewModalType = 'globals' | 'templates' | 'import' | 'addons' | null;

interface OverviewMenuProps {
	sliderCount: number;
	onOpenModal: ( modal: OverviewModalType ) => void;
}

export default function OverviewMenu( { sliderCount, onOpenModal }: OverviewMenuProps ) {
	const scrollTo = ( id: string ) => {
		document.getElementById( id )?.scrollIntoView( { behavior: 'smooth' } );
	};

	return (
		<div id="rs_overview_menu">
			<button type="button" className="rso_scrollmenuitem" onClick={ () => scrollTo( 'rs_overview' ) }>
				<i className="material-icons">view_module</i>{ __( 'Modules', 'smart-slide' ) }
			</button>
			<button type="button" className="rso_scrollmenuitem" onClick={ () => scrollTo( 'plugin_update_row' ) }>
				<i className="material-icons">update</i>{ __( 'Updates', 'smart-slide' ) }
			</button>
			<button type="button" className="rso_scrollmenuitem" onClick={ () => scrollTo( 'plugin_news_row' ) }>
				<i className="material-icons">library_books</i>{ __( 'News', 'smart-slide' ) }
			</button>
			<button type="button" className="rso_scrollmenuitem" onClick={ () => onOpenModal( 'globals' ) }>
				<i className="material-icons">settings</i>{ __( 'Globals', 'smart-slide' ) }
			</button>
			<button type="button" className="rso_scrollmenuitem" onClick={ () => onOpenModal( 'templates' ) }>
				<i className="material-icons">chrome_reader_mode</i>{ __( "FAQ's", 'smart-slide' ) }
			</button>
			<button type="button" className="rso_scrollmenuitem" onClick={ () => onOpenModal( 'addons' ) }>
				<i className="material-icons">contact_support</i>{ __( 'Support', 'smart-slide' ) }
			</button>
			<div className="rso_scrollmenuitem" id="rso_menu_notices">
				<i className="material-icons">notifications_active</i>
				<span id="rs_notice_counter">{ sliderCount }</span>
			</div>
		</div>
	);
}
