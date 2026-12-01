import { registerBlockType } from '@wordpress/blocks';
import { useBlockProps } from '@wordpress/block-editor';
import { Placeholder, SelectControl } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { __ } from '@wordpress/i18n';
import type { Slider } from '../types/smart-slide';

interface BlockAttributes {
	alias: string;
}

registerBlockType<BlockAttributes>( 'smart-slide/slider', {
	edit: ( { attributes, setAttributes } ) => {
		const [ sliders, setSliders ] = useState<Slider[]>( [] );
		const blockProps = useBlockProps();

		useEffect( () => {
			apiFetch<Slider[]>( { path: '/smart-slide/v1/sliders' } ).then( ( res ) => {
				if ( Array.isArray( res ) ) setSliders( res );
			} );
		}, [] );

		const options = [
			{ label: __( '— Select a Smart Slide Module —', 'smart-slide' ), value: '' },
			...sliders.map( ( s ) => ( { label: `${ s.title } (${ s.alias })`, value: s.alias } ) ),
		];

		return (
			<div { ...blockProps }>
				<Placeholder icon="slides" label={ __( 'Smart Slide', 'smart-slide' ) }>
					<SelectControl
						label={ __( 'Module', 'smart-slide' ) }
						value={ attributes.alias }
						options={ options }
						onChange={ ( alias: string ) => setAttributes( { alias } ) }
					/>
				</Placeholder>
			</div>
		);
	},
	save: () => null,
} );
