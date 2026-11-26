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
import { saveProjects, useProjectSaveStatus } from "../../store/projectPersistence";
import type { useStudioExport } from "../../hooks/useStudioExport";
import { exportIsActive } from "../../types/exportJob";

type EditorToolbarProps = {
    projectName?: string;
    onBack?: () => void;
    onExport?: () => void;
    exportJob: ReturnType<typeof useStudioExport>;
};

export default function EditorToolbar({
    projectName = "Untitled Project",
    onBack,
    onExport,
    exportJob,
}: EditorToolbarProps) {
    const { job, pending, error, cancel, retry } = exportJob;
    const exporting = exportIsActive(job);
    const exportLabel = job?.cancelling ? "Cancelling…" : job && {
        queued: "Queued",
        preparing: "Preparing",
        rendering: "Rendering",
        encoding: "Encoding",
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

                <Button
                    variant="primary"
                    disabled={!onExport || exporting || pending}
                    onClick={onExport}
                    title={!onExport ? "MP4 export is available in the local Studio dev server." : undefined}
                >
                    <Download size={16} />
                    Export MP4
                </Button>
                {exporting && <Button disabled={job?.cancelling} onClick={() => void cancel()}>Cancel export</Button>}
                {(job?.state === "failed" || job?.state === "cancelled") &&
                    <Button disabled={pending} onClick={retry}>Retry original export</Button>}
            </div>
            {(exportLabel || error) && <section className="project-storage-notice" aria-label="MP4 export">
                {exportLabel && <span role="status">{exportLabel}</span>}
                {job?.total !== undefined && job.frames !== undefined && exporting && (
                    <div>
                        <progress max={job.total} value={job.frames} aria-label="Frames rendered" />
                        {" "}{job.frames} / {job.total} frames
                    </div>
                )}
                {(error || job?.error) && <p role="alert">{error || job?.error}</p>}
            </section>}
        </div>
    );
}
