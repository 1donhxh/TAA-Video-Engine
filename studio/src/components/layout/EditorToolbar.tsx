import { useState } from "react";
import {
    Lightbulb,
    ArrowLeft,
    Save,
    Download,
    Undo2,
    Redo2,
    Settings,
} from "lucide-react";

import Button from "../ui/Button";
import IconButton from "../ui/IconButton";
import ProductionProfilesDialog from "./ProductionProfilesDialog";
import { saveProjects, useProjectSaveStatus } from "../../store/projectPersistence";
import type { useStudioExport } from "../../hooks/useStudioExport";
import { defaultExportPreset, exportIsActive, exportPresets, isExportPreset, type ExportPreset } from "../../types/exportJob";

type EditorToolbarProps = {
    projectName?: string;
    onBack?: () => void;
    onExport?: (preset: ExportPreset) => void;
    onProductionExport?: (profile: string) => void;
    exportJob: ReturnType<typeof useStudioExport>;
};

export default function EditorToolbar({
    projectName = "Untitled Project",
    onBack,
    onExport,
    onProductionExport,
    exportJob,
}: EditorToolbarProps) {
    const { job, pending, error, cancel, retry } = exportJob;
    const [preset, setPreset] = useState<ExportPreset>(defaultExportPreset);
    const [profilesOpen, setProfilesOpen] = useState(false);
    const exporting = exportIsActive(job);
    const verification = job?.verification;
    const exportLabel = job?.cancelling ? "Cancelling…" : job && {
        queued: "Queued",
        preparing: "Preparing",
        rendering: "Rendering",
        encoding: "Encoding",
        verifying: "Verifying MP4",
        completed: pending ? "Downloading…" : "Export complete",
        cancelled: "Export cancelled",
        failed: "Export failed",
    }[job.state];
    const status = useProjectSaveStatus((state) => state.status);
    const statusText = {
        loading: "Loading…",
        saved: "Saved locally",
        pending: "Unsaved changes",
        saving: "Saving…",
        error: "Save unavailable",
        conflict: "Save conflict",
        recovering: "Recovering.",
    }[status];
    return (
        <div className="studio-toolbar">
            <div className="toolbar-left">
                <div className="editor-brand">
                    <div className="editor-brand-icon">
                        <Lightbulb size={20} />
                    </div>

                    <strong>TAA Studio</strong>
                </div>

                <div className="toolbar-divider" />

                <IconButton
                    icon={<ArrowLeft size={18} />}
                    label="Back to dashboard"
                    onClick={onBack}
                    disabled={!onBack}
                    className="studio-back-button"
                />

                <IconButton
                    icon={<Undo2 size={18} />}
                    label="Undo"
                    disabled
                />

                <IconButton
                    icon={<Redo2 size={18} />}
                    label="Redo"
                    disabled
                />
            </div>

            <div className="toolbar-center">
                <span className="toolbar-project-name">
                    {projectName}
                </span>

                <span
                    className={`project-status ${
                            status === "pending" || status === "error" || status === "conflict"
                            ? "project-status--dirty"
                            : ""
                    }`}
                >
                    {statusText}
                </span>
            </div>

            <div className="toolbar-right">
                <IconButton
                    icon={<Settings size={18} />}
                    label="Project settings"
                    disabled
                />

                <Button disabled={status === "loading" || status === "saving" || status === "conflict" || status === "recovering"} onClick={() => void saveProjects()}>
                    <Save size={16} />
                    Save
                </Button>

                {onExport && <select
                    aria-label="Export quality"
                    value={preset}
                    disabled={exporting || pending}
                    onChange={(event) => {
                        const value = event.currentTarget.value;
                        if (isExportPreset(value)) setPreset(value);
                    }}
                >
                    {Object.entries(exportPresets).map(([id, option]) =>
                        <option key={id} value={id}>{option.label}</option>)}
                </select>}
                {onProductionExport && <Button disabled={exporting || pending}
                    onClick={() => setProfilesOpen(true)}>Production profiles</Button>}
                <Button
                    variant="primary"
                    disabled={!onExport || exporting || pending}
                    onClick={() => onExport?.(preset)}
                    title={!onExport ? "MP4 export is available in the local Studio dev server." : undefined}
                >
                    <Download size={16} />
                    Export MP4
                </Button>
                {exporting && <Button disabled={job?.cancelling} onClick={() => void cancel()}>Cancel export</Button>}
                {(job?.state === "failed" || job?.state === "cancelled") &&
                    <Button disabled={pending} onClick={retry}>Retry {job.productionProfile ?? exportPresets[job.preset].label}</Button>}
            </div>
            {profilesOpen && onProductionExport && <ProductionProfilesDialog
                onClose={() => setProfilesOpen(false)}
                onExport={onProductionExport}
                busy={exporting || pending}
            />}
            {(exportLabel || error) && <section className="project-storage-notice" aria-label="MP4 export">
                {exportLabel && <span role="status">{exportLabel}</span>}
                {job?.productionProfile && <p>Python production · {job.productionProfile}</p>}
                {job?.productionQuality && <details>
                    <summary>Python quality checks · {job.productionQuality.checks.filter((check) => check.passed).length}
                        /{job.productionQuality.checks.length} passed</summary>
                    <ul>{job.productionQuality.checks.map((check) => <li key={check.name}>
                        {check.passed ? "Passed" : "Failed"} · {check.name}
                    </li>)}</ul>
                </details>}
                {job?.total !== undefined && job.frames !== undefined && exporting && (
                    <div>
                        <progress max={job.total} value={job.frames} aria-label="Frames rendered" />
                        {" "}{job.frames} / {job.total} frames
                    </div>
                )}
                {verification?.passed && <p>
                    Verified MP4 · {verification.width} × {verification.height} · {Number(verification.fps.toFixed(3))} FPS ·{" "}
                    {verification.frames} frames · {verification.durationSeconds.toFixed(2)} s ·{" "}
                    {(verification.sizeBytes / 1024).toFixed(1)} KiB · H.264 · {verification.audioCodec ? "AAC audio" : "Silent"}
                </p>}
                {verification?.passed === false && <div role="alert">
                    <ul>{verification.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
                    <p>{verification.action}</p>
                </div>}
                {(error || (verification?.passed !== false && job?.error)) &&
                    <p role="alert">{error || job?.error}</p>}
            </section>}
        </div>
    );
}
