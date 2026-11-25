import {
    Lightbulb,
    FolderOpen,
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
};

export default function EditorToolbar({
    projectName = "Untitled Project",
    isDirty = false,
}: EditorToolbarProps) {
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
                    icon={<FolderOpen size={18} />}
                    label="Open project"
                    disabled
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
                        isDirty ? "project-status--dirty" : ""
                    }`}
                >
                    {isDirty ? "Unsaved changes" : "Draft"}
                </span>
            </div>

            <div className="toolbar-right">
                <IconButton
                    icon={<Settings size={18} />}
                    label="Project settings"
                    disabled
                />

                <Button size="sm" disabled>
                    <Save size={15} />
                    Save
                </Button>

                <Button
                    variant="primary"
                    size="sm"
                    disabled
                >
                    <Download size={15} />
                    Export
                </Button>
            </div>
        </div>
    );
}