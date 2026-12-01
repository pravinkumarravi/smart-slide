import {
	CURRENT_SCHEMA_VERSION,
	type Clip,
	type DeviceKey,
	type Easing,
	type Layer,
	type LayerContent,
	type LayerType,
	type MediaRef,
	type ModuleSettings,
	type NavControlSettings,
	type Sequence,
	type Slide,
	type SmartSlideDoc,
} from './types';

type RawRecord = Record< string, unknown >;

function isRecord( value: unknown ): value is RawRecord {
	return typeof value === 'object' && value !== null && ! Array.isArray( value );
}

function asString( value: unknown, fallback: string ): string {
	return typeof value === 'string' ? value : fallback;
}

function asNumber( value: unknown, fallback: number ): number {
	return typeof value === 'number' && Number.isFinite( value ) ? value : fallback;
}

function asBoolean( value: unknown, fallback: boolean ): boolean {
	return typeof value === 'boolean' ? value : fallback;
}

function defaultNavControl( enabled = false ): NavControlSettings {
	return {
		enabled,
		skin: 'default',
		layout: { position: 'center', offsetX: 16, offsetY: 0 },
		view: {
			animation: 'fade',
			devices: [ 'desktop', 'notebook', 'tablet', 'mobile' ],
			autoHideDelay: 0,
		},
	};
}

export function createDefaultModuleSettings(
	overrides?: Partial< ModuleSettings >
): ModuleSettings {
	const base: ModuleSettings = {
		kind: 'slider',
		layoutMode: 'fullwidth',
		devices: {
			desktop: { enabled: true, canvasWidth: 1240, canvasHeight: 600 },
			notebook: { enabled: true, canvasWidth: 1024, canvasHeight: 540 },
			tablet: { enabled: true, canvasWidth: 778, canvasHeight: 480 },
			mobile: { enabled: true, canvasWidth: 480, canvasHeight: 640 },
		},
		sizeLimits: {},
		spacing: {
			margin: { top: 0, right: 0, bottom: 0, left: 0 },
			padding: { top: 0, right: 0, bottom: 0, left: 0 },
		},
		position: { pinTop: false, overflow: 'hidden' },
		perspective3d: { enabled: false, type: 'global', depth: 1000 },
		layerScaling: 'proportional',
		slideshow: {
			autoplay: true,
			loop: true,
			defaultDuration: 6000,
			order: 'sequential',
			pauseOnHover: true,
			initDelay: 0,
		},
		progressBar: {
			enabled: true,
			type: 'horizontal',
			style: { color: '#3b82f6', backgroundColor: 'rgba(255,255,255,0.2)', size: 4 },
			position: 'bottom',
			devices: [ 'desktop', 'notebook', 'tablet', 'mobile' ],
		},
		navigation: {
			arrows: defaultNavControl( true ),
			bullets: defaultNavControl( true ),
			tabs: defaultNavControl( false ),
			thumbnails: defaultNavControl( false ),
			scrubber: defaultNavControl( false ),
			wheel: { enabled: false, threshold: 40 },
			keyboard: { enabled: true },
			touch: { enabled: true, swipeThreshold: 50 },
		},
		parallax: { trigger: 'none', disableOnMobile: true },
		style: {
			background: 'transparent',
			overlay: 'none',
			shadow: 'none',
			preloader: 'none',
		},
		a11y: { aria: true, liveAnnouncements: true },
		browserDevice: {
			lazyLoad: 'smart',
			hardwareAcceleration: true,
			disableOnMobile: [],
		},
		customCss: '',
		customJs: '',
		content_source: 'manual',
	};

	return overrides ? { ...base, ...overrides } : base;
}

export function createDefaultSequences(): Sequence[] {
	return [
		{ id: 'enter', name: 'Enter', kind: 'enter', previewFrom: 'last', markers: [] },
		{ id: 'exit', name: 'Exit', kind: 'exit', previewFrom: 'enter', markers: [] },
	];
}

function mapLegacyLayerType( raw: unknown ): LayerType {
	const allowed: LayerType[] = [
		'text',
		'headline',
		'button',
		'image',
		'shape',
		'video',
		'audio',
		'icon',
		'svg',
		'row',
		'column',
		'group',
		'counter',
		'rating',
		'formField',
		'menu',
		'effect',
	];
	if ( typeof raw === 'string' && allowed.includes( raw as LayerType ) ) {
		return raw as LayerType;
	}
	return 'text';
}

function migrateLegacyContent( type: LayerType, rawContent: unknown ): LayerContent {
	const c = isRecord( rawContent ) ? rawContent : {};
	switch ( type ) {
		case 'headline':
			return {
				kind: 'headline',
				html: asString( c.html ?? c.text, 'Headline' ),
				tag: ( asString( c.tag, 'h2' ) as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' ),
			};
		case 'button':
			return {
				kind: 'button',
				label: asString( c.label ?? c.text, 'Click Here' ),
				href: typeof c.href === 'string' ? c.href : undefined,
			};
		case 'image':
			return {
				kind: 'image',
				src: asString( c.src, '' ),
				alt: typeof c.alt === 'string' ? c.alt : '',
				fit: 'cover',
			};
		case 'shape':
			return {
				kind: 'shape',
				shape: ( asString( c.shape, 'rect' ) as 'rect' | 'circle' | 'ellipse' | 'line' | 'cover' | 'custom' ),
			};
		case 'video':
			return {
				kind: 'video',
				source: 'local',
				src: asString( c.src, '' ),
			};
		case 'audio':
			return { kind: 'audio', src: asString( c.src, '' ) };
		case 'icon':
			return { kind: 'icon', iconName: asString( c.iconName ?? c.icon, 'star' ) };
		case 'svg':
			return { kind: 'svg', markup: asString( c.markup, '<svg viewBox="0 0 24 24"></svg>' ) };
		case 'row':
			return { kind: 'row', columns: asNumber( c.columns, 2 ), gap: asNumber( c.gap, 16 ) };
		case 'column':
			return { kind: 'column' };
		case 'group':
			return { kind: 'group' };
		default:
			return { kind: 'text', html: asString( c.html ?? c.text, 'Text Layer' ) };
	}
}

function migrateV0ToV1( raw: RawRecord ): SmartSlideDoc {
	const now = new Date().toISOString();
	const rawSettings = isRecord( raw.settings ) ? raw.settings : {};
	const settings = createDefaultModuleSettings( {
		layoutMode: ( asString( rawSettings.layout, 'fullwidth' ) as ModuleSettings[ 'layoutMode' ] ),
	} );

	const rawSlides = Array.isArray( raw.slides ) ? raw.slides : [];
	const slides: Slide[] = rawSlides.map( ( s, sIdx ) => {
		const sr = isRecord( s ) ? s : {};
		const rawLayers = Array.isArray( sr.layers ) ? sr.layers : [];
		const layers: Layer[] = rawLayers.map( ( l, lIdx ) => {
			const lr = isRecord( l ) ? l : {};
			const type = mapLegacyLayerType( lr.type );
			const timing = isRecord( lr.timing ) ? lr.timing : {};
			const enterClip: Clip = {
				id: `clip-${ lIdx }-enter`,
				sequenceId: 'enter',
				facet: 'layer',
				startMs: asNumber( timing.start, 0 ),
				keyframes: [
					{
						id: 'kf-from',
						values: { opacity: 0, y: 20 },
						durationMs: 0,
						easing: 'linear',
					},
					{
						id: 'kf-to',
						values: { opacity: 1, y: 0 },
						durationMs: 600,
						easing: 'power2.out' as Easing,
					},
				],
			};
			return {
				id: asString( lr.id, `layer-${ sIdx }-${ lIdx }` ),
				name: asString( lr.name, `Layer ${ lIdx + 1 }` ),
				type,
				parentId: typeof lr.parentId === 'string' ? lr.parentId : undefined,
				editorHidden: asBoolean( lr.hidden, false ),
				editorLocked: asBoolean( lr.locked, false ),
				positioning: 'absolute',
				anchor: 'tl',
				perDevice: {
					desktop: {
						x: asNumber( lr.x, 40 ),
						y: asNumber( lr.y, 40 ),
						w: typeof lr.w === 'number' ? lr.w : 'auto',
						h: typeof lr.h === 'number' ? lr.h : 'auto',
						visible: true,
					},
				},
				style: {},
				extraStyle: { zIndex: asNumber( lr.zIndex, lIdx + 1 ) },
				interaction: {},
				parallax: { enabled: false, depth: 0 },
				content: migrateLegacyContent( type, lr.content ?? lr ),
				animation: { clips: { enter: [ enterClip ] } },
				actions: [],
			};
		} );

		return {
			id: asString( sr.id, `slide-${ sIdx + 1 }` ),
			name: asString( sr.name, `Slide ${ sIdx + 1 }` ),
			duration: asNumber( sr.duration, 6000 ),
			background: { type: 'color', color: asString( sr.bgColor, '#0f172a' ) },
			transition: { type: 'fade', duration: 600, easing: 'power2.out' },
			sequences: createDefaultSequences(),
			layers,
		};
	} );

	const rawMedia = Array.isArray( raw.media ) ? raw.media : [];
	const media: MediaRef[] = rawMedia
		.filter( isRecord )
		.map( ( m ) => ( {
			id: asNumber( m.id, 0 ),
			url: asString( m.url, '' ),
			mime: asString( m.mime, 'application/octet-stream' ),
			w: asNumber( m.w, 0 ),
			h: asNumber( m.h, 0 ),
			checksum: typeof m.checksum === 'string' ? m.checksum : undefined,
		} ) );

	return {
		schemaVersion: CURRENT_SCHEMA_VERSION,
		id: typeof raw.id === 'number' || typeof raw.id === 'string' ? raw.id : 0,
		alias: asString( raw.alias, 'untitled-slider' ),
		title: asString( raw.title, 'Untitled Slider' ),
		createdAt: asString( raw.createdAt, now ),
		updatedAt: asString( raw.updatedAt, now ),
		settings,
		slides,
		globalLayers: [],
		media,
	};
}

type MigrationFn = ( doc: RawRecord ) => SmartSlideDoc;

const MIGRATIONS: Record< number, MigrationFn > = {
	0: migrateV0ToV1,
};

/**
 * Migrates any legacy or older SmartSlideDoc payload forward to CURRENT_SCHEMA_VERSION.
 */
export function migrateDoc( input: unknown ): SmartSlideDoc {
	if ( ! isRecord( input ) ) {
		throw new Error( 'Cannot migrate non-object SmartSlide document.' );
	}

	const version = typeof input.schemaVersion === 'number' ? input.schemaVersion : 0;

	if ( version > CURRENT_SCHEMA_VERSION ) {
		throw new Error(
			`Unsupported schemaVersion ${ version } (current max is ${ CURRENT_SCHEMA_VERSION }).`
		);
	}

	if ( version === CURRENT_SCHEMA_VERSION ) {
		return input as unknown as SmartSlideDoc;
	}

	let current: RawRecord = input;
	for ( let v = version; v < CURRENT_SCHEMA_VERSION; v++ ) {
		const fn = MIGRATIONS[ v ];
		if ( ! fn ) {
			throw new Error( `Missing migration step from schemaVersion ${ v } to ${ v + 1 }.` );
		}
		current = fn( current ) as unknown as RawRecord;
	}

	return current as unknown as SmartSlideDoc;
}
