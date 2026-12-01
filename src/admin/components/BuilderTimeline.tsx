import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import type { Layer } from '../../types/smart-slide';

interface BuilderTimelineProps {
	layers: Layer[];
	selectedLayerIdx: number;
	slideDuration: number;
	onSelectLayer: ( idx: number ) => void;
	onPlayPreview: () => void;
}

const SECONDS = [ '0s', '1s', '2s', '3s', '4s', '5s', '6s', '7s', '8s', '9s', '10s' ];

export default function BuilderTimeline( {
	layers,
	selectedLayerIdx,
	slideDuration,
	onSelectLayer,
	onPlayPreview,
}: BuilderTimelineProps ) {
	const [ collapsed, setCollapsed ] = useState( false );

	return (
		<div id="builder_timeline">
			<div className="ss-timeline-header">
				<div style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
					<button type="button" className="ss-subtab-btn" onClick={ () => setCollapsed( ! collapsed ) } title={ __( 'Collapse / Expand', 'smart-slide' ) }>
						<i className="material-icons" style={ { fontSize: 16, verticalAlign: 'middle' } }>{ collapsed ? 'expand_less' : 'expand_more' }</i>
					</button>
					<button type="button" className="ss-subtab-btn" onClick={ onPlayPreview } title={ __( 'Play Timeline', 'smart-slide' ) }>
						<i className="material-icons" style={ { fontSize: 16, verticalAlign: 'middle' } }>play_arrow</i>
					</button>
					<span><i className="material-icons" style={ { fontSize: 16, verticalAlign: 'middle' } }>timeline</i> { __( 'Layer Timeline', 'smart-slide' ) }</span>
				</div>
				<span>{ __( 'Duration:', 'smart-slide' ) } 00:0{ Math.round( slideDuration / 1000 ) }:00</span>
			</div>

			{ ! collapsed && (
				<>
					<div className="ss-timeline-ruler">
						<span>EDITOR</span>
						<div className="ss-timeline-seconds">
							{ SECONDS.map( ( s ) => <span key={ s }>{ s }</span> ) }
						</div>
					</div>

					<div className="ss-timeline-track ss-timeline-track--bg">
						<span><i className="material-icons" style={ { fontSize: 14, verticalAlign: 'middle', marginRight: 4 } }>burst_mode</i>{ __( 'Slide BG Animation', 'smart-slide' ) }</span>
						<div className="ss-timeline-bar-wrap">
							<div className="ss-timeline-bar" style={ { left: '0%', width: '10%' } } />
						</div>
					</div>

					{ layers.map( ( layer, idx ) => {
						const leftPct = Math.min( 80, Math.round( ( layer.delay || 0 ) / 100 ) );
						const widthPct = Math.max( 6, Math.min( 100 - leftPct, Math.round( ( layer.duration || 600 ) / 100 ) ) );
						return (
							<div
								key={ layer.id }
								className={ `ss-timeline-track ${ idx === selectedLayerIdx ? 'is-selected' : '' }` }
								onClick={ () => onSelectLayer( idx ) }
							>
								<span>{ layer.alias || layer.type }</span>
								<div className="ss-timeline-bar-wrap">
									<div className="ss-timeline-bar" style={ { left: `${ leftPct }%`, width: `${ widthPct }%` } } />
								</div>
							</div>
						);
					} ) }
				</>
			) }
		</div>
	);
}
