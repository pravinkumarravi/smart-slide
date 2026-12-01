import type { SmartSlideDoc } from '../schema';

export type SaveTransport = ( doc: SmartSlideDoc ) => Promise< void >;

interface SmartSlideAdminGlobal {
	restUrl?: string;
	nonce?: string;
}

export async function defaultRestSaveTransport( doc: SmartSlideDoc ): Promise< void > {
	const win = typeof window !== 'undefined' ? ( window as unknown as { smartSlideAdmin?: SmartSlideAdminGlobal } ) : undefined;
	const restUrl = win?.smartSlideAdmin?.restUrl ?? '/wp-json/smart-slide/v1';
	const nonce = win?.smartSlideAdmin?.nonce ?? '';

	const headers: Record< string, string > = {
		'Content-Type': 'application/json',
	};
	if ( nonce ) {
		headers[ 'X-WP-Nonce' ] = nonce;
	}

	const response = await fetch( `${ restUrl.replace( /\/$/, '' ) }/sliders/${ doc.id }`, {
		method: 'PUT',
		headers,
		body: JSON.stringify( doc ),
	} );

	if ( ! response.ok ) {
		throw new Error( `Save failed with HTTP ${ response.status }` );
	}
}

export class AutosaveController {
	private timerId: ReturnType< typeof setTimeout > | null = null;
	private delayMs: number;
	private transport: SaveTransport;

	constructor( delayMs = 2000, transport: SaveTransport = defaultRestSaveTransport ) {
		this.delayMs = delayMs;
		this.transport = transport;
	}

	public setTransport( transport: SaveTransport ): void {
		this.transport = transport;
	}

	public schedule(
		getDoc: () => SmartSlideDoc,
		onSaving: () => void,
		onSaved: () => void,
		onError: ( err: unknown ) => void
	): void {
		this.cancel();
		this.timerId = setTimeout( () => {
			this.timerId = null;
			void this.flush( getDoc, onSaving, onSaved, onError );
		}, this.delayMs );
	}

	public async flush(
		getDoc: () => SmartSlideDoc,
		onSaving: () => void,
		onSaved: () => void,
		onError: ( err: unknown ) => void
	): Promise< void > {
		this.cancel();
		onSaving();
		try {
			await this.transport( getDoc() );
			onSaved();
		} catch ( err ) {
			onError( err );
		}
	}

	public cancel(): void {
		if ( this.timerId !== null ) {
			clearTimeout( this.timerId );
			this.timerId = null;
		}
	}
}
