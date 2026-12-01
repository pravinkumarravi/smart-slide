/**
 * Smart Slide Document Schema (Single Source of Truth)
 *
 * Glossary:
 * - Module: the whole deliverable (SmartSlideDoc)
 * - Slide: a single slide inside a Module
 * - Layer: an element or container (Group, Row, Column)
 * - Global layers: layers shown on every slide
 * - Sequence: a named animation timeline for a slide (Enter, Exit, or custom)
 * - Clip: a layer's animation block on a track
 * - Facet: a separately animated part of a layer
 * - Keyframe: a timed property snapshot inside a Clip
 * - Canvas size: the design-area size per device
 */

export const CURRENT_SCHEMA_VERSION = 2 as const;

export type DeviceKey = 'widescreen' | 'desktop' | 'notebook' | 'tablet' | 'mobile';

export const DEVICE_INHERITANCE_ORDER: readonly DeviceKey[] = [
	'widescreen',
	'desktop',
	'notebook',
	'tablet',
	'mobile',
];

export type ModuleKind = 'slider' | 'carousel' | 'hero';
export type LayoutMode = 'fixed' | 'responsive' | 'fullwidth' | 'fullheight' | 'fullscreen';
export type LayerScalingMode = 'none' | 'proportional' | 'custom';
export type ContentSourceType = 'manual' | 'posts' | 'custom';

export interface DeviceConfig {
	enabled: boolean;
	canvasWidth: number;
	canvasHeight: number;
}

export interface ModuleDevices {
	widescreen?: DeviceConfig;
	desktop: DeviceConfig;
	notebook: DeviceConfig;
	tablet: DeviceConfig;
	mobile: DeviceConfig;
}

export interface SizeLimits {
	maxWidth?: number;
	maxHeight?: number;
}

export interface BoxSpacing {
	top: number;
	right: number;
	bottom: number;
	left: number;
}

export interface ModuleSpacing {
	margin: BoxSpacing;
	padding: BoxSpacing;
}

export interface ModulePosition {
	pinTop: boolean;
	overflow: 'hidden' | 'visible';
}

export interface Perspective3DSettings {
	enabled: boolean;
	type: 'global' | 'individual';
	depth: number;
}

export interface SlideshowSettings {
	autoplay: boolean;
	loop: boolean;
	defaultDuration: number;
	order: 'sequential' | 'random';
	pauseOnHover: boolean;
	initDelay: number;
}

export interface ProgressBarSettings {
	enabled: boolean;
	type: 'horizontal' | 'vertical' | 'circular';
	style: {
		color: string;
		backgroundColor: string;
		size: number;
	};
	position: 'top' | 'bottom' | 'left' | 'right';
	devices: DeviceKey[];
}

export interface NavControlSettings {
	enabled: boolean;
	skin: string;
	layout: {
		position: string;
		offsetX: number;
		offsetY: number;
		gap?: number;
	};
	view: {
		animation: string;
		devices: DeviceKey[];
		autoHideDelay: number;
	};
}

export interface NavigationSettings {
	arrows: NavControlSettings;
	bullets: NavControlSettings;
	tabs: NavControlSettings;
	thumbnails: NavControlSettings;
	scrubber: NavControlSettings;
	wheel: { enabled: boolean; threshold?: number };
	keyboard: { enabled: boolean };
	touch: { enabled: boolean; swipeThreshold?: number };
}

export interface CarouselSettings {
	layout: {
		maxVisibleSlides: number;
		space: number;
		padding: number;
		stretch: boolean;
		infinity: boolean;
	};
	effects: {
		duration: number;
		easing: Easing;
		sibling: boolean;
		fade: boolean;
		rotate: number;
		scale: number;
	};
}

export interface ParallaxSettings {
	trigger: 'scroll' | 'mouse' | 'none';
	disableOnMobile: boolean;
	levels?: number[];
}

export interface ScrollTimelineSettings {
	enabled: boolean;
	speed: number;
	playOnLoadAt?: number;
}

export interface ModalSettings {
	enabled: boolean;
	behavior: 'cover' | 'centered' | 'fullscreen';
	speed: number;
	backdropColor: string;
}

export interface ModuleVisualStyle {
	background: string;
	overlay: string;
	shadow: string;
	preloader: 'none' | 'spinner' | 'dots' | 'bar';
}

export interface AccessibilitySettings {
	aria: boolean;
	liveAnnouncements: boolean;
}

export interface BrowserDeviceSettings {
	lazyLoad: 'none' | 'smart' | 'all';
	hardwareAcceleration: boolean;
	disableOnMobile: string[];
}

export interface ModuleSettings {
	kind: ModuleKind;
	layoutMode: LayoutMode;
	devices: ModuleDevices;
	sizeLimits: SizeLimits;
	spacing: ModuleSpacing;
	position: ModulePosition;
	perspective3d: Perspective3DSettings;
	layerScaling: LayerScalingMode;
	slideshow: SlideshowSettings;
	progressBar: ProgressBarSettings;
	navigation: NavigationSettings;
	carousel?: CarouselSettings;
	parallax: ParallaxSettings;
	scrollTimeline?: ScrollTimelineSettings;
	modal?: ModalSettings;
	style: ModuleVisualStyle;
	a11y: AccessibilitySettings;
	browserDevice: BrowserDeviceSettings;
	customCss: string;
	customJs: string;
	content_source: ContentSourceType;
}

export interface MediaRef {
	id: number;
	url: string;
	mime: string;
	w: number;
	h: number;
	checksum?: string;
}

export type SlideBackground =
	| { type: 'transparent' }
	| { type: 'color'; color: string }
	| { type: 'gradient'; gradient: string }
	| {
			type: 'image';
			src: string;
			mediaId?: number;
			fit?: 'cover' | 'contain' | 'fill';
			position?: string;
	  }
	| {
			type: 'video';
			src: string;
			poster?: string;
			loop?: boolean;
			muted?: boolean;
	  };

export type EasingBase =
	| 'linear'
	| 'power0'
	| 'power1'
	| 'power2'
	| 'power3'
	| 'power4'
	| 'quad'
	| 'cubic'
	| 'quart'
	| 'quint'
	| 'sine'
	| 'expo'
	| 'circ'
	| 'back'
	| 'elastic'
	| 'bounce';

export type EasingVariant = `${ EasingBase }.in` | `${ EasingBase }.out` | `${ EasingBase }.inOut`;

export type CustomEasing = `custom:${ string }` | `cubic-bezier(${ string })`;

export type Easing = EasingBase | EasingVariant | CustomEasing;

export interface SlideTransition {
	type: 'fade' | 'slideLeft' | 'slideRight' | 'zoom' | 'crossfade' | 'webgl';
	duration: number;
	easing: Easing;
	webgl?: {
		shader: string;
		intensity?: number;
	};
}

export type SequenceKind = 'enter' | 'exit' | 'custom';

export interface SequenceMarker {
	id: string;
	time: number;
	label: string;
}

export interface Sequence {
	id: string;
	name: string;
	kind: SequenceKind;
	previewFrom: 'last' | 'enter' | 'exit' | string;
	markers: SequenceMarker[];
}

export type LayerType =
	| 'text'
	| 'headline'
	| 'button'
	| 'image'
	| 'shape'
	| 'video'
	| 'audio'
	| 'icon'
	| 'svg'
	| 'row'
	| 'column'
	| 'group'
	| 'counter'
	| 'rating'
	| 'formField'
	| 'menu'
	| 'effect';

export type LayerPositioning = 'absolute' | 'relative';
export type LayerDisplay = 'block' | 'inline';
export type LayerAnchor = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br';
export type RowZone = 'top' | 'middle' | 'bottom';
export type ColumnAlign = 'top' | 'center' | 'bottom';

export interface DeviceBox {
	x: number;
	y: number;
	w: number | 'auto';
	h: number | 'auto';
	visible: boolean;
	rotate?: number;
	fontSize?: number;
	lineHeight?: number;
	letterSpacing?: number;
	align?: 'left' | 'center' | 'right' | 'justify';
	inheritFromLarger?: boolean;
}

export type PerDeviceMap = {
	widescreen?: Partial< DeviceBox >;
	desktop: DeviceBox;
	notebook?: Partial< DeviceBox >;
	tablet?: Partial< DeviceBox >;
	mobile?: Partial< DeviceBox >;
};

export interface ShadowSpec {
	x: number;
	y: number;
	blur: number;
	spread?: number;
	color: string;
	inset?: boolean;
}

export interface LayerStyle {
	color?: string;
	background?: string;
	borderWidth?: number;
	borderStyle?: 'none' | 'solid' | 'dashed' | 'dotted';
	borderColor?: string;
	radius?: number | string;
	shadow?: ShadowSpec[];
	textShadow?: ShadowSpec[];
	opacity?: number;
	fontFamily?: string;
	fontWeight?: number | string;
	padding?: string;
	margin?: string;
	filters?: {
		blur?: number;
		brightness?: number;
		contrast?: number;
		grayscale?: number;
		saturate?: number;
	};
}

export interface LayerExtraStyle {
	zIndex?: number;
	cursor?: string;
	pointerEvents?: 'auto' | 'none';
	mixBlendMode?: string;
	customClass?: string;
	customId?: string;
	customCss?: string;
}

export interface LayerInteraction {
	hoverEnabled?: boolean;
	hoverStyle?: Partial< LayerStyle >;
	transitionMs?: number;
}

export interface LayerParallax {
	enabled: boolean;
	depth: number;
}

export type LayerContent =
	| { kind: 'text'; html: string }
	| { kind: 'headline'; html: string; tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' }
	| { kind: 'button'; label: string; href?: string; target?: '_self' | '_blank' }
	| {
			kind: 'image';
			src: string;
			alt?: string;
			mediaId?: number;
			fit?: 'cover' | 'contain' | 'fill';
	  }
	| {
			kind: 'shape';
			shape: 'rect' | 'circle' | 'ellipse' | 'line' | 'cover' | 'custom';
			svgPath?: string;
			viewBox?: string;
	  }
	| {
			kind: 'video';
			source: 'local' | 'youtube' | 'vimeo' | 'tiktok';
			src: string;
			poster?: string;
			autoplay?: boolean;
			loop?: boolean;
			muted?: boolean;
	  }
	| { kind: 'audio'; src: string; autoplay?: boolean; loop?: boolean }
	| { kind: 'icon'; iconName: string; size?: number }
	| { kind: 'svg'; markup: string; viewBox?: string }
	| { kind: 'row'; columns: number; gap?: number }
	| { kind: 'column' }
	| { kind: 'group' }
	| {
			kind: 'counter';
			from: number;
			to: number;
			durationMs: number;
			odometer?: boolean;
			prefix?: string;
			suffix?: string;
			decimals?: number;
	  }
	| { kind: 'rating'; value: number; max: number; icon?: string }
	| {
			kind: 'formField';
			fieldType: 'text' | 'email' | 'textarea' | 'checkbox' | 'select';
			fieldName: string;
			required?: boolean;
			placeholder?: string;
			options?: string[];
	  }
	| {
			kind: 'menu';
			source: 'custom' | 'wpMenu';
			wpMenuId?: number;
			items?: { label: string; href: string }[];
	  }
	| { kind: 'effect'; effectId: string; intensity?: number };

export type Facet =
	| 'layer'
	| 'background'
	| 'mask'
	| 'clip'
	| 'splitChars'
	| 'splitWords'
	| 'splitLines'
	| 'panZoom'
	| 'wrapper'
	| 'filter'
	| 'webglEffect';

export interface KeyframeValues {
	x?: number;
	y?: number;
	scale?: number;
	scaleX?: number;
	scaleY?: number;
	rotate?: number;
	rotX?: number;
	rotY?: number;
	skew?: number;
	opacity?: number;
	blur?: number;
	arcTension?: number;
	transformOrigin?: string;
	textShadow?: ShadowSpec[];
	boxShadow?: ShadowSpec[];
	color?: string;
	background?: string;
}

export interface Keyframe {
	id: string;
	values: KeyframeValues;
	durationMs: number;
	easing: Easing;
	splitTrack?: boolean;
}

export interface RepeatConfig {
	fromKf: string;
	toKf: string;
	count: number; // -1 = forever
	yoyo: boolean;
	animateBack: boolean;
}

export interface Clip {
	id: string;
	sequenceId: string;
	facet: Facet;
	startMs: number;
	keyframes: Keyframe[];
	repeat?: RepeatConfig;
}

export interface LayerAnimation {
	clips: Record< string, Clip[] >;
}

export interface LayerTimingSegment {
	startMs?: number;
	durationMs: number;
	easing: Easing;
	presetId?: string;
}

export interface LayerTiming {
	enter?: LayerTimingSegment & { startMs: number };
	holdUntilMs?: number | 'slideEnd';
	exit?: LayerTimingSegment;
	loop?: Clip;
	hover?: Clip;
}

export interface SlideBackgroundAnimation {
	startMs: number;
	durationMs: number;
	easing: Easing;
}

export type ActionTrigger = 'click' | 'hover' | 'mouseenter' | 'mouseleave' | 'enter';

export type ActionType =
	| 'link'
	| 'nextSlide'
	| 'prevSlide'
	| 'goToSlide'
	| 'toggleSlideshow'
	| 'playSequence'
	| 'submitForm'
	| 'startCounter'
	| 'openModal'
	| 'closeModal'
	| 'scrollTo';

export interface Action {
	id: string;
	trigger: ActionTrigger;
	type: ActionType;
	params: Record< string, string | number | boolean >;
}

export interface Layer {
	id: string;
	name: string;
	type: LayerType;
	parentId?: string;
	editorHidden: boolean;
	editorLocked: boolean;
	positioning: LayerPositioning;
	display?: LayerDisplay;
	lineBreakAfter?: boolean;
	anchor?: LayerAnchor;
	rowZone?: RowZone;
	columnWidth?: string;
	columnAlign?: ColumnAlign;
	perDevice: PerDeviceMap;
	style: LayerStyle;
	extraStyle: LayerExtraStyle;
	interaction: LayerInteraction;
	parallax: LayerParallax;
	content: LayerContent;
	animation: LayerAnimation;
	timing?: LayerTiming;
	actions: Action[];
}

export interface Slide {
	id: string;
	name: string;
	duration: number;
	background: SlideBackground;
	backgroundAnimation?: SlideBackgroundAnimation;
	transition: SlideTransition;
	sequences: Sequence[];
	layers: Layer[];
}

export interface SmartSlideDoc {
	schemaVersion: number;
	id: number | string;
	alias: string;
	title: string;
	createdAt: string;
	updatedAt: string;
	settings: ModuleSettings;
	slides: Slide[];
	globalLayers: Layer[];
	media: MediaRef[];
}

/**
 * Resolves the effective DeviceBox for a given device by cascading
 * down from larger breakpoints whenever properties are omitted or
 * `inheritFromLarger` is true.
 */
export function resolveDeviceBox( perDevice: PerDeviceMap, device: DeviceKey ): DeviceBox {
	const base: DeviceBox = {
		x: perDevice.desktop.x,
		y: perDevice.desktop.y,
		w: perDevice.desktop.w,
		h: perDevice.desktop.h,
		visible: perDevice.desktop.visible,
		rotate: perDevice.desktop.rotate,
		fontSize: perDevice.desktop.fontSize,
		lineHeight: perDevice.desktop.lineHeight,
		letterSpacing: perDevice.desktop.letterSpacing,
		align: perDevice.desktop.align,
	};

	const targetIndex = DEVICE_INHERITANCE_ORDER.indexOf( device );
	if ( targetIndex === 0 && perDevice.widescreen ) {
		return mergeDefined( base, perDevice.widescreen );
	}

	let resolved = { ...base };
	// Cascade from desktop (index 1) down to targetIndex.
	for ( let i = 2; i <= targetIndex; i++ ) {
		const key = DEVICE_INHERITANCE_ORDER[ i ];
		const override = perDevice[ key ];
		if ( ! override ) {
			continue;
		}
		if ( override.inheritFromLarger !== false ) {
			resolved = mergeDefined( resolved, override );
		} else {
			resolved = mergeDefined( { ...base }, override );
		}
	}

	return resolved;
}

function mergeDefined( base: DeviceBox, override: Partial< DeviceBox > ): DeviceBox {
	const result: DeviceBox = { ...base };
	if ( override.x !== undefined ) result.x = override.x;
	if ( override.y !== undefined ) result.y = override.y;
	if ( override.w !== undefined ) result.w = override.w;
	if ( override.h !== undefined ) result.h = override.h;
	if ( override.visible !== undefined ) result.visible = override.visible;
	if ( override.rotate !== undefined ) result.rotate = override.rotate;
	if ( override.fontSize !== undefined ) result.fontSize = override.fontSize;
	if ( override.lineHeight !== undefined ) result.lineHeight = override.lineHeight;
	if ( override.letterSpacing !== undefined ) result.letterSpacing = override.letterSpacing;
	if ( override.align !== undefined ) result.align = override.align;
	return result;
}
