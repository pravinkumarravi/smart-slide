import Ajv, { ErrorObject } from 'ajv';
import schema from './schema.json';
import type { SmartSlideDoc } from './types';

export interface ValidationIssue {
	path: string;
	message: string;
}

export interface ValidationResult {
	valid: boolean;
	errors: ValidationIssue[];
}

const ajv = new Ajv( { allErrors: true, strict: false } );
const validateSchema = ajv.compile<SmartSlideDoc>( schema );

function formatAjvErrors( errors: ErrorObject[] | null | undefined ): ValidationIssue[] {
	if ( ! errors ) {
		return [];
	}
	return errors.map( ( err ) => ( {
		path: err.instancePath || '/',
		message: err.message || 'Invalid value',
	} ) );
}

/**
 * Validates any unknown input against the SmartSlideDoc JSON Schema
 * plus semantic invariants (unique IDs, valid parentId, timing.start <= timing.end).
 */
export function validateDoc( input: unknown ): ValidationResult {
	const schemaOk = validateSchema( input );
	const errors: ValidationIssue[] = formatAjvErrors( validateSchema.errors );

	if ( ! schemaOk ) {
		return { valid: false, errors };
	}

	const doc = input as SmartSlideDoc;
	const slideIds = new Set<string>();

	doc.slides.forEach( ( slide, sIdx ) => {
		if ( slideIds.has( slide.id ) ) {
			errors.push( {
				path: `/slides/${ sIdx }/id`,
				message: `Duplicate slide id "${ slide.id }"`,
			} );
		}
		slideIds.add( slide.id );

		const layerIds = new Set<string>();
		slide.layers.forEach( ( layer, lIdx ) => {
			if ( layerIds.has( layer.id ) ) {
				errors.push( {
					path: `/slides/${ sIdx }/layers/${ lIdx }/id`,
					message: `Duplicate layer id "${ layer.id }"`,
				} );
			}
			layerIds.add( layer.id );

			if ( layer.timing.start > layer.timing.end ) {
				errors.push( {
					path: `/slides/${ sIdx }/layers/${ lIdx }/timing`,
					message: `timing.start (${ layer.timing.start }) must be <= timing.end (${ layer.timing.end })`,
				} );
			}
		} );

		slide.layers.forEach( ( layer, lIdx ) => {
			if ( layer.parentId !== undefined ) {
				if ( layer.parentId === layer.id ) {
					errors.push( {
						path: `/slides/${ sIdx }/layers/${ lIdx }/parentId`,
						message: `Layer "${ layer.id }" cannot reference itself as parentId`,
					} );
				} else if ( ! layerIds.has( layer.parentId ) ) {
					errors.push( {
						path: `/slides/${ sIdx }/layers/${ lIdx }/parentId`,
						message: `Unknown parentId "${ layer.parentId }"`,
					} );
				}
			}
		} );
	} );

	return {
		valid: errors.length === 0,
		errors,
	};
}
