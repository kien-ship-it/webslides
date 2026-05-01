# distribution-packaging Specification

## Purpose
TBD - created by archiving change product-readiness-and-distribution. Update Purpose after archive.
## Requirements
### Requirement: Compiled npm CLI bin
The package SHALL expose `webslides` as a compiled JavaScript npm binary.

#### Scenario: Installed CLI help
- **WHEN** a user installs the package from a packed tarball and runs `webslides --help`
- **THEN** the command MUST execute without requiring a TypeScript runner

### Requirement: Package file boundaries
The package SHALL include runtime code, review UI assets, templates, and documentation required for local use while excluding source-only or transient artifacts.

#### Scenario: Package is packed
- **WHEN** the package tarball is created
- **THEN** the tarball MUST include the compiled CLI entrypoint and required runtime assets

### Requirement: Browser setup guidance
The package SHALL document and expose a check or setup path for Playwright Chromium.

#### Scenario: Browser setup needed
- **WHEN** a browser-dependent command cannot run in a clean install
- **THEN** the user MUST receive guidance for installing Chromium for WebSlides capture commands

### Requirement: Clean install smoke workflow
The package SHALL be verified from a clean temporary project.

#### Scenario: Tarball smoke test
- **WHEN** the package is installed into a clean temporary project
- **THEN** a minimal deck workflow MUST create a deck, create a slide, report slide files, and run CLI help without source-tree-only assumptions

