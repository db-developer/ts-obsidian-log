# Roadmap

[\[BOTTOM\]](#philosophy) • [\[AGENTS\]](AGENTS.md) • [\[AI\]](AI.md) • [\[API\]](docs/API/API.md) • [\[CHANGELOG\]](CHANGELOG.md) • [\[LICENSE\]](LICENSE) • [\[README\]](README.md)

This document outlines the planned and potential future development of the Obsidian Log Utility.
The roadmap is intentionally lightweight and pragmatic.

---

## Current State

- Stable `Log` class with configurable log levels
- Console logging with plugin name prefix
- Integration with Obsidian `Notice`
- Fully bundled, no runtime dependencies
- Comprehensive unit test coverage

---

## Short-Term Goals

### 1. API Stabilization

- ✔ ~~Review public API for long-term stability~~ as of version 2.0.0 ([CHANGELOG](CHANGELOG.md#200---2026-12-07))
- ✔ ~~Ensure backwards compatibility for minor updates~~ versioning policy
  in the [README](README.md#versioning) (#62)
- ✔ ~~Lock down exported types and helpers~~ as of version 2.0.0 ([CHANGELOG](CHANGELOG.md#200---2026-12-07))

### 2. Documentation Improvements

- ✔ ~~Add concise usage examples for common Obsidian plugin patterns~~ as of
  version 2.2.0 (#59) and 2.3.0 (#101): [Usage](README.md#usage),
  [Notices](README.md#notices),
  [Choosing the level of a notice](README.md#choosing-the-level-of-a-notice)
  and [Testing plugins](README.md#testing-plugins-that-use-ts-obsidian-log)
  ([CHANGELOG](CHANGELOG.md#230---2026-12-09))
- Document recommended Rollup configurations more explicitly
- Provide troubleshooting notes for bundling issues

---

## Mid-Term Ideas

### 3. Extended Configuration

- ✔ ~~Support for temporarily elevating log level (e.g. debug sessions)~~ as of version 1.0.1 ([README](README.md#changing-the-log-level-at-runtime))

### 4. Notice Customization

- ✔ ~~Optional configuration for notice duration~~ `noticeduration` in
  `LogSettings` (#64, [README](README.md#notice-duration))
- ✘ ~~Optional opt-out for automatic notices per call~~ rejected: a call
  without a notice is a logging call, e.g. `logger.info(...)` instead of
  `logger.notice(...)` (#65)

---

## Long-Term Considerations

### 5. Plugin-Wide Integration

- ✔ ~~Helper for integrating with Obsidian plugin settings UI~~ as of version 1.0.1 ([README](README.md#changing-the-log-level-at-runtime))
- ✔ ~~Standardized settings schema for reuse across plugins~~ as of version 1.0.0

### 6. Advanced Logging

- ✘ ~~Structured logging (key/value metadata)~~ rejected, see [Non-Goals](#non-goals)
- ✘ ~~Optional log grouping or namespaces~~ rejected, see [Non-Goals](#non-goals)
- ✘ ~~Logging to files~~ rejected, see [Non-Goals](#non-goals)

---

## Non-Goals

The following are explicitly out of scope:

- Runtime dependency loading
- Network-based logging or telemetry
- External configuration files
- Heavy logging frameworks
- Child loggers, log grouping or namespaces (#65)
- Structured logging (key/value metadata) (#65)
- Logging to files (#65)

This package wraps the console functions and makes them switchable through
the plugin settings; it is not a logging framework (see
[What This Package Is Not](README.md#what-this-package-is-not)).

---

## Philosophy

This project prioritizes:

- Simplicity over feature richness
- Predictable behavior over flexibility
- Build-time integration over runtime complexity

Features are added only if they align with these principles.

[\[TOP\]](#roadmap) • [\[AGENTS\]](AGENTS.md) • [\[AI\]](AI.md) • [\[API\]](docs/API/API.md) • [\[CHANGELOG\]](CHANGELOG.md) • [\[LICENSE\]](LICENSE) • [\[README\]](README.md)
