import {
    Film,
    Clock,
    Layers,
    Monitor,
    Pencil,
    Copy,
    Trash2,
    FolderOpen,
    Download,
} from "lucide-react";

import Button from "../ui/Button";
import IconButton from "../ui/IconButton";

import type { StudioProject } from "../../types/project";

import {
    getProjectDuration,
    getProjectSceneCount,
} from "../../utils/createProject";

type ProjectCardProps = {
    project: StudioProject;
    onOpen?: (id: string) => void;
    onBackup: () => void;
    onRename?: (id: string) => void;
    onDuplicate?: (id: string) => void;
    onDelete?: (id: string) => void;
};

export default function ProjectCard({
    project,
    onOpen,
    onBackup,
    onRename,
    onDuplicate,
    onDelete,
}: ProjectCardProps) {
    const duration = getProjectDuration(project);
    const sceneCount = getProjectSceneCount(project);

    const { width, height, fps } =
        project.config.settings;

    const updatedDate = new Date(
        project.updatedAt
    ).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
    });

    return (
        <article className="project-card">
            <div className="project-card-preview">
                <div
                    className="project-card-thumbnail"
                    style={{
                        aspectRatio: `${width} / ${height}`,
                    }}
                >
                    <Film size={32} />

                    <span>{project.name}</span>
                </div>

                <span
                    className={`project-card-status project-card-status--${project.status}`}
                >
                    {project.status}
                </span>
            </div>

            <div className="project-card-body">
                <h3 title={project.name}>
                    {project.name}
                </h3>

                {project.description && (
                    <p className="project-card-description">
                        {project.description}
                    </p>
                )}

                <div className="project-card-metadata">
                    <span>
                        <Clock size={14} />
                        {duration.toFixed(1)}s
                    </span>

                    <span>
                        <Layers size={14} />
                        {sceneCount}{" "}
                        {sceneCount === 1
                            ? "scene"
                            : "scenes"}
                    </span>

                    <span>
                        <Monitor size={14} />
                        {width} × {height}
                    </span>

                    <span>{fps} FPS</span>
                </div>

                <span className="project-card-date">
                    Updated {updatedDate}
                </span>

                <div className="project-card-actions">
                    <Button
                        variant="primary"
                        size="sm"
                        disabled={!onOpen}
                        onClick={() => onOpen?.(project.id)}
                    >
                        <FolderOpen size={15} />
                        Open
                    </Button>

                    <div className="project-card-tools">
                        <IconButton icon={<Download size={15} />} label="Download project backup" onClick={onBackup} />
                        <IconButton
                            icon={<Pencil size={15} />}
                            label="Rename project"
                            disabled={!onRename}
                            onClick={() =>
                                onRename?.(project.id)
                            }
                        />

                        <IconButton
                            icon={<Copy size={15} />}
                            label="Duplicate project"
                            disabled={!onDuplicate}
                            onClick={() =>
                                onDuplicate?.(project.id)
                            }
                        />

                        <IconButton
                            icon={<Trash2 size={15} />}
                            label="Delete project"
                            className="project-delete-button"
                            disabled={!onDelete}
                            onClick={() =>
                                onDelete?.(project.id)
                            }
                        />
                    </div>
                </div>
            </div>
        </article>
    );
}
