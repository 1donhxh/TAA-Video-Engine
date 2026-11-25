
# The Animated Answer Video Engine

**Current Stable Release:** Version 1.0.0  
**In Development:** Version 2.0.0 — TAA Studio

A modular, JSON-driven motion graphics video production engine and visual video editor designed to create educational short-form videos for YouTube Shorts, TikTok and Instagram Reels.

---

## Overview

The Animated Answer Video Engine combines reusable motion graphics components, automated narration, synchronized captions and automated video rendering into a unified production pipeline.

TAA Studio extends the original engine with a browser-based visual video editor designed to simplify video creation without requiring users to manually edit JSON configuration files.

The project prioritizes educational quality, consistent branding, modular architecture and efficient video production.

## Features

### Video Production Engine

- Reusable animated motion graphics components
- Custom animated brand mascot
- JSON-driven scene composition
- Reusable video templates
- Automated text-to-speech narration
- Narration caching
- Word-synchronized captions
- Automatic scene duration optimization
- Background music with audio ducking
- Sound effects
- Configuration and asset validation
- Project lifecycle management
- Automated video rendering
- Resolution-independent export profiles
- Technical quality assurance
- Single-command production pipeline
- Automated production reports

### TAA Studio

- Browser-based visual editor
- Responsive editor interface
- Project management dashboard
- Project creation and duplication
- Project renaming and deletion
- JSON configuration importing
- Project searching and sorting
- Grid and list dashboard views
- Scene management
- Drag-and-drop scene reordering
- Scene properties inspector
- Scene duration and timing controls
- Custom scene backgrounds
- Background-aware scene thumbnails
- Timeline visualization
- Timeline zoom controls
- Keyboard scene navigation
- Fullscreen preview workspace
- Unsaved changes indicator

## Technology Stack

### Video Production Engine

- Remotion
- React
- TypeScript
- Python
- Node.js
- FFmpeg
- FFprobe
- ElevenLabs API

### TAA Studio

- React
- TypeScript
- Vite
- Zustand
- Remotion Player
- Lucide React
- CSS

### Version Control

- Git
- GitHub

## System Requirements

The engine is designed to support computers with limited hardware resources.

### Required Software

- Compatible Node.js installation
- npm
- Python
- FFmpeg
- FFprobe
- Git
- Modern web browser

### Recommended Hardware

- 8 GB RAM or more
- Quad-core processor or better
- Sufficient storage for generated audio and video files

Default rendering concurrency is limited to one to reduce memory and CPU usage.

Higher-resolution exports may require additional rendering time and system resources.

## Installation

### 1. Clone the Repository

Clone the repository from GitHub and open the project directory in your preferred development environment.

### 2. Install JavaScript Dependencies

```bash
npm install
```

### 3. Install Python Dependencies

```bash
python -m pip install -r requirements.txt
```

### 4. Configure FFmpeg

Ensure FFmpeg and FFprobe are installed and available through your system PATH.

Verify installation:

```bash
ffmpeg -version
ffprobe -version
```

### 5. Configure Environment Variables

Create a `.env` file using `.env.example` as a reference.

Configure the required narration provider credentials and settings.

Never commit API credentials or other sensitive environment variables to version control.

## Development

### Remotion Studio

Launch the original Remotion development environment:

```bash
npm run dev
```

The development server provides access to the original video compositions, reusable components and dynamic video engine.

### TAA Studio

Launch the visual video editor:

```bash
npm run studio:dev
```

Open the following address in your browser:

```text
http://127.0.0.1:5173
```

### Build TAA Studio

```bash
npm run studio:build
```

### Preview the Production Build

```bash
npm run studio:preview
```

### Windows PowerShell

If PowerShell script execution is restricted, use `npm.cmd` or `npx.cmd` instead.

For example:

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run studio:dev
npm.cmd run studio:build
```

## Project Architecture

```text
src/
    animations/
    audio/
    components/
    config/
    data/
        videos/
        captions/
    engine/
    scenes/
    templates/
    types/
    Composition.tsx
    Root.tsx
    index.ts

studio/
    server/
    src/
        components/
            canvas/
            dashboard/
            inspector/
            layout/
            library/
            preview/
            timeline/
            ui/
        config/
        hooks/
        pages/
        services/
        store/
        styles/
        types/
        utils/
        App.tsx
        main.tsx
    index.html
    tsconfig.json
    vite.config.ts

scripts/
    pipeline/
    providers/
    generate_narration.py
    produce_video.py

public/
    audio/
        narration/
        music/
        sfx/
    fonts/
    images/

projects/
tests/
logs/
out/

.env.example
.gitignore
package.json
requirements.txt
tsconfig.json
README.md
```

Some directories are reserved for future development or generated production assets and may not appear in a fresh repository clone.

## Architecture Overview

### Video Production Engine

The original video engine is responsible for:

- Reading JSON video configurations
- Rendering reusable visual components
- Composing scenes
- Calculating video timelines
- Optimizing scene durations
- Synchronizing narration and captions
- Mixing background music and sound effects
- Producing final video compositions

### Production Pipeline

The Python production pipeline is responsible for:

- Configuration validation
- Asset validation
- Narration generation
- Narration manifest validation
- Project lifecycle management
- Rendering orchestration
- Export profile management
- Technical quality checks
- Production report generation

### TAA Studio

TAA Studio provides a visual interface for creating and modifying video configurations.

The Studio is designed to integrate with the existing video engine rather than replace it.

React manages the user interface, Zustand manages application state, and Vite provides the development and build environment.

Remotion Player is included for the upcoming live video preview functionality.

## Video Production Workflow

The automated production workflow consists of the following stages:

1. Create a JSON video configuration.
2. Validate the configuration and required assets.
3. Create or load the production project.
4. Generate or reuse narration.
5. Validate the narration manifest.
6. Optimize scene timing.
7. Render the video.
8. Perform technical quality checks.
9. Generate production reports.
10. Perform manual visual and content inspection.

## Production Commands

### Render a Draft Video

```bash
python scripts/produce_video.py src/data/videos/battery-health.json --profile draft
```

### Render a Full HD Video

```bash
python scripts/produce_video.py src/data/videos/battery-health.json --profile production
```

### Render a Premium Video

```bash
python scripts/produce_video.py src/data/videos/battery-health.json --profile premium
```

### Reuse Existing Validated Narration

```bash
python scripts/produce_video.py src/data/videos/battery-health.json --profile production --skip-narration
```

The `--skip-narration` option requires an existing valid narration manifest and associated audio assets when narration is enabled.

## Export Profiles

| Profile | Default Resolution | Scale | Default FPS |
|---|---|---|---|
| Draft | 720 × 1280 | 1.0x | 30 |
| Production | 1080 × 1920 | 1.5x | 30 |
| Premium | 1440 × 2560 | 2.0x | 30 |

All export profiles use H.264 video encoding and MP4 containers.

The listed resolutions are based on the default 720 × 1280 video configuration.

Actual output dimensions depend on the configured base resolution and selected export profile.

The default production profile is `production`.

Default rendering concurrency is one.

## Narration and Audio

### Narration Providers

The narration architecture supports interchangeable text-to-speech providers.

| Provider | Status |
|---|---|
| ElevenLabs | Implemented |
| Piper | Planned / Incomplete |

### Narration Features

- Scene-based narration generation
- Narration caching
- Audio duration measurement
- Narration manifest generation
- Character-level timestamp retrieval
- Word-synchronized captions
- Automatic scene duration optimization
- Narration configuration validation

### Audio Features

- Background music
- Configurable audio volume
- Background music ducking
- Audio fade-in and fade-out
- Background music looping
- Scene-based sound effects

Commercial narration usage depends on the selected provider's licensing terms and subscription conditions.

## Project Management

Production projects are managed independently through the Python production pipeline.

### List Projects

```bash
python scripts/pipeline/project_manager.py list
```

### Inspect a Project

```bash
python scripts/pipeline/project_manager.py info battery-health-001
```

### Project Lifecycle

Production projects support the following lifecycle statuses:

- Draft
- Validated
- Narration Ready
- Rendering
- Rendered
- Quality Checked
- Completed
- Failed

Production projects maintain configuration files, metadata, rendering history, exported videos and quality reports.

TAA Studio currently maintains its own in-memory project state. Integration with permanent production project storage will be implemented in a later phase.

## TAA Studio

TAA Studio is the visual editing environment for The Animated Answer Video Engine.

Its objective is to provide an efficient workflow for creating educational motion graphics videos without requiring manual JSON editing.

### Editor Layout

The editor consists of five primary workspaces:

| Workspace | Purpose |
|---|---|
| Toolbar | Project information and editor actions |
| Scene Sidebar | Scene creation, selection and organization |
| Preview Workspace | Visual scene preview |
| Properties Inspector | Scene configuration and editing |
| Timeline | Scene sequencing and duration visualization |

Some toolbar and playback controls remain disabled until their corresponding development phases are implemented.

## TAA Studio — Project Dashboard

The project dashboard provides an interface for managing video projects.

### Implemented Features

- Create new projects
- Import existing JSON video configurations
- Open projects
- Rename projects
- Duplicate projects
- Delete projects
- Search projects
- Sort projects
- Grid view
- List view
- Project duration information
- Scene count information
- Project status indicators

### Current Limitations

Projects are currently stored in application memory.

Refreshing or closing the application may result in the loss of unsaved projects.

Permanent storage, project recovery and autosave will be implemented in Phase 8.12.

## TAA Studio — Scene Management

Phase 8.4 introduces the scene management interface for the TAA Studio visual video editor.

### Scene Operations

- Scene creation
- Scene duplication
- Scene deletion with confirmation
- Final-scene deletion protection
- Scene reordering through action menus
- Native drag-and-drop scene reordering
- Independent scene identifiers
- Scene selection management
- Keyboard navigation
- Automatic selection scrolling
- Sidebar and timeline synchronization

### Scene Timing

- Scene duration editing
- Scene duration validation
- Automatic timing mode
- Fixed timing mode
- Minimum scene duration configuration
- Narration padding configuration
- Video duration budget
- Warnings when the configured duration exceeds 60 seconds

Fixed timing preserves the configured duration as a baseline. The production engine may extend a scene when necessary to accommodate narration or visual animations.

The duration budget currently represents configured scene durations rather than final narration-optimized durations.

### Background Configuration

- Project background inheritance
- Custom scene background overrides
- Solid backgrounds
- Grid backgrounds
- Background color customization
- Grid color customization
- Grid spacing configuration
- Grid opacity configuration
- Background reset functionality
- Immediate background preview updates

### Enhanced Scene Sidebar

- Background-aware scene thumbnails
- Scene numbering
- Scene duration information
- Scene start and end timestamps
- Visual element counts
- Narration indicators
- Sound effect indicators
- Timing mode indicators
- Selected-scene highlighting
- Drag-and-drop scene organization

### Current Limitations

- Preview displays placeholder scene content.
- Scene thumbnails represent configured backgrounds rather than rendered video frames.
- Timeline uses configured scene durations.
- Narration optimization is handled by the production engine.
- Native drag-and-drop is primarily designed for desktop browsers.
- Project changes are stored in memory.
- Permanent saving and exporting will be connected in later development phases.

## Testing

### Python Regression Tests

Run the Python regression suite:

```bash
python -m unittest discover -s tests -v
```

The automated test suite covers:

- Configuration validation
- Asset validation
- Narration manifest validation
- Property validation
- Project management
- Rendering orchestration
- Technical quality checks
- Export profiles
- Production pipeline execution

### Video Engine TypeScript Validation

```bash
npx tsc --noEmit
```

### TAA Studio TypeScript Validation

```bash
npm run studio:check
```

### TAA Studio Production Build

```bash
npm run studio:build
```

### End-to-End Production Testing

```bash
python scripts/produce_video.py src/data/videos/dynamic-example.json --profile draft --skip-narration
```

This command requires previously generated and validated narration assets.

### Manual Regression Testing

Manual testing is required to verify:

- Project dashboard functionality
- Scene creation and duplication
- Scene deletion protection
- Scene reordering
- Keyboard navigation
- Scene selection synchronization
- Timing controls
- Background customization
- Timeline behavior
- Preview workspace behavior
- Responsive interface behavior
- Visual presentation
- Audio and caption synchronization

## Quality Assurance

The production engine supports automated technical checks for:

- Video resolution
- Aspect ratio
- Frame rate
- Video duration limits
- Video codec
- Audio codec
- Audio stream availability
- Audio sample rate
- Pixel format
- Media decoding integrity

### Default Production Standards

| Property | Standard |
|---|---|
| Aspect Ratio | 9:16 |
| Video Codec | H.264 |
| Audio Codec | AAC |
| Container | MP4 |
| Default Frame Rate | 30 FPS |
| Minimum Duration | 1 second |
| Maximum Duration | 60 seconds |
| Minimum Audio Sample Rate | 44.1 kHz |

The 60-second duration limit is an internal production standard rather than a universal social media platform restriction.

### Manual Quality Assurance

Manual inspection remains necessary to verify:

- Visual presentation
- Educational accuracy
- Factual accuracy
- Caption synchronization
- Text readability
- Animation quality
- Scene transitions
- Audio balance
- Brand consistency
- Overall viewer experience

Passing automated technical checks does not guarantee that a video meets editorial or educational quality standards.

## Security and Configuration

- API credentials are stored in environment variables.
- Sensitive environment files are excluded from version control.
- Configuration files are validated before production.
- Asset paths are validated before rendering.
- Generated production files are excluded from version control where configured.
- API credentials must never be embedded directly in source code.

## Known Limitations

### Video Production Engine

- Automatic text overlap detection is unavailable.
- Audio loudness normalization and validation are not implemented.
- Offline narration support is incomplete.
- Automated factual verification is unavailable.
- Social media publishing is manual.
- Commercial narration usage depends on the TTS provider's licensing terms.

### TAA Studio

- Live Remotion playback is not yet connected.
- Visual element editing is not yet implemented.
- Canvas-based element manipulation is unavailable.
- Interactive timeline scrubbing is not yet implemented.
- Narration and caption editing are not yet implemented.
- Audio management controls are incomplete.
- Permanent project saving is unavailable.
- Autosave and project recovery are unavailable.
- Studio-based production and exporting are not yet implemented.
- Backend integration is planned for a later phase.

## Development Roadmap

### Version 1.0.0 — Video Production Engine

- [x] Phase 1 — Project Foundation
- [x] Phase 2 — Brand and Design System
- [x] Phase 3 — Motion Graphics Components
- [x] Phase 4 — Video Templates
- [x] Phase 5 — Dynamic Video Engine
- [x] Phase 6 — Audio and Synchronization
- [x] Phase 7 — Production Automation

### Version 2.0.0 — TAA Studio (In Development)

- [ ] Phase 8 — Visual Video Editor
    - [x] 8.1 — Architecture and Setup
    - [x] 8.2 — Main Interface and Layout
    - [x] 8.3 — Project Dashboard
    - [ ] 8.4 — Scene Management (Final Testing)
    - [ ] 8.5 — Live Remotion Preview
    - [ ] 8.6 — Visual Element Library
    - [ ] 8.7 — Drag-and-Drop Canvas
    - [ ] 8.8 — Element Properties Inspector
    - [ ] 8.9 — Interactive Timeline
    - [ ] 8.10 — Narration and Caption Editor
    - [ ] 8.11 — Audio Management
    - [ ] 8.12 — Save, Load and Autosave
    - [ ] 8.13 — Production and Export
    - [ ] 8.14 — Testing and Optimization
    - [ ] 8.15 — Version 2.0.0 Release

### Phase 8.4 — Scene Management Progress

- [x] 8.4.1 — Scene Store and Data Model
- [x] 8.4.2 — Add New Scenes
- [x] 8.4.3 — Duplicate Scenes
- [x] 8.4.4 — Delete Scenes
- [x] 8.4.5 — Reorder Scenes
- [x] 8.4.6 — Scene Selection Management
- [x] 8.4.7 — Scene Duration and Timing
- [x] 8.4.8 — Scene Background Configuration
- [x] 8.4.9 — Scene Sidebar Improvements
- [ ] 8.4.10 — Regression Testing and Git Commit

## Version History

### Version 1.0.0

Initial stable release of The Animated Answer Video Engine.

Includes:

- Modular motion graphics components
- Dynamic JSON-driven video composition
- Automated narration generation
- Synchronized captions
- Audio management
- Production project management
- Automated rendering
- Technical quality assurance
- Single-command production pipeline

### Version 2.0.0 — In Development

Introduces TAA Studio, a browser-based visual video editing environment built on top of the existing production engine.

The original video production engine remains independently usable throughout Studio development.

## Development Philosophy

The Animated Answer Video Engine is designed around the following principles:

- Educational quality over content quantity
- Consistent visual branding
- Reusable motion graphics components
- Modular and maintainable architecture
- Efficient resource utilization
- Reliable production workflows
- Human editorial oversight
- Progressive automation
- Continuous testing and improvement

The objective is to simplify the production of high-quality educational videos rather than generate mass-produced content.

## Project Purpose

The Animated Answer Video Engine supports the creation of educational and informative short-form videos for The Animated Answer.

The long-term objective is to provide a unified visual editing and automated production environment that transforms educational ideas into polished motion graphics videos.

## License

UNLICENSED.

No permission to copy, distribute or modify this project's proprietary source code is granted except where explicitly authorized.

Third-party dependencies and services remain subject to their respective licensing terms.

---

**The Animated Answer Video Engine**

Built for educational storytelling through motion graphics.
