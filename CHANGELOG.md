# Changelog
All notable changes follow [Semantic Versioning](https://semver.org/).

## [1.0.0] – 2026-12-17
### Added
- Browser UI for all four user stories: patient registry and search (#1), appointment booking and cancellation (#2),
  treatment history with totals (#3), "Today" dashboard (#4)
- localStorage persistence, demo-data loader and "clear data" action for the presentation
- Published on GitHub Pages
### Known limitations
- Data stored in browser localStorage only (#7)
- No authentication, roles or encryption; not KVKK-ready (#8)

## [0.1.0-alpha] – 2026-12-16
### Added
- Project setup: CI workflow, coverage gate (≥ 70 %), committed lockfile, README (#5)
- Core domain logic: patient validation and search, appointment conflict detection and clinic-hour rules,
  cancellation, FDI tooth validation, treatment history (`src/core.js`)
- Unit test suite for core logic – 10 tests, 100 % line coverage (#6)
