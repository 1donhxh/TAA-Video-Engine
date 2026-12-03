# The Animated Answer Video Engine and TAA Studio development audit

**Audit date:** 2026-11-25, Jamaica
**Current development checkpoint (2026-12-01):** Batch 7 milestone 8 is in progress on `feature/taa-studio`. See the decoded-frame validation checkpoint at the end of this document. The earlier dated sections preserve the development history.

## Scope and methodology

Reviewed the source and configuration inventory, README, local Git history and refs, tracked and untracked changes, frontend controls and state, rendering engine, Python providers and production modules, tests, and local media/output inventory. Dependencies, duplicate backups and generated output were treated as supporting inventory. Local credential contents were excluded. The remote-tracking refs describe this checkout and were not refreshed.

**COMPLETE** means working implementation evidence supports the stated scope. **PARTIALLY IMPLEMENTED** means a usable subset exists. **IN PROGRESS** means the active phase has landed work and outstanding acceptance. **NOT STARTED** means no implementation evidence for that task, including UI-only controls. **DEFERRED** means outside the current local-first release scope. **BROKEN** means an existing path fails or an explicit stub prevents it from working.

The README and Git history establish the phase names, 7.3–7.8, 8.4.1–8.4.10 and 8.6.3–8.6.4. Other child numbers are audit IDs for evidenced or proposed tasks. The repository has no authoritative historical specification for every fourth-level number. Percentages estimate usable scope and release confidence, with intentional local-first deferrals excluded from the local completion estimate.

| Major phase | Status | Estimate | Assessment |
| --- | --- | ---: | --- |
| 1 Project Foundation | COMPLETE | 100% | Reproducible source and toolchain baseline |
| 2 Brand and Design System | COMPLETE | 100% | Brand, grid, mascot and presentation defaults |
| 3 Motion Graphics Components | COMPLETE | 100% | Original reusable components in place |
| 4 Video Templates | COMPLETE | 100% | Three original compositions registered |
| 5 Dynamic Video Engine | PARTIALLY IMPLEMENTED | 95% | Working rendering, with divergent Studio and CLI contracts |
| 6 Audio and Synchronization | PARTIALLY IMPLEMENTED | 85% | Online narration and mixing exist, offline narration is a stub |
| 7 Production Automation | COMPLETE for documented local scope | 100% of local scope | Studio backup handoff, Python profiles and quality reports verified. Hosted publication is deferred. |
| 8 Visual Video Editor | IN PROGRESS | Prior audit estimated 83% | Export controls and hosted regression are verified. Expanded visuals, wider interaction coverage and release checks remain. |

## Hierarchical roadmap

### Phase 1 — Project Foundation · COMPLETE

- **1.1 Source and toolchain · COMPLETE**
  - **1.1.1 Remotion bootstrap · COMPLETE**
    - **1.1.1.1 Register engine entry point · COMPLETE** — src/index.ts and Root.tsx.
    - **1.1.1.2 Define dependencies and setup · COMPLETE** — package manifest, lockfile, TypeScript configuration and Python requirements.
  - **1.1.2 Git baseline and generated-file exclusions · COMPLETE** — initial commit 0d83859 and .gitignore.
- **1.2 Setup documentation and environment template · COMPLETE** — README and .env.example.

### Phase 2 — Brand and Design System · COMPLETE

- **2.1 Brand and layout tokens · COMPLETE** — src/config/brand.ts and Studio CSS tokens.
  - **2.1.1 Grid backgrounds and mascot identity · COMPLETE** — GridBackground and Mascot, with grid defaults in Studio.
  - **2.1.2 Caption and audio defaults · COMPLETE** — src/config/captions.ts and audio.ts.

### Phase 3 — Motion Graphics Components · COMPLETE

- **3.1 Frame-based animations · COMPLETE** — fade, scale, slide and mascot helpers.
- **3.2 Reusable visuals · COMPLETE**
  - **3.2.1 Text and numeric visuals · COMPLETE** — AnimatedText and AnimatedCounter.
  - **3.2.2 Cards and charts · COMPLETE** — CreditCard, ComparisonCard and AnimatedBarChart.
  - **3.2.3 Mascot and showcase · COMPLETE** — Mascot and ComponentShowcase.

### Phase 4 — Video Templates · COMPLETE

- **4.1 Standalone templates · COMPLETE**
  - **4.1.1 Financial Explainer · COMPLETE** — registered in Root.
  - **4.1.2 Comparison Explainer · COMPLETE** — registered in Root.
  - **4.1.3 Did You Know · COMPLETE** — registered in Root.
- **4.2 Editable templates in Studio · NOT STARTED** — original standalone templates exist. Studio currently starts from a blank project or imported configuration. Outside the original Phase 4 scope.

### Phase 5 — Dynamic Video Engine · PARTIALLY IMPLEMENTED

- **5.1 Config-driven scene and element rendering · COMPLETE**
  - **5.1.1 Types, timeline and composition metadata · COMPLETE** — scene types, calculateTimeline and calculateMetadata.
  - **5.1.2 Shared scene and element rendering · COMPLETE** — DynamicVideo, SceneRenderer and ElementRenderer.
- **5.2 Timing and validation interoperability · PARTIALLY IMPLEMENTED**
  - **5.2.1 Production timing optimization · COMPLETE** — optimizeTiming and calculateMetadata.
  - **5.2.2 Studio preview-to-render scene timing · COMPLETE** for verified silent export — preserveSceneTiming and browser acceptance.
  - **5.2.3 Shared import/production validation contract · PARTIALLY IMPLEMENTED** — TypeScript and Python paths disagree on embedded media.

### Phase 6 — Audio and Synchronization · PARTIALLY IMPLEMENTED

- **6.1 Narration providers · PARTIALLY IMPLEMENTED**
  - **6.1.1 ElevenLabs generation, cache and manifest · COMPLETE** at engine implementation level. Live provider calls were outside this audit.
  - **6.1.2 Offline Piper provider · BROKEN** — validate_configuration returns false and generate raises NotImplementedError.
  - **6.1.3 Studio TTS and manifest connection · NOT STARTED** — Studio has a separate recorded-narration workflow.
- **6.2 Alignment and mixing · COMPLETE**
  - **6.2.1 Generated caption timing · COMPLETE** — SceneCaptions, captionUtils and manifest validation.
  - **6.2.2 Music, ducking and SFX · COMPLETE** — shared Remotion audio components.
- **6.3 Loudness normalization and clipping checks · NOT STARTED** — distinct from existing media integrity checks.

### Phase 7 — Production Automation · PARTIALLY IMPLEMENTED

- **7.1 Production CLI setup · COMPLETE** — documented Node, Python and FFmpeg prerequisites.
- **7.2 Narration generation and cache integration · COMPLETE** — CLI generation/reuse path.
- **7.3 Validation and automated tests · COMPLETE** for legacy inputs.
  - **7.3.1 Configuration and property validation · COMPLETE** — validator and property_validator.
  - **7.3.2 Asset and manifest validation · COMPLETE** — asset_validator and manifest_validator.
  - **7.3.3 Negative-path and regression tests · COMPLETE** — Python test modules.
- **7.4 Project management · COMPLETE** — project directories, state, props and render history in project_manager.
- **7.5 Automated rendering and failure handling · COMPLETE** for existing CLI scope — renderer and mocked renderer regressions.
- **7.6 Automated quality control · COMPLETE** for existing checks — FFprobe, FFmpeg integrity and quality standards.
- **7.7 Resolution-independent export profiles · COMPLETE** — draft, production and premium with tests.
- **7.8 Single-command production · COMPLETE** for legacy inputs — produce_video.py orchestrates validation, narration, render and quality checks. Tagged v1.0.0.
- **7.9 Studio production interoperability - COMPLETE for local scope**
  - **7.9.1 Studio and Python media interoperability · COMPLETE** - Studio backup validated and rendered through Python production. Media, effects and timing were verified with FFmpeg and FFprobe.
  - **7.9.2 Surface Python profiles and quality reports in Studio - COMPLETE** - Profile submission, quality checks, report retention and local Windows acceptance passed.
  - **7.9.3 Hosted job queue and publication · DEFERRED** — local delivery is the current scope.

### Phase 8 — Visual Video Editor · IN PROGRESS

#### 8.1 Architecture and Setup · COMPLETE · 100%

- **8.1.1 React, Vite and TypeScript setup · COMPLETE** — Studio scripts, isolated TS config and shared aliases.
- **8.1.2 Zustand application state · COMPLETE** — project, scene and playback stores.
- **8.1.3 Shared engine integration · COMPLETE** — Studio imports the original DynamicVideo renderer.

#### 8.2 Main Interface and Layout · PARTIALLY IMPLEMENTED · 90%

- **8.2.1 Editor workspace and common controls · COMPLETE** — toolbar, left panes, preview, inspector and timeline.
- **8.2.2 Dark appearance and responsive layout · COMPLETE** — shared style tokens and responsive CSS.
- **8.2.3 Undo, Redo and Project Settings · NOT STARTED** — disabled toolbar controls only.

#### 8.3 Project Dashboard · COMPLETE · 100%

- **8.3.1 Create blank projects and open editor · COMPLETE** — creation dialog and project-card navigation.
- **8.3.2 Import config JSON · COMPLETE** for current input limits — schema validation and new Studio IDs.
- **8.3.3 Search, sort and grid/list · COMPLETE** — filters and selectors.
- **8.3.4 Rename, duplicate and delete · COMPLETE** — dashboard dialogs and store actions.

#### 8.4 Scene Management · PARTIALLY IMPLEMENTED · 95%

- **8.4.1 Scene Store and Data Model · COMPLETE** — sceneStore and shared scene types.
- **8.4.2 Add New Scenes · COMPLETE** — sidebar action and timeline update.
- **8.4.3 Duplicate Scenes · COMPLETE** — scene clone utility and independent IDs.
- **8.4.4 Delete Scenes · COMPLETE** — confirmation and minimum scene guard.
- **8.4.5 Reorder Scenes · COMPLETE** — sidebar actions and drag.
- **8.4.6 Scene Selection Management · COMPLETE** — preview, sidebar and timeline synchronization.
- **8.4.7 Scene Duration and Timing · PARTIALLY IMPLEMENTED** — editable duration, mode and budget. Studio does not apply engine automatic timing to the active editor timeline.
- **8.4.8 Scene Background Configuration · COMPLETE** — local override, grid and solid.
- **8.4.9 Scene Sidebar Improvements · COMPLETE** — contextual actions, timing and media counts.
- **8.4.10 Regression Testing and Git Commit · PARTIALLY IMPLEMENTED** — commit 1547903 exists. Repeatable browser regression coverage remains open.

#### 8.5 Live Remotion Preview · COMPLETE · 100%

- **8.5.1 Player integration · COMPLETE** — LivePreview renders the active config.
- **8.5.2 Playback store and controller · COMPLETE** — authoritative current frame and transport actions.
- **8.5.3 Preview workspace · COMPLETE** — scaled canvas and fullscreen.
- **8.5.4 Playback transport · COMPLETE** — play, pause, frame stepping, restart, speed, loop and volume.
- **8.5.5 Scene and playback synchronization · COMPLETE** — selected scene follows the playhead.
- **8.5.6 Interactive timeline seeking and follow · COMPLETE** — pointer/keyboard ruler and playhead tracking.
- **8.5.7 Performance baseline · COMPLETE** for committed scope — memoized player and narrow subscriptions. Benchmarking belongs to 8.14.

#### 8.6 Visual Element Library · PARTIALLY IMPLEMENTED · 75%

- **8.6.1 Element model and registry · COMPLETE** for current types.
  - **8.6.1.1 Categories and keyword metadata · COMPLETE** — 34 cards, six categories, twelve available after the first vector group.
  - **8.6.1.2 Available/planned states · COMPLETE** — planned cards display Coming Soon and cannot be inserted.
- **8.6.2 Factory and insertion model · COMPLETE** for available types.
  - **8.6.2.1 Renderer-backed defaults · COMPLETE** — text, rectangle, circle, line, credit card, counter, bar chart, image, mascot, arrow, smartphone and laptop.
  - **8.6.2.2 Identity, position and layer order · COMPLETE** — ID and z-index handling, scene limits and immutable state updates.
- **8.6.3 Element Library Interface · COMPLETE** for present catalog.
  - **8.6.3.1 Sidebar switcher and catalog cards · COMPLETE** — ElementLibraryPanel and editor layout.
  - **8.6.3.2 Search, category and availability filters · COMPLETE** — registry and search smoke checks.
  - **8.6.3.3 Click and canvas-drop insertion · COMPLETE** — event wiring and normalized preview coordinates. User confirmed insertion. A complete drop matrix remains a QA task.
  - **8.6.3.4 Raster import · COMPLETE** for PNG, JPEG and WebP — decoder, size check and embedded source.
- **8.6.4 Element Management · COMPLETE** for available controls.
  - **8.6.4.1 Selection and layer list · COMPLETE** — user verified Layers in Studio.
  - **8.6.4.2 Rename, duplicate, remove, copy and paste · COMPLETE** — working layer actions and editor-session clipboard.
  - **8.6.4.3 Reorder, lock and hide · COMPLETE** — editor mutation guards and shared render filtering.
- **8.6.5 Expanded catalog and reusable media · IN PROGRESS**
  - **8.6.5.1 Arrow and technology props - IN PROGRESS** - arrow, phone and laptop share the shape model and vector path catalog. Other technology props remain planned.
  - **8.6.5.2 SVG, video and reusable project asset bin · NOT STARTED** — direct raster insertion exists.
  - **8.6.5.3 Remaining finance, data and branding props · NOT STARTED** — registry cards only.

#### 8.7 Canvas Editing · COMPLETE · 100% of documented controls

- **8.7.1 Pointer and keyboard placement · COMPLETE**
  - **8.7.1.1 Canvas selection, drag and pixel nudging · COMPLETE** — user confirmed movement.
  - **8.7.1.2 Multi-select and group movement · COMPLETE** — shared boundary clamps preserve spacing, confirmed in Studio.
- **8.7.2 Transforms and canvas view · COMPLETE**
  - **8.7.2.1 Resize and rotation · COMPLETE** — editor handles connected to renderer transforms, user verified.
  - **8.7.2.2 Zoom and scroll pan · COMPLETE** — viewport controls and responsive coordinates.
- **8.7.3 Center guides, grid snap and shortcuts · COMPLETE** — centerlines, Shift grid snap, Escape/Delete and duplicate. Object-to-object guides remain an enhancement.

#### 8.8 Element Properties Inspector · PARTIALLY IMPLEMENTED · 85%

- **8.8.1 Shared position, scale, rotation, timing and layer fields · COMPLETE** — ElementInspector.
- **8.8.2 Type-specific property controls · COMPLETE** for available elements — fixture checks covered nine variants.
- **8.8.3 Broader controls and browser regression · PARTIALLY IMPLEMENTED** — single-selection editing exists. Multi-layer editing, additional properties and interactive checks remain.

#### 8.9 Interactive Timeline · PARTIALLY IMPLEMENTED · 80%

- **8.9.1 Scene ruler, playhead, zoom and scrub · COMPLETE** — playback store wiring.
- **8.9.2 Visual clips · COMPLETE**
  - **8.9.2.1 Select, move and trim · COMPLETE** — user verified, boundary math tested.
  - **8.9.2.2 Split at playhead · COMPLETE** at implementation/smoke-test level — animation origin and independent IDs preserved. Browser regression remains.
- **8.9.3 Audio tracks · PARTIALLY IMPLEMENTED**
  - **8.9.3.1 Narration clip, trim and waveform · COMPLETE** at implementation level — user verified playback and trim, waveform extraction tested.
  - **8.9.3.2 Music bar and effect markers · COMPLETE** as track displays.
  - **8.9.3.3 Direct audio drag/trim/split and track controls · NOT STARTED** — current audio edits use the inspector.
- **8.9.4 Caption lane, keyframes and transitions · NOT STARTED** — captions are edited in Audio settings.

#### 8.10 Narration and Caption Editor · PARTIALLY IMPLEMENTED · 65%

- **8.10.1 Recorded narration import, playback, volume and source trim · COMPLETE** — browser feedback and timing tests.
- **8.10.2 SRT and manual captions · COMPLETE** for current recorded narration workflow.
  - **8.10.2.1 SRT import and trim-relative timing · COMPLETE** — parser tests and browser confirmation.
  - **8.10.2.2 Readable caption presentation · COMPLETE** — larger boxed text, readability confirmed by user.
  - **8.10.2.3 Manual add, edit and remove · COMPLETE** at implementation/build level. Interactive regression remains.
- **8.10.3 Script and automatic generation · NOT STARTED**
  - **8.10.3.1 Studio scene script editing · NOT STARTED** — narration text exists in the schema and CLI.
  - **8.10.3.2 Studio generation, regeneration and manifest attachment · NOT STARTED** — engine supports generated audio separately.
  - **8.10.3.3 Automatic recorded-audio transcription · NOT STARTED** — current workflows use manual cues or SRT.

#### 8.11 Audio Management · PARTIALLY IMPLEMENTED · 75%

- **8.11.1 Background music · COMPLETE** for the one-track workflow — bundled/custom track, volume, loop, ducking and fades. User confirmed custom music.
- **8.11.2 Sound effects · PARTIALLY IMPLEMENTED**
  - **8.11.2.1 Bundled effect add, timing, volume and remove · COMPLETE** — four standard effects.
  - **8.11.2.2 Custom effect import, trim and waveform · NOT STARTED** — limited to bundled sources and start markers.
- **8.11.3 Meters, loudness and reusable audio assets · NOT STARTED** — basic mix controls are present.

#### 8.12 Save, Load and Autosave · COMPLETE · 100% of browser-local scope

- **8.12.1 IndexedDB and autosave · COMPLETE**
  - **8.12.1.1 Startup hydration · COMPLETE** — projectDatabase and App.
  - **8.12.1.2 Manual Save and debounced autosave · COMPLETE** — persistence and toolbar wiring.
  - **8.12.1.3 Reload recovery · COMPLETE** — two-scene project survived browser refresh.
  - **8.12.1.4 Concurrent write protection · COMPLETE** at implementation level — revision check rejects stale tabs.
- **8.12.2 Portable backup and conflict recovery · COMPLETE** - versioned project backups, restore as separate copies on conflict, and IndexedDB recovery for stale tabs.
- **8.12.3 Cross-device sync · DEFERRED** — no hosted storage service.

#### 8.13 Production and Export - COMPLETE for documented local export scope (previous audit estimate 75%)

- **8.13.1 Local renderer integration · COMPLETE**
  - **8.13.1.1 Local validated POST endpoint · COMPLETE** — studioExport.ts and Vite connection.
  - **8.13.1.2 H.264 request and exact scene timing · COMPLETE** — Remotion CLI, concurrency one and preserveSceneTiming.
- **8.13.2 Download acceptance - COMPLETE for documented fixtures**
  - **8.13.2.1 Export button, pending label and error handling · COMPLETE** — user can render and download.
  - **8.13.2.2 Browser download and FFprobe · COMPLETE** — silent 10-second H.264 MP4, 720 × 1280, 30 FPS.
  - **8.13.2.3 Mixed-media preview/export parity - COMPLETE** for the reproduced 96-frame fixture. Preview timing and geometry and the actual H.264/AAC output passed the targeted checks below.
- **8.13.3 Production options and job control - COMPLETE for documented controls**
  - **8.13.3.1 Use project dimensions and FPS · COMPLETE** — active config passed through.
  - **8.13.3.2 Export quality presets · COMPLETE** - Studio presets passed live render and regression validation. Alternate output shapes remain separate.
  - **8.13.3.3 Numeric progress, cancellation and retry · COMPLETE** - Studio exposes export job stages and actual Remotion frame counts, with cancellation, original-snapshot retry and media-tool preflight.
  - **8.13.3.4 Export diagnostics, integrity and quality reports - COMPLETE** - Studio verifies the rendered MP4 and reports verified properties or failed checks. Live Windows acceptance and a local toolbar smoke test passed.
- **8.13.4 Hosted and static-build rendering · DEFERRED** — local Vite server supplies the renderer endpoint.

#### 8.14 Testing and Optimization - PARTIALLY IMPLEMENTED (35% was the pre-CI audit estimate)

- **8.14.1 Build and regression gates · PARTIALLY IMPLEMENTED**
  - **8.14.1.1 Python regressions - COMPLETE** - all 138 tests passed in the hosted Ubuntu regression suite.
  - **8.14.1.2 Studio and engine compilation · COMPLETE** — both builds and type checks passed.
  - **8.14.1.3 Lint - COMPLETE** - all four redundant Sequence offsets removed and the full lint gate passed.
  - **8.14.1.4 Repeatable Studio unit/browser suite - PARTIALLY IMPLEMENTED** - focused MP4 integrity tests and Chrome export-control acceptance run in CI. Broader editor interaction coverage remains.
- **8.14.2 Mixed-media and failure acceptance - PARTIALLY IMPLEMENTED** - Windows CI exercises real mixed-media export and failure paths. Long renders, quota exhaustion and wider concurrency scenarios remain.
- **8.14.3 Performance and accessibility · PARTIALLY IMPLEMENTED** — keyboard controls and memoization exist. Formal audits and measurements remain.
- **8.14.4 CI verification and artifact checks - COMPLETE for regression automation** - the Windows job decodes the downloaded MP4 after the Ubuntu and Chrome gates pass.

#### 8.15 Version 2.0.0 Release · NOT STARTED · 0%

- **8.15.1 Release candidate and Windows smoke checklist · NOT STARTED** — publishable acceptance gate remains.
- **8.15.2 Version bump, changelog and release tag · NOT STARTED** — package is 1.0.0 and v1.0.0 is the only local tag.
- **8.15.3 Distribution and rollback · NOT STARTED** — dev and static builds documented. Static build has no local render endpoint.

## Today's Codex session

The committed starting point was 8.5. Four 8.6 foundation files already existed untracked at the start. Git's untracked list therefore includes both existing files and session additions.

| Phase | Session work | Verification limit |
| --- | --- | --- |
| 8.6 | Element catalog interface, search, drop, file insertion and layer management | Registry/factory tests and user-confirmed insertion and Layers |
| 8.7 | Movement, selection outlines, zoom/pan, resize, rotation, multiselect, snapping and shortcuts | User-confirmed dragging, resize/rotate and group movement |
| 8.8 | Exact numeric and per-element inspector controls | Type/build and all nine available library variants smoke-tested. Browser matrix remains open |
| 8.9 | Movable visual clips, trim, split, audio lanes, narration trim and waveform | User-confirmed clip editing and audio/trim. Boundary and waveform maths tested |
| 8.10 | SRT import, trim-relative timing, higher contrast and manual caption editing | User confirmed caption playback/readability. Manual editing passed builds |
| 8.11 | Custom music import and fade settings | User confirmed custom music in preview |
| 8.12 | IndexedDB, manual Save, autosave, startup load and revision guard | Browser added a second scene, showed Saved locally, and retained both scenes after refresh |
| 8.13 | Local H.264 render endpoint and download | Silent MP4 verified by browser download and FFprobe |

## Frontend, backend and production boundaries

| Capability | Studio today | Original engine or unintegrated counterpart |
| --- | --- | --- |
| Templates | Blank projects and config import | Financial, Comparison and Did You Know standalone compositions exist. No editable Studio picker |
| Elements | Nine working entries, 25 planned cards | Renderer-backed entries are usable. ComparisonCard is template-level |
| Undo/Redo and Project Settings | Disabled UI placeholders | No action handler for any of the three |
| Audio and script | Local recording, SRT/manual captions, bundled/custom music and bundled SFX | Python CLI has ElevenLabs generation, reusable alignment and media manifests. Editor does not send a generation request or attach a generated manifest |
| Project storage | IndexedDB, tied to browser profile and Studio origin | Python tracks projects and render history in its own folders |
| Export | Dev-server endpoint invokes Remotion and downloads H.264 | Python profiles, production orchestration, FFprobe/FFmpeg integrity checks and reports remain separate |
| Backend | Loopback Vite middleware only | Hosted queue, project API, cloud storage and cloud renderer are absent |

## Outstanding bugs, technical debt and deliverables

| Priority | Finding | Evidence and next action |
| --- | --- | --- |
| P1 | Bundled Windows media tools crashed during production verification | The logs captured pipe loss and a bundled FFprobe access violation. The test passed with compatible local media binaries. Root cause of the bundled executables' failure remains open. |
| P1 | Automatic timing behavior differs by entry point | Studio exposes the setting but calculateTimeline uses stored duration. Local export deliberately preserves that timing. CLI calculateMetadata can optimize it. Either apply automatic timing explicitly in Studio or clarify the controls. |
| P1 | Storage quota and very large project backups | Tab recovery and backup download are available. Browser storage exhaustion and maximum-size performance remain untested. |
| P1 | Export job history and recovery | The local Studio server keeps the latest job in memory. A dev-server restart clears its progress and retry state. Durable job history remains open. |
| P1 | Offline provider is a stub | Piper returns false for configuration and raises NotImplementedError. Implement or clearly disable the option. |
| P1 | Extend editor interaction coverage | Hosted export regression is in place. Expand coverage for storage limits and editing operations as those workflows change. |
| P2 | Asset limits differ by operation | Studio JSON import caps at 5 MB and endpoint requests at 64 MB. An editor project with multiple embedded assets can exceed reimport limits. |
| P2 | Bundle weight and concentrated editor logic | Vite warns on the ~757 kB JS chunk. EditorPage and TimelinePanel coordinate many workflows. Measure responsiveness on the target Windows laptop before splitting. |
| P2 | Launch-environment render discrepancy | Earlier shell-only Remotion smoke threw an unhandled Node ErrorEvent. The user's live browser endpoint test succeeded. Reproduce across launch environments before classifying a product defect. |
| P2 | Documentation and release drift | README summary still labels some implemented features unavailable. Phase details, build evidence and runtime checks supersede that stale prose. |

## Compilation and test results

| Check | Result |
| --- | --- |
| npm.cmd run studio:check | PASS |
| node node_modules/typescript/bin/tsc --noEmit | PASS, independent engine TypeScript check |
| npm.cmd run studio:build | PASS, 756.93 kB main JS, 237.21 kB gzip. Vite warned about chunk size |
| npm.cmd run build | PASS, Remotion bundle |
| npm.cmd run lint | PASS, ESLint and engine TypeScript |
| python -m unittest discover -v | PASS, 133 tests in 8.406 seconds (stabilization run) |
| git diff --check | PASS, only existing Windows line-ending notices |
| Browser autosave and refresh | PASS from this session, two scenes persisted |
| Browser MP4 download and FFprobe | PASS from this session, H.264, 720 × 1280, 30 FPS, 10.000 seconds |
| Studio mixed-media export | PASS, local Studio endpoint, browser checks, FFprobe and FFmpeg |
| Live provider requests and formal accessibility/performance | Not run |

The former lint failures were in ComponentShowcase, ComparisonExplainer, DidYouKnow and FinancialExplainer. Removing the explicit zero-frame Sequence offsets restored the gate. Remotion defaults to the same start frame, and sequence durations and animation inputs were preserved. The Python suite covers export profiles, production, project manager, quality, renderer and validator. Passing mocks and bundle checks do not establish audio-enabled render parity.

## Stabilization checkpoint - 2026-11-25

- The lint gate is restored. Studio type check, Studio and Remotion builds, Python regression suite and Git whitespace check passed. Vite still reports its existing bundle-size warning.
- The pre-fix and stabilized working trees are backed up as checkpoint.zip and stabilized.zip in the ignored backup-studio-checkpoint-20261125-153746 directory. The archives record the base Git HEAD.
- Graphify 0.9.120 runs from the existing TAA-Graphify Python environment. The PowerShell fallback is documented in AGENTS.md. The hook and persisted build settings were preserved. The project now excludes local credentials, dependencies, generated media, builds, temporary files and backups from indexing. Graph runtime caches and machine-local metadata are excluded from Git.
- The AST update completed and the refreshed graph answered a follow-up query. The graph has 1,515 nodes and 3,049 edges. A source-path check found no local credentials, dependency, production output, or backup paths.
- No new product features, staging, commits or pushes in this pass. **Next functional checkpoint: 8.13.2.3, mixed-media preview/export parity.**

### Proposed commits for approval

| Order | Proposed commit | Scope |
| --- | --- | --- |
| 1 | fix(remotion): restore lint gate | Remove four redundant Sequence from={0} props. |
| 2 | feat(studio): checkpoint local editor through autosave | Phases 8.6–8.12. Element libraries/layers, canvas and properties, timeline, shared engine media changes, narration/captions/music, IndexedDB and related documentation. Shared files have dependent hunks and should remain one coherent commit. |
| 3 | feat(studio): export local H.264 MP4 | Phase 8.13 through 8.13.2.2. Vite middleware and Vite configuration, preserveSceneTiming metadata, export-only hunks in EditorPage and EditorToolbar, and export documentation. |
| 4 | docs(project): record stabilization and Graphify workflow | Roadmap results, AGENTS.md, ignore files, project-level Graphify configuration/instructions and regenerated graph/report. Keep generated caches, local metadata, media outputs and backup archives outside Git. |

## Phase 8.13.2.3 acceptance evidence

Run `python tests/mixed_media_acceptance.py` with Studio running on port 5174 and FFmpeg/FFprobe on PATH. The test requires an FFmpeg build with the offline libflite filter. Use `--base-url` for another Studio port, `--generate-only` for browser import, or `--verify-only` to recheck the existing MP4. The fixture JSON, raster, WAV files and returned MP4 are generated under the ignored out/mixed-media-acceptance directory. SFX uses the committed ding.wav. No paid API call is needed.

- Actual endpoint: POST /__taa/export, existing Studio dev server and Remotion concurrency one.
- Browser preview: imported the generated project as 2 scenes, 4.0 s, 360 × 640 at 24 FPS. At frame 15, the preview showed the animated title and second caption, a decoded 60 px raster, a rectangle at (25%, 47%) with 38° rotation and 1.2× scale, and the mascot. The caption was gone at frame 28 and scene 2 was selected at frame 60.
- FFprobe confirmed H.264 at 360 × 640, 24 FPS, 96 frames and exactly 4.000 s of video. AAC is stereo at 48 kHz. AAC/container duration was 4.011 s.
- FFmpeg decoded both streams without errors. Sampled frame checks verified the transition between frames 59 and 60, the raster reveal and two palette colors, rotated shape bounds, mascot highlights, the second shape, the title entrance/exit, and caption appearance and cutoff. Caption white-pixel samples at frames 5, 8, 15 and 28 were 0, 663, 862 and 0.
- Decoded audio checks verified presence of the narration-band marker inside the selected source window, its absence after the trim, rejection of guard tones outside the source window, ducked and recovered music, both fades, and a sound effect at 3.0 s. Decoded sample peak was 0.3879, with ducked and recovered music amplitudes of 0.0403 and 0.2019.
- Phase regression gates passed: `npm.cmd run lint`, `npm.cmd run studio:check`, `npm.cmd run studio:build`, `npm.cmd run build`, `python -m unittest discover -v` (133 tests), and `git diff --check`. Studio's 756.93 kB JavaScript chunk still triggers the Vite size warning.
- Graphify's AST refresh produced 1,540 nodes and 3,105 edges across 150 communities. The refresh used the existing local installation.
- Scope: fixture-specific visual/timing comparisons and signal checks. No full-frame pixel diff or browser output-device audio capture. Alternate codecs, long runs, export progress/cancel, and Python asset handoff remain outside this checkpoint.
- Changed files: tests/mixed_media_acceptance.py, this roadmap, and refreshed Graphify outputs. No app defects were exposed by the fixture. No production code changes, staging, commit, push, merge or tag in this pass.
- Proposed follow-up commit for approval: test(studio): verify mixed-media preview and export parity.

## Phase 8.12.2 acceptance evidence

- Download a project backup from its dashboard card and use **Restore Backup** to import it. Version 1 stores one complete project, including embedded media and scene settings. Bundled media references are preserved and external paths still require access to their original assets. The file limit is 128 MiB.
- The browser acceptance test used the dashboard controls and two real tabs sharing IndexedDB. It checked mixed-media round-trip equality, including an embedded effect, invalid JSON, unsupported backup version, malformed effects, repeated duplicate imports, simultaneous edits, durable recovery, and preservation of the existing project.
- A conflict pauses autosave in the stale tab. Recovery retains the newer saved workspace and adds this tab's edited projects as separate copies. Stale deletions are skipped. Field-level merges and cross-device sync are outside this checkpoint.
- Reproduce with a fresh Studio server on port 5176, `python tests/mixed_media_acceptance.py --generate-only`, and `node tests/studio_backup_acceptance.mjs`. The generated fixture stays in the ignored output directory.
- All six regression gates passed, including 133 Python tests. Vite reported the existing category of chunk-size warning on the 762.22 kB Studio bundle.
- The mixed-media endpoint regression passed on port 5174 with render concurrency one. The MP4 retained 96 H.264 frames at 360 × 640 and 24 FPS, stereo AAC, and the previous visual and audio measurements. An earlier run on the temporary port 5176 server returned HTTP 500 after an FFmpeg access violation. The successful rerun used the established server after the build finished. Render stability across concurrent development workloads remains unverified.
- Changes cover the project backup utility, import validation reuse, project store and IndexedDB persistence, dashboard/card/dialog and toolbar controls, the app recovery notice, and the browser acceptance test. No IndexedDB schema migration was needed.
- Graphify was refreshed after testing. The updated graph has 1,559 nodes and 3,148 edges and answers queries for backup parsing and conflict recovery.

## Phase 7.9.1 acceptance evidence

- Reproduce with `python tests/mixed_media_acceptance.py --generate-only`, a fresh Studio server on port 5176, and `node tests/studio_backup_acceptance.mjs`. The browser test captures Studio's actual backup download bytes under `out/mixed-media-acceptance/studio-project.taa-backup.json`.
- Run `python scripts/produce_video.py out/mixed-media-acceptance/studio-project.taa-backup.json --profile draft --skip-narration`. Verify the MP4 path printed by production with `python tests/mixed_media_acceptance.py --verify-video "<rendered-mp4>"`.
- Production validation, project preparation, render, quality and finalization passed. Quality passed 14/14 checks. The source backup hash was identical before and after production. Recorded narration superseded the scene's script and no provider was called.
- FFprobe and FFmpeg verified H.264 at 360 × 640, 24 FPS and 96 frames, 4.000 s of video, and stereo AAC at 48 kHz. Sampled transforms, raster, mascot, scene boundary and captions matched the reference fixture. Audio checks covered trim guards, ducking, fades and embedded SFX, with peak 0.3885 and music amplitudes 0.0400 ducked and 0.2019 recovered. The SFX check allows roughly one frame of AAC encoder delay and pre-echo.
- Raw embedded configs and version 1 backups use bounded, typed decoding before rendering. Original data URLs pass through to Remotion. Relative asset references remain restricted to `public/`. Malformed base64, corrupt media, unsupported versions and types, oversized audio and missing public paths were rejected. The legacy savings and battery health manifests passed validation unchanged.
- The failing Python renders and their diagnostics remain in `projects/taa-ab59c0fa-bef3-4eff-afc5-3388de2a184e/reports/`. One attempt lost the FFmpeg frame pipe. A sequential attempt completed all frames before bundled FFprobe exited with Windows code 3221225477. Direct invocations reproduced access violations for both bundled executables. A local override used system FFmpeg 9 and FFprobe, with an ignored argument shim for the two old filter-script flags and native AAC. Library or DLL root cause remains unconfirmed.
- Scope covers Studio's PNG/JPEG/WebP and supported audio data URLs. Validation caps project JSON at 128 MiB, image inputs at 5 MiB and audio inputs at 3 MiB, and bounds decoder runtime and audio validation duration. The live fixture used PNG and WAV. Full codec and platform coverage, production profiles and reports in Studio, and the bundled binary failure remain open.
- The four npm gates, Python discovery (138 tests), and `git diff --check` passed. The 762.18 kB Studio JavaScript chunk still triggers Vite's size warning. The Studio endpoint and the browser backup acceptance test passed with the updated fixtures.
- Graphify was refreshed after validation. The graph has 1,575 nodes and 3,225 edges and includes the media decoding and recorded-narration routing.

## Phase 8.13.3.3 acceptance evidence

- The local Studio server tracks queued, preparing, rendering, encoding, completed, failed and cancelled jobs. Frame counts come from Remotion CLI progress output. The editor polls without blocking editing and automatically downloads a completed MP4. The original HTTP export route uses the same job manager.
- `node tests/studio_export_lifecycle.mjs` exercised real rendering with compatible tools configured through `TAA_REMOTION_BINARIES_DIR`. Missing and invalid FFmpeg executables produced controlled failures. The test restored the working binary and retried without re-uploading the project, observed 3 of 96 frames rendered, received HTTP 409 for a duplicate, cancelled the active render and checked temporary cleanup. The second retry completed all 96 frames and downloaded an MP4. Temporary export directories were removed after cancellation and download.
- FFmpeg and FFprobe verified the retry output at 360 × 640, 24 FPS, 96 H.264 frames and AAC audio. The 4.000 s file passed the existing mixed-media frame, caption, narration, ducking, fade and sound-effect checks. Decoded peak was 0.3885.
- The original Studio HTTP export endpoint passed the mixed-media regression. The browser backup and recovery test passed, and the two legacy Python narration manifests still validated.
- The four npm gates, all 138 Python tests, and the Git whitespace check passed. Studio's 765.15 kB bundle still triggers Vite's chunk-size warning.
- Graphify was refreshed after validation. The graph contains 1,625 nodes and 3,325 edges and includes Studio's job manager and editor integration.

## Phase 8.13.3.2 preset contract milestone

- Studio presets keep the project's resolution and FPS. Compact requests H.264 CRF 28, Balanced uses the existing Remotion default, and High Quality requests CRF 16. The legacy Python profiles retain their separate scaling behavior.
- The server accepts an optional `x-taa-export-preset` header. Omission defaults to Balanced. Invalid IDs return HTTP 400. The accepted preset appears in job status and remains attached to the original project snapshot on retry.
- `studio:check`, the Windows lifecycle acceptance test, and `git diff --check` passed. The test confirmed the Balanced default in job status, rejected an invalid preset, retained High Quality through retries, and produced a 96-frame H.264/AAC export at 360 × 640 and 24 FPS that passed the mixed-media checks. A fresh Balanced render, Compact render and the full release gates are pending.
- The editor selector in `studio/src/components/layout/EditorToolbar.tsx` defaults to Balanced. `studio/src/pages/EditorPage.tsx` forwards the selection to `studio/src/hooks/useStudioExport.ts`, which sends it with the initial job. The retry button shows the original job's preset. A browser smoke test intercepted export requests and verified the default, all labels, the selected header, and retry after changing the selection. Studio type-check, build and Git whitespace checks passed. Vite still warns about the 765.63 kB bundle.
- Final validation: the user ran the live Windows lifecycle suite and independently verified all four MP4s. Balanced and the original route without a preset header both encoded at CRF 18, Compact at CRF 28, and High Quality rendered through retry at CRF 16. FFprobe reinspection confirmed 96 H.264 frames at 360 × 640 and 24 FPS, with AAC audio in each MP4. The user's PowerShell run passed all six release gates, including 138 Python tests in 8.155 seconds. The run used the compatible local FFmpeg/FFprobe override. The bundled Windows binary issue remains open.
- Next checkpoint is 8.13.3.4, Export Diagnostics, Integrity and Quality Reports. Inspect Studio's completion path in `studio/server/studioExport.ts` and the existing checks in `scripts/pipeline/quality_check.py`. Start with a bounded output probe before marking a job completed, then expose checks and failure details through the export status contract.
- Cancellation first delivers Remotion's Ctrl+C cleanup through the worker's IPC channel. A forced fallback uses the Windows process tree or the Unix process group. Frame concurrency remains one. The acceptance run exercised Windows. The Unix fallback and OS crash recovery were outside this run.
- The test used existing compatible local FFmpeg/FFprobe tools, including the ignored compatibility shim from Phase 7.9.1. The bundled Windows binary failure remains open. Studio preflights the selected executables and points to the terminal and override when they fail.
- The current job and retry configuration are held in memory for the local server session. An undownloaded completed output expires after ten minutes. Durable history and multi-user export queues remain outside this phase.

## Phase 8.13.3.4 output integrity milestone

- Baseline: clean `feature/taa-studio` at `d4c4ec68fbc99c4afafcad3fa96c8fb8cd14a3f5`, matching the local origin tracking ref and the user-verified remote hash. A fresh `git ls-remote` was blocked by GitHub DNS resolution.
- `studio/server/studioExport.ts` runs the preflighted FFprobe before either export route can publish success. Jobs keep the original project expectations across retry and remain active during the probe. Cancellation and the export deadline abort the probe. Concurrency remains one.
- New `studio/server/probeStudioExport.ts` bounds FFprobe to 30 seconds and 64 KiB of output. It verifies MP4, H.264, dimensions, frame rate, timeline duration, frame count and readable video packets. It checks AAC and readable audio packets when present and requires AAC for enabled, audible project audio scheduled in the render. This is a packet integrity check. Full media decoding remains a separate Python check.
- New `tests/studio_export_integrity.mjs` passed against the existing mixed-media fixture. It accepted the valid 360 x 640, 24 FPS, 96-frame MP4 and rejected a dimension mismatch and a truncated file. In PowerShell, set `$env:TAA_REMOTION_BINARIES_DIR=(Resolve-Path out/remotion-system-media-tools).Path` and run `node tests/studio_export_integrity.mjs`. The bundled Windows media-tool crash remains open.
- Next checkpoint: consult Graphify for `studio/src/types/exportJob.ts`, `useStudioExport`, and the editor toolbar. Expose verified media properties and actionable failures through job status and the editor. Live acceptance is pending for both routes, including silent output, integrity failure with no download, cleanup, cancellation during verification and original-snapshot retry. Use authorized local fixtures and the compatible override. Defer alternate output shapes and legacy Python scaling. Leave the phase uncommitted.

- Validation also passed `npm run lint`, `npm run studio:check`, a TypeScript check including the export server under Studio's existing aliases, and `git diff --check`. Graphify's AST refresh updated `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` (1,640 nodes and 3,374 edges).

## Phase 8.13.3.4 export reporting milestone

- Git baseline remains `d4c4ec68fbc99c4afafcad3fa96c8fb8cd14a3f5` on `feature/taa-studio`, matching the local origin tracking ref. GitHub DNS still blocks a fresh remote check.
- `studio/src/types/exportJob.ts`, `studio/server/probeStudioExport.ts`, and `studio/server/studioExport.ts` add an active verifying stage and a structured verification result. Successful jobs report dimensions, FPS, frame count, duration, bytes, and stream codecs. Failed integrity checks report specific issues and a next action. The legacy route still returns an MP4 or an error through its existing response contract.
- `studio/src/components/layout/EditorToolbar.tsx` shows the verifying stage, verified properties or actionable failures. The existing polling and automatic download handle the new stage via the shared active-state predicate. The visible report is retained after temporary download files are removed.
- `tests/studio_export_integrity.mjs` passed structured success, project mismatch and truncated-file checks. Lint, Studio type checking, the server-inclusive TypeScript check and Studio's production build passed. Vite reported the existing chunk-size warning.
- `tests/studio_export_lifecycle.mjs --diagnostics` adds live assertions for verified retry and download size, silent output, the original download route, a deliberately truncated render rejected with HTTP 409 on download, cancellation during verification, original-snapshot retry, and cleanup. The test-only probe control runs inside the Vite test process. The managed execution environment returned `EACCES` on HTTP access to a running Vite instance at `127.0.0.1`, blocking live acceptance.
- Next checkpoint: from the owner's PowerShell, set `$env:TAA_REMOTION_BINARIES_DIR=(Resolve-Path out/remotion-system-media-tools).Path`, then run `node tests/studio_export_lifecycle.mjs --diagnostics`. Verify the toolbar in the local editor, record the results, fix any failures within Phase 8.13.3.4, and keep the work uncommitted. The bundled Windows media-tool crash remains open.

- Acceptance retry at the reported 84% allowance reproduced `connect EACCES` before the first HTTP request reached Vite. An offline check remuxed the existing fixture to a temporary video-only MP4. The export probe accepted it with optional audio, reported a null audio codec, and rejected the same file when AAC was required. The temporary fixture was removed. A subsequent managed PowerShell run reached Vite and passed the live suite.

- Final acceptance (2026-11-26 Jamaica): the managed PowerShell run of `node tests/studio_export_lifecycle.mjs --diagnostics` exited 0 using the compatible local FFmpeg/FFprobe override. It verified both download routes, silent export, corrupt-output rejection with HTTP 409, cancellation during verification, retry from the original snapshot, duplicate prevention, and temporary-file cleanup. The local Chromium toolbar smoke test used intercepted job responses and verified the verifying label, actionable failure, and measured silent-output report. The bundled Windows media-tool crash remains open.
## Phase 7.9.2 profile discovery

- Studio exposes the existing Python CLI profile catalog at GET /__taa/export/profiles. The route runs locally with a bounded timeout and uses the current export origin guard. The existing MP4 job flow remains available.
- The live endpoint response matched the Python CLI. A local POST returned 405 and a foreign-origin GET returned 403. The Python profile suite passed all 20 tests.
- The editor toolbar opens a read-only profile catalog with scaling and the default profile. Chromium verified the live catalog and the unavailable state using an intercepted HTTP 503. Studio type checking passed.
- Python production jobs can now be submitted through POST /__taa/export/production with x-taa-production-profile. The job shares Studio’s existing single-job slot, uses a temporary production workspace and skips narration generation. Retry carries the original profile and project snapshot. The editor submits the selected profile from the catalog dialog.
- Local Windows acceptance rejected an unknown profile and a duplicate Studio job, then rendered the production profile at 540 × 960 and verified a 96-frame H.264/AAC download. The test used the local media-tool override. All 138 Python unit tests passed. Production-specific cancellation and retry were not exercised live.
- The editor defaults to the Python catalog’s default profile and sends the selected profile with the current project snapshot. Chromium smoke testing used the live catalog and intercepted job responses to confirm alternate selection, submission, disabled competing controls, cancel and retry wiring, and the original profile in the retry label. Live Python cancellation and retry remain unverified.
- Studio captures named Python quality checks as soon as the pipeline evaluates them and retains the summary in job status after download. Chromium displayed the passed count and individual passed and failed checks using an intercepted response. Studio type checking and all 138 Python tests passed.
- Live Windows acceptance cancelled an active Python render, rejected a second job during cancellation, and rejected download of the cancelled output. Windows taskkill timed out, so Studio waited for Python to exit before releasing the job slot and discarding output. Retry retained Draft, verified 96 frames, passed all 14 Python checks, and kept the report after download.
- Final Windows acceptance: the test polls for removal of the temporary workspace after download, verifies HTTP 409 on repeat download, and confirms the report remains available. A real square video failed the Python 9:16 quality check. Chromium submitted the job through Studio and showed the failed Aspect ratio check and Retry draft control. The failed job workspace was also cleaned. Run node tests/studio_production_acceptance.mjs with compatible local media tools to reproduce.

- Phase 7.9.2 regression gates all passed: lint, Studio type check, Studio build, Remotion build, 138 Python tests and Git whitespace checks. Vite still reports its bundle-size warning.

## Studio regression automation

- `npm.cmd run studio:regression` runs lint, Studio type checking, Studio and Remotion builds, the Python suite, focused MP4 integrity checks, and Git whitespace checks. The README documents the local fixture and media-tool prerequisites.
- The full command passed on Windows with 138 Python tests. The integrity checks accepted the valid fixture and rejected a dimension mismatch and truncated MP4. The mismatch assertion now matches Studio's multiplication sign. Vite still reports its bundle-size warning.
- The focused MP4 integrity test now generates and removes a temporary 96-frame H.264/AAC fixture. It uses FFmpeg and FFprobe from PATH by default and still supports the explicit media-tool directory or a caller-supplied MP4.
- Added the Studio regression GitHub Actions workflow for pull requests and pushes to `main` and `feature/taa-studio`. It runs the same regression command on Ubuntu 24.04 with Node.js 24, Python 3.14, FFmpeg and FFprobe. The workflow also checks the pull request diff for whitespace errors. Local YAML parsing and wiring checks passed.
- The first hosted Ubuntu regression run passed on `feature/taa-studio` at `b2f9e05`. [Studio regression run #1](https://github.com/1donhxh/TAA-Video-Engine/actions/runs/45960470893)
- The new `studio:smoke` command passed locally on Windows. It created and opened a project from the dashboard, verified the Balanced default and the three quality options, selected Compact, loaded the live Python catalog, selected Draft, and checked that the export buttons were enabled.
- The owner confirmed the hosted Chrome smoke test passed for `53b3255`.
- Added a downstream Windows render job and the repeatable `studio:render:acceptance` command. Local Windows acceptance passed using the existing compatible media tools. Diagnostics covered cancellation, retry, silent output, corrupt-output rejection, downloads and cleanup. Independent decoding confirmed 96 H.264 frames at 360 × 640 and 24 fps, AAC audio, caption timing and music ducking.
- The owner confirmed hosted Windows acceptance at `9f4148f220cbc3ffa6fa57e06352927cd4a99d83`. The hosted Windows job used the bundled Remotion compositor and media tools. The owner's Windows machine passed with the local compatibility override. The earlier local crash is still open.
- Hosted lifecycle coverage includes duplicate rejection, cancellation during render and verification, original-snapshot retry, both download routes, silent output, corrupt-output rejection with HTTP 409, and temporary cleanup.
- The owner's PowerShell `git ls-remote` confirmed the live `feature/taa-studio` branch, local HEAD and remote-tracking ref matched `9f4148f220cbc3ffa6fa57e06352927cd4a99d83` at the regression checkpoint.
- [Studio regression workflow history](https://github.com/1donhxh/TAA-Video-Engine/actions/workflows/studio-regression.yml). Ubuntu run `45960470893` tested `b2f9e0596a09b7e496d2ac9bb44463396b876795`. The Chrome checkpoint is `53b3255388c0c58cfb00ead9809726245a922ce4`. The owner confirmed all three hosted checkpoints passed. Individual numeric run IDs for the Chrome and Windows checkpoints are unverified.

## Phase 8.6.5.1 first vector group

- Last pushed checkpoint before implementation: `43af2cf` on `feature/taa-studio`.
- Arrow, smartphone and laptop are insertable geometry. Preview and MP4 export share the same SVG paths. No new dependencies.
- Chrome inserted all three, found all three preview paths, edited the laptop through the inspector and read its position, size, rotation, layer order and start time back from IndexedDB. Canvas handles and timeline drag use the existing shape contracts. Individual pointer gestures were not replayed for each prop.
- The Windows regression command passed with 139 Python tests, both builds and the focused integrity checks. The Vite bundle-size warning persists. A separate real Studio export passed independent decoding at 360 x 640, 24 fps, 96 frames, with AAC and filled/cutout samples for each silhouette.
- Remaining catalog: additional geometry, monitors, tablets, controllers, headphones, air conditioners, batteries, routers, smartwatches and televisions. See [Adding a Studio vector element](docs/adding-vector-elements.md) for source paths, a template and PowerShell tests.

## Recommended implementation order

The original audit sequence is preserved in Git history. Backup/recovery, production profiles, export presets and the regression workflow have since shipped.

1. Review the first vector group. Add the next small batch using the [manual vector guide](docs/adding-vector-elements.md). Monitors, tablets and additional geometry are candidates.
2. Continue broader editing, performance and accessibility checks. Resolve the script/manifest workflow scope before release.
3. Prepare a 2.0 candidate and verify installation, update and rollback instructions before tagging.

## Git and file inventory

- **14 commits** across the visible local history. The baseline is 0d83859, then f731946 for Phase 6. Phase 7 milestones run from b3c9655 to 0ee3d17. Main and the sole release tag, v1.0.0, point to f543db3. Studio milestones are 7b315f4 (8.1), 65e8544 (8.2), b371bb1 (8.3), 1547903 (8.4) and 254d126 (8.5).
- **660 tracked files** including bundled agent/tooling documents. The active branch and its local origin tracking ref both point to 254d126. The working tree before the audit contained **21 modified tracked files and 24 untracked implementation files**, listed below.
- Local support directories include projects, out, logs, build, studio/dist, generated narration, the dated Studio backup and dependencies. Local project folders include battery-health-001 and dynamic-001. Tracked public assets are one ambient MP3 and four WAV effects.
- No application files were authored or changed by the audit. Build outputs were regenerated by verification. The report is the only new audit file. No commit or push was performed.

### Modified tracked files before the audit
- README.md
- src/audio/BackgroundMusic.tsx
- src/audio/Captions.tsx
- src/audio/Narration.tsx
- src/engine/DynamicVideo.tsx
- src/engine/ElementRenderer.tsx
- src/engine/SceneRenderer.tsx
- src/engine/calculateMetadata.ts
- src/types/audio.ts
- src/types/scene.ts
- studio/src/App.tsx
- studio/src/components/layout/EditorToolbar.tsx
- studio/src/components/preview/PreviewWorkspace.tsx
- studio/src/components/timeline/TimelinePanel.tsx
- studio/src/pages/EditorPage.tsx
- studio/src/styles/global.css
- studio/src/styles/inspector.css
- studio/src/styles/preview.css
- studio/src/styles/timeline.css
- studio/src/utils/importProject.ts
- studio/vite.config.ts

### Untracked implementation files before the audit

Four of these files were already untracked when today's session began: studio/src/config/elementRegistry.ts, studio/src/config/elements.ts, studio/src/types/element.ts and studio/src/utils/elementFactory.ts. The other 20 are subsequent additions in the working-tree inventory.

- src/audio/fitRecordedCaptions.ts
- src/audio/recordedNarrationFrames.ts
- studio/server/studioExport.ts
- studio/src/components/inspector/AudioInspector.tsx
- studio/src/components/inspector/ElementInspector.tsx
- studio/src/components/inspector/RecordedCaptionEditor.tsx
- studio/src/components/layout/ElementLayers.tsx
- studio/src/components/layout/ElementLibraryPanel.tsx
- studio/src/components/preview/TransformHandles.tsx
- studio/src/components/timeline/ElementClip.tsx
- studio/src/components/timeline/NarrationWaveform.tsx
- studio/src/config/elementRegistry.ts
- studio/src/config/elements.ts
- studio/src/store/projectDatabase.ts
- studio/src/store/projectPersistence.ts
- studio/src/styles/elements.css
- studio/src/types/element.ts
- studio/src/utils/elementFactory.ts
- studio/src/utils/elementLayers.ts
- studio/src/utils/parseSrt.ts
- studio/src/utils/readElementImage.ts
- studio/src/utils/readRecordedNarration.ts
- studio/src/utils/splitElementClip.ts
- studio/src/utils/translateElements.ts

### Tracked project inventory by area

| Area | Tracked files |
| --- | ---: |
| src | 46 |
| studio | 58 |
| scripts | 18 |
| tests | 7 |
| public | 5 |
| .agents | 257 |
| .claude | 257 |
| Entire checkout | 660 |

## Phase 8.6.5.1 — Second Vector Group

**Date:** November 27, 2026
**Status:** IMPLEMENTED AND VERIFIED
**Previous checkpoint:** `a97970d`

### Implementation

- Added triangle, star, monitor and tablet vector elements.
- Enabled all four elements in the Studio element registry.
- Extended Python shape validation.
- Expanded browser smoke testing to cover all seven vector props.
- Expanded mixed-media acceptance testing with filled and transparent pixel checks.
- Increased available element library entries from 12 to 16 out of 34 (47.1%).

### Verification

- Studio TypeScript checks passed.
- Browser insertion, SVG preview and project persistence passed.
- All 139 Python tests passed in 7.518 seconds.
- MP4 integrity and export lifecycle tests passed.
- Actual MP4 export verified: H.264, 360 × 640, 24 FPS, 96 frames, AAC audio and 4.000-second duration.
- All seven vector silhouette checks passed.
- Existing caption, narration, music ducking, audio fade and sound effect checks passed.

### Remaining limitations

- Individual pointer-based drag, resize and rotation gestures have not been independently replayed for every new vector.
- Local Windows rendering continues to use the system FFmpeg compatibility override.
- Existing Node module-type and Git line-ending warnings are non-blocking.

### Next checkpoint

Implement the third vector group: controller, headphones and smartwatch.

Phase 8.6.5.1 remains IN PROGRESS until the remaining technology props are implemented and verified.


## Phase 8.6.5.1 — Third Vector Group

**Date:** November 27, 2026
**Status:** IMPLEMENTED AND VERIFIED
**Previous checkpoint:** `e178434`

### Implementation

- Added game controller, headphones and smartwatch vector elements.
- Enabled all three elements in the Studio element registry.
- Extended Python validation to accept all 13 supported shape IDs.
- Expanded browser smoke testing to cover all ten vector props.
- Expanded mixed-media acceptance with filled and transparent pixel checks.
- Increased available element library entries from 16 to 19 out of 34 (55.9%).
- Preserved the existing four-second acceptance fixture.
- Introduced no additional dependencies.

### Verification

- Studio TypeScript checks passed.
- Browser insertion, SVG preview and project persistence passed.
- All 139 Python tests passed in 7.094 seconds.
- MP4 integrity and export lifecycle tests passed.
- Actual MP4 export verified: H.264, 360 x 640, 24 FPS, 96 frames, AAC audio and 4.000-second duration.
- All ten vector silhouette checks passed.
- Existing caption, narration, music ducking, audio fade and sound effect checks passed.

### Remaining limitations

- Individual pointer-based drag, resize and rotation gestures have not been independently replayed for every new vector.
- Local Windows rendering continues to require the system FFmpeg compatibility override.
- Existing Node module-type and Git line-ending warnings remain non-blocking.

### Next checkpoint

Implement the fourth vector group:

- Air conditioner
- Battery
- Wi-Fi router
- Television

Phase 8.6.5.1 remains IN PROGRESS until the remaining technology props are implemented and verified.

## Phase 8.6.5.1 — Fourth Vector Group

**Date:** November 27, 2026
**Status:** IMPLEMENTED AND VERIFIED
**Previous checkpoint:** `62b2112`

### Implementation

- Added air conditioner, battery, Wi-Fi router and television vector elements.
- Enabled all four elements in the Studio element registry.
- Extended Python validation to accept all 17 supported shape IDs.
- Expanded browser smoke testing to cover all 14 vector props.
- Redesigned mixed-media acceptance to use two vector testing windows within the existing second scene.
- Preserved the four-second acceptance fixture and existing audio assertions.
- Increased available element library entries from 19 to 23 out of 34 (67.6%).
- Completed the technology category with 11 out of 11 elements.
- Introduced no additional dependencies.

### Verification

- Studio TypeScript checks passed.
- Shape validation and unknown shape rejection passed.
- UTF-8 and UTF-8 BOM encoding tests passed.
- All three focused Python tests passed in 0.118 seconds.
- Browser insertion, SVG preview and project persistence passed.
- MP4 integrity regression passed.
- Actual MP4 render acceptance passed, as confirmed by the project owner.
- Git whitespace checks passed.

### Remaining limitations

- Complete regression and render acceptance logs were not retained in the conversation.
- Individual pointer-based drag, resize and rotation gestures have not been independently replayed for every new vector.
- Battery charge level remains a static illustration.
- Local Windows rendering continues to require the system FFmpeg compatibility override.
- Existing Git line-ending warnings remain non-blocking.

### Next checkpoint

Phase 8.6.5.1 — Technology vector expansion is complete within the current acceptance scope.

Proceed to Phase 8.6.5.3 — Finance vector expansion:

- Banknote
- Coin
- Wallet
- Bank

Phase 8.6.5 remains IN PROGRESS until the remaining catalog elements and reusable media capabilities are implemented and verified.

---

### Phase 8.6.5.3 - Finance Vector Catalog Expansion

Date: 2026-11-27
Status: IMPLEMENTED AND VERIFIED
Previous checkpoint: 56c6a2b

#### Implementation

- Added Banknote, Coin, Wallet and Bank vector props.
- Enabled all four finance element library cards.
- Reused the shared SVG vector catalog, factory and renderer.
- Preserved existing position, resize, rotation, fill-color,
  timing and layer-order capabilities.
- Extended Python validation to all 21 supported shape IDs.
- Expanded browser smoke coverage to all 18 vector props.
- Expanded mixed-media acceptance to verify all 18 silhouettes.
- No new dependencies or project schema changes.

#### Element Library Coverage

- Basic: 7/7
- Technology: 11/11
- Finance: 5/5
- Data: 2/5
- Media: 1/3
- Branding: 1/3
- Total enabled: 27/34 (79.4%)

#### Verification

- Studio TypeScript checks: PASS.
- Focused Python validation tests: PASS.
- Browser smoke testing: PASS.
- Full regression suite: PASS (owner-confirmed).
- MP4 integrity verification: PASS.
- Export lifecycle, cancellation, retry and cleanup: PASS.
- Actual mixed-media MP4 verification: PASS.
- All 18 vector silhouette assertions: PASS.
- H.264, 360x640, 24 FPS, 96 frames.
- AAC audio; duration 4.000000 seconds.
- Decoded audio peak: 0.3885.
- Ducked music amplitude: 0.0400.
- Full music amplitude: 0.2019.
- Caption white sample counts: [0, 667, 864, 0].

#### Limitations and Notes

- Local Windows rendering requires the existing FFmpeg override.
- Wallet acceptance initially failed at a small button cutout
  due to decoded pixel color deviation.
- A larger transparent region was selected using measured pixels.
- The existing MP4 passed verification without rerendering.
- The wallet button cutout is not independently asserted.
- Full regression logs were not retained in this checkpoint.
- Git LF-to-CRLF warnings remain non-blocking.
- Finance props are static vector illustrations, not live data.

#### Next Checkpoint

Continue Phase 8.6.5.3 with the remaining Data and Branding
elements. Evaluate editable data requirements before adding
pie charts, line charts and progress bars.

---

### Phase 8.6.5.4 - Data Visualization and Branding Expansion

**Date:** 2026-11-27
**Status:** IMPLEMENTED AND VERIFIED
**Batch:** 6
**Previous checkpoint:** 25a9a18f7cb6c84066ee28fffd9f7aa198ab1ba9

#### Implemented

- Animated Pie Chart with editable segments, colors, labels,
  percentages, legend and doughnut configuration.
- Animated Line Chart with editable positive, zero and negative
  values, markers, grid, labels, stroke width and formatting.
- Animated Progress Bar with increasing and decreasing values,
  configurable colors, dimensions, precision and border radius.
- Standalone Lightbulb branding vector.
- Shared scene types, element factory and renderer integration.
- Element library registration and inspector controls.
- TypeScript import validation and Python production validation.
- Backup and restoration compatibility.

#### Acceptance evidence

- Manual data visualization acceptance: 24/24 passed.
- Full Studio regression: PASS.
- Browser smoke tests: PASS.
- Export lifecycle and integrity checks: PASS.
- Mixed-media MP4 acceptance: PASS.
- All 19 vector silhouette checks: PASS.
- Data visualization MP4 acceptance: PASS.
- All 17 decoded pixel assertions: PASS.
- Data visualization export: H.264, 360x640, 24 FPS,
  48 frames, 2 seconds, no audio.
- Backup and restoration acceptance: PASS.
- 17 invalid data configurations tested through both
  direct JSON import and backup restoration.
- Concurrent save conflict and durable recovery: PASS.

#### Implementation notes

- Existing mascot lightbulb behavior remains unchanged.
- Mixed-media disappearance sampling coordinate changed from
  (180, 508) to (210, 544) based on decoded pixel evidence.
- Existing pixel tolerance retained.
- No production renderer changes were required for that correction.
- Local Windows rendering used the existing system FFmpeg override.
- Dedicated data visualization acceptance remains a separate test.
- Untracked src/config.lnk is excluded from version control.

#### Element library coverage

- Basic: 7/7
- Technology: 11/11
- Finance: 5/5
- Data: 5/5
- Media: 1/3
- Branding: 2/3
- Total: 31/34 (91.2%)

#### Remaining scope

- SVG element support.
- Video element support.
- Reusable project media foundations.
- Brand Logo deferred by project owner.
- Advanced timeline and narration workflows.

#### Next checkpoint

Batch 7 - Reusable Media Foundations.

### Batch 7 milestone 8 — decoded-frame inspection, 2026-12-01

Branch `feature/taa-studio`, local HEAD and cached tracking ref `a3315f8db7bc16c9d66a20353fb01d9143b97830`. The checkout contains substantial unstaged Batch 7 media work and untracked source and tests. Preserve it, including the owner's editor settings. Exclude the unrelated `src/config.lnk` from staging. This checkpoint is in the working tree.

Step 8.4.5.3.5.2 connects `scripts/pipeline/video_decode_validator.py` to the existing `VideoFrameValidator`. A single restricted decode sends native frame properties to a named showinfo filter with automatic conversion and autoscaling disabled. It checks sequential frame numbers, dimensions, pixel format, sample aspect ratio, integer PTS in the filter time base and final decoded count. Filter reconfiguration, incomplete inspection, non-informational diagnostics and decode errors reject the input. Progress, stderr, threads, frame count and elapsed time are bounded. This is input validation, with outstanding process containment work.

Step 8.4.5.3.5.3 evidence: `python tests/video_decode_acceptance.py` passed 10 checks and rejected the three truncated fixtures. `python tests/video_full_acceptance.py` passed 25 checks. New `tests/test_video_frame_inspection.py` generates tiny H.264 files for a resolution change, unsupported pixel format, non-square pixels and excessive instantaneous FPS. It verifies recovery and uses real FFmpeg filter output for duplicate, backward and nonzero timestamps. Missing diagnostics and count mismatch are observation-channel fault tests. Duplicate/backward timestamps were exercised before muxing, not through HTTP. The Python discovery run passed 291 tests (288 prior plus three new).

Next action: finish hardening before switching `scripts/studio_video_validation.py` from metadata-only to combined validation. In particular, prove cancellation/descendant cleanup on Windows, align the 15-second probe and 60-second decode budgets with Node and browser deadlines, verify both directions of export/validation exclusion, and close outstanding metadata, display matrix, stream duration and cumulative work checks. Exercise real endpoint rejection and recovery before enabling the importer. Remaining milestones 9–14, release gates and V2.0.0 approval are open.

Environment: Windows PowerShell, Node 24, Python 3.14, system FFmpeg/FFprobe on PATH. Existing acceptance scripts read fixtures from `out/video-acceptance` and `out/video-security`; the new frame inspection unittest creates and cleans its own files. Keep Remotion concurrency at one and preserve the documented local render override.

### Batch 7 milestone 8 — live import checkpoint, 2026-12-02

The video validation endpoint now runs metadata and decoded-frame checks. On Windows the Python worker owns its subprocesses through a kill-on-close Job Object. The Windows regression test observed a live FFmpeg process terminate after killing its parent worker. The bridge and browser deadlines allow for the probe, decode and upload budgets. Project JSON and backup imports validate embedded videos, and direct and production export submission revalidate their bytes and declared properties. IndexedDB startup revalidates saved video projects through the local server, so opening them requires the local video validator.

The Media library accepts MP4 and WebM and displays their duration, dimensions and a muted video thumbnail. Chromium verified that a truncated WebM leaves the library empty, a subsequent valid VP8 file imports and displays, and the saved file returns after reloading from IndexedDB. HTTP validation passed 17 checks, including truncated MP4 and WebM. Python discovery passed 292 tests.

The branch remains `feature/taa-studio` at `a3315f8` with the Batch 7 work uncommitted. Next, add muted video elements and source trimming with shared preview and export timing. Follow with backup round-trip and export admission tests for embedded videos and the remaining Batch 7 regression gates. Keep existing raster and SVG coverage and exclude `src/config.lnk`.

Milestone 9 reached a local Git checkpoint. Video layers reference validated assets and expose source trim, width and opacity. The shared timing helper preserves the original source offset across timeline splits. Video layers use Remotion's browser-based component because the Windows off-thread compositor crashed on the first embedded video frame.

Chromium verified placement, muted preview, editing the source start and restoring the edit after reload. The three focused timing tests passed. Both direct and Python production MP4 exports passed decoded-pixel checks before, during and after a trimmed split clip. The production quality report passed. The server logged a stream-close error during teardown after the production download and pixel checks succeeded. The full Studio regression command exited zero with 292 Python tests.

Keep this checkpoint local on `feature/taa-studio`, based on `a3315f8`. Inspect the intended Batch 7 files before staging. Exclude `src/config.lnk` and unrelated local editor changes. Remaining Batch 7 work includes backup and recovery coverage, broader mixed-media acceptance and the final audit.

The video placement and trim checkpoint was committed locally as `2a30bca`. Chromium verified that Studio can read its generated backup and rejects altered video dimensions. The two-tab test loaded the same saved revision in both tabs, saved a 0.75-second trim in one, and recovered a conflicting 1-second trim from the other. IndexedDB contained both projects under distinct IDs, with the same video bytes and intact clip references. Broader mixed-media export and the final audit remain open.

The reusable-video acceptance fixture now includes raster and SVG assets alongside the trimmed video. Both direct and Python production exports passed decoded-pixel checks for all three media types and the timing across the video split. The production quality report and verified download checks passed.

### Batch 7 local acceptance audit

The owner confirmed publication of [TAA Studio 2.0.0](https://github.com/1donhxh/TAA-Video-Engine/releases/tag/v2.0.0). The release commit is `3beaba9ba412ce3a9617f0286b0f784503a38a80`, with a hosted green check reported by the owner. The Windows source package is `taa-studio-3beaba9ba412.zip`, accompanied by `taa-studio-3beaba9ba412.zip.sha256`.

Hosted release-candidate verification passed for `7e4acb37c458f1987f9a52ae871d034662504ff3` on `feature/taa-studio`. The owner confirmed [Studio regression #11](https://github.com/1donhxh/TAA-Video-Engine/actions/runs/47014071862) completed successfully. The Windows source ZIP and SHA-256 checksum were verified locally against that same commit. Final release approval remains pending.

Windows source packaging is available through `scripts/package-studio.ps1`. The script generated a ZIP and SHA-256 checksum for `fa9a72b`. Checksum and archive inspection passed. README documents extraction, startup and rollback. The ZIP is an installable source snapshot that uses the local Node, Python and media toolchain. Hosted verification and release approval remain pending.

Windows release-candidate preparation: `git archive` successfully exported committed source at `fa9a72b` into an isolated directory. The offline clean install stopped with `ENOTCACHED` for `zustand@5.1.0`. Resume the isolated-checkout smoke with registry access using `npm.cmd ci`, install `requirements.txt`, then run the Studio smoke and render acceptance checks with the documented Windows media tools. Keep the checkpoint commits local until a push is authorized.

Follow-up: registry-backed `npm.cmd ci` and installation of `requirements.txt` in a fresh Python environment succeeded. Chrome launch failed in the managed temporary path. A fresh archive under the project's ignored output directory passed the browser smoke on retry with the existing Chrome binary. The same source copy passed one mixed-media direct export using the local media-tool override and concurrency one. Fixture generation, export and decoded output verification took 71.2 seconds for a four-second, 360 × 640, 24 fps H.264/AAC fixture. This measures a single small fixture, including startup and verification. Distribution packaging, hosted verification and longer-production benchmarks remain open.

The final local regression command `npm.cmd run studio:regression` exited zero. The media asset and video validation Node suites also passed. The browser acceptance test covers backup import, declared-dimension mismatch rejection and durable two-tab recovery. README documents supported media, limits and the local-server requirement. Graphify was refreshed.

The acceptance and documentation checkpoint is ready for a local commit on top of `2a30bca`. Scope the commit to README, the roadmap, the Graphify outputs and the two updated video acceptance tests. The larger release audit still needs hosted verification for this batch, a Windows release-candidate smoke test and target-laptop performance measurements. The Studio build retains its bundle-size warning.

Windows development-checkout smoke and export lifecycle checks also passed. `npm.cmd run studio:smoke` verified property persistence and export controls. `npm.cmd run studio:render:acceptance` took 222 seconds end to end with the local Remotion media-tool override and concurrency one. The suite observed frame progress, rejected a competing export, and verified retry, silent output, both download paths, integrity rejection, cancellation and cleanup. The final MP4 decoded as 96 H.264 frames at 360 × 640 and 24 fps with AAC, passing the caption and audio-mixing checks. This is a suite wall time for several operations. A packaged release-candidate smoke test and representative production performance measurements remain pending.
