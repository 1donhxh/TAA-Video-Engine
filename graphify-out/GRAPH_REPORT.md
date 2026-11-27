# Graph Report - The Animated Answer Video Engine  (2026-11-26)

## Corpus Check
- 389 files · ~170,639 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .css 13, .geojson 4, (none) 3)

## Summary
- 1694 nodes · 3490 edges · 158 communities (81 shown, 77 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `482ca2b9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- DynamicVideo.tsx
- playbackSelectors.ts
- react
- TestVideoValidator
- remotion
- steps
- elevenlabs_provider.py
- The Animated Answer Video Engine
- produce_video.py
- TestProductionPipeline
- devDependencies
- get_export_profile()
- EditorPage.tsx
- TimelinePanel.tsx
- studio_production_acceptance.mjs
- quality_check.py
- render_project()
- main.tsx
- TestQualityStandards
- TestProjectManager
- compilerOptions
- Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs
- Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs
- Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs
- Remotion Reference: skills/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs
- package.json
- studio/src/types/scene.ts
- compilerOptions
- Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx
- Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx
- Remotion Reference: skills/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx
- Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx
- ElementInspector.tsx
- mixed_media_acceptance.py
- studio_export_lifecycle.mjs
- handle
- project_manager.py
- validate_manifest()
- SceneSidebar.tsx
- dependencies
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
- Remotion Reference: remotion-best-practices/remotion-maps/techniques/maptiler/assets/MapTilerVectorElement.ts
- Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/maptiler/assets/MapTilerVectorElement.ts
- Remotion Reference: skills/remotion-maps/techniques/maptiler/assets/MapTilerVectorElement.ts
- Remotion Reference: skills/remotion-markup/remotion-maps/techniques/maptiler/assets/MapTilerVectorElement.ts
- remotion-best-practices/SKILL.md
- Remotion Reference: Remotion
- remotion-captions/REFERENCE.md
- Remotion Reference: Remotion
- element.ts
- calculateTimeline
- probeStudioExport.ts
- Remotion Reference: Remotion
- useStudioExport
- Remotion Reference: Remotion
- remotion-interactivity/REFERENCE.md
- Remotion Reference: Remotion
- asset_validator.py
- studioExport.ts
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
1. `react` - 45 edges
2. `remotion` - 39 edges
3. `TestVideoValidator` - 37 edges
4. `TestProductionPipeline` - 31 edges
5. `IconButton()` - 31 edges
6. `render_project()` - 29 edges
7. `EditorPage()` - 29 edges
8. `The Animated Answer Video Engine` - 26 edges
9. `TestProjectManager` - 24 edges
10. `load_config()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `EditorPage()` --calls--> `calculateTimeline()`  [EXTRACTED]
  studio/src/pages/EditorPage.tsx → src/engine/calculateTimeline.ts
- `getSceneAtFrame()` --calls--> `calculateTimeline()`  [EXTRACTED]
  studio/src/utils/playerUtils.ts → src/engine/calculateTimeline.ts
- `getSceneStartFrame()` --calls--> `calculateTimeline()`  [EXTRACTED]
  studio/src/utils/playerUtils.ts → src/engine/calculateTimeline.ts
- `createPlayerConfiguration()` --calls--> `calculateTotalDuration()`  [EXTRACTED]
  studio/src/utils/playerUtils.ts → src/engine/calculateTimeline.ts
- `TimelinePanel()` --calls--> `recordedNarrationFrames()`  [EXTRACTED]
  studio/src/components/timeline/TimelinePanel.tsx → src/audio/recordedNarrationFrames.ts

## Import Cycles
- None detected.

## Communities (158 total, 77 thin omitted)

### Community 0 - "DynamicVideo.tsx"
Cohesion: 0.06
Nodes (54): BackgroundMusic(), BackgroundMusicProps, NarrationRange, Captions(), alignmentToWords(), groupWords(), fitRecordedCaptions(), Narration() (+46 more)

### Community 1 - "playbackSelectors.ts"
Cohesion: 0.07
Nodes (57): @remotion/player, ElementTransform, LivePreview, LivePreviewProps, MemoizedPlaybackScrubber, PlaybackControls, PlaybackSettings, PlaybackTimeDisplay (+49 more)

### Community 2 - "react"
Cohesion: 0.07
Nodes (71): lucide-react, react, App(), CreateProjectDialog(), CreateProjectDialogProps, resolutions, DashboardFilters(), sortOptions (+63 more)

### Community 3 - "TestVideoValidator"
Cohesion: 0.07
Nodes (15): is_number(), validate_audio(), validate_background(), validate_boolean(), validate_captions(), validate_choice(), validate_colors(), validate_element() (+7 more)

### Community 4 - "remotion"
Cohesion: 0.07
Nodes (54): remotion, fadeIn(), blinkScale(), bounceMovement(), idleMovement(), mascotEntrance(), scaleIn(), slideIn() (+46 more)

### Community 5 - "steps"
Cohesion: 0.08
Nodes (25): PR_BASE_SHA, PR_HEAD_SHA, jobs, regression, name, on, pull_request, push (+17 more)

### Community 6 - "elevenlabs_provider.py"
Cohesion: 0.14
Nodes (5): NarrationResult, TTSProvider, ElevenLabsProvider, get_provider(), PiperProvider

### Community 7 - "The Animated Answer Video Engine"
Cohesion: 0.12
Nodes (33): The Animated Answer Video Engine and TAA Studio development audit, The Animated Answer Video Engine, Configuration and Asset Validation, Background Music and Sound Effects Mixing, Narration and Caption Synchronization, TAA Development Audit, Browser-Local Saves and Autosave, Canvas Editing (+25 more)

### Community 8 - "produce_video.py"
Cohesion: 0.13
Nodes (9): main(), main(), generate_narration(), main(), produce_video(), save_report(), requires_narration(), main() (+1 more)

### Community 10 - "devDependencies"
Cohesion: 0.12
Nodes (15): devDependencies, eslint@10.15.0, @remotion/eslint-config-flat@4.0.546, @types/react@19.3.0, @types/web@0.0.166, typescript@5.9.3, vite@7.3.8, @vitejs/plugin-react@5.2.0 (+7 more)

### Community 11 - "get_export_profile()"
Cohesion: 0.11
Nodes (4): ExportProfile, get_export_profile(), list_export_profiles(), TestExportProfiles

### Community 12 - "EditorPage.tsx"
Cohesion: 0.12
Nodes (22): ElementPosition, EditorLayout(), EditorLayoutProps, Props, ELEMENT_DRAG_TYPE, getElementDefinition(), hasElementCapability(), isElementAvailable() (+14 more)

### Community 13 - "TimelinePanel.tsx"
Cohesion: 0.13
Nodes (25): SceneElement, TimelineScene, ElementLayers(), changeClipTiming(), ClipTiming, EditMode, ElementClip(), Props (+17 more)

### Community 14 - "studio_production_acceptance.mjs"
Cohesion: 0.10
Nodes (10): fixture, tab(), exited, fixture, listener, output, { port }, request() (+2 more)

### Community 15 - "quality_check.py"
Cohesion: 0.15
Nodes (14): validate_embedded(), check_project(), main(), requires_audio(), check_media_integrity(), get_ffmpeg(), get_ffprobe(), inspect_video() (+6 more)

### Community 16 - "render_project()"
Cohesion: 0.16
Nodes (6): load_project(), get_remotion_command(), render_project(), TestRenderer, failed_process(), missing_output()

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

### Community 25 - "package.json"
Cohesion: 0.13
Nodes (14): allowScripts, esbuild, description, prettier@3.8.1, @types/react-dom@19.3.0, engines, node, license (+6 more)

### Community 26 - "studio/src/types/scene.ts"
Cohesion: 0.18
Nodes (13): SceneConfig, SceneStore, useSceneStore, CreateSceneOptions, SceneMoveDirection, SceneSelection, SceneUpdate, cloneScene() (+5 more)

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

### Community 32 - "ElementInspector.tsx"
Cohesion: 0.19
Nodes (13): ElementInspector(), Props, Section(), PropertiesInspector(), PropertiesInspectorProps, NumberField(), NumberFieldProps, Panel() (+5 more)

### Community 33 - "mixed_media_acceptance.py"
Cohesion: 0.14
Nodes (16): command(), data_url(), main(), make_assets(), narration(), make_project(), make_wav(), require() (+8 more)

### Community 34 - "studio_export_lifecycle.mjs"
Cohesion: 0.15
Nodes (16): diagnostics, ffmpeg, listener, make(), noExportFiles(), output, { port }, preload (+8 more)

### Community 35 - "handle"
Cohesion: 0.26
Nodes (14): fail(), readProductionQuality(), render(), respond(), snapshot(), stopRenderer(), studioExport(), cancel() (+6 more)

### Community 36 - "project_manager.py"
Cohesion: 0.30
Nodes (14): create_project(), current_timestamp(), ensure_project(), get_project_path(), list_projects(), main(), prepare_props(), read_json() (+6 more)

### Community 37 - "validate_manifest()"
Cohesion: 0.26
Nodes (3): valid_duration(), validate_manifest(), TestNarrationManifest

### Community 38 - "SceneSidebar.tsx"
Cohesion: 0.29
Nodes (11): BackgroundConfig, BackgroundInspector(), BackgroundInspectorProps, SceneActionMenu(), SceneSidebar(), SceneSidebarProps, SidebarScene, createBackgroundOverride() (+3 more)

### Community 39 - "dependencies"
Cohesion: 0.17
Nodes (11): dependencies, lucide-react@1.79.0, react@19.3.1, react-dom@19.3.1, remotion@4.0.546, @remotion/cli@4.0.546, @remotion/player@4.0.546, zustand@5.1.0 (+3 more)

### Community 40 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, lint, studio:build, studio:check, studio:dev, studio:preview (+2 more)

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

### Community 73 - "remotion-best-practices/SKILL.md"
Cohesion: 0.18
Nodes (4): Remotion License, Export to OpenTimelineIO, Rendering Transparent Videos, Upgrade Remotion

### Community 75 - "remotion-captions/REFERENCE.md"
Cohesion: 0.83
Nodes (3): Displaying captions in Remotion, Importing .srt subtitles into Remotion, Transcribing audio

### Community 77 - "element.ts"
Cohesion: 0.06
Nodes (37): ElementLibraryPanel(), filterLibraryElements(), icons, matchesSearch(), Props, BASE, ELEMENT_DEFINITIONS, ELEMENT_REGISTRY (+29 more)

### Community 78 - "calculateTimeline"
Cohesion: 0.50
Nodes (4): calculateTimeline(), expectedMedia(), getSceneAtFrame(), getSceneStartFrame()

### Community 79 - "probeStudioExport.ts"
Cohesion: 0.17
Nodes (8): ExpectedMedia, ExportVerificationError, probeStudioExport(), run, Stream, ExportVerification, executable, expected

### Community 83 - "useStudioExport"
Cohesion: 0.47
Nodes (10): JobUnavailable, request(), useStudioExport(), cancel(), poll(), report(), retry(), start() (+2 more)

### Community 86 - "remotion-interactivity/REFERENCE.md"
Cohesion: 0.26
Nodes (8): Editable timeline structure, Connected compositions, Cropping, Motion blur, Multi-scene videos, Choose the timing boundary, Text highlights, Editable video timelines

### Community 88 - "asset_validator.py"
Cohesion: 0.21
Nodes (11): generate_narration(), validate_id(), is_studio_project(), validate_asset(), validate_assets(), validate_media(), is_embedded(), get_manifest_path() (+3 more)

### Community 89 - "studioExport.ts"
Cohesion: 0.15
Nodes (14): Job, mediaDirectory(), productionCatalog(), require, root, run, terminate(), defaultExportPreset (+6 more)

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
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 680 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **77 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `DynamicVideo.tsx`, `ElementInspector.tsx`, `playbackSelectors.ts`, `studioExport.ts`, `remotion`, `SceneSidebar.tsx`, `dependencies`, `EditorPage.tsx`, `element.ts`, `TimelinePanel.tsx`, `main.tsx`, `package.json`, `Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: skills/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **What connects `Map element data sources`, `Moving Map Render Stability`, `Using Three.js and React Three Fiber in Remotion` to the rest of the system?**
  _95 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `DynamicVideo.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06198198198198198 - nodes in this community are weakly interconnected._
- **Why does `remotion` connect `remotion` to `DynamicVideo.tsx`, `dependencies`, `package.json`, `Remotion Reference: remotion-best-practices/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: remotion-best-practices/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: skills/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`, `Remotion Reference: skills/remotion-markup/remotion-maps/techniques/cesium/assets/CesiumFlythrough.tsx`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `playbackSelectors.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06848425835767608 - nodes in this community are weakly interconnected._
- **Why does `TestProductionPipeline` connect `TestProductionPipeline` to `produce_video.py`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.06872370266479663 - nodes in this community are weakly interconnected._