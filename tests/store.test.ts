import { SAMPLE_HERO_DOC, type Layer } from '../src/schema';
import { MAX_HISTORY_STEPS, useEditorStore } from '../src/store';

function makeBoxLayer( id: string, x: number, y: number, w = 100, h = 40, startMs = 0 ): Layer {
	return {
		id,
		name: id,
		type: 'shape',
		editorHidden: false,
		editorLocked: false,
		positioning: 'absolute',
		anchor: 'tl',
		perDevice: {
			desktop: { x, y, w, h, visible: true },
		},
		style: { background: '#3b82f6' },
		extraStyle: {},
		interaction: {},
		parallax: { enabled: false, depth: 0 },
		content: { kind: 'shape', shape: 'rect' },
		animation: {
			clips: {
				enter: [
					{
						id: `clip-${ id }`,
						sequenceId: 'enter',
						facet: 'layer',
						startMs,
						keyframes: [
							{ id: 'k1', values: { opacity: 0 }, durationMs: 0, easing: 'linear' },
							{ id: 'k2', values: { opacity: 1 }, durationMs: 400, easing: 'power2.out' },
						],
					},
				],
			},
		},
		actions: [],
	};
}

describe( 'SmartSlide Editor Store (Phase 2)', () => {
	beforeEach( () => {
		useEditorStore.getState().setAutosaveEnabled( false );
		useEditorStore.getState().loadDoc( SAMPLE_HERO_DOC );
	} );

	test( '1. addLayer selects the new layer and undo/redo restores state', () => {
		const store = useEditorStore.getState();
		const initialCount = store.doc.slides[ 0 ].layers.length;
		store.addLayer( makeBoxLayer( 'box-1', 50, 60 ) );

		expect( useEditorStore.getState().doc.slides[ 0 ].layers ).toHaveLength( initialCount + 1 );
		expect( useEditorStore.getState().selection ).toEqual( [ 'box-1' ] );
		expect( useEditorStore.getState().saveStatus ).toBe( 'unsaved' );

		useEditorStore.getState().undo();
		expect( useEditorStore.getState().doc.slides[ 0 ].layers ).toHaveLength( initialCount );

		useEditorStore.getState().redo();
		expect( useEditorStore.getState().doc.slides[ 0 ].layers ).toHaveLength( initialCount + 1 );
	} );

	test( '2. History caps at MAX_HISTORY_STEPS (100)', () => {
		const store = useEditorStore.getState();
		for ( let i = 0; i < MAX_HISTORY_STEPS + 15; i++ ) {
			store.updateLayer( 'layer-headline', ( l ) => {
				l.perDevice.desktop.x = i;
			} );
		}
		expect( useEditorStore.getState().history.past ).toHaveLength( MAX_HISTORY_STEPS );
	} );

	test( '3. Grouped drag transaction collapses multiple updates into 1 undo step', () => {
		const store = useEditorStore.getState();
		store.beginTransaction( 'Drag layer' );
		for ( let x = 100; x <= 160; x += 10 ) {
			store.updateLayer( 'layer-headline', ( l ) => {
				l.perDevice.desktop.x = x;
			} );
		}
		store.commitTransaction();

		expect( useEditorStore.getState().history.past ).toHaveLength( 1 );
		expect( useEditorStore.getState().doc.slides[ 0 ].layers[ 0 ].perDevice.desktop.x ).toBe( 160 );

		useEditorStore.getState().undo();
		expect( useEditorStore.getState().doc.slides[ 0 ].layers[ 0 ].perDevice.desktop.x ).toBe( 80 );
	} );

	test( '4. groupLayers and ungroupLayer preserve hierarchy and selection', () => {
		const store = useEditorStore.getState();
		store.groupLayers( [ 'layer-headline', 'layer-cta' ] );
		const afterGroup = useEditorStore.getState();
		const groupId = afterGroup.selection[ 0 ];
		const group = afterGroup.doc.slides[ 0 ].layers.find( ( l ) => l.id === groupId );
		expect( group?.type ).toBe( 'group' );
		expect(
			afterGroup.doc.slides[ 0 ].layers.filter( ( l ) => l.parentId === groupId )
		).toHaveLength( 2 );

		afterGroup.ungroupLayer( groupId );
		const afterUngroup = useEditorStore.getState();
		expect( afterUngroup.doc.slides[ 0 ].layers.find( ( l ) => l.id === groupId ) ).toBeUndefined();
		expect( afterUngroup.selection ).toEqual( [ 'layer-headline', 'layer-cta' ] );
	} );

	test( '5. alignLayers, distributeLayers, and arrangeLayers compute positions cleanly', () => {
		const store = useEditorStore.getState();
		store.addLayer( makeBoxLayer( 'a', 10, 20, 100, 40 ) );
		store.addLayer( makeBoxLayer( 'b', 70, 50, 100, 40 ) );
		store.addLayer( makeBoxLayer( 'c', 250, 110, 100, 40 ) );

		store.alignLayers( 'left', [ 'a', 'b', 'c' ] );
		const layersAfterAlign = useEditorStore.getState().doc.slides[ 0 ].layers;
		expect( layersAfterAlign.find( ( l ) => l.id === 'b' )?.perDevice.desktop.x ).toBe( 10 );
		expect( layersAfterAlign.find( ( l ) => l.id === 'c' )?.perDevice.desktop.x ).toBe( 10 );

		store.updateLayer( 'c', ( l ) => {
			l.perDevice.desktop.x = 210;
		} );
		store.distributeLayers( 'horizontal', [ 'a', 'b', 'c' ] );
		expect(
			useEditorStore.getState().doc.slides[ 0 ].layers.find( ( l ) => l.id === 'b' )?.perDevice
				.desktop.x
		).toBe( 110 );

		store.arrangeLayers( 'row', [ 'a', 'b', 'c' ] );
		const bAfterRow = useEditorStore
			.getState()
			.doc.slides[ 0 ].layers.find( ( l ) => l.id === 'b' );
		expect( bAfterRow?.perDevice.desktop.x ).toBe( 126 ); // 10 + 100 + 16 gap
	} );

	test( '6. startAtSameTime syncs selected layers clip startMs', () => {
		const store = useEditorStore.getState();
		store.addLayer( makeBoxLayer( 't1', 0, 0, 100, 40, 400 ) );
		store.addLayer( makeBoxLayer( 't2', 0, 50, 100, 40, 1200 ) );
		store.startAtSameTime( [ 't1', 't2' ] );

		const t2 = useEditorStore.getState().doc.slides[ 0 ].layers.find( ( l ) => l.id === 't2' );
		expect( t2?.animation.clips.enter[ 0 ].startMs ).toBe( 400 );
	} );

	test( '7. copyLayers + pasteBeforeSelected / pasteAfterSelected inserts cloned layers', () => {
		const store = useEditorStore.getState();
		store.setSelection( [ 'layer-cta' ] );
		store.copyLayers( [ 'layer-headline' ] );
		store.pasteBeforeSelected();

		const layers = useEditorStore.getState().doc.slides[ 0 ].layers;
		const ctaIdx = layers.findIndex( ( l ) => l.id === 'layer-cta' );
		expect( layers[ ctaIdx - 1 ].name ).toBe( 'Hero Headline Copy' );
	} );

	test( '8. copyAspect + pasteAspect transfers style without affecting position', () => {
		const store = useEditorStore.getState();
		store.copyAspect( 'style', 'layer-cta' );
		store.pasteAspect( [ 'layer-headline' ] );

		const headline = useEditorStore
			.getState()
			.doc.slides[ 0 ].layers.find( ( l ) => l.id === 'layer-headline' );
		expect( headline?.style.background ).toBe( '#2563eb' );
		expect( headline?.perDevice.desktop.x ).toBe( 80 );
	} );

	test( '9. Slide CRUD (add, duplicate, reorder, delete) and toggleLock/toggleHide', () => {
		const store = useEditorStore.getState();
		store.toggleLock( [ 'layer-headline' ] );
		store.toggleHide( [ 'layer-headline' ] );
		const lockedLayer = useEditorStore
			.getState()
			.doc.slides[ 0 ].layers.find( ( l ) => l.id === 'layer-headline' );
		expect( lockedLayer?.editorLocked ).toBe( true );
		expect( lockedLayer?.editorHidden ).toBe( true );

		store.addSlide();
		expect( useEditorStore.getState().doc.slides ).toHaveLength( 2 );
		const secondId = useEditorStore.getState().activeSlideId;
		store.duplicateSlide( secondId );
		expect( useEditorStore.getState().doc.slides ).toHaveLength( 3 );
		store.reorderSlides( 2, 0 );
		expect( useEditorStore.getState().doc.slides[ 0 ].name ).toContain( 'Copy' );
		store.deleteSlide( useEditorStore.getState().doc.slides[ 0 ].id );
		expect( useEditorStore.getState().doc.slides ).toHaveLength( 2 );
	} );

	test( '10. Debounced autosave calls REST transport and updates saveStatus', async () => {
		jest.useFakeTimers();
		const saveMock = jest.fn().mockResolvedValue( undefined );
		const store = useEditorStore.getState();
		store.setSaveTransport( saveMock );
		store.setAutosaveEnabled( true );

		store.updateLayer( 'layer-headline', ( l ) => {
			l.name = 'Updated Headline';
		} );
		expect( useEditorStore.getState().saveStatus ).toBe( 'unsaved' );
		expect( saveMock ).not.toHaveBeenCalled();

		jest.advanceTimersByTime( 2000 );
		await Promise.resolve();
		await Promise.resolve();

		expect( saveMock ).toHaveBeenCalledTimes( 1 );
		expect( useEditorStore.getState().saveStatus ).toBe( 'saved' );
		jest.useRealTimers();
	} );
} );
