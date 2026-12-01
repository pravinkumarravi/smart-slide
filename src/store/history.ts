import { applyPatches, enablePatches, produceWithPatches, type Patch } from 'immer';
import type { SmartSlideDoc } from '../schema';
import type { PatchEntry } from './types';

enablePatches();

export const MAX_HISTORY_STEPS = 100;

export interface HistoryState {
	past: PatchEntry[];
	future: PatchEntry[];
}

export function createEmptyHistory(): HistoryState {
	return { past: [], future: [] };
}

export function applyDocMutation(
	doc: SmartSlideDoc,
	recipe: ( draft: SmartSlideDoc ) => void
): { nextDoc: SmartSlideDoc; patches: Patch[]; inversePatches: Patch[] } {
	const [ nextDoc, patches, inversePatches ] = produceWithPatches( doc, recipe );
	return { nextDoc, patches, inversePatches };
}

export function pushHistoryEntry( history: HistoryState, entry: PatchEntry ): HistoryState {
	if ( entry.patches.length === 0 ) {
		return history;
	}
	const nextPast = [ ...history.past, entry ];
	if ( nextPast.length > MAX_HISTORY_STEPS ) {
		nextPast.shift();
	}
	return {
		past: nextPast,
		future: [],
	};
}

export function stepUndo(
	doc: SmartSlideDoc,
	history: HistoryState
): { doc: SmartSlideDoc; history: HistoryState; didUndo: boolean } {
	if ( history.past.length === 0 ) {
		return { doc, history, didUndo: false };
	}
	const entry = history.past[ history.past.length - 1 ];
	const prevDoc = applyPatches( doc, entry.inversePatches );
	return {
		doc: prevDoc,
		history: {
			past: history.past.slice( 0, -1 ),
			future: [ entry, ...history.future ].slice( 0, MAX_HISTORY_STEPS ),
		},
		didUndo: true,
	};
}

export function stepRedo(
	doc: SmartSlideDoc,
	history: HistoryState
): { doc: SmartSlideDoc; history: HistoryState; didRedo: boolean } {
	if ( history.future.length === 0 ) {
		return { doc, history, didRedo: false };
	}
	const entry = history.future[ 0 ];
	const nextDoc = applyPatches( doc, entry.patches );
	const nextPast = [ ...history.past, entry ].slice( -MAX_HISTORY_STEPS );
	return {
		doc: nextDoc,
		history: {
			past: nextPast,
			future: history.future.slice( 1 ),
		},
		didRedo: true,
	};
}
