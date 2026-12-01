import {
	CURRENT_SCHEMA_VERSION,
	LEGACY_V0_DOC,
	migrateDoc,
	resolveDeviceBox,
	SAMPLE_HERO_DOC,
	SAMPLE_LAYOUT_DOC,
	validateDoc,
} from '../src/schema';

const clone = < T >( v: T ): T => JSON.parse( JSON.stringify( v ) );

describe( 'SmartSlideDoc Schema (Phase 1)', () => {
	test( '1. SAMPLE_HERO_DOC with globalLayers and splitWords clip passes validateDoc()', () => {
		const res = validateDoc( SAMPLE_HERO_DOC );
		expect( res.errors ).toEqual( [] );
		expect( res.valid ).toBe( true );
	} );

	test( '2. SAMPLE_LAYOUT_DOC with row/column nesting and custom sequence passes validateDoc()', () => {
		const res = validateDoc( SAMPLE_LAYOUT_DOC );
		expect( res.errors ).toEqual( [] );
		expect( res.valid ).toBe( true );
	} );

	test( '3. Rejects non-object input', () => {
		expect( validateDoc( null ).valid ).toBe( false );
		expect( validateDoc( 'invalid' ).valid ).toBe( false );
	} );

	test( '4. Rejects missing required top-level fields (e.g. globalLayers)', () => {
		const invalid = clone( SAMPLE_HERO_DOC ) as unknown as Record< string, unknown >;
		delete invalid.globalLayers;
		expect( validateDoc( invalid ).valid ).toBe( false );
	} );

	test( '5. Rejects invalid ModuleSettings layoutMode enum value', () => {
		const invalid = clone( SAMPLE_HERO_DOC ) as unknown as {
			settings: { layoutMode: string };
		};
		invalid.settings.layoutMode = 'bogus-mode';
		expect( validateDoc( invalid ).valid ).toBe( false );
	} );

	test( '6. Rejects invalid easing string pattern', () => {
		const invalid = clone( SAMPLE_HERO_DOC );
		invalid.slides[ 0 ].transition.easing = 'notAnEasing' as never;
		expect( validateDoc( invalid ).valid ).toBe( false );
	} );

	test( '7. Accepts valid easing variants and custom cubic-bezier', () => {
		const doc1 = clone( SAMPLE_HERO_DOC );
		doc1.slides[ 0 ].transition.easing = 'elastic.inOut';
		expect( validateDoc( doc1 ).valid ).toBe( true );

		const doc2 = clone( SAMPLE_HERO_DOC );
		doc2.slides[ 0 ].transition.easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
		expect( validateDoc( doc2 ).valid ).toBe( true );
	} );

	test( '8. Rejects duplicate slide IDs', () => {
		const invalid = clone( SAMPLE_HERO_DOC );
		invalid.slides.push( clone( invalid.slides[ 0 ] ) );
		const res = validateDoc( invalid );
		expect( res.valid ).toBe( false );
		expect( res.errors.some( ( e ) => e.message.includes( 'Duplicate slide id' ) ) ).toBe( true );
	} );

	test( '9. Rejects duplicate layer IDs within the same slide', () => {
		const invalid = clone( SAMPLE_HERO_DOC );
		invalid.slides[ 0 ].layers[ 1 ].id = invalid.slides[ 0 ].layers[ 0 ].id;
		const res = validateDoc( invalid );
		expect( res.valid ).toBe( false );
		expect( res.errors.some( ( e ) => e.message.includes( 'Duplicate layer id' ) ) ).toBe( true );
	} );

	test( '10. Rejects unknown parentId reference', () => {
		const invalid = clone( SAMPLE_LAYOUT_DOC );
		invalid.slides[ 0 ].layers[ 1 ].parentId = 'missing-row';
		const res = validateDoc( invalid );
		expect( res.valid ).toBe( false );
		expect( res.errors.some( ( e ) => e.message.includes( 'Unknown parentId' ) ) ).toBe( true );
	} );

	test( '11. Rejects self-referencing and cyclic parentId chains', () => {
		const selfRef = clone( SAMPLE_LAYOUT_DOC );
		selfRef.slides[ 0 ].layers[ 1 ].parentId = selfRef.slides[ 0 ].layers[ 1 ].id;
		expect( validateDoc( selfRef ).valid ).toBe( false );

		const cycle = clone( SAMPLE_LAYOUT_DOC );
		cycle.slides[ 0 ].layers[ 0 ].parentId = cycle.slides[ 0 ].layers[ 1 ].id;
		const res = validateDoc( cycle );
		expect( res.valid ).toBe( false );
		expect( res.errors.some( ( e ) => e.message.includes( 'Cycle detected' ) ) ).toBe( true );
	} );

	test( '12. Rejects clip referencing unknown sequenceId or repeat keyframe', () => {
		const badSeq = clone( SAMPLE_HERO_DOC );
		badSeq.slides[ 0 ].layers[ 0 ].animation.clips.nonexistent = [
			{
				id: 'c1',
				sequenceId: 'nonexistent',
				facet: 'layer',
				startMs: 0,
				keyframes: [ { id: 'k1', values: { opacity: 1 }, durationMs: 300, easing: 'linear' } ],
			},
		];
		expect( validateDoc( badSeq ).valid ).toBe( false );

		const badRepeat = clone( SAMPLE_HERO_DOC );
		badRepeat.slides[ 0 ].layers[ 0 ].animation.clips.enter[ 0 ].repeat = {
			fromKf: 'kf-1',
			toKf: 'kf-missing',
			count: -1,
			yoyo: true,
			animateBack: false,
		};
		expect( validateDoc( badRepeat ).valid ).toBe( false );
	} );

	test( '13. migrateDoc() upgrades LEGACY_V0_DOC to valid v1 SmartSlideDoc', () => {
		const migrated = migrateDoc( LEGACY_V0_DOC );
		expect( migrated.schemaVersion ).toBe( CURRENT_SCHEMA_VERSION );
		expect( migrated.slides[ 0 ].sequences.map( ( s ) => s.id ) ).toEqual( [ 'enter', 'exit' ] );
		const res = validateDoc( migrated );
		expect( res.errors ).toEqual( [] );
		expect( res.valid ).toBe( true );
	} );

	test( '14. migrateDoc() is idempotent on an existing v1 doc', () => {
		const migrated = migrateDoc( SAMPLE_HERO_DOC );
		expect( migrated ).toEqual( SAMPLE_HERO_DOC );
	} );

	test( '15. migrateDoc() throws on future unsupported schemaVersion', () => {
		const future = { ...SAMPLE_HERO_DOC, schemaVersion: 999 };
		expect( () => migrateDoc( future ) ).toThrow( /Unsupported schemaVersion/ );
	} );

	test( '16. resolveDeviceBox() cascades from desktop -> notebook -> tablet -> mobile and supports widescreen', () => {
		const layer = SAMPLE_HERO_DOC.slides[ 0 ].layers[ 0 ];
		const tablet = resolveDeviceBox( layer.perDevice, 'tablet' );
		expect( tablet.x ).toBe( 80 );
		expect( tablet.fontSize ).toBe( 52 );

		const mobile = resolveDeviceBox( layer.perDevice, 'mobile' );
		expect( mobile.x ).toBe( 24 );
		expect( mobile.w ).toBe( 432 );
		expect( mobile.fontSize ).toBe( 32 );
		expect( mobile.visible ).toBe( true );
	} );
} );
