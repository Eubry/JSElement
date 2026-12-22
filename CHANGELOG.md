# Changelog

All notable changes to JSElement are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

### Added

- Standalone package validation, consumer tests, and automated packaging checks.

## 1.0.0-beta.4

### Patch Changes

- 7644566: chore: Updated documentation realease

## 1.0.0-beta.3

### Patch Changes

- a271fa3: Refresh package and release documentation after successful trusted publishing.
- beb74f6: chore: update README for npm beta version and bump version to 1.0.0-beta.2 in package-lock
- 03363e9: Keep the package version, lockfile metadata, and README dist-tag badge synchronized during Changesets versioning.

## 1.0.0-beta.2

### Patch Changes

- 6d9c92d: Correct the published documentation to show prerelease versions dynamically and mark the first public prerelease with `@since` metadata.
- 6d9c92d: Validate trusted npm publishing through the GitHub release workflow.

## 1.0.0-beta.1

### Added

- Public `@eubry/jselement` package entry point.
- Global `Com`, `is`, `rgb`, and `rgba` APIs.
- Declarative element, event, button-state, and style management.
- TypeScript and JavaScript/JSDoc declarations.
- Package usage and API documentation.

### Patch Changes

- Prepare the first public prerelease with the standalone package, validated
  TypeScript declarations, browser tests, and automated release workflow.
