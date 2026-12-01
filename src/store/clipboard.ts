import { resolveDeviceBox, type DeviceKey, type Layer, type Slide } from '../schema';
import type { AspectData, ClipboardAspect } from './types';

let uidCounter = 0;

export function generateId( prefix: string ): string {
	uidCounter += 1;
	return `${ prefix }-${ Date.now().toString( 36 ) }-${ uidCounter.toString( 36 ) }`;
}

export function deepClone< T >( value: T ): T {
	return JSON.parse( JSON.stringify( value ) ) as T;
}

/**
 * Clones a set of layers (including any descendants) and remaps IDs + parentId
 * references within the cloned subset.
 */
export function cloneLayersWithNewIds( layers: Layer[], offsetPx = 16 ): Layer[] {
	const idMap = new Map< string, string >();
	const cloned = layers.map( ( layer ) => {
		const newId = generateId( 'layer' );
		idMap.set( layer.id, newId );
		return deepClone( layer );
	} );

	return cloned.map( ( layer ) => {
		const mappedParent =
			layer.parentId && idMap.has( layer.parentId )
				? idMap.get( layer.parentId )
				: layer.parentId;
		const next: Layer = {
			...layer,
			id: idMap.get( layer.id ) ?? generateId( 'layer' ),
			name: `${ layer.name } Copy`,
			parentId: mappedParent,
			perDevice: {
				...layer.perDevice,
				desktop: {
					...layer.perDevice.desktop,
					x: layer.perDevice.desktop.x + offsetPx,
					y: layer.perDevice.desktop.y + offsetPx,
				},
			},
		};
		return next;
	} );
}

export function extractAspect(
	aspect: ClipboardAspect,
	layer: Layer | undefined,
	slide: Slide | undefined,
	device: DeviceKey,
	sequenceId: string
): AspectData | null {
	if ( aspect === 'background' ) {
		if ( ! slide ) return null;
		return { aspect: 'background', background: deepClone( slide.background ) };
	}
	if ( ! layer ) return null;

	const box = resolveDeviceBox( layer.perDevice, device );
	switch ( aspect ) {
		case 'style':
			return { aspect: 'style', style: deepClone( layer.style ) };
		case 'extraStyle':
			return { aspect: 'extraStyle', extraStyle: deepClone( layer.extraStyle ) };
		case 'interaction':
			return { aspect: 'interaction', interaction: deepClone( layer.interaction ) };
		case 'size':
			return { aspect: 'size', w: box.w, h: box.h };
		case 'position':
			return { aspect: 'position', x: box.x, y: box.y };
		case 'visibility':
			return { aspect: 'visibility', visible: box.visible };
		case 'animationClips':
			return {
				aspect: 'animationClips',
				sequenceId,
				clips: deepClone( layer.animation.clips[ sequenceId ] ?? [] ),
			};
		case 'animationAndSequences':
			return { aspect: 'animationAndSequences', clips: deepClone( layer.animation.clips ) };
		case 'parallax':
			return { aspect: 'parallax', parallax: deepClone( layer.parallax ) };
	}
}

export function applyAspectToLayer(
	layer: Layer,
	data: AspectData,
	device: DeviceKey
): void {
	const ensureDeviceBox = (): void => {
		if ( device !== 'desktop' && ! layer.perDevice[ device ] ) {
			layer.perDevice[ device ] = {};
		}
	};

	switch ( data.aspect ) {
		case 'style':
			layer.style = deepClone( data.style );
			break;
		case 'extraStyle':
			layer.extraStyle = deepClone( data.extraStyle );
			break;
		case 'interaction':
			layer.interaction = deepClone( data.interaction );
			break;
		case 'size':
			ensureDeviceBox();
			if ( device === 'desktop' ) {
				layer.perDevice.desktop.w = data.w;
				layer.perDevice.desktop.h = data.h;
			} else if ( layer.perDevice[ device ] ) {
				layer.perDevice[ device ]!.w = data.w;
				layer.perDevice[ device ]!.h = data.h;
			}
			break;
		case 'position':
			ensureDeviceBox();
			if ( device === 'desktop' ) {
				layer.perDevice.desktop.x = data.x;
				layer.perDevice.desktop.y = data.y;
			} else if ( layer.perDevice[ device ] ) {
				layer.perDevice[ device ]!.x = data.x;
				layer.perDevice[ device ]!.y = data.y;
			}
			break;
		case 'visibility':
			ensureDeviceBox();
			if ( device === 'desktop' ) {
				layer.perDevice.desktop.visible = data.visible;
			} else if ( layer.perDevice[ device ] ) {
				layer.perDevice[ device ]!.visible = data.visible;
			}
			break;
		case 'animationClips':
			layer.animation.clips[ data.sequenceId ] = deepClone( data.clips );
			break;
		case 'animationAndSequences':
			layer.animation.clips = deepClone( data.clips );
			break;
		case 'parallax':
			layer.parallax = deepClone( data.parallax );
			break;
		case 'background':
			break;
	}
}
