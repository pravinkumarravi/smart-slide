/**
 * Smart Slide Document Schema (Single Source of Truth — v1).
 */

export const CURRENT_SCHEMA_VERSION = 1 as const;

export type DeviceKey = 'desktop' | 'notebook' | 'tablet' | 'mobile';

export const DEVICE_ORDER: readonly DeviceKey[] = [
	'desktop',
	'notebook',
	'tablet',
	'mobile',
] as const;

export type LayoutMode = 'fixed' | 'responsive' | 'fullwidth' | 'fullscreen';

export type LayerType =
	| 'text'
	| 'image'
	| 'button'
	| 'shape'
	| 'video'
	| 'audio'
	| 'icon'
	| 'row'
	| 'group';

export type SplitMode = 'chars' | 'words' | 'lines';

export interface Breakpoints {
	desktop: number;
	notebook: number;
	tablet: number;
	mobile: number;
}

export interface DocSettings {
	breakpoints: Breakpoints;
	layout: LayoutMode;
	autoplay: boolean;
	loop: boolean;
	delay: number;
	pauseOnHover: boolean;
	navigation: boolean;
	bullets: boolean;
	progress?: boolean;
	touch?: boolean;
	keyboard?: boolean;
}

export interface MediaRef {
	id: string;
	url: string;
	mime: string;
	w: number;
	h: number;
	checksum?: string;
}

export interface SlideBackground {
	type: 'color' | 'gradient' | 'image' | 'video' | 'transparent';
	color?: string;
	gradient?: string;
	src?: string;
	objectFit?: 'cover' | 'contain' | 'fill';
}

export interface SlideTransition {
	type: 'fade' | 'slide' | 'zoom' | 'cube' | 'flip' | 'none';
	duration: number;
	easing: string;
	webgl?: boolean;
}

export interface DeviceBox {
	x?: number;
	y?: number;
	w?: number;
	h?: number;
	rotation?: number;
	visible?: boolean;
	fontSize?: number;
	align?: 'left' | 'center' | 'right';
	inheritFromLarger?: boolean;
}

export interface PerDeviceMap {
	desktop: Required<Pick<DeviceBox, 'x' | 'y' | 'w' | 'h' | 'visible'>> & DeviceBox;
	notebook?: DeviceBox;
	tablet?: DeviceBox;
	mobile?: DeviceBox;
}

export interface LayerStyle {
	color?: string;
	background?: string;
	border?: string;
	radius?: number;
	shadow?: string;
	opacity?: number;
	fontFamily?: string;
	fontWeight?: string;
	lineHeight?: number;
	letterSpacing?: number;
	padding?: string;
	objectFit?: 'cover' | 'contain' | 'fill';
	filter?: string;
	customCss?: string;
	customClass?: string;
	customId?: string;
}

export interface LayerContent {
	html?: string;
	text?: string;
	src?: string;
	alt?: string;
	href?: string;
	target?: '_self' | '_blank';
	icon?: string;
	shape?: 'rect' | 'ellipse' | 'polygon' | 'svg';
	svgPath?: string;
	columns?: number;
}

export interface AnimProps {
	x?: number;
	y?: number;
	scale?: number;
	rotate?: number;
	opacity?: number;
	skew?: number;
	blur?: number;
}

export interface Anim {
	preset?: string;
	from: AnimProps;
	to: AnimProps;
	duration: number;
	delay: number;
	easing: string;
	split?: SplitMode;
	stagger?: number;
}

export interface LayerAnimations {
	in: Anim;
	out: Anim;
	loop?: Anim;
	hover?: Anim;
}

export interface LayerTiming {
	start: number;
	end: number;
}

export interface Layer {
	id: string;
	name: string;
	type: LayerType;
	parentId?: string;
	locked: boolean;
	hidden: boolean;
	zIndex: number;
	timing: LayerTiming;
	perDevice: PerDeviceMap;
	style: LayerStyle;
	content: LayerContent;
	animations: LayerAnimations;
}

export interface Slide {
	id: string;
	name: string;
	duration: number;
	background: SlideBackground;
	transition: SlideTransition;
	layers: Layer[];
}

export interface SmartSlideDoc {
	schemaVersion: number;
	id: string;
	alias: string;
	title: string;
	createdAt: string;
	updatedAt: string;
	settings: DocSettings;
	slides: Slide[];
	media: MediaRef[];
}

export type ResolvedDeviceBox = Required<
	Pick<DeviceBox, 'x' | 'y' | 'w' | 'h' | 'rotation' | 'visible' | 'fontSize' | 'align'>
>;

/**
 * Resolves a layer's effective geometry & visibility for a given breakpoint
 * by cascading from larger devices (`desktop -> notebook -> tablet -> mobile`).
 */
export function resolveDeviceBox( layer: Layer, device: DeviceKey ): ResolvedDeviceBox {
	const base = layer.perDevice.desktop;
	const resolved: ResolvedDeviceBox = {
		x: base.x ?? 0,
		y: base.y ?? 0,
		w: base.w ?? 200,
		h: base.h ?? 60,
		rotation: base.rotation ?? 0,
		visible: base.visible ?? true,
		fontSize: base.fontSize ?? 16,
		align: base.align ?? 'left',
	};

	const targetIdx = DEVICE_ORDER.indexOf( device );
	for ( let i = 1; i <= targetIdx; i++ ) {
		const key = DEVICE_ORDER[ i ];
		const override = layer.perDevice[ key ];
		if ( ! override ) {
			continue;
		}
		if ( override.inheritFromLarger === true ) {
			continue;
		}
		if ( override.x !== undefined ) resolved.x = override.x;
		if ( override.y !== undefined ) resolved.y = override.y;
		if ( override.w !== undefined ) resolved.w = override.w;
		if ( override.h !== undefined ) resolved.h = override.h;
		if ( override.rotation !== undefined ) resolved.rotation = override.rotation;
		if ( override.visible !== undefined ) resolved.visible = override.visible;
		if ( override.fontSize !== undefined ) resolved.fontSize = override.fontSize;
		if ( override.align !== undefined ) resolved.align = override.align;
	}

	return resolved;
}
