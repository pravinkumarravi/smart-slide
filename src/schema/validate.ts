import Ajv from 'ajv';
import schema from './schema.json';
import type { Layer, SmartSlideDoc } from './types';

export interface ValidationIssue {
	path: string;
	message: string;
}

export interface ValidationResult {
	valid: boolean;
	errors: ValidationIssue[];
}

const ajv = new Ajv( { allErrors: true, strict: false } );
const compiledValidate = ajv.compile( schema );

function validateLayerTree(
	layers: Layer[],
	basePath: string,
	sequenceIds: Set< string >,
	errors: ValidationIssue[]
): void {
	const layerIds = new Set< string >();

	layers.forEach( ( layer, lIdx ) => {
		const lPath = `${ basePath }[${ lIdx }]`;
		if ( layerIds.has( layer.id ) ) {
			errors.push( { path: `${ lPath }.id`, message: `Duplicate layer id "${ layer.id }"` } );
		}
		layerIds.add( layer.id );

		if ( layer.parentId === layer.id ) {
			errors.push( {
				path: `${ lPath }.parentId`,
				message: `Layer "${ layer.id }" cannot reference itself as parentId`,
			} );
		}

		// Validate clip sequence keys, keyframe IDs, and repeat references.
		for ( const [ seqKey, clips ] of Object.entries( layer.animation.clips ) ) {
			if ( ! sequenceIds.has( seqKey ) ) {
				errors.push( {
					path: `${ lPath }.animation.clips.${ seqKey }`,
					message: `Clip map references unknown sequence "${ seqKey }"`,
				} );
			}
			clips.forEach( ( clip, cIdx ) => {
				if ( clip.sequenceId !== seqKey ) {
					errors.push( {
						path: `${ lPath }.animation.clips.${ seqKey }[${ cIdx }].sequenceId`,
						message: `Clip sequenceId "${ clip.sequenceId }" does not match key "${ seqKey }"`,
					} );
				}
				const kfIds = new Set( clip.keyframes.map( ( k ) => k.id ) );
				if ( kfIds.size !== clip.keyframes.length ) {
					errors.push( {
						path: `${ lPath }.animation.clips.${ seqKey }[${ cIdx }].keyframes`,
						message: `Duplicate keyframe id in clip "${ clip.id }"`,
					} );
				}
				if ( clip.repeat ) {
					if ( ! kfIds.has( clip.repeat.fromKf ) ) {
						errors.push( {
							path: `${ lPath }.animation.clips.${ seqKey }[${ cIdx }].repeat.fromKf`,
							message: `Unknown repeat fromKf "${ clip.repeat.fromKf }"`,
						} );
					}
					if ( ! kfIds.has( clip.repeat.toKf ) ) {
						errors.push( {
							path: `${ lPath }.animation.clips.${ seqKey }[${ cIdx }].repeat.toKf`,
							message: `Unknown repeat toKf "${ clip.repeat.toKf }"`,
						} );
					}
				}
			} );
		}
	} );

	// Validate parentId references and detect cycles.
	const parentMap = new Map< string, string | undefined >();
	layers.forEach( ( l ) => parentMap.set( l.id, l.parentId ) );

	layers.forEach( ( layer, lIdx ) => {
		if ( layer.parentId && ! layerIds.has( layer.parentId ) ) {
			errors.push( {
				path: `${ basePath }[${ lIdx }].parentId`,
				message: `Unknown parentId "${ layer.parentId }"`,
			} );
			return;
		}
		const visited = new Set< string >( [ layer.id ] );
		let curr = layer.parentId;
		while ( curr ) {
			if ( visited.has( curr ) ) {
				errors.push( {
					path: `${ basePath }[${ lIdx }].parentId`,
					message: `Cycle detected in parentId chain for layer "${ layer.id }"`,
				} );
				break;
			}
			visited.add( curr );
			curr = parentMap.get( curr );
		}
	} );
}

/**
 * Validates any unknown input against the SmartSlideDoc JSON Schema
 * plus semantic invariants (unique IDs, parentId tree integrity, clip/repeat refs).
 */
export function validateDoc( input: unknown ): ValidationResult {
	const ok = compiledValidate( input );
	const errors: ValidationIssue[] = [];

	if ( ! ok && compiledValidate.errors ) {
		for ( const err of compiledValidate.errors ) {
			errors.push( {
				path: err.instancePath || '/',
				message: err.message || 'Schema validation error',
			} );
		}
		return { valid: false, errors };
	}

	const doc = input as SmartSlideDoc;
	const slideIds = new Set< string >();
	const allSeqIds = new Set< string >();

	doc.slides.forEach( ( slide, sIdx ) => {
		if ( slideIds.has( slide.id ) ) {
			errors.push( { path: `/slides/${ sIdx }/id`, message: `Duplicate slide id "${ slide.id }"` } );
		}
		slideIds.add( slide.id );

		const seqIds = new Set< string >();
		slide.sequences.forEach( ( seq, qIdx ) => {
			if ( seqIds.has( seq.id ) ) {
				errors.push( {
					path: `/slides/${ sIdx }/sequences/${ qIdx }/id`,
					message: `Duplicate sequence id "${ seq.id }"`,
				} );
			}
			seqIds.add( seq.id );
			allSeqIds.add( seq.id );
		} );

		validateLayerTree( slide.layers, `/slides/${ sIdx }/layers`, seqIds, errors );
	} );

	if ( doc.globalLayers.length > 0 ) {
		// Global layers can target any sequence ID defined across slides, or default enter/exit.
		const globalSeqIds = new Set< string >( [ 'enter', 'exit', ...allSeqIds ] );
		validateLayerTree( doc.globalLayers, '/globalLayers', globalSeqIds, errors );
	}

	return {
		valid: errors.length === 0,
		errors,
	};
}
