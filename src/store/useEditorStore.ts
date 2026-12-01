import { produceWithPatches } from 'immer';
import { create } from 'zustand';
import {
	createDefaultSequences,
	resolveDeviceBox,
	SAMPLE_HERO_DOC,
	type DeviceBox,
	type DeviceKey,
	type Layer,
	type LayerTiming,
	type ModuleSettings,
	type Slide,
	type SlideBackgroundAnimation,
	type SmartSlideDoc,
} from '../schema';
import { AutosaveController, type SaveTransport } from './autosave';
import {
	applyAspectToLayer,
	cloneLayersWithNewIds,
	deepClone,
	extractAspect,
	generateId,
} from './clipboard';
import {
	applyDocMutation,
	createEmptyHistory,
	pushHistoryEntry,
	stepRedo,
	stepUndo,
	type HistoryState,
} from './history';
import type {
	AlignMode,
	ArrangeMode,
	ClipboardAspect,
	ClipboardPayload,
	DistributeAxis,
	DockPanelKey,
	EditorMode,
	PanelState,
	SaveStatus,
	TimelineState,
	TransactionSnapshot,
} from './types';

const DEFAULT_TIMELINE_STATE: TimelineState = {
	zoom: 100,
	scrollX: 0,
	scrollY: 0,
	snapEnabled: true,
	rowHeight: 36,
	selectedClipIds: [],
	playbackRate: 1,
	loop: false,
	playSelectedOnly: false,
	dockHeight: 220,
	trackListWidth: 290,
	marqueeMode: false,
	timelineMode: 'edit',
	filter: 'all',
	search: '',
	zoomBySlide: {},
};

const PANEL_STORAGE_KEY = 'smart_slide_panel_state_v1';

const DEFAULT_PANEL_STATE: PanelState = {
	openDocks: { settings: false, slides: false, layers: true, add: false },
	activeDock: 'layers',
	dockWidth: 260,
	inspectorWidth: 300,
	timelineHeight: 220,
	timelineOpen: true,
};

function loadPersistedPanelState(): PanelState {
	if ( typeof window === 'undefined' || ! window.localStorage ) {
		return DEFAULT_PANEL_STATE;
	}
	try {
		const raw = window.localStorage.getItem( PANEL_STORAGE_KEY );
		if ( ! raw ) return DEFAULT_PANEL_STATE;
		const parsed = JSON.parse( raw ) as Partial< PanelState >;
		return {
			...DEFAULT_PANEL_STATE,
			...parsed,
			openDocks: {
				...DEFAULT_PANEL_STATE.openDocks,
				...( parsed.openDocks ?? {} ),
			},
		};
	} catch {
		return DEFAULT_PANEL_STATE;
	}
}

function persistPanelState( state: PanelState ): void {
	if ( typeof window === 'undefined' || ! window.localStorage ) {
		return;
	}
	try {
		window.localStorage.setItem( PANEL_STORAGE_KEY, JSON.stringify( state ) );
	} catch {
		// Ignore storage quota errors.
	}
}

function getActiveLayerArray( draft: SmartSlideDoc, slideId: string, isGlobal: boolean ): Layer[] | null {
	if ( isGlobal ) {
		return draft.globalLayers;
	}
	const slide = draft.slides.find( ( s ) => s.id === slideId );
	return slide ? slide.layers : null;
}

function collectSubtreeIds( layers: Layer[], rootIds: string[] ): Set< string > {
	const result = new Set< string >( rootIds );
	let added = true;
	while ( added ) {
		added = false;
		for ( const layer of layers ) {
			if ( layer.parentId && result.has( layer.parentId ) && ! result.has( layer.id ) ) {
				result.add( layer.id );
				added = true;
			}
		}
	}
	return result;
}

function setLayerBoxCoords(
	layer: Layer,
	device: DeviceKey,
	coords: Partial< DeviceBox >
): void {
	if ( device === 'desktop' ) {
		Object.assign( layer.perDevice.desktop, coords );
	} else {
		if ( ! layer.perDevice[ device ] ) {
			layer.perDevice[ device ] = {};
		}
		Object.assign( layer.perDevice[ device ]!, coords );
	}
}

function numericSize( val: number | 'auto', fallback = 120 ): number {
	return typeof val === 'number' ? val : fallback;
}

const autosaveController = new AutosaveController( 2000 );

export interface EditorStoreState {
	doc: SmartSlideDoc;
	selection: string[];
	activeSlideId: string;
	editingGlobalLayers: boolean;
	activeDevice: DeviceKey;
	activeSequenceId: string;
	editorMode: EditorMode;
	currentTime: number;
	isPlaying: boolean;
	zoom: number | 'fit';
	pan: { x: number; y: number };
	panelState: PanelState;
	timeline: TimelineState;
	clipboard: ClipboardPayload | null;
	history: HistoryState;
	transaction: TransactionSnapshot | null;
	saveStatus: SaveStatus;
	lastSavedAt: string | null;
	saveError: string | null;
	autosaveEnabled: boolean;

	// Lifecycle & UI
	loadDoc: ( doc: SmartSlideDoc ) => void;
	setSelection: ( ids: string[] ) => void;
	selectLayer: ( id: string, multi?: boolean ) => void;
	clearSelection: () => void;
	setActiveSlide: ( slideId: string ) => void;
	setEditingGlobalLayers: ( enabled: boolean ) => void;
	setActiveDevice: ( device: DeviceKey ) => void;
	setActiveSequence: ( sequenceId: string ) => void;
	setEditorMode: ( mode: EditorMode ) => void;
	setCurrentTime: ( ms: number ) => void;
	setIsPlaying: ( playing: boolean ) => void;
	setZoom: ( zoom: number | 'fit' ) => void;
	setPan: ( pan: { x: number; y: number } ) => void;
	setPanelState: ( patch: Partial< PanelState > ) => void;
	toggleDock: ( dock: DockPanelKey ) => void;
	toggleTimeline: ( open?: boolean ) => void;

	// History & Transactions
	beginTransaction: ( label: string ) => void;
	commitTransaction: () => void;
	cancelTransaction: () => void;
	undo: () => void;
	redo: () => void;

	// Layer operations
	addLayer: ( layer: Layer, insertIndex?: number ) => void;
	updateLayer: ( id: string, updater: ( layer: Layer ) => void, label?: string ) => void;
	duplicateLayers: ( ids?: string[] ) => void;
	deleteLayers: ( ids?: string[] ) => void;
	reorderLayer: ( layerId: string, targetIndex: number, newParentId?: string ) => void;
	groupLayers: ( ids?: string[] ) => void;
	ungroupLayer: ( groupId: string ) => void;
	nestLayer: ( layerId: string, parentId: string ) => void;
	unnestLayer: ( layerId: string ) => void;
	toggleLock: ( ids?: string[] ) => void;
	toggleHide: ( ids?: string[] ) => void;

	// Alignment, distribution, arrangement & timeline sync
	alignLayers: ( mode: AlignMode, ids?: string[] ) => void;
	distributeLayers: ( axis: DistributeAxis, ids?: string[] ) => void;
	arrangeLayers: ( mode: ArrangeMode, ids?: string[] ) => void;
	startAtSameTime: ( ids?: string[] ) => void;

	// Slide & settings operations
	addSlide: ( slide?: Slide ) => void;
	duplicateSlide: ( slideId: string ) => void;
	deleteSlide: ( slideId: string ) => void;
	reorderSlides: ( fromIndex: number, toIndex: number ) => void;
	updateSlide: ( slideId: string, updater: ( slide: Slide ) => void, label?: string ) => void;
	updateSettings: ( updater: ( settings: ModuleSettings ) => void, label?: string ) => void;

	// Clipboard
	copyLayers: ( ids?: string[] ) => void;
	copyAspect: ( aspect: ClipboardAspect, layerId?: string ) => void;
	pasteBeforeSelected: () => void;
	pasteAfterSelected: () => void;
	pasteAspect: ( ids?: string[] ) => void;

	// Persistence
	saveNow: () => Promise< void >;
	setSaveTransport: ( transport: SaveTransport ) => void;
	setAutosaveEnabled: ( enabled: boolean ) => void;

	// Timeline
	setTimelineState: ( patch: Partial< TimelineState > ) => void;
	selectClips: ( clipIds: string[], multi?: boolean ) => void;
	clearClipSelection: () => void;
	updateLayerTiming: ( layerId: string, updater: ( timing: LayerTiming ) => void, label?: string ) => void;
	updateSlideBgAnimation: ( patch: Partial< SlideBackgroundAnimation > ) => void;
	nudgeSelectedClips: ( deltaMs: number ) => void;
	staggerSelectedClips: ( stepMs: number ) => void;
}

export const useEditorStore = create< EditorStoreState >( ( set, get ) => {
	const initialDoc = deepClone( SAMPLE_HERO_DOC );

	const mutateDoc = ( label: string, recipe: ( draft: SmartSlideDoc ) => void ): void => {
		const state = get();
		const { nextDoc, patches, inversePatches } = applyDocMutation( state.doc, recipe );
		if ( patches.length === 0 ) {
			return;
		}
		if ( state.transaction ) {
			set( {
				doc: nextDoc,
				saveStatus: 'unsaved',
				saveError: null,
			} );
		} else {
			set( {
				doc: nextDoc,
				history: pushHistoryEntry( state.history, { label, patches, inversePatches } ),
				saveStatus: 'unsaved',
				saveError: null,
			} );
		}

		if ( get().autosaveEnabled ) {
			autosaveController.schedule(
				() => get().doc,
				() => set( { saveStatus: 'saving' } ),
				() =>
					set( {
						saveStatus: 'saved',
						lastSavedAt: new Date().toISOString(),
						saveError: null,
					} ),
				( err ) =>
					set( {
						saveStatus: 'error',
						saveError: err instanceof Error ? err.message : 'Save failed',
					} )
			);
		}
	};

	const pasteLayersRelative = ( placement: 'before' | 'after' ): void => {
		const state = get();
		if ( ! state.clipboard || state.clipboard.kind !== 'layers' ) {
			return;
		}
		const cloned = cloneLayersWithNewIds( state.clipboard.layers );
		mutateDoc( `Paste layers (${ placement })`, ( draft ) => {
			const layers = getActiveLayerArray(
				draft,
				state.activeSlideId,
				state.editingGlobalLayers
			);
			if ( ! layers ) return;
			const anchorId = state.selection[ 0 ];
			const anchorIdx = anchorId ? layers.findIndex( ( l ) => l.id === anchorId ) : -1;
			if ( anchorIdx === -1 ) {
				layers.push( ...cloned );
			} else {
				const insertAt = placement === 'before' ? anchorIdx : anchorIdx + 1;
				layers.splice( insertAt, 0, ...cloned );
			}
		} );
		set( { selection: cloned.map( ( l ) => l.id ) } );
	};

	return {
		doc: initialDoc,
		selection: [],
		activeSlideId: initialDoc.slides[ 0 ]?.id ?? 'slide-1',
		editingGlobalLayers: false,
		activeDevice: 'desktop',
		activeSequenceId: initialDoc.slides[ 0 ]?.sequences[ 0 ]?.id ?? 'enter',
		editorMode: 'design',
		currentTime: 0,
		isPlaying: false,
		zoom: 'fit',
		pan: { x: 0, y: 0 },
		panelState: loadPersistedPanelState(),
		timeline: DEFAULT_TIMELINE_STATE,
		clipboard: null,
		history: createEmptyHistory(),
		transaction: null,
		saveStatus: 'saved',
		lastSavedAt: null,
		saveError: null,
		autosaveEnabled: true,

		loadDoc: ( doc ) => {
			autosaveController.cancel();
			const firstSlide = doc.slides[ 0 ];
			set( {
				doc: deepClone( doc ),
				selection: [],
				activeSlideId: firstSlide?.id ?? '',
				editingGlobalLayers: false,
				activeSequenceId: firstSlide?.sequences[ 0 ]?.id ?? 'enter',
				currentTime: 0,
				isPlaying: false,
				history: createEmptyHistory(),
				transaction: null,
				saveStatus: 'saved',
				saveError: null,
			} );
		},

		setSelection: ( ids ) => set( { selection: Array.from( new Set( ids ) ) } ),

		selectLayer: ( id, multi = false ) =>
			set( ( state ) => {
				if ( ! multi ) {
					return { selection: [ id ] };
				}
				const exists = state.selection.includes( id );
				return {
					selection: exists
						? state.selection.filter( ( item ) => item !== id )
						: [ ...state.selection, id ],
				};
			} ),

		clearSelection: () => set( { selection: [] } ),

		setActiveSlide: ( slideId ) =>
			set( ( state ) => {
				const slide = state.doc.slides.find( ( s ) => s.id === slideId );
				return {
					activeSlideId: slideId,
					editingGlobalLayers: false,
					selection: [],
					activeSequenceId: slide?.sequences[ 0 ]?.id ?? 'enter',
					currentTime: 0,
					isPlaying: false,
				};
			} ),

		setEditingGlobalLayers: ( enabled ) =>
			set( { editingGlobalLayers: enabled, selection: [] } ),

		setActiveDevice: ( device ) => set( { activeDevice: device } ),

		setActiveSequence: ( sequenceId ) => set( { activeSequenceId: sequenceId, currentTime: 0 } ),

		setEditorMode: ( mode ) =>
			set( ( state ) => {
				const nextPanels = {
					...state.panelState,
					timelineOpen: mode === 'motion' ? true : state.panelState.timelineOpen,
				};
				persistPanelState( nextPanels );
				return { editorMode: mode, panelState: nextPanels };
			} ),

		setCurrentTime: ( ms ) => set( { currentTime: Math.max( 0, ms ) } ),

		setIsPlaying: ( playing ) => set( { isPlaying: playing } ),

		setZoom: ( zoom ) =>
			set( {
				zoom: typeof zoom === 'number' ? Math.min( 2, Math.max( 0.25, zoom ) ) : 'fit',
			} ),

		setPan: ( pan ) => set( { pan } ),

		setPanelState: ( patch ) =>
			set( ( state ) => {
				const next = { ...state.panelState, ...patch };
				persistPanelState( next );
				return { panelState: next };
			} ),

		toggleDock: ( dock ) =>
			set( ( state ) => {
				const wasOpen = state.panelState.openDocks[ dock ];
				const nextOpen = ! wasOpen;
				const next: PanelState = {
					...state.panelState,
					openDocks: { ...state.panelState.openDocks, [ dock ]: nextOpen },
					activeDock: nextOpen ? dock : state.panelState.activeDock === dock ? null : state.panelState.activeDock,
				};
				persistPanelState( next );
				return { panelState: next };
			} ),

		toggleTimeline: ( open ) =>
			set( ( state ) => {
				const nextOpen = open !== undefined ? open : ! state.panelState.timelineOpen;
				const next: PanelState = { ...state.panelState, timelineOpen: nextOpen };
				persistPanelState( next );
				return {
					panelState: next,
					editorMode: nextOpen ? 'motion' : state.editorMode,
				};
			} ),

		beginTransaction: ( label ) => {
			const state = get();
			if ( state.transaction ) return;
			set( {
				transaction: {
					label,
					baseDocJson: JSON.stringify( state.doc ),
				},
			} );
		},

		commitTransaction: () => {
			const state = get();
			if ( ! state.transaction ) return;
			const baseDoc = JSON.parse( state.transaction.baseDocJson ) as SmartSlideDoc;
			const currentDoc = state.doc;
			const [ , patches, inversePatches ] = produceWithPatches( baseDoc, () => currentDoc );
			set( {
				transaction: null,
				history:
					patches.length > 0
						? pushHistoryEntry( state.history, {
								label: state.transaction.label,
								patches,
								inversePatches,
						  } )
						: state.history,
			} );
		},

		cancelTransaction: () => {
			const state = get();
			if ( ! state.transaction ) return;
			const baseDoc = JSON.parse( state.transaction.baseDocJson ) as SmartSlideDoc;
			set( {
				doc: baseDoc,
				transaction: null,
			} );
		},

		undo: () =>
			set( ( state ) => {
				const res = stepUndo( state.doc, state.history );
				if ( ! res.didUndo ) return state;
				return { doc: res.doc, history: res.history, saveStatus: 'unsaved' };
			} ),

		redo: () =>
			set( ( state ) => {
				const res = stepRedo( state.doc, state.history );
				if ( ! res.didRedo ) return state;
				return { doc: res.doc, history: res.history, saveStatus: 'unsaved' };
			} ),

		addLayer: ( layer, insertIndex ) => {
			const state = get();
			mutateDoc( `Add ${ layer.name }`, ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				if ( insertIndex !== undefined && insertIndex >= 0 && insertIndex <= layers.length ) {
					layers.splice( insertIndex, 0, deepClone( layer ) );
				} else {
					layers.push( deepClone( layer ) );
				}
			} );
			set( { selection: [ layer.id ] } );
		},

		updateLayer: ( id, updater, label = 'Update layer' ) => {
			const state = get();
			mutateDoc( label, ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				const target = layers?.find( ( l ) => l.id === id );
				if ( target ) {
					updater( target );
				}
			} );
		},

		duplicateLayers: ( ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length === 0 ) return;
			let createdIds: string[] = [];
			mutateDoc( 'Duplicate layers', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				const subtreeIds = collectSubtreeIds( layers, targetIds );
				const toClone = layers.filter( ( l ) => subtreeIds.has( l.id ) );
				const cloned = cloneLayersWithNewIds( toClone );
				createdIds = cloned.map( ( l ) => l.id );
				layers.push( ...cloned );
			} );
			if ( createdIds.length > 0 ) {
				set( { selection: createdIds } );
			}
		},

		deleteLayers: ( ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length === 0 ) return;
			mutateDoc( 'Delete layers', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				const toRemove = collectSubtreeIds( layers, targetIds );
				for ( let i = layers.length - 1; i >= 0; i-- ) {
					if ( toRemove.has( layers[ i ].id ) ) {
						layers.splice( i, 1 );
					}
				}
			} );
			set( ( prev ) => ( {
				selection: prev.selection.filter( ( id ) => ! targetIds.includes( id ) ),
			} ) );
		},

		reorderLayer: ( layerId, targetIndex, newParentId ) => {
			const state = get();
			mutateDoc( 'Reorder layer', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				const fromIndex = layers.findIndex( ( l ) => l.id === layerId );
				if ( fromIndex === -1 ) return;
				const [ moved ] = layers.splice( fromIndex, 1 );
				if ( newParentId !== undefined ) {
					moved.parentId = newParentId || undefined;
				}
				const clamped = Math.max( 0, Math.min( targetIndex, layers.length ) );
				layers.splice( clamped, 0, moved );
			} );
		},

		groupLayers: ( ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length === 0 ) return;
			const groupId = generateId( 'group' );
			mutateDoc( 'Group layers', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				const selected = layers.filter( ( l ) => targetIds.includes( l.id ) );
				if ( selected.length === 0 ) return;
				const firstIdx = layers.findIndex( ( l ) => l.id === selected[ 0 ].id );

				const boxes = selected.map( ( l ) => resolveDeviceBox( l.perDevice, state.activeDevice ) );
				const minX = Math.min( ...boxes.map( ( b ) => b.x ) );
				const minY = Math.min( ...boxes.map( ( b ) => b.y ) );
				const maxX = Math.max( ...boxes.map( ( b ) => b.x + numericSize( b.w, 120 ) ) );
				const maxY = Math.max( ...boxes.map( ( b ) => b.y + numericSize( b.h, 40 ) ) );

				const groupLayer: Layer = {
					id: groupId,
					name: 'Group',
					type: 'group',
					parentId: selected[ 0 ].parentId,
					editorHidden: false,
					editorLocked: false,
					positioning: 'absolute',
					anchor: 'tl',
					perDevice: {
						desktop: {
							x: minX,
							y: minY,
							w: Math.max( 40, maxX - minX ),
							h: Math.max( 40, maxY - minY ),
							visible: true,
						},
					},
					style: {},
					extraStyle: {},
					interaction: {},
					parallax: { enabled: false, depth: 0 },
					content: { kind: 'group' },
					animation: { clips: {} },
					actions: [],
				};

				for ( const item of selected ) {
					item.parentId = groupId;
				}
				layers.splice( Math.max( 0, firstIdx ), 0, groupLayer );
			} );
			set( { selection: [ groupId ] } );
		},

		ungroupLayer: ( groupId ) => {
			const state = get();
			const childIds: string[] = [];
			mutateDoc( 'Ungroup layer', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				const idx = layers.findIndex( ( l ) => l.id === groupId );
				if ( idx === -1 ) return;
				const grandParentId = layers[ idx ].parentId;
				for ( const layer of layers ) {
					if ( layer.parentId === groupId ) {
						layer.parentId = grandParentId;
						childIds.push( layer.id );
					}
				}
				layers.splice( idx, 1 );
			} );
			set( { selection: childIds } );
		},

		nestLayer: ( layerId, parentId ) => {
			if ( layerId === parentId ) return;
			const state = get();
			mutateDoc( 'Nest layer', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				const target = layers?.find( ( l ) => l.id === layerId );
				if ( target ) {
					target.parentId = parentId;
				}
			} );
		},

		unnestLayer: ( layerId ) => {
			const state = get();
			mutateDoc( 'Un-nest layer', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				const target = layers?.find( ( l ) => l.id === layerId );
				if ( target ) {
					target.parentId = undefined;
				}
			} );
		},

		toggleLock: ( ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length === 0 ) return;
			mutateDoc( 'Toggle lock', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				for ( const layer of layers ) {
					if ( targetIds.includes( layer.id ) ) {
						layer.editorLocked = ! layer.editorLocked;
					}
				}
			} );
		},

		toggleHide: ( ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length === 0 ) return;
			mutateDoc( 'Toggle hide', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				for ( const layer of layers ) {
					if ( targetIds.includes( layer.id ) ) {
						layer.editorHidden = ! layer.editorHidden;
					}
				}
			} );
		},

		alignLayers: ( mode, ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length < 2 ) return;
			mutateDoc( `Align ${ mode }`, ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				const targets = layers.filter( ( l ) => targetIds.includes( l.id ) );
				if ( targets.length < 2 ) return;
				const boxes = targets.map( ( l ) => resolveDeviceBox( l.perDevice, state.activeDevice ) );
				const minX = Math.min( ...boxes.map( ( b ) => b.x ) );
				const minY = Math.min( ...boxes.map( ( b ) => b.y ) );
				const maxX = Math.max( ...boxes.map( ( b ) => b.x + numericSize( b.w ) ) );
				const maxY = Math.max( ...boxes.map( ( b ) => b.y + numericSize( b.h, 40 ) ) );
				const midX = ( minX + maxX ) / 2;
				const midY = ( minY + maxY ) / 2;

				targets.forEach( ( layer, idx ) => {
					const b = boxes[ idx ];
					const w = numericSize( b.w );
					const h = numericSize( b.h, 40 );
					switch ( mode ) {
						case 'left':
							setLayerBoxCoords( layer, state.activeDevice, { x: minX } );
							break;
						case 'center':
							setLayerBoxCoords( layer, state.activeDevice, { x: Math.round( midX - w / 2 ) } );
							break;
						case 'right':
							setLayerBoxCoords( layer, state.activeDevice, { x: maxX - w } );
							break;
						case 'top':
							setLayerBoxCoords( layer, state.activeDevice, { y: minY } );
							break;
						case 'middle':
							setLayerBoxCoords( layer, state.activeDevice, { y: Math.round( midY - h / 2 ) } );
							break;
						case 'bottom':
							setLayerBoxCoords( layer, state.activeDevice, { y: maxY - h } );
							break;
					}
				} );
			} );
		},

		distributeLayers: ( axis, ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length < 3 ) return;
			mutateDoc( `Distribute ${ axis }`, ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				const items = layers
					.filter( ( l ) => targetIds.includes( l.id ) )
					.map( ( layer ) => ( {
						layer,
						box: resolveDeviceBox( layer.perDevice, state.activeDevice ),
					} ) );
				if ( items.length < 3 ) return;

				if ( axis === 'horizontal' ) {
					items.sort( ( a, b ) => a.box.x - b.box.x );
					const first = items[ 0 ].box.x;
					const last = items[ items.length - 1 ].box.x;
					const step = ( last - first ) / ( items.length - 1 );
					items.forEach( ( item, i ) => {
						setLayerBoxCoords( item.layer, state.activeDevice, {
							x: Math.round( first + step * i ),
						} );
					} );
				} else {
					items.sort( ( a, b ) => a.box.y - b.box.y );
					const first = items[ 0 ].box.y;
					const last = items[ items.length - 1 ].box.y;
					const step = ( last - first ) / ( items.length - 1 );
					items.forEach( ( item, i ) => {
						setLayerBoxCoords( item.layer, state.activeDevice, {
							y: Math.round( first + step * i ),
						} );
					} );
				}
			} );
		},

		arrangeLayers: ( mode, ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length < 2 ) return;
			mutateDoc( `Arrange as ${ mode }`, ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				const targets = layers.filter( ( l ) => targetIds.includes( l.id ) );
				if ( targets.length < 2 ) return;

				const gap = 16;
				const origin = resolveDeviceBox( targets[ 0 ].perDevice, state.activeDevice );
				let cursorX = origin.x;
				let cursorY = origin.y;
				const cols = Math.ceil( Math.sqrt( targets.length ) );

				targets.forEach( ( layer, idx ) => {
					const box = resolveDeviceBox( layer.perDevice, state.activeDevice );
					const w = numericSize( box.w );
					const h = numericSize( box.h, 40 );
					if ( mode === 'row' ) {
						setLayerBoxCoords( layer, state.activeDevice, { x: cursorX, y: origin.y } );
						cursorX += w + gap;
					} else if ( mode === 'column' ) {
						setLayerBoxCoords( layer, state.activeDevice, { x: origin.x, y: cursorY } );
						cursorY += h + gap;
					} else {
						const col = idx % cols;
						const row = Math.floor( idx / cols );
						setLayerBoxCoords( layer, state.activeDevice, {
							x: origin.x + col * ( w + gap ),
							y: origin.y + row * ( h + gap ),
						} );
					}
				} );
			} );
		},

		startAtSameTime: ( ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length < 2 ) return;
			const seqId = state.activeSequenceId;
			mutateDoc( 'Start at same time', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				const targets = layers.filter( ( l ) => targetIds.includes( l.id ) );
				const startTimes: number[] = [];
				for ( const l of targets ) {
					const clips = l.animation.clips[ seqId ];
					if ( clips && clips.length > 0 ) {
						startTimes.push( clips[ 0 ].startMs );
					}
				}
				if ( startTimes.length === 0 ) return;
				const earliest = Math.min( ...startTimes );
				for ( const l of targets ) {
					const clips = l.animation.clips[ seqId ];
					if ( clips ) {
						for ( const c of clips ) {
							c.startMs = earliest;
						}
					}
				}
			} );
		},

		addSlide: ( slide ) => {
			const newSlide: Slide = slide
				? deepClone( slide )
				: {
						id: generateId( 'slide' ),
						name: `Slide ${ get().doc.slides.length + 1 }`,
						duration: get().doc.settings.slideshow.defaultDuration,
						background: { type: 'color', color: '#0f172a' },
						transition: { type: 'fade', duration: 600, easing: 'power2.out' },
						sequences: createDefaultSequences(),
						layers: [],
				  };
			mutateDoc( 'Add slide', ( draft ) => {
				draft.slides.push( newSlide );
			} );
			set( {
				activeSlideId: newSlide.id,
				editingGlobalLayers: false,
				selection: [],
				activeSequenceId: newSlide.sequences[ 0 ]?.id ?? 'enter',
			} );
		},

		duplicateSlide: ( slideId ) => {
			const src = get().doc.slides.find( ( s ) => s.id === slideId );
			if ( ! src ) return;
			const cloned = deepClone( src );
			cloned.id = generateId( 'slide' );
			cloned.name = `${ src.name } Copy`;
			cloned.layers = cloneLayersWithNewIds( src.layers, 0 );
			mutateDoc( 'Duplicate slide', ( draft ) => {
				const idx = draft.slides.findIndex( ( s ) => s.id === slideId );
				draft.slides.splice( idx + 1, 0, cloned );
			} );
			set( { activeSlideId: cloned.id, selection: [] } );
		},

		deleteSlide: ( slideId ) => {
			const state = get();
			if ( state.doc.slides.length <= 1 ) return;
			mutateDoc( 'Delete slide', ( draft ) => {
				const idx = draft.slides.findIndex( ( s ) => s.id === slideId );
				if ( idx !== -1 ) {
					draft.slides.splice( idx, 1 );
				}
			} );
			if ( state.activeSlideId === slideId ) {
				const nextSlide = get().doc.slides[ 0 ];
				set( {
					activeSlideId: nextSlide?.id ?? '',
					selection: [],
					activeSequenceId: nextSlide?.sequences[ 0 ]?.id ?? 'enter',
				} );
			}
		},

		reorderSlides: ( fromIndex, toIndex ) => {
			mutateDoc( 'Reorder slides', ( draft ) => {
				if (
					fromIndex < 0 ||
					fromIndex >= draft.slides.length ||
					toIndex < 0 ||
					toIndex >= draft.slides.length
				) {
					return;
				}
				const [ moved ] = draft.slides.splice( fromIndex, 1 );
				draft.slides.splice( toIndex, 0, moved );
			} );
		},

		updateSlide: ( slideId, updater, label = 'Update slide' ) => {
			mutateDoc( label, ( draft ) => {
				const slide = draft.slides.find( ( s ) => s.id === slideId );
				if ( slide ) {
					updater( slide );
				}
			} );
		},

		updateSettings: ( updater, label = 'Update module settings' ) => {
			mutateDoc( label, ( draft ) => {
				updater( draft.settings );
			} );
		},

		copyLayers: ( ids ) => {
			const state = get();
			const targetIds = ids ?? state.selection;
			if ( targetIds.length === 0 ) return;
			const layers = getActiveLayerArray(
				state.doc,
				state.activeSlideId,
				state.editingGlobalLayers
			);
			if ( ! layers ) return;
			const subtreeIds = collectSubtreeIds( layers, targetIds );
			const copied = layers.filter( ( l ) => subtreeIds.has( l.id ) ).map( deepClone );
			set( { clipboard: { kind: 'layers', layers: copied } } );
		},

		copyAspect: ( aspect, layerId ) => {
			const state = get();
			const slide = state.doc.slides.find( ( s ) => s.id === state.activeSlideId );
			const layers = getActiveLayerArray(
				state.doc,
				state.activeSlideId,
				state.editingGlobalLayers
			);
			const targetId = layerId ?? state.selection[ 0 ];
			const layer = layers?.find( ( l ) => l.id === targetId );
			const data = extractAspect(
				aspect,
				layer,
				slide,
				state.activeDevice,
				state.activeSequenceId
			);
			if ( data ) {
				set( { clipboard: { kind: 'aspect', data } } );
			}
		},

		pasteBeforeSelected: () => pasteLayersRelative( 'before' ),

		pasteAfterSelected: () => pasteLayersRelative( 'after' ),

		pasteAspect: ( ids ) => {
			const state = get();
			if ( ! state.clipboard || state.clipboard.kind !== 'aspect' ) return;
			const aspectData = state.clipboard.data;
			if ( aspectData.aspect === 'background' ) {
				mutateDoc( 'Paste background', ( draft ) => {
					const slide = draft.slides.find( ( s ) => s.id === state.activeSlideId );
					if ( slide ) {
						slide.background = deepClone( aspectData.background );
					}
				} );
				return;
			}
			const targetIds = ids ?? state.selection;
			if ( targetIds.length === 0 ) return;
			mutateDoc( `Paste ${ aspectData.aspect }`, ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				for ( const layer of layers ) {
					if ( targetIds.includes( layer.id ) ) {
						applyAspectToLayer( layer, aspectData, state.activeDevice );
					}
				}
			} );
		},

		saveNow: async () => {
			await autosaveController.flush(
				() => get().doc,
				() => set( { saveStatus: 'saving' } ),
				() =>
					set( {
						saveStatus: 'saved',
						lastSavedAt: new Date().toISOString(),
						saveError: null,
					} ),
				( err ) =>
					set( {
						saveStatus: 'error',
						saveError: err instanceof Error ? err.message : 'Save failed',
					} )
			);
		},

		setSaveTransport: ( transport ) => {
			autosaveController.setTransport( transport );
		},

		setAutosaveEnabled: ( enabled ) => {
			if ( ! enabled ) {
				autosaveController.cancel();
			}
			set( { autosaveEnabled: enabled } );
		},

		setTimelineState: ( patch ) =>
			set( ( state ) => {
				const next: TimelineState = { ...state.timeline, ...patch };
				if ( patch.zoom !== undefined ) {
					next.zoom = Math.min( 800, Math.max( 20, patch.zoom ) );
					next.zoomBySlide = {
						...state.timeline.zoomBySlide,
						[ state.activeSlideId ]: next.zoom,
					};
				}
				if ( patch.dockHeight !== undefined ) {
					next.dockHeight = Math.max( 120, patch.dockHeight );
				}
				return { timeline: next };
			} ),

		selectClips: ( clipIds, multi = false ) =>
			set( ( state ) => {
				if ( ! multi ) {
					return { timeline: { ...state.timeline, selectedClipIds: Array.from( new Set( clipIds ) ) } };
				}
				const existing = new Set( state.timeline.selectedClipIds );
				for ( const id of clipIds ) {
					if ( existing.has( id ) ) existing.delete( id );
					else existing.add( id );
				}
				return { timeline: { ...state.timeline, selectedClipIds: Array.from( existing ) } };
			} ),

		clearClipSelection: () =>
			set( ( state ) => ( {
				timeline: { ...state.timeline, selectedClipIds: [] },
			} ) ),

		updateLayerTiming: ( layerId, updater, label = 'Update layer timing' ) => {
			const state = get();
			mutateDoc( label, ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				const target = layers?.find( ( l ) => l.id === layerId );
				if ( ! target ) return;
				if ( ! target.timing ) {
					target.timing = {
						enter: { startMs: 0, durationMs: 300, easing: 'power2.out' },
						holdUntilMs: 'slideEnd',
					};
				}
				updater( target.timing );
			} );
		},

		updateSlideBgAnimation: ( patch ) => {
			const state = get();
			mutateDoc( 'Update slide background animation', ( draft ) => {
				const slide = draft.slides.find( ( s ) => s.id === state.activeSlideId );
				if ( ! slide ) return;
				const current = slide.backgroundAnimation ?? {
					startMs: 0,
					durationMs: 1000,
					easing: 'power2.out',
				};
				slide.backgroundAnimation = { ...current, ...patch };
			} );
		},

		nudgeSelectedClips: ( deltaMs ) => {
			const state = get();
			const selectedLayerIds = state.selection;
			if ( selectedLayerIds.length === 0 ) return;
			const seqId = state.activeSequenceId;
			mutateDoc( 'Nudge clips', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				for ( const layer of layers ) {
					if ( ! selectedLayerIds.includes( layer.id ) ) continue;
					if ( layer.timing?.enter && seqId === 'enter' ) {
						layer.timing.enter.startMs = Math.max( 0, layer.timing.enter.startMs + deltaMs );
					}
					const clips = layer.animation.clips[ seqId ];
					if ( clips ) {
						for ( const clip of clips ) {
							clip.startMs = Math.max( 0, clip.startMs + deltaMs );
						}
					}
				}
			} );
		},

		staggerSelectedClips: ( stepMs ) => {
			const state = get();
			const selectedLayerIds = state.selection;
			if ( selectedLayerIds.length < 2 ) return;
			const seqId = state.activeSequenceId;
			mutateDoc( 'Stagger clips', ( draft ) => {
				const layers = getActiveLayerArray(
					draft,
					state.activeSlideId,
					state.editingGlobalLayers
				);
				if ( ! layers ) return;
				let idx = 0;
				for ( const id of selectedLayerIds ) {
					const layer = layers.find( ( l ) => l.id === id );
					if ( ! layer ) continue;
					const offset = idx * stepMs;
					if ( layer.timing?.enter && seqId === 'enter' ) {
						layer.timing.enter.startMs = Math.max( 0, offset );
					}
					const clips = layer.animation.clips[ seqId ];
					if ( clips ) {
						for ( const clip of clips ) {
							clip.startMs = Math.max( 0, offset );
						}
					}
					idx += 1;
				}
			} );
		},
	};
} );
