import type { CSSProperties, PointerEvent } from 'react';
import { useCallback, useEffect, useRef } from '@wordpress/element';
import type { DeviceKey, DeviceSize, Layer, NavSettings, Slide } from '../../types/smart-slide';

interface BuilderStageProps {
	slide: Slide;
	activeSlideIdx: number;
	selectedLayerIdx: number;
	device: DeviceKey;
	dim: DeviceSize;
	nav: NavSettings;
	zoom: number;
	showGrid: boolean;
	canvasBg: CSSProperties;
	onDeselect: () => void;
	onSelectLayer: ( idx: number ) => void;
	onMoveLayer: ( idx: number, x: number, y: number ) => void;
	onResizeLayer: ( idx: number, patch: Partial<Layer> ) => void;
}

type ResizeEdge = 'n' | 's' | 'w' | 'e' | 'se';

interface DragState {
	mode: 'move' | 'resize';
	edge?: ResizeEdge;
	idx: number;
	startX: number;
	startY: number;
	origX: number;
	origY: number;
	origFontSize: number;
	origWidth: number;
	origHeight: number;
	dx: number;
	dy: number;
	el: HTMLDivElement;
	layer: Layer;
}

export default function BuilderStage( {
	slide,
	selectedLayerIdx,
	device,
	dim,
	nav,
	zoom,
	showGrid,
	canvasBg,
	onDeselect,
	onSelectLayer,
	onMoveLayer,
	onResizeLayer,
}: BuilderStageProps ) {
	const builderRef = useRef<HTMLDivElement | null>( null );
	const layerGridRef = useRef<HTMLDivElement | null>( null );
	const gridCanvasRef = useRef<HTMLCanvasElement | null>( null );
	const hRulerRef = useRef<HTMLCanvasElement | null>( null );
	const vRulerRef = useRef<HTMLCanvasElement | null>( null );
	const hMarkerRef = useRef<HTMLDivElement | null>( null );
	const vMarkerRef = useRef<HTMLDivElement | null>( null );
	const horDistRef = useRef<HTMLDivElement | null>( null );
	const verDistRef = useRef<HTMLDivElement | null>( null );
	const tooltipRef = useRef<HTMLDivElement | null>( null );
	const dragRef = useRef<DragState | null>( null );
	const rafRef = useRef<number | null>( null );
	const justDraggedRef = useRef<boolean>( false );

	// Draw RevSlider #ruler_top_offset, #ruler_left_offset, and #gridcanvas
	const drawRulersAndGrid = useCallback( () => {
		const area = builderRef.current;
		const lg = layerGridRef.current;
		const hCanvas = hRulerRef.current;
		const vCanvas = vRulerRef.current;
		const gCanvas = gridCanvasRef.current;
		if ( ! area || ! lg || ! hCanvas || ! vCanvas ) return;

		const areaRect = area.getBoundingClientRect();
		const lgRect = lg.getBoundingClientRect();
		const dpr = window.devicePixelRatio || 1;

		// 1. Horizontal Ruler (#ruler_top_offset)
		const hWidth = Math.max( 1, Math.floor( areaRect.width ) );
		hCanvas.width = hWidth * dpr;
		hCanvas.height = 15 * dpr;
		hCanvas.style.width = `${ hWidth }px`;
		hCanvas.style.height = '15px';

		const hCtx = hCanvas.getContext( '2d' );
		if ( hCtx ) {
			hCtx.setTransform( dpr, 0, 0, dpr, 0, 0 );
			hCtx.fillStyle = '#202224';
			hCtx.fillRect( 0, 0, hWidth, 15 );

			const originX = lgRect.left - areaRect.left;
			const step = 10 * zoom;
			const startPx = Math.floor( -originX / step ) * 10;
			const endPx = Math.ceil( ( hWidth - originX ) / step ) * 10;

			hCtx.strokeStyle = '#414243';
			hCtx.fillStyle = 'rgba(183,187,192,0.55)';
			hCtx.font = '600 9px Roboto, sans-serif';

			for ( let px = startPx; px <= endPx; px += 10 ) {
				const x = Math.round( originX + px * zoom ) + 0.5;
				const isMajor = px % 100 === 0;
				const tickH = isMajor ? 15 : 4;
				hCtx.beginPath();
				hCtx.moveTo( x, 15 );
				hCtx.lineTo( x, 15 - tickH );
				hCtx.stroke();
				if ( isMajor ) {
					hCtx.fillText( String( px ), x + 3, 10 );
				}
			}
		}

		// 2. Vertical Ruler (#ruler_left_offset)
		const vHeight = Math.max( 1, Math.floor( areaRect.height ) );
		vCanvas.width = 15 * dpr;
		vCanvas.height = vHeight * dpr;
		vCanvas.style.width = '15px';
		vCanvas.style.height = `${ vHeight }px`;

		const vCtx = vCanvas.getContext( '2d' );
		if ( vCtx ) {
			vCtx.setTransform( dpr, 0, 0, dpr, 0, 0 );
			vCtx.fillStyle = '#202224';
			vCtx.fillRect( 0, 0, 15, vHeight );

			const originY = lgRect.top - areaRect.top;
			const step = 10 * zoom;
			const startPy = Math.floor( -originY / step ) * 10;
			const endPy = Math.ceil( ( vHeight - originY ) / step ) * 10;

			vCtx.strokeStyle = '#414243';
			vCtx.fillStyle = 'rgba(183,187,192,0.55)';
			vCtx.font = '600 9px Roboto, sans-serif';

			for ( let py = startPy; py <= endPy; py += 10 ) {
				const y = Math.round( originY + py * zoom ) + 0.5;
				const isMajor = py % 100 === 0;
				const tickW = isMajor ? 15 : 4;
				vCtx.beginPath();
				vCtx.moveTo( 15, y );
				vCtx.lineTo( 15 - tickW, y );
				vCtx.stroke();
				if ( isMajor ) {
					vCtx.save();
					vCtx.translate( 8, y + 3 );
					vCtx.rotate( -Math.PI / 2 );
					vCtx.fillText( String( py ), -18, 0 );
					vCtx.restore();
				}
			}
		}

		// 3. Grid Canvas (canvas#gridcanvas)
		if ( gCanvas ) {
			const gw = Math.max( 1, Math.floor( areaRect.width ) );
			const gh = Math.max( 1, Math.floor( areaRect.height ) );
			gCanvas.width = gw * dpr;
			gCanvas.height = gh * dpr;
			const gCtx = gCanvas.getContext( '2d' );
			if ( gCtx ) {
				gCtx.setTransform( dpr, 0, 0, dpr, 0, 0 );
				gCtx.clearRect( 0, 0, gw, gh );
				if ( showGrid ) {
					const ox = lgRect.left - areaRect.left;
					const oy = lgRect.top - areaRect.top;
					const gridStep = 20 * zoom;
					gCtx.strokeStyle = 'rgba(0, 109, 210, 0.14)';
					gCtx.lineWidth = 1;
					for ( let x = ox % gridStep; x < gw; x += gridStep ) {
						gCtx.beginPath();
						gCtx.moveTo( Math.round( x ) + 0.5, 0 );
						gCtx.lineTo( Math.round( x ) + 0.5, gh );
						gCtx.stroke();
					}
					for ( let y = oy % gridStep; y < gh; y += gridStep ) {
						gCtx.beginPath();
						gCtx.moveTo( 0, Math.round( y ) + 0.5 );
						gCtx.lineTo( gw, Math.round( y ) + 0.5 );
						gCtx.stroke();
					}
				}
			}
		}
	}, [ dim.width, dim.height, zoom, showGrid ] );

	useEffect( () => {
		drawRulersAndGrid();
		const area = builderRef.current;
		if ( ! area ) return;
		const ro = new ResizeObserver( drawRulersAndGrid );
		ro.observe( area );
		area.addEventListener( 'scroll', drawRulersAndGrid, { passive: true } );
		return () => {
			ro.disconnect();
			area.removeEventListener( 'scroll', drawRulersAndGrid );
		};
	}, [ drawRulersAndGrid ] );

	const onStagePointerMove = ( e: PointerEvent<HTMLDivElement> ) => {
		const area = builderRef.current;
		if ( area && hMarkerRef.current && vMarkerRef.current ) {
			const rect = area.getBoundingClientRect();
			hMarkerRef.current.style.left = `${ Math.max( 0, e.clientX - rect.left ) }px`;
			vMarkerRef.current.style.top = `${ Math.max( 0, e.clientY - rect.top ) }px`;
		}

		if ( ! dragRef.current ) return;
		dragRef.current.dx = Math.round( ( e.clientX - dragRef.current.startX ) / zoom );
		dragRef.current.dy = Math.round( ( e.clientY - dragRef.current.startY ) / zoom );
		const clientX = e.clientX;
		const clientY = e.clientY;
		if ( rafRef.current ) return;
		rafRef.current = window.requestAnimationFrame( () => {
			const d = dragRef.current;
			if ( d ) {
				if ( d.mode === 'resize' ) {
					const edge = d.edge || 'se';
					if ( d.layer.type === 'text' || d.layer.type === 'button' || d.layer.type === 'svg' ) {
						const delta =
							edge === 'e' ? d.dx :
							edge === 'w' ? -d.dx :
							edge === 's' ? d.dy :
							edge === 'n' ? -d.dy :
							( d.dx >= 0 && d.dy >= 0 ? Math.max( d.dx, d.dy ) : ( d.dx + d.dy ) * 0.5 );
						const nextFs = Math.max( 10, Math.round( d.origFontSize + delta * 0.5 ) );
						d.el.style.fontSize = `${ nextFs }px`;
						d.el.style.lineHeight = '1.2';
						if ( tooltipRef.current ) {
							tooltipRef.current.style.display = 'block';
							tooltipRef.current.style.left = `${ clientX + 14 }px`;
							tooltipRef.current.style.top = `${ clientY - 24 }px`;
							tooltipRef.current.textContent = `Size: ${ nextFs }px`;
						}
					} else {
						let nw = d.origWidth;
						let nh = d.origHeight;
						let nx = d.origX;
						let ny = d.origY;
						if ( edge === 'e' || edge === 'se' ) {
							nw = Math.max( 24, d.origWidth + d.dx );
						}
						if ( edge === 'w' ) {
							nw = Math.max( 24, d.origWidth - d.dx );
							nx = d.origX + ( d.origWidth - nw );
						}
						if ( edge === 's' || edge === 'se' ) {
							nh = Math.max( 24, d.origHeight + d.dy );
						}
						if ( edge === 'n' ) {
							nh = Math.max( 24, d.origHeight - d.dy );
							ny = d.origY + ( d.origHeight - nh );
						}
						d.el.style.width = `${ nw }px`;
						d.el.style.height = `${ nh }px`;
						d.el.style.left = `${ nx }px`;
						d.el.style.top = `${ ny }px`;
						if ( tooltipRef.current ) {
							tooltipRef.current.style.display = 'block';
							tooltipRef.current.style.left = `${ clientX + 14 }px`;
							tooltipRef.current.style.top = `${ clientY - 24 }px`;
							tooltipRef.current.textContent = `${ nw }px × ${ nh }px`;
						}
					}
				} else {
					const nx = d.origX + d.dx;
					const ny = d.origY + d.dy;
					d.el.style.transform = `translate3d(${ d.dx }px, ${ d.dy }px, 0)`;

					if ( horDistRef.current ) {
						horDistRef.current.style.display = nx > 0 ? 'block' : 'none';
						horDistRef.current.style.left = '0px';
						horDistRef.current.style.top = `${ ny + 12 }px`;
						horDistRef.current.style.width = `${ Math.max( 0, nx ) }px`;
						const lbl = horDistRef.current.firstElementChild as HTMLElement | null;
						if ( lbl ) lbl.textContent = `${ nx }px`;
					}

					if ( verDistRef.current ) {
						verDistRef.current.style.display = ny > 0 ? 'block' : 'none';
						verDistRef.current.style.top = '0px';
						verDistRef.current.style.left = `${ nx + 12 }px`;
						verDistRef.current.style.height = `${ Math.max( 0, ny ) }px`;
						const lbl = verDistRef.current.firstElementChild as HTMLElement | null;
						if ( lbl ) lbl.textContent = `${ ny }px`;
					}

					if ( tooltipRef.current ) {
						tooltipRef.current.style.display = 'block';
						tooltipRef.current.style.left = `${ clientX + 14 }px`;
						tooltipRef.current.style.top = `${ clientY - 24 }px`;
						tooltipRef.current.textContent = `${ nx }px, ${ ny }px`;
					}
				}
			}
			rafRef.current = null;
		} );
	};

	const onPointerDown = ( e: PointerEvent<HTMLDivElement>, idx: number, layer: Layer ) => {
		e.stopPropagation();
		onSelectLayer( idx );
		if ( layer.locked ) return;

		const target = e.currentTarget;
		target.setPointerCapture( e.pointerId );
		dragRef.current = {
			mode: 'move',
			idx,
			startX: e.clientX,
			startY: e.clientY,
			origX: Number( layer.x || 0 ),
			origY: Number( layer.y || 0 ),
			origFontSize: Number( layer.fontSize || 18 ),
			origWidth: Number( layer.width || target.offsetWidth || 200 ),
			origHeight: Number( layer.height || target.offsetHeight || 120 ),
			dx: 0,
			dy: 0,
			el: target,
			layer,
		};
	};

	const onResizePointerDown = (
		e: PointerEvent<HTMLSpanElement>,
		idx: number,
		layer: Layer,
		edge: ResizeEdge = 'se'
	) => {
		e.stopPropagation();
		if ( layer.locked ) return;
		const layerEl = e.currentTarget.parentElement as HTMLDivElement | null;
		if ( ! layerEl ) return;
		const imgEl = layerEl.querySelector( 'img' );
		if ( imgEl ) {
			imgEl.style.maxWidth = 'none';
		}
		layerEl.setPointerCapture( e.pointerId );
		dragRef.current = {
			mode: 'resize',
			edge,
			idx,
			startX: e.clientX,
			startY: e.clientY,
			origX: Number( layer.x || 0 ),
			origY: Number( layer.y || 0 ),
			origFontSize: parseFloat( String( layer.fontSize || 18 ) ) || 18,
			origWidth: parseFloat( String( layer.width || '' ) ) || layerEl.offsetWidth || 200,
			origHeight: parseFloat( String( layer.height || '' ) ) || layerEl.offsetHeight || 120,
			dx: 0,
			dy: 0,
			el: layerEl,
			layer,
		};
	};

	const onPointerUp = ( e?: PointerEvent<HTMLElement> ) => {
		const d = dragRef.current;
		if ( ! d ) return;
		if ( e && typeof d.el.hasPointerCapture === 'function' && d.el.hasPointerCapture( e.pointerId ) ) {
			d.el.releasePointerCapture( e.pointerId );
		}
		d.el.style.transform = '';
		if ( tooltipRef.current ) tooltipRef.current.style.display = 'none';
		if ( horDistRef.current ) horDistRef.current.style.display = 'none';
		if ( verDistRef.current ) verDistRef.current.style.display = 'none';
		if ( d.dx !== 0 || d.dy !== 0 ) {
			justDraggedRef.current = true;
			if ( d.mode === 'resize' ) {
				const edge = d.edge || 'se';
				if ( d.layer.type === 'text' || d.layer.type === 'button' || d.layer.type === 'svg' ) {
					const delta =
						edge === 'e' ? d.dx :
						edge === 'w' ? -d.dx :
						edge === 's' ? d.dy :
						edge === 'n' ? -d.dy :
						( d.dx >= 0 && d.dy >= 0 ? Math.max( d.dx, d.dy ) : ( d.dx + d.dy ) * 0.5 );
					onResizeLayer( d.idx, { fontSize: Math.max( 10, Math.round( d.origFontSize + delta * 0.5 ) ) } );
				} else {
					let nw = d.origWidth;
					let nh = d.origHeight;
					let nx = d.origX;
					let ny = d.origY;
					if ( edge === 'e' || edge === 'se' ) nw = Math.max( 24, d.origWidth + d.dx );
					if ( edge === 'w' ) {
						nw = Math.max( 24, d.origWidth - d.dx );
						nx = d.origX + ( d.origWidth - nw );
					}
					if ( edge === 's' || edge === 'se' ) nh = Math.max( 24, d.origHeight + d.dy );
					if ( edge === 'n' ) {
						nh = Math.max( 24, d.origHeight - d.dy );
						ny = d.origY + ( d.origHeight - nh );
					}
					onResizeLayer( d.idx, {
						x: nx,
						y: ny,
						width: nw,
						height: nh,
					} );
				}
			} else {
				onMoveLayer( d.idx, d.origX + d.dx, d.origY + d.dy );
			}
		}
		dragRef.current = null;
	};

	const onWrapperClick = () => {
		if ( justDraggedRef.current ) {
			justDraggedRef.current = false;
			return;
		}
		onDeselect();
	};

	return (
		<div
			id="rev_builder_wrapper"
			onPointerMove={ onStagePointerMove }
			onPointerUp={ onPointerUp }
			onPointerCancel={ onPointerUp }
			onClick={ onWrapperClick }
		>
			<div id="ruler_left_top_cover" />
			<div id="ruler_top"><canvas ref={ hRulerRef } id="ruler_top_offset" /></div>
			<div id="ruler_left"><canvas ref={ vRulerRef } id="ruler_left_offset" /></div>
			<div ref={ hMarkerRef } id="ruler_hor_marker" />
			<div ref={ vMarkerRef } id="ruler_ver_marker" />
			<div ref={ tooltipRef } className="ss-drag-tooltip" />

			<div id="rev_builder" ref={ builderRef }>
				<div id="rev_builder_inner">
					<div id="rev_slider_inbuild" style={ { minHeight: dim.height * zoom } }>
						<div id="rev_slider_ul" style={ { minHeight: dim.height * zoom, ...canvasBg } }>
							<canvas ref={ gridCanvasRef } id="gridcanvas" />

							<div id="rev_slider_ul_inner">
								<div className="slide_li">
									{/* Responsive Safe-Zone .layer_grid with 4 Dashed Blue Borders */}
									<div
										ref={ layerGridRef }
										className="layer_grid"
										style={ {
											width: dim.width,
											height: dim.height,
											transform: `scale(${ zoom })`,
											transformOrigin: 'top center',
										} }
									>
										<div className="lg_topborder" />
										<div className="lg_bottomborder" />
										<div className="lg_leftborder" />
										<div className="lg_rightborder" />
										<div ref={ horDistRef } className="_lc_hordistance"><span className="_lc_distance_lbl" style={ { left: '50%', top: 0 } } /></div>
										<div ref={ verDistRef } className="_lc_verdistance"><span className="_lc_distance_lbl" style={ { left: 0, top: '50%' } } /></div>

										{ ( slide.layers || [] ).map( ( layer, idx ) => {
											if ( layer.visibility?.[ device ] === false || layer.hiddenInEditor ) return null;
											const style: CSSProperties = {
												left: layer.x || 0,
												top: layer.y || 0,
												zIndex: layer.zIndex || 1,
												fontFamily: layer.fontFamily || 'Roboto',
												fontSize: layer.fontSize || 18,
												fontWeight: layer.fontWeight || '400',
												color: layer.color || '#ffffff',
												backgroundColor: layer.bgColor || 'transparent',
												padding: layer.padding || ( layer.type === 'button' ? '12px 24px' : '0px' ),
												borderRadius: layer.radius || 0,
												width: layer.width || ( layer.type === 'shape' ? 200 : undefined ),
												height: layer.height || ( layer.type === 'shape' ? 120 : undefined ),
											};

											return (
												<div
													key={ layer.id }
													className={ `ss-stage-layer ${ idx === selectedLayerIdx ? 'is-selected' : '' }` }
													style={ style }
													onPointerDown={ ( e ) => onPointerDown( e, idx, layer ) }
													onPointerUp={ onPointerUp }
													onPointerCancel={ onPointerUp }
													onClick={ ( e ) => e.stopPropagation() }
												>
													{ layer.type === 'image' ? (
														<img
															src={ layer.src || '' }
															alt={ layer.alias || '' }
															draggable={ false }
															style={ {
																width: '100%',
																height: '100%',
																objectFit: 'fill',
																display: 'block',
																maxWidth: layer.width ? 'none' : 280,
															} }
														/>
													) : layer.type === 'video' ? (
														<div style={ { padding: '12px 18px', background: 'rgba(0,0,0,0.65)', borderRadius: 6 } }>▶ Video: { layer.alias }</div>
													) : layer.type === 'audio' ? (
														<div style={ { padding: '10px 16px', background: 'rgba(0,0,0,0.65)', borderRadius: 6 } }>♫ Audio: { layer.alias }</div>
													) : layer.type === 'shape' ? (
														''
													) : (
														layer.text
													) }
													{ idx === selectedLayerIdx && (
														<>
															<span className="ss-handle ss-handle--n" onPointerDown={ ( e ) => onResizePointerDown( e, idx, layer, 'n' ) } title="Resize height" />
															<span className="ss-handle ss-handle--s" onPointerDown={ ( e ) => onResizePointerDown( e, idx, layer, 's' ) } title="Resize height" />
															<span className="ss-handle ss-handle--w" onPointerDown={ ( e ) => onResizePointerDown( e, idx, layer, 'w' ) } title="Resize width" />
															<span className="ss-handle ss-handle--e" onPointerDown={ ( e ) => onResizePointerDown( e, idx, layer, 'e' ) } title="Resize width" />
															<span
																className="ss-handle--se"
																onPointerDown={ ( e ) => onResizePointerDown( e, idx, layer, 'se' ) }
																title="Drag to resize"
															>
																&#x2922;
															</span>
														</>
													) }
												</div>
											);
										} ) }
									</div>
								</div>

								{/* Stage Navigation Preview Elements */}
								{ nav.progress && <div id="rev_progress_bar_wrap" /> }
								{ nav.arrows && (
									<>
										<div id="tp-leftarrow" className="ss-stage-arrow">&#10094;</div>
										<div id="tp-rightarrow" className="ss-stage-arrow">&#10095;</div>
									</>
								) }
								{ nav.bullets && (
									<div id="tp-bullets" className="ss-stage-bullets">
										<span className="is-active" /><span /><span />
									</div>
								) }
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
