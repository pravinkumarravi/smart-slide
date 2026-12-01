import type { ReactElement } from 'react';

interface IconProps {
	size?: number;
}

const baseProps = ( size: number ) => ( {
	width: size,
	height: size,
	viewBox: '0 0 24 24',
	fill: 'none',
	stroke: 'currentColor',
	strokeWidth: 2,
	strokeLinecap: 'round' as const,
	strokeLinejoin: 'round' as const,
	'aria-hidden': true as const,
} );

export const LayersIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<polygon points="12 2 2 7 12 12 22 7 12 2" />
		<polyline points="2 17 12 22 22 17" />
		<polyline points="2 12 12 17 22 12" />
	</svg>
);

export const ListDensityIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<line x1="8" y1="6" x2="21" y2="6" />
		<line x1="8" y1="12" x2="21" y2="12" />
		<line x1="8" y1="18" x2="21" y2="18" />
		<line x1="3" y1="6" x2="3.01" y2="6" />
		<line x1="3" y1="12" x2="3.01" y2="12" />
		<line x1="3" y1="18" x2="3.01" y2="18" />
	</svg>
);

export const FolderGroupIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
	</svg>
);

export const MarqueeIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<path d="M5 3a2 2 0 0 0-2 2" />
		<path d="M19 3a2 2 0 0 1 2 2" />
		<path d="M21 19a2 2 0 0 1-2 2" />
		<path d="M5 21a2 2 0 0 1-2-2" />
		<path d="M9 3h1" />
		<path d="M14 3h1" />
		<path d="M9 21h1" />
		<path d="M14 21h1" />
		<path d="M3 9v1" />
		<path d="M3 14v1" />
		<path d="M21 9v1" />
		<path d="M21 14v1" />
	</svg>
);

export const MagnetIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15" />
		<path d="m5 8 4 4" />
		<path d="m12 15 4 4" />
	</svg>
);

export const StopwatchIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<circle cx="12" cy="13" r="8" />
		<path d="M12 9v4l2 2" />
		<path d="M9 2h6" />
	</svg>
);

export const PlayIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<polygon points="6 3 20 12 6 21 6 3" />
	</svg>
);

export const PauseIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<rect x="6" y="4" width="4" height="16" />
		<rect x="14" y="4" width="4" height="16" />
	</svg>
);

export const LoopIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<polyline points="17 1 21 5 17 9" />
		<path d="M3 11V9a4 4 0 0 1 4-4h14" />
		<polyline points="7 23 3 19 7 15" />
		<path d="M21 13v2a4 4 0 0 1-4 4H3" />
	</svg>
);

export const ZoomInIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<circle cx="11" cy="11" r="8" />
		<line x1="21" y1="21" x2="16.65" y2="16.65" />
		<line x1="11" y1="8" x2="11" y2="14" />
		<line x1="8" y1="11" x2="14" y2="11" />
	</svg>
);

export const ZoomOutIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<circle cx="11" cy="11" r="8" />
		<line x1="21" y1="21" x2="16.65" y2="16.65" />
		<line x1="8" y1="11" x2="14" y2="11" />
	</svg>
);

export const CloseIcon = ( { size = 14 }: IconProps ): ReactElement => (
	<svg { ...baseProps( size ) }>
		<line x1="18" y1="6" x2="6" y2="18" />
		<line x1="6" y1="6" x2="18" y2="18" />
	</svg>
);
