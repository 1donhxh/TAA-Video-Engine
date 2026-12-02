import { useEffect, useRef, useState } from "react";

import {
    FileJson,
    Upload,
    X,
    CheckCircle,
} from "lucide-react";

import Button from "../ui/Button";
import IconButton from "../ui/IconButton";

import type { StudioProject } from "../../types/project";

import { importProjectFromFile } from "../../utils/importProject";
import { backupLimitMB, readProjectBackup } from "../../utils/projectBackup";
import { getProjectDuration } from "../../utils/createProject";

type ImportProjectDialogProps = {
    onClose: () => void;
    onImport: (project: StudioProject) => void;
    restore?: boolean;
};

export default function ImportProjectDialog({
    onClose,
    onImport,
    restore = false,
}: ImportProjectDialogProps) {
    const action = restore ? "Restore Backup" : "Import Project";
    const dialogRef = useRef<HTMLDialogElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const requestId = useRef(0);

    const [project, setProject] =
        useState<StudioProject | null>(null);

    const [fileName, setFileName] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            requestId.current++;

            if (dialog?.open) {
                dialog.close();
            }
        };
    }, []);

    const handleFile = async (file?: File) => {
        if (!file) return;

        const currentRequest = ++requestId.current;

        setLoading(true);
        setError("");
        setProject(null);
        setFileName(file.name);

        try {
            const imported =
                await (restore ? readProjectBackup(file) : importProjectFromFile(file));

            if (currentRequest === requestId.current) {
                setProject(imported);
            }
        } catch (err) {
            if (currentRequest === requestId.current) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to import project."
                );
            }
        } finally {
            if (currentRequest === requestId.current) {
                setLoading(false);
            }
        }
    };

    const handleImport = () => {
        if (!project || loading) return;

        try {
            onImport(project);
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Import failed."
            );
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="studio-dialog"
            aria-labelledby="import-project-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <div className="studio-dialog-header">
                <div className="studio-dialog-title">
                    <FileJson size={22} />

                    <h2 id="import-project-title">
                        {action}
                    </h2>
                </div>

                <IconButton
                    icon={<X size={20} />}
                    label="Close dialog"
                    onClick={onClose}
                />
            </div>

            <div className="studio-dialog-content">
                <p className="dialog-description">
                    {restore
                        ? "Restore a TAA Studio project backup. If its name or ID is already in use, Studio creates a separate project."
                        : "Import an existing TAA video configuration."}
                </p>

                <input
                    ref={inputRef}
                    type="file"
                    accept=".json,application/json"
                    hidden
                    onChange={(event) => {
                        void handleFile(
                            event.target.files?.[0]
                        );

                        event.target.value = "";
                    }}
                />

                <button
                    type="button"
                    className="import-dropzone"
                    onClick={() => inputRef.current?.click()}
                    onDragOver={(event) =>
                        event.preventDefault()
                    }
                    onDrop={(event) => {
                        event.preventDefault();

                        void handleFile(
                            event.dataTransfer.files[0]
                        );
                    }}
                >
                    <Upload size={32} />

                    <strong>
                        Choose a JSON file
                    </strong>

                    <span>
                        Or drag and drop it here
                    </span>

                    <span>Maximum file size: {restore ? backupLimitMB : 128} MiB</span>
                </button>

                {fileName && (
                    <div className="import-filename">
                        <FileJson size={16} />
                        {fileName}
                    </div>
                )}

                {loading && (
                    <p className="dialog-description">
                        Checking configuration and embedded media...
                    </p>
                )}

                {project && (
                    <div className="import-success">
                        <div className="import-success-heading">
                            <CheckCircle size={20} />
                            {restore ? "Backup accepted" : "Configuration accepted"}
                        </div>

                        <strong>{project.name}</strong>

                        <span>
                            {project.config.scenes.length} scenes
                        </span>

                        <span>
                            {getProjectDuration(project).toFixed(1)}
                            {" "}seconds
                        </span>

                        <span>
                            {project.config.settings.width}
                            {" × "}
                            {project.config.settings.height}
                        </span>

                        <span>
                            {project.config.settings.fps} FPS
                        </span>
                    </div>
                )}

                {error && (
                    <div className="dialog-error" role="alert">
                        {error}
                    </div>
                )}
            </div>

            <div className="studio-dialog-footer">
                <Button onClick={onClose}>
                    Cancel
                </Button>

                <Button
                    variant="primary"
                    disabled={!project || loading}
                    onClick={handleImport}
                >
                    {action}
                </Button>
            </div>
        </dialog>
    );
}
