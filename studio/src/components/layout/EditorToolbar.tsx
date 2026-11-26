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

type EditorToolbarProps = {
    projectName?: string;
    onBack?: () => void;
    onExport?: () => void;
    exporting?: boolean;
};

export default function EditorToolbar({
    projectName = "Untitled Project",
    onBack,
    onExport,
    exporting = false,
}: EditorToolbarProps) {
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
                    disabled={!onExport || exporting}
                    onClick={onExport}
                    title={!onExport ? "MP4 export is available in the local Studio dev server." : undefined}
                >
                    <Download size={16} />
                    {exporting ? "Rendering…" : "Export MP4"}
                </Button>
            </div>
        </div>
    );
}
