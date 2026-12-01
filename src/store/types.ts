import type { Patch } from 'immer';
import type {
	Clip,
	DeviceBox,
	DeviceKey,
	Layer,
	LayerExtraStyle,
	LayerInteraction,
	LayerParallax,
	LayerStyle,
	SlideBackground,
} from '../schema';

export type EditorMode = 'design' | 'motion' | 'actions';
export type DockPanelKey = 'settings' | 'slides' | 'layers' | 'add';
export type SaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type DistributeAxis = 'horizontal' | 'vertical';
export type ArrangeMode = 'row' | 'column' | 'grid';

export interface PanelState {
	openDocks: Record< DockPanelKey, boolean >;
	activeDock: DockPanelKey | null;
	dockWidth: number;
	inspectorWidth: number;
	timelineHeight: number;
	timelineOpen: boolean;
}

export type ClipboardAspect =
	| 'background'
	| 'style'
	| 'extraStyle'
	| 'interaction'
	| 'size'
	| 'position'
	| 'visibility'
	| 'animationClips'
	| 'animationAndSequences'
	| 'parallax';

export type AspectData =
	| { aspect: 'background'; background: SlideBackground }
	| { aspect: 'style'; style: LayerStyle }
	| { aspect: 'extraStyle'; extraStyle: LayerExtraStyle }
	| { aspect: 'interaction'; interaction: LayerInteraction }
	| { aspect: 'size'; w: number | 'auto'; h: number | 'auto' }
	| { aspect: 'position'; x: number; y: number }
	| { aspect: 'visibility'; visible: boolean }
	| { aspect: 'animationClips'; sequenceId: string; clips: Clip[] }
	| { aspect: 'animationAndSequences'; clips: Record< string, Clip[] > }
	| { aspect: 'parallax'; parallax: LayerParallax };

export type ClipboardPayload =
	| { kind: 'layers'; layers: Layer[] }
	| { kind: 'aspect'; data: AspectData };

export interface PatchEntry {
	label: string;
	patches: Patch[];
	inversePatches: Patch[];
}

export interface TransactionSnapshot {
	label: string;
	baseDocJson: string;
}

export interface PersistedBoxUpdate {
	device: DeviceKey;
	patch: Partial< DeviceBox >;
}

export type TimelineMode = 'edit' | 'preview-loop';
export type TimelineFilter = 'all' | 'selected' | 'animated';
export type PlaybackRate = 0.25 | 0.5 | 1 | 2;

export interface TimelineState {
	zoom: number; // px per second (default 100)
	scrollX: number;
	scrollY: number;
	snapEnabled: boolean;
	rowHeight: 28 | 36;
	selectedClipIds: string[];
	playbackRate: PlaybackRate;
	loop: boolean;
	playSelectedOnly: boolean;
	dockHeight: number;
	trackListWidth: number;
	marqueeMode: boolean;
	timelineMode: TimelineMode;
	filter: TimelineFilter;
	search: string;
	zoomBySlide: Record< string, number >;
}
