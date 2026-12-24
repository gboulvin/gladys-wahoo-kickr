# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-09

### Added

- First version of the Wahoo KICKR integration, created from the Gladys JavaScript template.
- Wahoo Cloud API client (OAuth refresh token kept under `/data`) and a "Wahoo last workout" device: name, duration, average power and average speed.
- Scene trigger "New workout" (`workout_completed`), scene action "Refresh Wahoo workouts" (`refresh_workouts`) and dashboard widget "Last Wahoo workout" (`last_workout`).
- "Test the Wahoo connection" button in the configuration.
- Manifest texts and documentation in English, French, German and Spanish.
- Cover image drawn for the integration.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1).

### Removed

- The demo devices, the Open-Meteo weather example and their scene, widget and configuration entries.

[Unreleased]: https://github.com/gboulvin/gladys-wahoo-kickr/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-wahoo-kickr/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-wahoo-kickr/releases/tag/v1.1.0
