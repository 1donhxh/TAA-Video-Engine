import type { DynamicVideoConfig } from "@engine/types/scene";

export type ProjectStatus =
    | "draft"
    | "ready"
    | "rendering"
    | "completed"
    | "failed";

export type StudioProject = {
    id: string;
    name: string;
    description: string;
    createdAt: string;
    updatedAt: string;
    status: ProjectStatus;
    thumbnail: string | null;
    config: DynamicVideoConfig;
};

export type CreateProjectOptions = {
    name: string;
    description?: string;
    width?: number;
    height?: number;
    fps?: number;
};

export type ProjectSortOption =
    | "recent"
    | "oldest"
    | "name-asc"
    | "name-desc"
    | "duration-asc"
    | "duration-desc"
    | "created-newest";

export type ProjectViewMode = "grid" | "list";