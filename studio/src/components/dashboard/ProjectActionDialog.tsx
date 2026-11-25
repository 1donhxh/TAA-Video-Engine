import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
    Pencil,
    Copy,
    Trash2,
    X,
} from "lucide-react";

import Button from "../ui/Button";
import IconButton from "../ui/IconButton";

import type { StudioProject } from "../../types/project";

export type ProjectAction =
    | "rename"
    | "duplicate"
    | "delete";

type ProjectActionDialogProps = {
    project: StudioProject;
    action: ProjectAction;
    onClose: () => void;
    onConfirm: (name?: string) => void;
};

const actionSettings = {
    rename: {
        title: "Rename Project",
        button: "Rename Project",
        icon: Pencil,
    },
    duplicate: {
        title: "Duplicate Project",
        button: "Duplicate Project",
        icon: Copy,
    },
    delete: {
        title: "Delete Project",
        button: "Delete Project",
        icon: Trash2,
    },
};

export default function ProjectActionDialog({
    project,
    action,
    onClose,
    onConfirm,
}: ProjectActionDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const [name, setName] = useState(project.name);
    const [error, setError] = useState("");

    const settings = actionSettings[action];
    const ActionIcon = settings.icon;

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) {
                dialog.close();
            }
        };
    }, []);

    const handleSubmit = (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (action === "rename" && !name.trim()) {
            setError("Project name cannot be empty.");
            return;
        }

        try {
            onConfirm(
                action === "rename"
                    ? name.trim()
                    : undefined
            );

            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to complete this action."
            );
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="studio-dialog"
            aria-labelledby="project-action-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <div className="studio-dialog-header">
                <div
                    className={`studio-dialog-title ${
                        action === "delete"
                            ? "dialog-title--danger"
                            : ""
                    }`}
                >
                    <ActionIcon size={22} />

                    <h2 id="project-action-title">
                        {settings.title}
                    </h2>
                </div>

                <IconButton
                    icon={<X size={20} />}
                    label="Close dialog"
                    onClick={onClose}
                />
            </div>

            <form onSubmit={handleSubmit}>
                <div className="studio-dialog-content">
                    {action === "rename" && (
                        <>
                            <p className="dialog-description">
                                Enter a new name for your project.
                            </p>

                            <label className="dialog-field">
                                <span>Project name</span>

                                <input
                                    type="text"
                                    value={name}
                                    maxLength={100}
                                    autoFocus
                                    required
                                    onChange={(event) => {
                                        setName(event.target.value);
                                        setError("");
                                    }}
                                />
                            </label>
                        </>
                    )}

                    {action === "duplicate" && (
                        <>
                            <p className="dialog-description">
                                Create an independent copy of
                                this project.
                            </p>

                            <div className="dialog-project-details">
                                <span>Original project</span>

                                <strong>{project.name}</strong>

                                <span>New project</span>

                                <strong>
                                    {project.name} (Copy)
                                </strong>
                            </div>

                            <p className="dialog-description">
                                Scenes, elements, narration text
                                and video settings will be copied.
                                Generated media and exports will
                                not be duplicated.
                            </p>
                        </>
                    )}

                    {action === "delete" && (
                        <>
                            <p className="dialog-description">
                                Are you sure you want to remove
                                this project from your workspace?
                            </p>

                            <div className="dialog-project-details">
                                <strong>{project.name}</strong>

                                <span>
                                    {project.config.scenes.length}
                                    {" "}scenes
                                </span>
                            </div>

                            <div className="dialog-delete-warning">
                                This action cannot be undone.
                                Original JSON files and existing
                                rendered exports will not be deleted.
                            </div>
                        </>
                    )}

                    {error && (
                        <div
                            className="dialog-error"
                            role="alert"
                        >
                            {error}
                        </div>
                    )}
                </div>

                <div className="studio-dialog-footer">
                    <Button
                        type="button"
                        onClick={onClose}
                        autoFocus={action !== "rename"}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        variant={
                            action === "delete"
                                ? "danger"
                                : "primary"
                        }
                        disabled={
                            action === "rename" &&
                            !name.trim()
                        }
                    >
                        {settings.button}
                    </Button>
                </div>
            </form>
        </dialog>
    );
}