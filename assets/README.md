# WILDLAND SURVIVAL asset library

Runtime asset folders copied into Android's `app/src/main/assets/` by Gradle.

- `textures/terrain/`: terrain albedo, normal, roughness and AO maps.
- `textures/materials/`: reusable PBR material texture sets.
- `models/environment/`: GLB environment props, vegetation, rocks and structures.
- `models/characters/`: optimized GLB character and creature models/animations.
- `sprites/ui/`: UI icons, atlases and 2D effects.
- `audio/ambience/`: loopable environmental audio.
- `audio/sfx/`: short interaction sounds.
- `fx/`: particle textures and effect data.
- `shaders/`: reusable shader source files.

## Import rules
Prefer GLB with mesh compression where supported; keep mobile LODs and sensible texture dimensions. Use WebP for opaque/alpha 2D images when quality permits. For WebGL textures, use formats supported by the target Android WebView/GPU; do not assume ASTC support in WebView. Keep source/licence information beside each third-party asset and record attribution requirements. Never add assets without confirming their redistribution and commercial-use licence.

## Size policy
Do not add filler files. Each asset must be referenced by the game before it is considered part of a visual phase. Track compressed APK size and runtime GPU/CPU memory separately.
