# WILDLAND SURVIVAL — Unity migration

An isolated Unity 6 / URP migration workspace. The existing Three.js Android client and online backend remain untouched as the fallback during the port.

## Open the project
1. Install Unity 6.0 LTS with Android Build Support, Android SDK & NDK Tools, and OpenJDK.
2. In Unity Hub choose **Add project from disk** and select this `unity/` folder.
3. Let Package Manager resolve the URP dependency.
4. Use **Wildland Survival → Create Starter Scene**.
5. Open `Assets/Scenes/WildlandPrototype.unity` and press Play.

## Included foundation
- Procedural Unity Terrain and a placeholder forest scene generator.
- First-person CharacterController movement with keyboard/mouse and touch-look input.
- Basic health, hunger and thirst simulation.
- Gatherable/respawning resource nodes, inventory, campfire crafting, and a prototype foundation placement action.
- REST backend client for health, server list, account login/register, and authenticated save/load endpoints.
- Simple on-screen HUD with gather/craft actions.
- CI checks for project structure and package manifest.

## Still required before release
Authored PBR environment/character assets, animation controller, proper joystick/touch UI, full crafting/building/inventory UI, save/load integration, backend WebSocket multiplayer port, audio, quality/device profiling, Android IL2CPP build, and physical-device QA. Primitive trees and resources are placeholders, not final art.

## Build target
Android ARM64, IL2CPP, URP. Tune render scale, shadow distance, texture sizes, LODs and terrain detail after profiling on actual target devices.

**Status:** migration foundation only. No Unity Editor compilation or Android APK build is claimed until a Unity installation/license-enabled runner is available.
