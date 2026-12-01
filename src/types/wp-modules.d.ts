declare module '*.css';

declare module '@wordpress/api-fetch' {
	export default function apiFetch<T = unknown>( options: {
		path: string;
		method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
		data?: unknown;
	} ): Promise<T>;
}

declare module '@wordpress/blocks' {
	export function registerBlockType<T = Record<string, unknown>>(
		name: string,
		settings: {
			edit: ( props: { attributes: T; setAttributes: ( attrs: Partial<T> ) => void } ) => JSX.Element;
			save: () => null | JSX.Element;
		}
	): void;
}

declare module '@wordpress/block-editor' {
	export function useBlockProps( props?: Record<string, unknown> ): Record<string, unknown>;
}

declare module '@wordpress/components' {
	export function Placeholder( props: { icon?: string; label?: string; children?: unknown } ): JSX.Element;
	export function SelectControl( props: {
		label?: string;
		value: string;
		options: Array<{ label: string; value: string }>;
		onChange: ( value: string ) => void;
	} ): JSX.Element;
}
