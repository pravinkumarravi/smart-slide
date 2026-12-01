import {
	CURRENT_SCHEMA_VERSION,
	LEGACY_V0_DOC,
	SAMPLE_HERO_DOC,
	SAMPLE_MEDIA_DOC,
	migrateDoc,
	resolveDeviceBox,
	validateDoc,
} from '../src/schema';

describe( 'SmartSlideDoc Schema (Phase 1)', () => {
	test( '1. SAMPLE_HERO_DOC passes validateDoc()', () => {
		const res = validateDoc( SAMPLE_HERO_DOC );
		expect( res.valid ).toBe( true );
		expect( res.errors ).toHaveLength( 0 );
	} );

	test( '2. SAMPLE_MEDIA_DOC with group/parentId passes validateDoc()', () => {
		const res = validateDoc( SAMPLE_MEDIA_DOC );
		expect( res.valid ).toBe( true );
		expect( res.errors ).toHaveLength( 0 );
	} );

	test( '3. Rejects non-object input', () => {
		const res = validateDoc( 'not-a-doc' );
		expect( res.valid ).toBe( false );
		expect( res.errors.length ).toBeGreaterThan( 0 );
	} );

	test( '4. Rejects missing required top-level fields', () => {
		const clone = { ...SAMPLE_HERO_DOC } as Record<string, unknown>;
		delete clone.slides;
		const res = validateDoc( clone );
		expect( res.valid ).toBe( false );
	} );

	test( '5. Rejects invalid layout enum value', () => {
		const invalid = {
			...SAMPLE_HERO_DOC,
			settings: { ...SAMPLE_HERO_DOC.settings, layout: 'masonry' },
		};
		const res = validateDoc( invalid );
		expect( res.valid ).toBe( false );
	} );

const clone = < T >( v: T ): T => JSON.parse( JSON.stringify( v ) );

	test( '6. Rejects layer with timing.start > timing.end', () => {
		const invalid = clone( SAMPLE_HERO_DOC );
		invalid.slides[ 0 ].layers[ 0 ].timing = { start: 3000, end: 1000 };
		const res = validateDoc( invalid );
		expect( res.valid ).toBe( false );
		expect( res.errors.some( ( e ) => e.message.includes( 'timing.start' ) ) ).toBe( true );
	} );

	test( '7. Rejects duplicate layer IDs within the same slide', () => {
		const invalid = clone( SAMPLE_HERO_DOC );
		invalid.slides[ 0 ].layers[ 1 ].id = invalid.slides[ 0 ].layers[ 0 ].id;
		const res = validateDoc( invalid );
		expect( res.valid ).toBe( false );
		expect( res.errors.some( ( e ) => e.message.includes( 'Duplicate layer id' ) ) ).toBe( true );
	} );

	test( '8. Rejects unknown parentId reference', () => {
		const invalid = clone( SAMPLE_MEDIA_DOC );
		invalid.slides[ 0 ].layers[ 1 ].parentId = 'non-existent-group';
		const res = validateDoc( invalid );
		expect( res.valid ).toBe( false );
		expect( res.errors.some( ( e ) => e.message.includes( 'Unknown parentId' ) ) ).toBe( true );
	} );

	test( '9. Rejects self-referencing parentId', () => {
		const invalid = clone( SAMPLE_MEDIA_DOC );
		invalid.slides[ 0 ].layers[ 1 ].parentId = invalid.slides[ 0 ].layers[ 1 ].id;
		const res = validateDoc( invalid );
		expect( res.valid ).toBe( false );
		expect( res.errors.some( ( e ) => e.message.includes( 'cannot reference itself' ) ) ).toBe( true );
	} );

	test( '10. migrateDoc() upgrades LEGACY_V0_DOC to valid v1 SmartSlideDoc', () => {
		const migrated = migrateDoc( LEGACY_V0_DOC );
		expect( migrated.schemaVersion ).toBe( CURRENT_SCHEMA_VERSION );
		expect( migrated.alias ).toBe( 'legacy-slider' );
		expect( migrated.slides[ 0 ].layers[ 0 ].perDevice.mobile?.visible ).toBe( false );
		const validation = validateDoc( migrated );
		expect( validation.valid ).toBe( true );
	} );

	test( '11. migrateDoc() is idempotent on an existing v1 doc', () => {
		const migrated = migrateDoc( SAMPLE_HERO_DOC );
		expect( migrated ).toEqual( SAMPLE_HERO_DOC );
	} );

	test( '12. migrateDoc() throws on future unsupported schemaVersion', () => {
		expect( () => migrateDoc( { ...SAMPLE_HERO_DOC, schemaVersion: 99 } ) ).toThrow();
	} );

	test( '13. resolveDeviceBox() inherits from larger breakpoints and applies overrides', () => {
		const layer = SAMPLE_HERO_DOC.slides[ 0 ].layers[ 0 ];
		const notebook = resolveDeviceBox( layer, 'notebook' );
		expect( notebook.x ).toBe( 80 );
		expect( notebook.fontSize ).toBe( 52 );

		const tablet = resolveDeviceBox( layer, 'tablet' );
		expect( tablet.x ).toBe( 40 );
		expect( tablet.fontSize ).toBe( 38 );
		expect( tablet.h ).toBe( 80 ); // inherited from desktop

		const mobile = resolveDeviceBox( layer, 'mobile' );
		expect( mobile.x ).toBe( 24 );
		expect( mobile.fontSize ).toBe( 28 );
		expect( mobile.w ).toBe( 360 );
	} );
} );
