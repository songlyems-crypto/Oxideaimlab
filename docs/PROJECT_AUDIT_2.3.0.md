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


## Deep code audit — 2.3.1 work-in-progress

### Fixes applied to the current branch
- Survival temperature previously could not reach the health-damage threshold. Nighttime and snow now contribute enough cold for the survival temperature to become dangerous; campfire warmth offsets the cold.
- Resource nodes could spawn with more units than their respawn maximum. Wood/stone caps now cover the 3–5 starting range, and fiber covers its 2–4 starting range.
- Authentication rate-limit IP entries now prune expired records once the map grows beyond its safety threshold.
- The local build backup previously wrote the new payload over both the primary and backup keys. It now preserves the previous valid primary save as the backup.
- Regression assertions were added for these fixes.

### High-priority architectural gaps found
- **Client-trusted inventory/save data:** /game/save sanitizes values and bounds sizes, but it accepts the client's reported inventory, quest progress and survival values. There is no server-authoritative transaction model to verify that items were legitimately gathered or crafted.
- **Client-reported resource state:** resource_gather accepts a client-supplied remaining amount and respawn timestamp. The server persists and broadcasts that report; it does not atomically decrement a canonical resource counter. Two clients gathering the same node concurrently can disagree about the remaining amount.
- **World-object ownership:** world_object_update accepts updates from any player in a server for an existing object ID. The database upsert does not enforce owner permissions, and the server currently stores a null owner for these objects. Storage and base access are therefore not protected.
- **WebSocket identity:** identify accepts a UUID supplied by the client and is not bound to the HTTP account session. HTTP account login therefore does not establish an authenticated WebSocket identity.
- **Gameplay systems still incomplete:** crafting is immediate (no craft duration/queue); tools have durability but no repair loop; structures have upgrade levels but no actual damage/maintenance; there is no stamina system; shelter access permissions are absent; the world has static points of interest rather than a complete loot-container loop.
- **Testing gap:** CI performs syntax/static checks and Android packaging. It does not run a real PostgreSQL integration suite, two-client multiplayer simulation, race-condition tests or physical-device acceptance.
- **Live backend:** the deployed /health endpoint could not be opened during this audit. PostgreSQL availability remains unverified.

### Release assessment
The fixes above improve local survival/resource behavior and save recovery, but the multiplayer authority gaps are not cosmetic. Do not treat the game as production-ready or publicly release it until WebSocket identity, server-authoritative resource/inventory transactions and world-object permissions are implemented and tested. The current APK workflow produces a debug APK, not a verified signed release.
