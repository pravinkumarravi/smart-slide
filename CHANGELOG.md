# Changelog

## Unreleased

### Timeline Drag Phase A: `useDrag` Hook & Drag Math Helpers
- Added `useDrag()` (`src/admin/components/timeline/useDrag.ts`) using Pointer Events, `setPointerCapture`, ref-only drag state, and `requestAnimationFrame` batching with single `pointerup` commit.
- Added `snapTime()`, `clampClip()`, and `formatTime()` in `src/admin/components/timeline/timelineMath.ts`, plus 5 unit tests in `tests/useDrag.test.ts`.

### Timeline Phase B: Dock Shell, Toolbar, Ruler & Playhead
- Added `<TimelineDock>`, `<TimelineToolbar>`, `<TimeRuler>`, `<Playhead>`, inline SVG `icons.tsx`, and `timeline.css` (`--ss-tl-*` dark/light theme tokens + `prefers-reduced-motion`) in `src/admin/components/timeline/`.
- Implemented Ctrl/Cmd+wheel cursor-centered zoom, Space/middle-mouse pan, top-edge dock height resize (min 120px, max 60vh, double-click collapse), resizable sticky track sidebar, and live `MM:SS:CS` playhead scrubbing.

### Timeline Phase A: Schema v2, Store Slice & Pure Helpers
- Bumped `CURRENT_SCHEMA_VERSION` to `2` with `LayerTiming` (`enter`, `holdUntilMs`, `exit`, `loop`, `hover`) and `SlideBackgroundAnimation` (`startMs`, `durationMs`, `easing`) plus `migrateV1ToV2` in `src/schema/migrate.ts`.
- Added `timeline` state slice (`zoom`, `scrollX`, `scrollY`, `snapEnabled`, `rowHeight`, `selectedClipIds`, `playbackRate`, `loop`, `playSelectedOnly`, `dockHeight`, `trackListWidth`, `marqueeMode`, `timelineMode`, `filter`, `search`, `zoomBySlide`) and timeline actions in `src/store/useEditorStore.ts`.
- Added pure helpers (`timeToPx`, `pxToTime`, `formatTimecode`, `generateTicks`, `resolveSnap`, `clampEnterExitSegments`, `timingToClips`, `clipsToTiming`) in `src/admin/components/timeline/timelineMath.ts` and 8 unit tests in `tests/timelineHelpers.test.ts`.

### Phase 2: State Management (`src/store/`)
- Added Zustand + Immer patch store in `src/store/useEditorStore.ts` with zero `any` types.
- Added 100-step undo/redo (`src/store/history.ts`) and grouped drag transactions (`beginTransaction` / `commitTransaction` / `cancelTransaction`).
- Added layer, slide, container (`groupLayers`, `ungroupLayer`, `nestLayer`, `unnestLayer`), alignment (6 modes), distribution (2 axes), arrangement (`row` | `column` | `grid`), timeline sync (`startAtSameTime`), edit-only lock/hide, and typed clipboard (`src/store/clipboard.ts`).
- Added debounced 2s REST autosave (`src/store/autosave.ts`) and 10 store unit tests in `tests/store.test.ts`.

### Phase 1: Document Schema (`src/schema/`)
- Added `SmartSlideDoc` (`schemaVersion: 1`) TypeScript types in `src/schema/types.ts` with `ModuleSettings`, `globalLayers`, `Slide`, `Sequence`, 17 `Layer` types, `Clip`, `Facet`, `Keyframe`, `Easing`, `Action`, and `resolveDeviceBox()` breakpoint inheritance.
- Added Draft-07 JSON Schema in `src/schema/schema.json` and `validateDoc()` (Ajv + tree/cycle/clip/repeat semantic checks) in `src/schema/validate.ts`.
- Added `migrateDoc()`, `createDefaultModuleSettings()`, and `createDefaultSequences()` in `src/schema/migrate.ts`, plus sample fixtures in `src/schema/fixtures.ts`.
- Added 16 unit tests in `tests/schema.test.ts` (`npm test` via `wp-scripts test-unit-js`).
