# Changelog

## [Unreleased]

## [1.5.0] - 2026-12-19

### Fixed
- The app and the last loaded feed are now available offline: `sw-custom.js` is part of the build and includes the Angular service worker
- Push subscriptions are no longer lost on page load, and push messages are no longer shown twice while the app is open

### Changed
- Upgraded to Angular 22, TypeScript 6 and ESLint 10 (Node.js 22.22.3+, 24.15+ or 26.15.1+ required)
- Switched from `@angular-devkit/build-angular` to `@angular/build`
- Replaced Karma and Jasmine with Vitest for unit tests
- Article images and "Vollständigen Artikel lesen..." are now real links that work with the keyboard
- Removed the unusable Protractor e2e tests
- Removed the unused Firebase packages and configuration

## [1.4] - 2026-01-10

### Fixed
- Fixed XML feed handling to properly handle feeds without XML declarations
- Updated production build configuration to use "." as base href instead of "/"
- Improved error handling in feed service for XML parsing

### Changed
- Updated feed service to be more robust with various XML formats
- Modernized build command to use `--configuration production` instead of deprecated `--prod` flag
