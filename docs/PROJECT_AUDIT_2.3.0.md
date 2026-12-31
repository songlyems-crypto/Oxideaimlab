# WILDLAND SURVIVAL — Project Audit

Audit target: `v2-rust-core` Android WebView / Three.js build.

## Confirmed project structure
- Three.js browser game packaged inside an Android WebView APK.
- Existing modules cover world generation, player movement, survival stats, inventory/crafting, building, map/quests, weather/environment, wildlife, audio, accounts and WebSocket multiplayer.
- Android wrapper uses a local `WebViewAssetLoader` origin and disables direct file/content access.
- Automated validation checks JavaScript syntax, packaged assets, Android metadata, selected gameplay/network invariants and APK archive contents.

## Changes in 2.3.0 candidate
- Added an **AYARLAR** entry to the main menu and in-game action bar.
- Added persistent graphics presets: automatic, low, medium and high.
- Added a shadow toggle and camera sensitivity slider.
- Added a runtime graphics settings API and player look sensitivity control.
- Added Android Back-button handling: closes an open panel, otherwise opens settings during gameplay.
- Made the shared panel close control hide non-building panels as well as close the build panel.
- Added structural validation for settings UI, persistence, runtime graphics controls and Android Back bridge.

## Known items not yet proven / still open
- A successful CI APK build proves packaging, not that the APK installs or runs correctly on the user's phone.
- Physical-device checks remain open: first launch, WebGL scene rendering, touch controls, settings persistence, Android Back behavior, resume after backgrounding, sustained performance and memory/thermal behavior.
- Multiplayer must still be tested with two separate clients; a WebSocket connection alone does not prove synchronized gameplay.
- The current Render blueprint defines one physical PostgreSQL database. Because `DATABASE_URL` takes precedence over per-server URLs, all six logical server modes share that database and are separated by `server_id`; they are not six independent databases. The live `/health` endpoint was not reachable during this audit, so actual database connectivity remains unverified.
- Account registration/login and cloud-save restore need end-to-end verification.
- The current workflow produces a debug APK. A separately signed release build and release-key process are not verified.
- The web-based game branch is intentionally separate from the Unity migration branch; Unity Editor compilation is not part of this candidate.

## Release decision
**Not approved for public release yet.** Automated checks passed in GitHub Actions run `52899025772`; artifact `18301299501` was downloaded and inspected. The APK ZIP integrity and required HTML, Three.js, settings, quests, network and Android entries are present. Physical-device, live-backend and two-client acceptance tests must still be completed. Do not describe untested items as complete.

## Additional audit corrections
- Fixed a graphics-settings defect: screen rotation/resize previously reset the selected quality and shadow preference. The engine now preserves the selected preset, shadow setting and camera range on resize.
- Removed redundant push-triggered APK builds: the validated build workflow is canonical for `v2-rust-core`; the secondary Android workflow remains available for pull requests and manual runs.
- Restricted the validated APK workflow to `v2-rust-core`, because `main` is an older baseline without the current game entry point.
- Corrected server deployment documentation to use the current branch and fixed client endpoint.
- Clarified the shared-database versus six-independent-databases configuration so health counts are not misinterpreted.
