import { useEffect, useRef, useState } from "react";

import { Trash2, X } from "lucide-react";

import Button from "../ui/Button";
import IconButton from "../ui/IconButton";

import type { SceneConfig } from "../../types/scene";

type DeleteSceneDialogProps = {
    scene: SceneConfig;
    onClose: () => void;
    onConfirm: () => void;
};

export default function DeleteSceneDialog({
    scene,
    onClose,
    onConfirm,
}: DeleteSceneDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const [error, setError] = useState("");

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

    const handleDelete = () => {
        try {
            onConfirm();
            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to delete scene."
            );
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="studio-dialog"
            aria-labelledby="delete-scene-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <div className="studio-dialog-header">
                <div className="studio-dialog-title dialog-title--danger">
                    <Trash2 size={22} />

                    <h2 id="delete-scene-title">
                        Delete Scene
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
                    Are you sure you want to delete
                    this scene from your video?
                </p>

                <div className="dialog-project-details">
                    <strong>{scene.name}</strong>

                    <span>
                        Duration:{" "}
                        {scene.durationInSeconds.toFixed(1)}s
                    </span>

                    <span>
                        Visual elements:{" "}
                        {scene.elements.length}
                    </span>

                    <span>
                        Narration:{" "}
                        {scene.narration?.trim()
                            ? "Included"
                            : "None"}
                    </span>

                    <span>
                        Sound effects:{" "}
                        {scene.soundEffects?.length ?? 0}
                    </span>
                </div>

                <div className="dialog-delete-warning">
                    This scene and its configuration
                    will be removed from the project.

                    This action cannot currently be undone.
                    Original media files will not be deleted.
                </div>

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
                    onClick={onClose}
                    autoFocus
                >
                    Cancel
                </Button>

                <Button
                    variant="danger"
                    onClick={handleDelete}
                >
                    <Trash2 size={16} />
                    Delete Scene
                </Button>
            </div>
        </dialog>
    );
}