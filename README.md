# Smart Slide

Open-source (**GPLv2+**) visual responsive slider and hero module builder for WordPress, powered by WordPress React (`@wordpress/scripts`), TypeScript, REST API (`smart-slide/v1`), GSAP 3, Three.js WebGL, WaveSurfer.js, and an async Velocity-style frontend engine.

## Features

- **Full-Screen Visual Studio:** `100vw × 100vh` dark studio editor with dynamic `<canvas>` pixel rulers, mouse crosshair markers, Photoshop-style checkerboard canvas, dotted bounding boxes, live drag coordinate tooltips, and 60fps Pointer Events + `requestAnimationFrame` drag/resize.
- **Responsive Breakpoints:** Desktop (`1240px`), Notebook (`1024px`), Tablet (`778px`), and Mobile (`480px`) grid sizes and per-device layer visibility.
- **Layer Types:** Text (with GSAP SplitText word/character stagger), Image, Button, Shape, Video, Audio (with WaveSurfer.js waveform preview), Icon/SVG, Row, and Group.
- **Velocity-Style Frontend:** Semantic Custom Elements (`<ss-slider>`, `<ss-slide>`, `<ss-layers>`, `<ss-txt>`, `<ss-btn>`, `<ss-img>`, `<ss-shp>`), `ResizeObserver` proportional scaling, `IntersectionObserver` offscreen pause, `rel="preload"` CSS, `async` script loading, on-demand Three.js WebGL 3D transitions, and transient HTML caching.
- **WordPress Native:** Gutenberg block (`smart-slide/slider`), `[smart_slide alias="..."]` shortcode, WordPress Media Library, and built-in CodeMirror (`wp.codeEditor`).

## Development

```bash
npm install
npm run build   # Production build into build/
npm run start   # Watch mode
npx tsc --noEmit
```

## License

GNU General Public License v2.0 or later ([GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html)).

## Architecture Phases

### Phase 1: Document Schema (`src/schema/`)
Single source of truth for `SmartSlideDoc` (`schemaVersion: 1`) with full `ModuleSettings`, `globalLayers`, `Sequence`/`Clip`/`Facet`/`Keyframe`/`Easing`/`Action` types, JSON Schema (`src/schema/schema.json`), Ajv + semantic validation (`validateDoc()`), versioned migrations (`migrateDoc()`), breakpoint inheritance (`resolveDeviceBox()`), sample fixtures, and 16 Jest unit tests (`npm test`).

### Phase 2: State Management (`src/store/`)
Zustand + Immer patch store (`useEditorStore`) with 100-step undo/redo, grouped drag transactions (`beginTransaction`/`commitTransaction`), layer/slide/container/alignment/distribution/arrangement actions, typed clipboard (whole layers & 10 single aspects), persisted panel layout, and debounced 2s REST autosave (`tests/store.test.ts`).

### Timeline Phase A: Schema v2, Store Timeline Slice & Pure Helpers
Extended `SmartSlideDoc` to `schemaVersion: 2` (`LayerTiming` enter/hold/exit segments + `SlideBackgroundAnimation` + `v1 -> v2` migration), added `timeline` state slice & clip/timing actions to `useEditorStore`, and added pure unit-tested timeline math helpers in `src/admin/components/timeline/timelineMath.ts` (`tests/timelineHelpers.test.ts`).

### Timeline Phase B: Dock Shell, Toolbar, Ruler & Playhead
Added `<TimelineDock>`, `<TimelineToolbar>` (7-tool cluster, timing/speed popover, `Edit`/`Preview-loop` chip, filter/search, zoom/collapse), `<TimeRuler>` (adaptive ticks, click-to-jump, slide-end marker), `<Playhead>` (Pointer Events + rAF drag with `MM:SS:CS` flag), and scoped `ss-tl-*` CSS with `--ss-tl-*` dark/light tokens & `prefers-reduced-motion` (`src/admin/components/timeline/`).

### Timeline Drag Phase A: `useDrag` Hook & Drag Math Helpers
Added pixel-threshold `snapTime()`, `clampClip()`, `formatTime()` in `src/admin/components/timeline/timelineMath.ts` and the central Pointer Events + `setPointerCapture` + `requestAnimationFrame` `useDrag()` controller hook in `src/admin/components/timeline/useDrag.ts` (`tests/useDrag.test.ts`).
