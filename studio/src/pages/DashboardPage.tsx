import { useMemo, useState } from "react";

import {
    Lightbulb,
    Plus,
    FileJson,
    ArchiveRestore,
    Settings,
    FolderOpen,
} from "lucide-react";

import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";

import ProjectCard from "../components/dashboard/ProjectCard";
import DashboardFilters from "../components/dashboard/DashboardFilters";
import CreateProjectDialog from "../components/dashboard/CreateProjectDialog";
import ImportProjectDialog from "../components/dashboard/ImportProjectDialog";
import ProjectActionDialog from "../components/dashboard/ProjectActionDialog";

import type {
    ProjectAction,
} from "../components/dashboard/ProjectActionDialog";

import { useProjectStore } from "../store/projectStore";
import { getVisibleProjects } from "../store/projectSelectors";
import { downloadProjectBackup } from "../utils/projectBackup";

import type {
    CreateProjectOptions,
    StudioProject,
} from "../types/project";

type ActiveProjectAction = {
    projectId: string;
    action: ProjectAction;
};

export default function DashboardPage() {
    const [showCreateDialog, setShowCreateDialog] =
        useState(false);

    const [importMode, setImportMode] = useState<"import" | "restore" | null>(null);
    const [backupError, setBackupError] = useState("");

    const [activeAction, setActiveAction] =
        useState<ActiveProjectAction | null>(null);

    const projects = useProjectStore(
        (state) => state.projects
    );

    const searchQuery = useProjectStore(
        (state) => state.searchQuery
    );

    const sortOption = useProjectStore(
        (state) => state.sortOption
    );

    const viewMode = useProjectStore(
        (state) => state.viewMode
    );

    const addProject = useProjectStore(
        (state) => state.addProject
    );

    const importProject = useProjectStore(
        (state) => state.importProject
    );

    const openProject = useProjectStore(
        (state) => state.openProject
    );

    const renameProject = useProjectStore(
        (state) => state.renameProject
    );

    const duplicateProject = useProjectStore(
        (state) => state.duplicateProject
    );

    const deleteProject = useProjectStore(
        (state) => state.deleteProject
    );

    const setSearchQuery = useProjectStore(
        (state) => state.setSearchQuery
    );

    const setSortOption = useProjectStore(
        (state) => state.setSortOption
    );

    const visibleProjects = useMemo(
        () =>
            getVisibleProjects(
                projects,
                searchQuery,
                sortOption
            ),
        [projects, searchQuery, sortOption]
    );

    const actionProject = projects.find(
        (project) =>
            project.id === activeAction?.projectId
    );

    const hasSearch = Boolean(searchQuery.trim());

    const handleCreateProject = (
        options: CreateProjectOptions
    ) => {
        addProject(options);
        setSearchQuery("");
        setSortOption("recent");
    };

    const handleImportProject = (
        project: StudioProject
    ) => {
        importProject(project, importMode === "restore");
        setSearchQuery("");
        setSortOption("recent");
    };

    const handleProjectAction = (
        projectId: string,
        action: ProjectAction
    ) => {
        setActiveAction({
            projectId,
            action,
        });
    };

    const handleConfirmAction = (
        name?: string
    ) => {
        if (!activeAction || !actionProject) {
            throw new Error("Project not found.");
        }

        const { projectId, action } = activeAction;

        switch (action) {
            case "rename":
                if (!name?.trim()) {
                    throw new Error(
                        "Project name cannot be empty."
                    );
                }

                renameProject(projectId, name);
                setSearchQuery("");
                break;

            case "duplicate":
                duplicateProject(projectId);
                setSearchQuery("");
                setSortOption("recent");
                break;

            case "delete":
                deleteProject(projectId);
                break;
        }
    };

    return (
        <div className="dashboard">
            <header className="dashboard-header">
                <div className="editor-brand">
                    <div className="editor-brand-icon">
                        <Lightbulb size={20} />
                    </div>

                    <strong>TAA Studio</strong>
                </div>

                <span className="dashboard-version">
                    V2.0.0 Development
                </span>

                <IconButton
                    icon={<Settings size={20} />}
                    label="Studio settings"
                    disabled
                />
            </header>

            <main className="dashboard-main">
                <section className="dashboard-welcome">
                    <h1>Your workspace</h1>

                    <p>
                        Create, manage and produce your
                        animated videos.
                    </p>
                </section>

                <section className="dashboard-actions">
                    <button
                        type="button"
                        className="dashboard-action dashboard-action--primary"
                        onClick={() =>
                            setShowCreateDialog(true)
                        }
                    >
                        <div className="dashboard-action-icon">
                            <Plus size={28} />
                        </div>

                        <strong>New Project</strong>

                        <span>
                            Start a new animated video.
                        </span>
                    </button>

                    <button
                        type="button"
                        className="dashboard-action"
                        onClick={() =>
                            setImportMode("import")
                        }
                    >
                        <div className="dashboard-action-icon">
                            <FileJson size={28} />
                        </div>

                        <strong>Import Project</strong>

                        <span>
                            Open an existing JSON configuration.
                        </span>
                    </button>
                    <button type="button" className="dashboard-action" onClick={() => setImportMode("restore")}>
                        <div className="dashboard-action-icon"><ArchiveRestore size={28} /></div>
                        <strong>Restore Backup</strong>
                        <span>Open a portable TAA Studio backup.</span>
                    </button>
                </section>

                <section className="dashboard-projects">
                    {backupError && <p role="alert">{backupError}</p>}
                    <div className="dashboard-projects-heading">
                        <div>
                            <h2>
                                {hasSearch
                                    ? "Search results"
                                    : "Your projects"}
                            </h2>

                            <span aria-live="polite">
                                {hasSearch
                                    ? `${visibleProjects.length} of ${projects.length} projects`
                                    : `${projects.length} ${
                                          projects.length === 1
                                              ? "project"
                                              : "projects"
                                      }`}
                            </span>
                        </div>

                        <DashboardFilters />
                    </div>

                    {visibleProjects.length === 0 ? (
                        <div className="dashboard-empty">
                            <div className="dashboard-empty-icon">
                                <FolderOpen size={38} />
                            </div>

                            <h3>
                                {projects.length === 0
                                    ? "No projects yet"
                                    : "No matching projects"}
                            </h3>

                            <p>
                                {projects.length === 0
                                    ? "Your video projects will appear here."
                                    : "Try searching by project name, description or scene name."}
                            </p>

                            {projects.length === 0 ? (
                                <Button
                                    variant="primary"
                                    onClick={() =>
                                        setShowCreateDialog(true)
                                    }
                                >
                                    <Plus size={16} />
                                    Create your first project
                                </Button>
                            ) : (
                                <Button
                                    onClick={() =>
                                        setSearchQuery("")
                                    }
                                >
                                    Clear search
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div
                            className={`dashboard-project-list dashboard-project-list--${viewMode}`}
                        >
                            {visibleProjects.map((project) => (
                                <ProjectCard
                                    key={project.id}
                                    project={project}
                                    onOpen={openProject}
                                    onBackup={() => {
                                        setBackupError("");
                                        try {
                                            downloadProjectBackup(project);
                                        } catch (error) {
                                            setBackupError(error instanceof Error ? error.message : "Unable to download backup.");
                                        }
                                    }}
                                    onRename={(id) =>
                                        handleProjectAction(
                                            id,
                                            "rename"
                                        )
                                    }
                                    onDuplicate={(id) =>
                                        handleProjectAction(
                                            id,
                                            "duplicate"
                                        )
                                    }
                                    onDelete={(id) =>
                                        handleProjectAction(
                                            id,
                                            "delete"
                                        )
                                    }
                                />
                            ))}
                        </div>
                    )}
                </section>
            </main>

            <footer className="dashboard-footer">
                <span>The Animated Answer Video Engine</span>

                <span>Local Workspace</span>
            </footer>

            {showCreateDialog && (
                <CreateProjectDialog
                    onClose={() =>
                        setShowCreateDialog(false)
                    }
                    onCreate={handleCreateProject}
                />
            )}

            {importMode && (
                <ImportProjectDialog
                    restore={importMode === "restore"}
                    onClose={() =>
                        setImportMode(null)
                    }
                    onImport={handleImportProject}
                />
            )}

            {activeAction && actionProject && (
                <ProjectActionDialog
                    key={`${activeAction.projectId}-${activeAction.action}`}
                    project={actionProject}
                    action={activeAction.action}
                    onClose={() =>
                        setActiveAction(null)
                    }
                    onConfirm={handleConfirmAction}
                />
            )}
        </div>
    );
}
