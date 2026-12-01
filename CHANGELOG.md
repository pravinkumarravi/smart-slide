# Changelog

## Unreleased

### Phase 1: Document Schema (`src/schema/`)
- Added `SmartSlideDoc` (`schemaVersion: 1`) TypeScript types in `src/schema/types.ts` with `ModuleSettings`, `globalLayers`, `Slide`, `Sequence`, 17 `Layer` types, `Clip`, `Facet`, `Keyframe`, `Easing`, `Action`, and `resolveDeviceBox()` breakpoint inheritance.
- Added Draft-07 JSON Schema in `src/schema/schema.json` and `validateDoc()` (Ajv + tree/cycle/clip/repeat semantic checks) in `src/schema/validate.ts`.
- Added `migrateDoc()`, `createDefaultModuleSettings()`, and `createDefaultSequences()` in `src/schema/migrate.ts`, plus sample fixtures in `src/schema/fixtures.ts`.
- Added 16 unit tests in `tests/schema.test.ts` (`npm test` via `wp-scripts test-unit-js`).
