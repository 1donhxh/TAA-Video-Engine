# Graph Report - The Animated Answer Video Engine  (2026-11-25)

## Corpus Check
- 375 files · ~159,391 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .css 13, .geojson 4, (none) 3)

## Summary
- 1540 nodes · 3105 edges · 150 communities (77 shown, 73 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f3e03835`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- remotion
- playbackSelectors.ts
- react
- TestVideoValidator
- element.ts
- produce_video.py
- elevenlabs_provider.py
- The Animated Answer Video Engine
- produce_video.py
- TestProductionPipeline
- package.json
- get_export_profile()
- ElementInspector.tsx
- TimelinePanel.tsx
- EditorPage.tsx
- quality_check.py
- render_project()
- src/types/scene.ts
- TestQualityStandards
- TestProjectManager
- compilerOptions
- Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs
- Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs
- Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs
- Remotion Reference: skills/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs
- renderer.py
- studio/src/types/scene.ts
- compilerOptions
- Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx
- Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx
- Remotion Reference: skills/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx
- Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx
- DynamicVideo.tsx
- mixed_media_acceptance.py
- studioExport.ts
- AudioInspector.tsx
- elementFactory.ts
- validate_manifest()
- @remotion/cli
- scripts
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- Remotion Reference: interface
- importProject.ts
- Remotion Reference: remotion-best-practices/remotion-maps/techniques/maptiler/assets/MapTilerVectorElement.ts
- Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/maptiler/assets/MapTilerVectorElement.ts
- Remotion Reference: skills/remotion-maps/techniques/maptiler/assets/MapTilerVectorElement.ts
- Remotion Reference: skills/remotion-markup/remotion-maps/techniques/maptiler/assets/MapTilerVectorElement.ts
- remotion-best-practices/SKILL.md
- Remotion Reference: Remotion
- remotion-captions/REFERENCE.md
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- remotion-interactivity/REFERENCE.md
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- Remotion Maps
- Remotion Reference: Remotion
- Remotion Reference: Flyover data sources
- Remotion Reference: 3D Flyover — architecture reference
- Remotion Reference: 3D Flyover — troubleshooting
- Remotion Reference: Map element data sources
- Remotion Reference: Moving Map Render Stability
- remotion-markup/REFERENCE.md
- Remotion Reference: Remotion
- Using calculateMetadata
- Remotion Maps
- Remotion Reference: Remotion
- Remotion Reference: Flyover data sources
- Remotion Reference: 3D Flyover — architecture reference
- Remotion Reference: 3D Flyover — troubleshooting
- Remotion Reference: Map element data sources
- Remotion Reference: Moving Map Render Stability
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- remotion-captions/SKILL.md
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- remotion-interactivity/SKILL.md
- Remotion Reference: Remotion
- Remotion Reference: Remotion License
- Remotion Reference: Remotion
- Remotion Maps
- Remotion Reference: Remotion
- Remotion Reference: Flyover data sources
- Remotion Reference: 3D Flyover — architecture reference
- Remotion Reference: 3D Flyover — troubleshooting
- Remotion Reference: Map element data sources
- Remotion Reference: Moving Map Render Stability
- remotion-markup/SKILL.md
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- Remotion Reference: Flyover data sources
- Remotion Reference: 3D Flyover — architecture reference
- Remotion Reference: 3D Flyover — troubleshooting
- Remotion Reference: Map element data sources
- Remotion Reference: Moving Map Render Stability
- remotion-multimedia/SKILL.md
- Remotion Reference: Remotion
- remotion-render/SKILL.md
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- Remotion Reference: Remotion
- Remotion Reference: Upgrade Remotion
- Remotion Reference: Remotion

## God Nodes (most connected - your core abstractions)
1. `react` - 42 edges
2. `remotion` - 38 edges
3. `TestVideoValidator` - 32 edges
4. `TestProductionPipeline` - 31 edges
5. `IconButton()` - 31 edges
6. `EditorPage()` - 29 edges
7. `render_project()` - 27 edges
8. `The Animated Answer Video Engine` - 26 edges
9. `TestProjectManager` - 24 edges
10. `TestQualityStandards` - 22 edges

## Surprising Connections (you probably didn't know these)
- `EditorPage()` --calls--> `calculateTimeline()`  [EXTRACTED]
  studio/src/pages/EditorPage.tsx → src/engine/calculateTimeline.ts
- `getSceneAtFrame()` --calls--> `calculateTimeline()`  [EXTRACTED]
  studio/src/utils/playerUtils.ts → src/engine/calculateTimeline.ts
- `getSceneStartFrame()` --calls--> `calculateTimeline()`  [EXTRACTED]
  studio/src/utils/playerUtils.ts → src/engine/calculateTimeline.ts
- `TimelinePanel()` --calls--> `recordedNarrationFrames()`  [EXTRACTED]
  studio/src/components/timeline/TimelinePanel.tsx → src/audio/recordedNarrationFrames.ts
- `CreateElementOptions` --references--> `ElementPosition`  [EXTRACTED]
  studio/src/types/element.ts → src/types/scene.ts

## Import Cycles
- None detected.

## Communities (150 total, 73 thin omitted)

### Community 0 - "remotion"
Cohesion: 0.08
Nodes (53): remotion, fadeIn(), blinkScale(), bounceMovement(), idleMovement(), mascotEntrance(), scaleIn(), slideIn() (+45 more)

### Community 1 - "playbackSelectors.ts"
Cohesion: 0.06
Nodes (65): @remotion/player, TIMING, calculateMetadata(), DynamicVideoProps, calculateTimeline(), calculateTotalDuration(), calculateVisualDuration(), optimizeTiming() (+57 more)

### Community 2 - "react"
Cohesion: 0.05
Nodes (64): dependencies, lucide-react@1.79.0, react@19.3.1, react-dom@19.3.1, remotion@4.0.546, @remotion/player@4.0.546, zustand@5.1.0, lucide-react (+56 more)

### Community 3 - "TestVideoValidator"
Cohesion: 0.08
Nodes (15): validate_asset(), is_number(), validate_audio(), validate_background(), validate_boolean(), validate_captions(), validate_choice(), validate_colors() (+7 more)

### Community 4 - "element.ts"
Cohesion: 0.07
Nodes (38): ElementPosition, SceneElement, Props, ElementLibraryPanel(), filterLibraryElements(), icons, matchesSearch(), Props (+30 more)

### Community 5 - "produce_video.py"
Cohesion: 0.27
Nodes (5): generate_narration(), validate_id(), validate_assets(), load_config(), validate_file()

### Community 6 - "elevenlabs_provider.py"
Cohesion: 0.14
Nodes (5): NarrationResult, TTSProvider, ElevenLabsProvider, get_provider(), PiperProvider

### Community 7 - "The Animated Answer Video Engine"
Cohesion: 0.12
Nodes (33): The Animated Answer Video Engine and TAA Studio development audit, The Animated Answer Video Engine, Configuration and Asset Validation, Background Music and Sound Effects Mixing, Narration and Caption Synchronization, TAA Development Audit, Browser-Local Saves and Autosave, Canvas Editing (+25 more)

### Community 8 - "produce_video.py"
Cohesion: 0.27
Nodes (6): write_json(), generate_narration(), main(), produce_video(), save_report(), requires_narration()

### Community 10 - "package.json"
Cohesion: 0.11
Nodes (23): description, devDependencies, eslint@10.15.0, prettier@3.8.1, @remotion/eslint-config-flat@4.0.546, @types/react@19.3.0, @types/react-dom@19.3.0, @types/web@0.0.166 (+15 more)

### Community 11 - "get_export_profile()"
Cohesion: 0.12
Nodes (3): ExportProfile, get_export_profile(), TestExportProfiles

### Community 12 - "ElementInspector.tsx"
Cohesion: 0.25
Nodes (12): BackgroundConfig, SceneConfig, BackgroundInspector(), BackgroundInspectorProps, PropertiesInspector(), PropertiesInspectorProps, createBackgroundOverride(), DEFAULT_BACKGROUND (+4 more)

### Community 13 - "TimelinePanel.tsx"
Cohesion: 0.14
Nodes (21): TimelineScene, changeClipTiming(), ClipTiming, EditMode, ElementClip(), Props, decodeQueue, NarrationWaveform() (+13 more)

### Community 14 - "EditorPage.tsx"
Cohesion: 0.16
Nodes (17): EditorLayout(), EditorLayoutProps, ElementLayers(), SidebarScene, ELEMENT_DRAG_TYPE, movablePositions(), PreviewWorkspace(), SceneKeyboardOptions (+9 more)

### Community 15 - "quality_check.py"
Cohesion: 0.17
Nodes (13): check_project(), main(), requires_audio(), check_media_integrity(), get_ffmpeg(), get_ffprobe(), inspect_video(), main() (+5 more)

### Community 16 - "render_project()"
Cohesion: 0.18
Nodes (6): load_project(), get_remotion_command(), render_project(), TestRenderer, failed_process(), missing_output()

### Community 17 - "src/types/scene.ts"
Cohesion: 0.18
Nodes (10): AudioConfig, SoundEffectConfig, BarChartElement, BaseElement, CounterElement, CreditCardElement, ImageElement, MascotElement (+2 more)

### Community 19 - "TestProjectManager"
Cohesion: 0.12
Nodes (12): create_project(), current_timestamp(), ensure_project(), get_project_path(), list_projects(), main(), prepare_props(), read_json() (+4 more)

### Community 20 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowSyntheticDefaultImports, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+12 more)

### Community 21 - "Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs"
Cohesion: 0.12
Nodes (15): A, AB, B, clip, __dir, even, havKm(), hs (+7 more)

### Community 22 - "Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs"
Cohesion: 0.12
Nodes (15): A, AB, B, clip, __dir, even, havKm(), hs (+7 more)

### Community 23 - "Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs"
Cohesion: 0.12
Nodes (15): A, AB, B, clip, __dir, even, havKm(), hs (+7 more)

### Community 24 - "Remotion Reference: skills/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs"
Cohesion: 0.13
Nodes (15): A, AB, B, clip, __dir, even, havKm(), hs (+7 more)

### Community 25 - "renderer.py"
Cohesion: 0.29
Nodes (6): list_export_profiles(), main(), get_manifest_path(), load_manifest(), validate_manifest_file(), main()

### Community 26 - "studio/src/types/scene.ts"
Cohesion: 0.19
Nodes (12): SceneStore, useSceneStore, CreateSceneOptions, SceneMoveDirection, SceneSelection, SceneUpdate, cloneScene(), createScene() (+4 more)

### Community 27 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowSyntheticDefaultImports, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module (+9 more)

### Community 28 - "Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx"
Cohesion: 0.20
Nodes (11): bearing(), CesiumFlythrough(), CesiumFlythroughProps, clamp(), FlyoverMode, havKm(), lerp(), loadCesium() (+3 more)

### Community 29 - "Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx"
Cohesion: 0.20
Nodes (11): bearing(), CesiumFlythrough(), CesiumFlythroughProps, clamp(), FlyoverMode, havKm(), lerp(), loadCesium() (+3 more)

### Community 30 - "Remotion Reference: skills/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx"
Cohesion: 0.20
Nodes (11): bearing(), CesiumFlythrough(), CesiumFlythroughProps, clamp(), FlyoverMode, havKm(), lerp(), loadCesium() (+3 more)

### Community 31 - "Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx"
Cohesion: 0.20
Nodes (11): bearing(), CesiumFlythrough(), CesiumFlythroughProps, clamp(), FlyoverMode, havKm(), lerp(), loadCesium() (+3 more)

### Community 32 - "DynamicVideo.tsx"
Cohesion: 0.10
Nodes (29): BackgroundMusic(), BackgroundMusicProps, NarrationRange, Captions(), CaptionsProps, alignmentToWords(), groupWords(), fitRecordedCaptions() (+21 more)

### Community 33 - "mixed_media_acceptance.py"
Cohesion: 0.14
Nodes (16): command(), data_url(), main(), make_assets(), narration(), make_project(), make_wav(), require() (+8 more)

### Community 34 - "studioExport.ts"
Cohesion: 0.17
Nodes (5): vite@7.3.8, vite, root, run, studioExport()

### Community 35 - "AudioInspector.tsx"
Cohesion: 0.16
Nodes (16): recordedNarrationFrames(), AudioInspector(), effects, SceneAudioPatch, ElementInspector(), Props, Section(), RecordedCaptionEditor() (+8 more)

### Community 36 - "elementFactory.ts"
Cohesion: 0.17
Nodes (13): BASE, ELEMENT_REGISTRY, getElementDefinition(), hasElementCapability(), isElementAvailable(), ElementCapability, ElementCategory, ElementLibraryId (+5 more)

### Community 37 - "validate_manifest()"
Cohesion: 0.26
Nodes (3): valid_duration(), validate_manifest(), TestNarrationManifest

### Community 39 - "@remotion/cli"
Cohesion: 0.19
Nodes (6): allowScripts, esbuild, @remotion/cli@4.0.546, engines, node, @remotion/cli

### Community 40 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, dev, lint, studio:build, studio:check, studio:dev, studio:preview (+1 more)

### Community 41 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 42 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 43 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 44 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 45 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 46 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 47 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 48 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 49 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 50 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 51 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 52 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 53 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 54 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 55 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 56 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 57 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 58 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 59 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 60 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 61 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 62 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 63 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 64 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 65 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 66 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 67 - "Remotion Reference: interface"
Cohesion: 0.25
Nodes (7): interface, brand_color, default_prompt, display_name, icon_large, icon_small, short_description

### Community 68 - "importProject.ts"
Cohesion: 0.46
Nodes (7): importProjectFromFile(), importProjectFromJson(), isObject(), isPositiveInteger(), isPositiveNumber(), supportedElements, validateImportedConfig()

### Community 73 - "remotion-best-practices/SKILL.md"
Cohesion: 0.18
Nodes (4): Remotion License, Export to OpenTimelineIO, Rendering Transparent Videos, Upgrade Remotion

### Community 75 - "remotion-captions/REFERENCE.md"
Cohesion: 0.83
Nodes (3): Displaying captions in Remotion, Importing .srt subtitles into Remotion, Transcribing audio

### Community 86 - "remotion-interactivity/REFERENCE.md"
Cohesion: 0.26
Nodes (8): Editable timeline structure, Connected compositions, Cropping, Motion blur, Multi-scene videos, Choose the timing boundary, Text highlights, Editable video timelines

### Community 92 - "Remotion Maps"
Cohesion: 0.25
Nodes (6): Remotion Maps, CesiumJS — 3D flyovers in Remotion, Moving Map Render Stability, Moving Map Render Stability, MapTiler maps in Remotion, Static map

### Community 106 - "remotion-markup/REFERENCE.md"
Cohesion: 0.11
Nodes (14): Using Three.js and React Three Fiber in Remotion, Arabic and right-to-left text, Audio Visualization in Remotion, Color correction, Using videos in Remotion, Re-encodes from the exact frame, Using Animated images in Remotion, Using fonts in Remotion (+6 more)

### Community 111 - "Using calculateMetadata"
Cohesion: 0.38
Nodes (5): Using audio in Remotion, Using calculateMetadata, Getting audio duration with Mediabunny, Getting video dimensions with Mediabunny, Getting video duration with Mediabunny

### Community 132 - "Remotion Maps"
Cohesion: 0.25
Nodes (6): Remotion Maps, CesiumJS — 3D flyovers in Remotion, Moving Map Render Stability, Moving Map Render Stability, MapTiler maps in Remotion, Static map

### Community 173 - "remotion-captions/SKILL.md"
Cohesion: 0.83
Nodes (3): Displaying captions in Remotion, Importing .srt subtitles into Remotion, Transcribing audio

### Community 190 - "Remotion Maps"
Cohesion: 0.25
Nodes (6): Remotion Maps, CesiumJS — 3D flyovers in Remotion, Moving Map Render Stability, Moving Map Render Stability, MapTiler maps in Remotion, Static map

### Community 204 - "remotion-markup/SKILL.md"
Cohesion: 0.06
Nodes (29): Using Three.js and React Three Fiber in Remotion, Arabic and right-to-left text, Audio Visualization in Remotion, Using audio in Remotion, Using calculateMetadata, Color correction, Connected compositions, Cropping (+21 more)

### Community 253 - "remotion-multimedia/SKILL.md"
Cohesion: 0.50
Nodes (3): Getting audio duration with Mediabunny, Getting video dimensions with Mediabunny, Getting video duration with Mediabunny

## Knowledge Gaps
- **95 isolated node(s):** `Map element data sources`, `Moving Map Render Stability`, `Using Three.js and React Three Fiber in Remotion`, `Audio Visualization in Remotion`, `Using videos in Remotion` (+90 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 630 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **73 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `DynamicVideo.tsx`, `remotion`, `playbackSelectors.ts`, `AudioInspector.tsx`, `element.ts`, `package.json`, `TimelinePanel.tsx`, `EditorPage.tsx`, `Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: skills/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **What connects `Map element data sources`, `Moving Map Render Stability`, `Using Three.js and React Three Fiber in Remotion` to the rest of the system?**
  _95 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `remotion` be split into smaller, more focused modules?**
  _Cohesion score 0.07738632941884975 - nodes in this community are weakly interconnected._
- **Why does `remotion` connect `remotion` to `DynamicVideo.tsx`, `playbackSelectors.ts`, `react`, `package.json`, `Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: skills/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `playbackSelectors.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05892634207240949 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `react` to `playbackSelectors.ts`, `element.ts`, `package.json`, `ElementInspector.tsx`, `TimelinePanel.tsx`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.054982817869415807 - nodes in this community are weakly interconnected._