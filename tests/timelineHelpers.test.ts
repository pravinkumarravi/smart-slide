import {
	clampEnterExitSegments,
	clipsToTiming,
	formatTimecode,
	generateTicks,
	pxToTime,
	resolveSnap,
	timeToPx,
	timingToClips,
} from '../src/admin/components/timeline/timelineMath';
import { migrateDoc, SAMPLE_HERO_DOC, validateDoc } from '../src/schema';
import { useEditorStore } from '../src/store';

describe( 'Timeline Pure Helpers & Phase A Store/Schema', () => {
	test( '1. timeToPx and pxToTime are exact inverses', () => {
		expect( timeToPx( 2500, 100 ) ).toBe( 250 );
		expect( pxToTime( 250, 100 ) ).toBe( 2500 );
		expect( pxToTime( 100, 0 ) ).toBe( 0 );
	} );

	test( '2. formatTimecode formats ms as MM:SS:CS', () => {
		expect( formatTimecode( 0 ) ).toBe( '00:00:00' );
		expect( formatTimecode( 9000 ) ).toBe( '00:09:00' );
		expect( formatTimecode( 65430 ) ).toBe( '01:05:43' );
	} );

	test( '3. generateTicks adapts major tick density to zoom', () => {
		const zoomedOut = generateTicks( 10000, 30, 0, 10000 );
		const zoomedIn = generateTicks( 2000, 400, 0, 2000 );
		const outMajor = zoomedOut.filter( ( t ) => t.major ).map( ( t ) => t.timeMs );
		const inMajor = zoomedIn.filter( ( t ) => t.major ).map( ( t ) => t.timeMs );

		expect( outMajor[ 1 ] - outMajor[ 0 ] ).toBeGreaterThanOrEqual( 2000 );
		expect( inMajor[ 1 ] - inMajor[ 0 ] ).toBeLessThanOrEqual( 250 );
	} );

	test( '4. resolveSnap snaps within threshold and returns guideMs', () => {
		const hit = resolveSnap( 1012, [ 500, 1000, 2000 ], 20 );
		expect( hit ).toEqual( { snappedMs: 1000, guideMs: 1000 } );

		const miss = resolveSnap( 1250, [ 500, 1000, 2000 ], 20 );
		expect( miss ).toEqual( { snappedMs: 1250, guideMs: null } );
	} );

	test( '5. clampEnterExitSegments enforces min 50ms duration and prevents enter/exit overlap', () => {
		const clamped = clampEnterExitSegments(
			{
				enterStartMs: 200,
				enterDurationMs: 20, // below 50ms min
				holdUntilMs: 100, // overlaps enterEnd (250)
				exitDurationMs: 300,
			},
			6000
		);
		expect( clamped.enterDurationMs ).toBe( 50 );
		expect( clamped.holdUntilMs ).toBeGreaterThanOrEqual( clamped.enterStartMs + clamped.enterDurationMs );
	} );

	test( '6. timingToClips <-> clipsToTiming round-trips enter/hold/exit segments', () => {
		const clips = timingToClips(
			{
				enter: { startMs: 150, durationMs: 400, easing: 'power3.out' },
				holdUntilMs: 4200,
				exit: { durationMs: 350, easing: 'power2.in' },
			},
			6000
		);
		const timing = clipsToTiming( clips, 6000 );
		expect( timing.enter?.startMs ).toBe( 150 );
		expect( timing.enter?.durationMs ).toBe( 400 );
		expect( timing.holdUntilMs ).toBe( 4200 );
		expect( timing.exit?.durationMs ).toBe( 350 );
	} );

	test( '7. migrateDoc() upgrades v1 doc to v2 with backgroundAnimation and layer.timing', () => {
		const v1Doc = { ...SAMPLE_HERO_DOC, schemaVersion: 1 };
		const migrated = migrateDoc( v1Doc );
		expect( migrated.schemaVersion ).toBe( 2 );
		expect( migrated.slides[ 0 ].backgroundAnimation?.durationMs ).toBeDefined();
		expect( migrated.slides[ 0 ].layers[ 0 ].timing?.enter?.startMs ).toBe( 150 );
		expect( validateDoc( migrated ).valid ).toBe( true );
	} );

	test( '8. Store timeline slice: nudgeSelectedClips, staggerSelectedClips, updateSlideBgAnimation', () => {
		const store = useEditorStore.getState();
		store.setAutosaveEnabled( false );
		store.loadDoc( SAMPLE_HERO_DOC );

		store.updateSlideBgAnimation( { durationMs: 1400 } );
		expect( useEditorStore.getState().doc.slides[ 0 ].backgroundAnimation?.durationMs ).toBe( 1400 );

		store.setSelection( [ 'layer-headline' ] );
		store.nudgeSelectedClips( 50 );
		expect(
			useEditorStore.getState().doc.slides[ 0 ].layers[ 0 ].animation.clips.enter[ 0 ].startMs
		).toBe( 200 );

		store.setTimelineState( { zoom: 200, snapEnabled: false, rowHeight: 28 } );
		expect( useEditorStore.getState().timeline.zoom ).toBe( 200 );
		expect( useEditorStore.getState().timeline.snapEnabled ).toBe( false );
		expect( useEditorStore.getState().timeline.rowHeight ).toBe( 28 );
	} );
} );
