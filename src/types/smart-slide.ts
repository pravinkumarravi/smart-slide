export type DeviceKey = 'd' | 'n' | 't' | 'm';

export type LayerType = 'text' | 'image' | 'button' | 'shape' | 'video' | 'audio' | 'svg' | 'row' | 'group';

export type TransitionType = 'fade' | 'slide' | 'zoom' | 'cube' | 'flip';

export interface DeviceSize {
	width: number;
	height: number;
}

export interface NavSettings {
	arrows: boolean;
	bullets: boolean;
	progress: boolean;
	tabs?: boolean;
	thumbs?: boolean;
	scrubber?: boolean;
	touch: boolean;
	keyboard: boolean;
	mouseWheel?: boolean;
}

export interface SliderParams {
	layoutType: 'fullwidth' | 'auto' | 'fullscreen';
	autoplay: boolean;
	delay: number;
	transition: TransitionType;
	speed: number;
	pauseOnHover: boolean;
	spinner?: string;
	onScrollParallax?: boolean;
	customCss?: string;
	customJs?: string;
	asModal?: boolean;
	skin?: string;
	folder?: string;
	sizes: Record<DeviceKey, DeviceSize>;
	nav: NavSettings;
}

export interface Layer {
	id: string;
	type: LayerType;
	alias: string;
	text?: string;
	src?: string;
	url?: string;
	fontFamily?: string;
	splitText?: 'none' | 'words' | 'chars';
	x: number;
	y: number;
	width?: number;
	height?: number;
	zIndex?: number;
	fontSize: number;
	fontWeight: string;
	color: string;
	bgColor: string;
	hoverColor?: string;
	hoverBg?: string;
	padding: string;
	radius: number;
	delay: number;
	duration: number;
	easing?: string;
	animIn?: string;
	animOut?: string;
	loopAnim?: 'none' | 'float' | 'pulse' | 'spin';
	rotation?: number;
	textAlign?: 'left' | 'center' | 'right';
	customClass?: string;
	customId?: string;
	ariaLabel?: string;
	locked?: boolean;
	hiddenInEditor?: boolean;
	visibility: Record<DeviceKey, boolean>;
}

export interface SlideParams {
	title: string;
	bgType: 'transparent' | 'color' | 'gradient' | 'image';
	bgColor: string;
	bgGradient?: string;
	bgImage?: string;
	thumbUrl?: string;
	transition?: string;
	duration?: number;
	filter?: string;
	linkUrl?: string;
}

export interface Slide {
	id: number;
	slider_id?: number;
	slide_order?: number;
	params: SlideParams;
	layers: Layer[];
}

export interface Slider {
	id: number;
	title: string;
	alias: string;
	params: SliderParams;
	slide_count?: number;
}

export interface GlobalSettings {
	gridDesktop: number;
	gridNotebook: number;
	gridTablet: number;
	gridMobile: number;
	lazyLoad: boolean;
	customCss: string;
}

export interface TemplateItem {
	id: string;
	title: string;
	category: string;
	bg: string;
	headline: string;
	subtext: string;
	cta: string;
	transition?: TransitionType;
}

export interface BootstrapData {
	version: string;
	adminUrl: string;
	restRoot: string;
	userName: string;
	hour: number;
	view: string;
	page: string;
	sliderId: number;
	phpVersion: string;
	memoryLimit: string;
	uploadMax: string;
	googleFonts: string[];
	templates: TemplateItem[];
}

declare global {
	interface Window {
		SmartSlideBootstrap?: BootstrapData;
		SmartSlideWebGL?: {
			transition: (
				outSlide: Element,
				inSlide: Element,
				mode: string,
				container: HTMLElement
			) => void;
		};
		wp?: {
			media?: ( opts: { title: string; multiple: boolean } ) => {
					on: ( event: string, cb: () => void ) => void;
				state: () => { get: ( key: string ) => { first: () => { toJSON: () => { url: string } } } };
				open: () => void;
				};
			codeEditor?: {
					initialize: (
					el: HTMLTextAreaElement,
					opts: Record<string, unknown>
				) => {
						codemirror: {
							getValue: () => string;
							toTextArea: () => void;
					};
				};
			};
		};
	}
}
