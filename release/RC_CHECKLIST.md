# WILDLAND SURVIVAL 2.2.0 — Release Candidate Checklist

## Automated gates
- [ ] Project integrity and JavaScript syntax checks pass.
- [ ] Clean Android Gradle build passes.
- [ ] APK archive integrity check passes.
- [ ] APK contains the local HTML entry point, Three.js runtime and gameplay modules.
- [ ] GitHub Actions publishes the installable debug APK artifact.

## Manual acceptance gates
- [ ] Install and launch on a physical Android device.
- [ ] Confirm the world renders with terrain, water, biomes, caves and weather.
- [ ] Exercise touch movement, look, jump, sprint, crouch and gathering.
- [ ] Register/sign in, relaunch, and verify cloud-save recovery.
- [ ] Join the same server from two devices and verify player and resource updates.
- [ ] Confirm PostgreSQL persistence and backup recovery against the deployed service.
- [ ] Check sustained frame rate, memory pressure, thermal behavior and background/resume.
- [ ] Build and verify a separately signed release APK before public distribution.

## Current release status
**Candidate — not approved for public release.** Automated CI cannot replace physical-device testing. The current workflow produces a debug APK; signing, installation and two-client acceptance must be completed separately.
