# WILDLAND SURVIVAL 2.3.0 — Release Candidate Checklist

## Automated gates
- [x] Main-menu and in-game settings entry points are present.
- [x] Graphics quality, shadow toggle and camera sensitivity persist locally.
- [x] Android Back button is bridged to the in-game menu.
- [x] Project integrity and JavaScript syntax checks passed for earlier source revisions; latest regression assertions are rebuilding in CI.
- [x] Clean Android Gradle build passed for earlier source revisions; latest deep-audit changes are rebuilding in CI.
- [x] APK archive integrity check passes.
- [x] APK contains the local HTML entry point, Three.js runtime and gameplay modules.
- [x] GitHub Actions publishes the installable debug APK artifact.

## Manual acceptance gates
- [ ] Install and launch on a physical Android device.
- [ ] Confirm the world renders with terrain, water, biomes, caves and weather.
- [ ] Exercise touch movement, look, jump, sprint, crouch and gathering.
- [ ] Register/sign in, relaunch, and verify cloud-save recovery.
- [ ] Join the same server from two devices and verify player and resource updates.
- [ ] Confirm PostgreSQL persistence and backup recovery against the deployed service.
- [ ] Check sustained frame rate, memory pressure, thermal behavior and background/resume.
- [ ] Build and verify a separately signed release APK before public distribution.

## Deep-audit status
- [x] Survival temperature can now fall below the cold-damage threshold during severe cold conditions.
- [x] Resource respawn caps now match generated starting amounts.
- [x] Authentication rate-limit entries are pruned after expiry.
- [x] Local build backups now preserve the previous valid save.
- [ ] Server-authoritative inventory/resource validation and world-object ownership are still required before trusting public multiplayer.
- [ ] Bind WebSocket identity to authenticated account sessions.
- [ ] Add integration tests for simultaneous resource gathering, building/storage permissions and save recovery.

## Current release status
**Candidate — not approved for public release.** Automated gates passed in GitHub Actions run `52899025772` after the graphics-resize correction. Artifact `18301299501` was downloaded and its APK ZIP integrity and required packaged files were verified. Physical-device testing remains open. The current workflow produces a debug APK; signing, installation and two-client acceptance must be completed separately.
