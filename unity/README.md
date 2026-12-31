# WILDLAND SURVIVAL — Unity migration

This directory is the isolated Unity 6 / URP client migration. The existing Three.js Android client and backend remain untouched while the Unity client is brought up in parallel.

## Editor setup

1. Install Unity 6.0 LTS with Android Build Support, Android SDK & NDK Tools, and OpenJDK.
2. Open this `unity/` directory as a Unity project.
3. Wait for Package Manager to resolve `Packages/manifest.json`.
4. Run **Wildland Survival → Create Starter Scene** from the Unity menu.
5. Open `Assets/Scenes/WildlandPrototype.unity` and press Play.

## Current migration scope

- URP mobile renderer baseline.
- Starter-scene generator (terrain, directional light, player capsule, camera and CharacterController).
- Mobile-friendly first-person controller foundation.
- Existing backend contract is intentionally not changed in this initial scaffold.

## Android target

Use Android / ARM64, IL2CPP, and URP. Start with conservative render scale, baked lighting, shadow distance, and texture sizes; raise quality only after profiling on target devices.

## Important

This is a project scaffold, not a completed port and not yet a verified APK. The existing web client remains the fallback until Unity gameplay systems, networking, UI, assets, and Android build are implemented and tested.
