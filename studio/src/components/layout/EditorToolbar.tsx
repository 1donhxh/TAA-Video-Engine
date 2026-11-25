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

type EditorToolbarProps = {
    projectName?: string;
    isDirty?: boolean;
    onBack?: () => void;
};

export default function EditorToolbar({
    projectName = "Untitled Project",
    isDirty = false,
    onBack,
}: EditorToolbarProps) {
    return (
        <div className="studio-toolbar">
            <div className="studio-toolbar-left">
                <div className="editor-brand">
                    <div className="editor-brand-icon">
                        <Lightbulb size={20} />
                    </div>

                    <strong>TAA Studio</strong>
                </div>

                <div className="studio-toolbar-divider" />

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

            <div className="studio-toolbar-center">
                <span className="studio-project-name">
                    {projectName}
                </span>

                <span
                    className={`studio-project-status ${
                        isDirty
                            ? "studio-project-status--dirty"
                            : ""
                    }`}
                >
                    {isDirty
                        ? "Unsaved changes"
                        : "Draft"}
                </span>
            </div>

            <div className="studio-toolbar-right">
                <IconButton
                    icon={<Settings size={18} />}
                    label="Project settings"
                    disabled
                />

                <Button disabled>
                    <Save size={16} />
                    Save
                </Button>

                <Button
                    variant="primary"
                    disabled
                >
                    <Download size={16} />
                    Export
                </Button>
            </div>
        </div>
    );
}