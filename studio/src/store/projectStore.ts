import { create } from "zustand";

import type {
    StudioProject,
    CreateProjectOptions,
    ProjectSortOption,
    ProjectViewMode,
} from "../types/project";

import type { DynamicVideoConfig } from "@engine/types/scene";

import { createProject } from "../utils/createProject";
import { availableProjectCopy } from "../utils/projectBackup";

type ProjectStore = {
    projects: StudioProject[];
    activeProjectId: string | null;

    searchQuery: string;
    sortOption: ProjectSortOption;
    viewMode: ProjectViewMode;

    addProject: (options: CreateProjectOptions) => string;
    importProject: (project: StudioProject, restore?: boolean) => string;

    openProject: (id: string) => void;
    closeProject: () => void;

    renameProject: (id: string, name: string) => void;
    deleteProject: (id: string) => void;
    duplicateProject: (id: string) => string;

    updateProjectConfig: (
        id: string,
        config: DynamicVideoConfig
    ) => void;

    setSearchQuery: (query: string) => void;
    setSortOption: (option: ProjectSortOption) => void;
    setViewMode: (mode: ProjectViewMode) => void;
};

export const useProjectStore = create<ProjectStore>(
    (set, get) => ({
        projects: [],
        activeProjectId: null,

        searchQuery: "",
        sortOption: "recent",
        viewMode: "grid",

        addProject: (options) => {
            const project = createProject(options);

            set((state) => ({
                projects: [...state.projects, project],
            }));

            return project.id;
        },

        importProject: (project, restore = false) => {
            const exists = get().projects.some(
                (item) => item.id === project.id
            );

            if (exists && !restore) {
                throw new Error(
                    "A project with this ID already exists."
                );
            }

            const importedProject = structuredClone(restore
                ? availableProjectCopy(project, get().projects)
                : project);

            set((state) => ({
                projects: [
                    ...state.projects,
                    importedProject,
                ],
            }));

            return importedProject.id;
        },

        openProject: (id) => {
            const exists = get().projects.some(
                (project) => project.id === id
            );

            if (!exists) {
                throw new Error("Project not found.");
            }

            set({ activeProjectId: id });
        },

        closeProject: () => {
            set({ activeProjectId: null });
        },

        renameProject: (id, name) => {
            const trimmedName = name.trim();

            if (!trimmedName) {
                throw new Error(
                    "Project name cannot be empty."
                );
            }

            set((state) => ({
                projects: state.projects.map((project) =>
                    project.id === id
                        ? {
                              ...project,
                              name: trimmedName,
                              updatedAt: new Date().toISOString(),
                              config: {
                                  ...project.config,
                                  title: trimmedName,
                              },
                          }
                        : project
                ),
            }));
        },

        deleteProject: (id) => {
            set((state) => ({
                projects: state.projects.filter(
                    (project) => project.id !== id
                ),

                activeProjectId:
                    state.activeProjectId === id
                        ? null
                        : state.activeProjectId,
            }));
        },

        duplicateProject: (id) => {
            const original = get().projects.find(
                (project) => project.id === id
            );

            if (!original) {
                throw new Error("Project not found.");
            }

            const duplicate = structuredClone(original);
            const newId = `taa-${crypto.randomUUID()}`;
            const now = new Date().toISOString();

            duplicate.id = newId;
            duplicate.name = `${original.name} (Copy)`;
            duplicate.createdAt = now;
            duplicate.updatedAt = now;
            duplicate.status = "draft";
            duplicate.thumbnail = null;

            duplicate.config.id = newId;
            duplicate.config.title = duplicate.name;

            set((state) => ({
                projects: [...state.projects, duplicate],
            }));

            return newId;
        },

        updateProjectConfig: (id, config) => {
            set((state) => ({
                projects: state.projects.map((project) =>
                    project.id === id
                        ? {
                              ...project,
                              name: config.title,
                              config: {
                                  ...config,
                                  id: project.id,
                              },
                              status: "draft",
                              updatedAt: new Date().toISOString(),
                          }
                        : project
                ),
            }));
        },

        setSearchQuery: (query) => {
            set({ searchQuery: query });
        },

        setSortOption: (option) => {
            set({ sortOption: option });
        },

        setViewMode: (mode) => {
            set({ viewMode: mode });
        },
    })
);
