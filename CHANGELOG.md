# Changelog

## [Unreleased]

### Phase 1: Document Schema
- Added `src/schema/types.ts` defining `SmartSlideDoc` (v1), `Slide`, `Layer`, `Anim`, `DeviceBox`, and `resolveDeviceBox()` breakpoint inheritance.
- Added `src/schema/schema.json` (JSON Schema Draft-07) and `src/schema/validate.ts` (`validateDoc()` with Ajv + semantic invariant checks).
- Added `src/schema/migrate.ts` (`migrateDoc()`) with v0-to-v1 migration chain.
- Added `src/schema/fixtures.ts` and `tests/schema.test.ts` (13 unit tests).
