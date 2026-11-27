# Adding a Studio vector element

Open the repository root in VS Code. The arrow, smartphone (`phone`) and laptop demonstrate the complete path from a library card to a rendered MP4. The arrow points right at zero degrees. Set Rotation to 90, 180 or -90 degrees for down, left or up.

## Model and rendering

Each prop is an ordinary scene element with `type: "shape"` and a stable `shape` ID. Projects store that ID, dimensions, fill and the usual layer properties. The artwork lives once in the source tree. Studio preview and Remotion export both draw it through the same renderer. The SVG path uses even-odd filling so screen openings show the underlying scene. Width and height can stretch independently. Keep the path silhouette legible at thumbnail size.

## Add one prop

1. In `src/config/vectorShapes.ts`, add the ID, default dimensions, and an original SVG path. Coordinates run from zero to the default width and height. For example, this triangle uses the same template:

   ```ts
   triangle: {
     width: 160, height: 140,
     path: "M80 0 L160 140 H0 Z",
   },
   ```

2. In `studio/src/types/element.ts`, confirm the ID is in the appropriate library union. In `studio/src/config/elementRegistry.ts`, configure its label, category, search keywords and icon, then pass `true, VECTOR_CAPABILITIES` to its definition. Icon keys map to Lucide components in `studio/src/components/layout/ElementLibraryPanel.tsx`. Use an existing icon where it fits.
3. Add the same ID to `VALID_SHAPES` in `scripts/pipeline/property_validator.py`. Studio backup import uses `studio/src/utils/importProject.ts` and `studio/src/utils/projectBackup.ts`. The existing shape discriminator carries these props through import and export.
4. For a single-fill path, the shared type in `src/types/scene.ts`, factory in `studio/src/utils/elementFactory.ts`, and renderer in `src/engine/ElementRenderer.tsx` already consume the catalog. The factory assigns a unique ID and layer defaults. `studio/src/components/inspector/ElementInspector.tsx` supplies position, scale, rotation, size, fill, timing and layer fields. If adding a second editable color or other new property, define an optional typed field, a legacy default, renderer behavior, inspector control and validation together.
5. In `tests/test_validator.py`, include the ID in the positive validator cases and retain the unknown-ID rejection. In `tests/studio_browser_smoke.mjs`, exercise the new card, preview and persisted edits. In `tests/mixed_media_acceptance.py`, place a small fixture instance at a clear location and sample both its fill and negative space in a decoded frame. For a new geometry or transform behavior, also exercise drag, resize, rotate, layer ordering, and timeline edits in Studio.

## Existing editing contracts

| Operation | Source |
| --- | --- |
| Insertion and selection | `studio/src/pages/EditorPage.tsx` |
| Canvas movement and handles | `studio/src/components/preview/PreviewWorkspace.tsx`, `studio/src/components/preview/TransformHandles.tsx` |
| Layer commands | `studio/src/components/layout/ElementLayers.tsx`, `studio/src/utils/elementLayers.ts` |
| Timeline and clip timing | `studio/src/components/timeline/TimelinePanel.tsx`, `studio/src/components/timeline/ElementClip.tsx` |
| Autosave and IndexedDB | `studio/src/store/projectPersistence.ts`, `studio/src/store/projectDatabase.ts` |

## PowerShell verification

Run each command from the project root and check its exit status before proceeding.

```powershell
python -m unittest tests.test_validator.TestVideoValidator.test_vector_shape_ids
npm.cmd run studio:smoke
npm.cmd run studio:regression

# Owner's Windows compatibility setup for an actual MP4 render
$env:TAA_REMOTION_BINARIES_DIR = (Resolve-Path out/remotion-system-media-tools).Path
$env:TAA_SYSTEM_FFMPEG = (Get-Command ffmpeg.exe).Source
npm.cmd run studio:render:acceptance
```

Keep render concurrency at one. Update `DEVELOPMENT_ROADMAP.md` with measured results and run `graphify update .` after source changes.
