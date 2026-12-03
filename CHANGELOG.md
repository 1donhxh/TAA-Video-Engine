# TAA Studio changelog

## 2.0.0 release candidate — draft

- Edit scenes visually with reusable graphics, canvas controls, and timeline editing.
- Import reusable raster, SVG, MP4, and WebM assets. Video layers support muted playback, source trims, and continuous playback across timeline splits.
- Save projects locally, export portable backups, and recover conflicting edits from a second tab as a separate project.
- Export MP4 directly or with a Python production profile. Studio shows progress, supports cancellation and retry, and checks the rendered file before download.
- Package a committed snapshot for Windows as a source ZIP with a SHA-256 checksum. See the README for the local toolchain, startup, and rollback.

Local acceptance covered media validation, backup recovery, and decoded mixed-media output on both export paths. Windows smoke and a direct render also passed from an isolated source copy using the documented media-tool override. Hosted verification for this checkpoint and final release approval are pending.
