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
- Live server/database health and persistence need a fresh deployment-side check. Previous project notes recorded only one of six logical server databases as connected; this must not be treated as fixed without a current health result.
- Account registration/login and cloud-save restore need end-to-end verification.
- The current workflow produces a debug APK. A separately signed release build and release-key process are not verified.
- The web-based game branch is intentionally separate from the Unity migration branch; Unity Editor compilation is not part of this candidate.

## Release decision
**Not approved for public release yet.** Automated checks and a newly generated APK artifact must pass, then the listed phone/backend acceptance tests must be completed. Do not describe untested items as complete.
