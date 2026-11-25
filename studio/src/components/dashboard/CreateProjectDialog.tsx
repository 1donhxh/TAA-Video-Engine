import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { PlusCircle, X, Monitor } from "lucide-react";

import Button from "../ui/Button";
import IconButton from "../ui/IconButton";

import type { CreateProjectOptions } from "../../types/project";

type CreateProjectDialogProps = {
    onClose: () => void;
    onCreate: (options: CreateProjectOptions) => void;
};

const resolutions = [
    {
        width: 720,
        height: 1280,
        label: "HD — 720 × 1280",
        description: "Recommended for editing",
    },
    {
        width: 1080,
        height: 1920,
        label: "Full HD — 1080 × 1920",
        description: "High-quality vertical video",
    },
    {
        width: 1440,
        height: 2560,
        label: "QHD — 1440 × 2560",
        description: "Higher processing requirements",
    },
];

export default function CreateProjectDialog({
    onClose,
    onCreate,
}: CreateProjectDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [width, setWidth] = useState(720);
    const [fps, setFps] = useState(30);
    const [error, setError] = useState("");

    const resolution =
        resolutions.find((item) => item.width === width) ??
        resolutions[0];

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

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmedName = name.trim();

        if (!trimmedName) {
            setError("Please enter a project name.");
            return;
        }

        try {
            onCreate({
                name: trimmedName,
                description: description.trim(),
                width: resolution.width,
                height: resolution.height,
                fps,
            });

            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to create project."
            );
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="studio-dialog"
            aria-labelledby="create-project-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <div className="studio-dialog-header">
                <div className="studio-dialog-title">
                    <PlusCircle size={22} />

                    <h2 id="create-project-title">
                        Create New Project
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
                    <p className="dialog-description">
                        Configure your new animated video.
                    </p>

                    <label className="dialog-field">
                        <span>Project name *</span>

                        <input
                            type="text"
                            value={name}
                            maxLength={100}
                            placeholder="Enter project name"
                            autoFocus
                            required
                            onChange={(event) => {
                                setName(event.target.value);
                                setError("");
                            }}
                        />
                    </label>

                    <label className="dialog-field">
                        <span>Description (optional)</span>

                        <textarea
                            value={description}
                            maxLength={500}
                            rows={3}
                            placeholder="What is your video about?"
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                        />
                    </label>

                    <fieldset className="dialog-fieldset">
                        <legend>Video resolution</legend>

                        {resolutions.map((item) => (
                            <label
                                key={item.width}
                                className={`dialog-resolution ${
                                    width === item.width
                                        ? "dialog-resolution--selected"
                                        : ""
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="resolution"
                                    checked={width === item.width}
                                    onChange={() =>
                                        setWidth(item.width)
                                    }
                                />

                                <div>
                                    <strong>{item.label}</strong>

                                    <span>
                                        {item.description}
                                    </span>
                                </div>
                            </label>
                        ))}
                    </fieldset>

                    <fieldset className="dialog-fieldset">
                        <legend>Frame rate</legend>

                        <div className="dialog-fps-options">
                            {[24, 30, 60].map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={fps === value}
                                    className={`dialog-fps-button ${
                                        fps === value
                                            ? "dialog-fps-button--selected"
                                            : ""
                                    }`}
                                    onClick={() => setFps(value)}
                                >
                                    {value} FPS
                                </button>
                            ))}
                        </div>
                    </fieldset>

                    <div className="dialog-summary">
                        <Monitor size={24} />

                        <div>
                            <strong>Project settings</strong>

                            <span>
                                {resolution.width} ×{" "}
                                {resolution.height} · {fps} FPS · 9:16
                            </span>

                            <span>1 scene · 5 seconds</span>
                        </div>
                    </div>

                    {error && (
                        <div className="dialog-error" role="alert">
                            {error}
                        </div>
                    )}
                </div>

                <div className="studio-dialog-footer">
                    <Button
                        type="button"
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        variant="primary"
                        disabled={!name.trim()}
                    >
                        Create Project
                    </Button>
                </div>
            </form>
        </dialog>
    );
}