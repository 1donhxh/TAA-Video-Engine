# The Animated Answer Video Engine

**Version 1.0.0**

A modular, JSON-driven motion graphics video production engine designed to create educational short-form videos for YouTube Shorts, TikTok and Instagram Reels.

## Features

- Reusable animated motion graphics components
- Custom animated brand mascot
- JSON-driven scene composition
- Automated text-to-speech narration
- Narration caching
- Word-synchronized captions
- Automatic scene duration optimization
- Background music with audio ducking
- Sound effects
- Configuration and asset validation
- Project lifecycle management
- Automated video rendering
- Technical quality assurance
- Single-command production pipeline

## Technology Stack

- Remotion
- React
- TypeScript
- Python
- Node.js
- FFmpeg and FFprobe
- ElevenLabs API
- Git

## Installation

Install the JavaScript dependencies:

```bash
npm install
```

Install the Python dependencies:

```bash
python -m pip install -r requirements.txt
```

Ensure FFmpeg and FFprobe are installed and available through your system PATH.

Create a `.env` file using `.env.example` as a reference and configure your narration provider.

Never commit API credentials to version control.

## Development

Launch Remotion Studio:

```bash
npm run dev
```

On Windows PowerShell, use `npm.cmd` or `npx.cmd` if script execution is restricted.

## Project Architecture

```text
src/
    animations/
    audio/
    components/
    config/
    data/
    engine/
    scenes/
    templates/
    types/

scripts/
    pipeline/
    providers/
    generate_narration.py
    produce_video.py

public/
    audio/
    fonts/
    images/

projects/
tests/
logs/
out/
```

## Video Production Workflow

1. Create a JSON video configuration.
2. Validate the configuration and required assets.
3. Create or load the production project.
4. Generate or reuse narration.
5. Optimize scene timing.
6. Render the video.
7. Perform technical quality checks.
8. Generate production reports.
9. Perform manual visual and content inspection.

## Production Commands

Render a draft:

```bash
python scripts/produce_video.py src/data/videos/battery-health.json --profile draft
```

Render a Full HD video:

```bash
python scripts/produce_video.py src/data/videos/battery-health.json --profile production
```

Reuse existing validated narration:

```bash
python scripts/produce_video.py src/data/videos/battery-health.json --profile production --skip-narration
```

## Export Profiles

| Profile | Default Resolution | FPS |
|---|---|---|
| Draft | 720 × 1280 | 30 |
| Production | 1080 × 1920 | 30 |
| Premium | 1440 × 2560 | 30 |

All profiles use H.264 video encoding and MP4 containers.

Default rendering concurrency is one to support computers with limited hardware resources.

## Project Management

List projects:

```bash
python scripts/pipeline/project_manager.py list
```

Inspect a project:

```bash
python scripts/pipeline/project_manager.py info battery-health-001
```

## Testing

Run the Python regression suite:

```bash
python -m unittest discover -s tests -v
```

Verify TypeScript compilation:

```bash
npx tsc --noEmit
```

## Quality Assurance

The engine supports automated checks for:

- Video resolution
- Aspect ratio
- Frame rate
- Video duration limits
- Video and audio codecs
- Audio stream availability
- Pixel format
- Media decoding integrity

Manual inspection remains necessary to verify visual presentation, factual accuracy, caption synchronization and audio balance.

## Known Limitations

- Visual scene editing is not yet implemented.
- Automatic text overlap detection is unavailable.
- Audio loudness normalization and validation are not implemented.
- Offline narration support is incomplete.
- Automated factual verification is unavailable.
- Social media publishing is manual.
- Commercial narration usage depends on the TTS provider's licensing terms.

## Development Roadmap

- [x] Phase 1 — Project Foundation
- [x] Phase 2 — Brand and Design System
- [x] Phase 3 — Motion Graphics Components
- [x] Phase 4 — Video Templates
- [x] Phase 5 — Dynamic Video Engine
- [x] Phase 6 — Audio and Synchronization
- [x] Phase 7 — Production Automation
- [ ] Phase 8 — Visual Video Editor

## Purpose

The Animated Answer Video Engine prioritizes consistent branding, educational quality, reusable animations and efficient video production rather than mass-produced content.