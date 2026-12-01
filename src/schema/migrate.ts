import {
	CURRENT_SCHEMA_VERSION,
	Layer,
	LayerType,
	Slide,
	SlideBackground,
	SlideTransition,
	SmartSlideDoc,
} from './types';

type RawRecord = Record<string, unknown>;

type MigrationFn = ( doc: RawRecord ) => RawRecord;

function isRecord( val: unknown ): val is RawRecord {
	return typeof val === 'object' && val !== null && ! Array.isArray( val );
}

function asString( val: unknown, fallback: string ): string {
	return typeof val === 'string' && val.length > 0 ? val : fallback;
}

function asNumber( val: unknown, fallback: number ): number {
	return typeof val === 'number' && Number.isFinite( val ) ? val : fallback;
}

function asBoolean( val: unknown, fallback: boolean ): boolean {
	return typeof val === 'boolean' ? val : fallback;
}

function mapLegacyLayerType( rawType: unknown ): LayerType {
	switch ( rawType ) {
		case 'text':
		case 'image':
		case 'button':
		case 'shape':
		case 'video':
		case 'audio':
		case 'row':
		case 'group':
			return rawType;
		case 'svg':
		case 'icon':
			return 'icon';
		default:
			return 'text';
	}
}

function migrateV0Layer( raw: RawRecord, idx: number, slideDuration: number ): Layer {
	const type = mapLegacyLayerType( raw.type );
	const delay = Math.max( 0, asNumber( raw.delay, 0 ) );
	const duration = Math.max( 0, asNumber( raw.duration, 600 ) );
	const vis = isRecord( raw.visibility ) ? raw.visibility : {};

	const desktopW = asNumber( raw.width, type === 'shape' ? 200 : 320 );
	const desktopH = asNumber( raw.height, type === 'shape' ? 120 : 60 );

	return {
		id: asString( raw.id, `layer-${ idx + 1 }` ),
		name: asString( raw.alias, asString( raw.name, `Layer ${ idx + 1 }` ) ),
		type,
		locked: asBoolean( raw.locked, false ),
		hidden: asBoolean( raw.hiddenInEditor, false ),
		zIndex: Math.trunc( asNumber( raw.zIndex, idx + 1 ) ),
		timing: {
			start: delay,
			end: Math.max( delay, slideDuration ),
		},
		perDevice: {
			desktop: {
				x: asNumber( raw.x, 0 ),
				y: asNumber( raw.y, 0 ),
				w: desktopW,
				h: desktopH,
				visible: vis.d !== false,
				fontSize: asNumber( raw.fontSize, 18 ),
			},
			notebook: {
				visible: vis.n !== false,
				inheritFromLarger: vis.n !== false,
			},
			tablet: {
				visible: vis.t !== false,
				inheritFromLarger: vis.t !== false,
			},
			mobile: {
				visible: vis.m !== false,
				inheritFromLarger: vis.m !== false,
			},
		},
		style: {
			color: asString( raw.color, '#ffffff' ),
			background: asString( raw.bgColor, 'transparent' ),
			radius: Math.max( 0, asNumber( raw.radius, 0 ) ),
			fontFamily: asString( raw.fontFamily, 'Roboto' ),
			fontWeight: asString( raw.fontWeight, '400' ),
			padding: asString( raw.padding, '0px' ),
			customClass: typeof raw.customClass === 'string' ? raw.customClass : undefined,
			customId: typeof raw.customId === 'string' ? raw.customId : undefined,
		},
		content: {
			text: typeof raw.text === 'string' ? raw.text : undefined,
			src: typeof raw.src === 'string' ? raw.src : undefined,
			href: typeof raw.url === 'string' ? raw.url : undefined,
		},
		animations: {
			in: {
				preset: 'fadeUp',
				from: { opacity: 0, y: 18 },
				to: { opacity: 1, y: 0 },
				duration,
				delay,
				easing: 'power3.out',
				split:
					raw.splitText === 'words' || raw.splitText === 'chars' || raw.splitText === 'lines'
						? raw.splitText
						: undefined,
				stagger: 35,
			},
			out: {
				preset: 'fadeOut',
				from: { opacity: 1 },
				to: { opacity: 0 },
				duration: 400,
				delay: 0,
				easing: 'power2.in',
			},
		},
	};
}

function migrateV0ToV1( raw: RawRecord ): RawRecord {
	const now = new Date().toISOString();
	const params = isRecord( raw.params ) ? raw.params : {};
	const sizes = isRecord( params.sizes ) ? params.sizes : {};
	const nav = isRecord( params.nav ) ? params.nav : {};

	const dSize = isRecord( sizes.d ) ? sizes.d : {};
	const nSize = isRecord( sizes.n ) ? sizes.n : {};
	const tSize = isRecord( sizes.t ) ? sizes.t : {};
	const mSize = isRecord( sizes.m ) ? sizes.m : {};

	const rawLayout = params.layoutType;
	const layout =
		rawLayout === 'fixed' ||
		rawLayout === 'responsive' ||
		rawLayout === 'fullwidth' ||
		rawLayout === 'fullscreen'
			? rawLayout
			: rawLayout === 'auto'
				? 'responsive'
				: 'fullwidth';

	const rawSlides = Array.isArray( raw.slides ) ? raw.slides : [];
	const slides: Slide[] = rawSlides.map( ( item, sIdx ) => {
		const s = isRecord( item ) ? item : {};
		const sp = isRecord( s.params ) ? s.params : {};
		const duration = Math.max( 100, asNumber( sp.duration, 6000 ) );
		const bgTypeRaw = sp.bgType;
		const bgType: SlideBackground['type'] =
			bgTypeRaw === 'color' ||
			bgTypeRaw === 'gradient' ||
			bgTypeRaw === 'image' ||
			bgTypeRaw === 'video' ||
			bgTypeRaw === 'transparent'
				? bgTypeRaw
				: 'transparent';

		const transRaw = sp.transition && sp.transition !== 'inherit' ? sp.transition : params.transition;
		const transType: SlideTransition['type'] =
			transRaw === 'fade' ||
			transRaw === 'slide' ||
			transRaw === 'zoom' ||
			transRaw === 'cube' ||
			transRaw === 'flip' ||
			transRaw === 'none'
				? transRaw
				: 'fade';

		const rawLayers = Array.isArray( s.layers ) ? s.layers : [];
		const layers = rawLayers
			.filter( isRecord )
			.map( ( l, lIdx ) => migrateV0Layer( l, lIdx, duration ) );

		return {
			id: typeof s.id === 'number' || typeof s.id === 'string' ? `slide-${ s.id || sIdx + 1 }` : `slide-${ sIdx + 1 }`,
			name: asString( sp.title, `Slide ${ sIdx + 1 }` ),
			duration,
			background: {
				type: bgType,
				color: typeof sp.bgColor === 'string' ? sp.bgColor : undefined,
				gradient: typeof sp.bgGradient === 'string' ? sp.bgGradient : undefined,
				src: typeof sp.bgImage === 'string' ? sp.bgImage : undefined,
			},
			transition: {
				type: transType,
				duration: asNumber( params.speed, 600 ),
				easing: 'power2.out',
				webgl: transType === 'cube' || transType === 'flip',
			},
			layers,
		};
	} );

	if ( slides.length === 0 ) {
		slides.push( {
			id: 'slide-1',
			name: 'Slide 1',
			duration: 6000,
			background: { type: 'transparent' },
			transition: { type: 'fade', duration: 600, easing: 'power2.out' },
			layers: [],
		} );
	}

	const doc: SmartSlideDoc = {
		schemaVersion: 1,
		id: String( raw.id ?? 'doc-1' ),
		alias: asString( raw.alias, 'smart-slide' ),
		title: asString( raw.title, 'Untitled Slider' ),
		createdAt: asString( raw.created_at, now ),
		updatedAt: asString( raw.updated_at, now ),
		settings: {
			breakpoints: {
				desktop: asNumber( dSize.width, 1240 ),
				notebook: asNumber( nSize.width, 1024 ),
				tablet: asNumber( tSize.width, 778 ),
				mobile: asNumber( mSize.width, 480 ),
			},
			layout,
			autoplay: asBoolean( params.autoplay, true ),
			loop: true,
			delay: asNumber( params.delay, 6000 ),
			pauseOnHover: asBoolean( params.pauseOnHover, true ),
			navigation: asBoolean( nav.arrows, true ),
			bullets: asBoolean( nav.bullets, true ),
			progress: asBoolean( nav.progress, true ),
			touch: asBoolean( nav.touch, true ),
			keyboard: asBoolean( nav.keyboard, true ),
		},
		slides,
		media: [],
	};

	return doc as unknown as RawRecord;
}

const MIGRATIONS: Record<number, MigrationFn> = {
	0: migrateV0ToV1,
};

/**
 * Migrates any raw or legacy document payload up to `CURRENT_SCHEMA_VERSION`.
 */
export function migrateDoc( raw: unknown ): SmartSlideDoc {
	if ( ! isRecord( raw ) ) {
		throw new Error( 'Cannot migrate non-object document.' );
	}

	let current: RawRecord = { ...raw };
	let version =
		typeof current.schemaVersion === 'number' && Number.isInteger( current.schemaVersion )
			? current.schemaVersion
			: 0;

	if ( version > CURRENT_SCHEMA_VERSION ) {
		throw new Error(
			`Document schemaVersion ${ version } is newer than supported version ${ CURRENT_SCHEMA_VERSION }.`
		);
	}

	while ( version < CURRENT_SCHEMA_VERSION ) {
		const step = MIGRATIONS[ version ];
		if ( ! step ) {
			throw new Error( `Missing migration step for schemaVersion ${ version }.` );
		}
		current = step( current );
		version = current.schemaVersion as number;
	}

	return current as unknown as SmartSlideDoc;
}
