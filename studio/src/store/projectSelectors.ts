import type {
    StudioProject,
    ProjectSortOption,
} from "../types/project";

import { getProjectDuration } from "../utils/createProject";

export function getActiveProject(
    projects: StudioProject[],
    activeProjectId: string | null
): StudioProject | undefined {
    return projects.find(
        (project) => project.id === activeProjectId
    );
}

function normalizeSearch(value: string): string {
    return value
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

export function filterProjects(
    projects: StudioProject[],
    query: string
): StudioProject[] {
    const normalizedQuery = normalizeSearch(query);

    if (!normalizedQuery) {
        return [...projects];
    }

    const searchTerms = normalizedQuery.split(/\s+/);

    return projects.filter((project) => {
        const searchableText = normalizeSearch(
            [
                project.name,
                project.description,
                ...project.config.scenes.map(
                    (scene) => scene.name
                ),
            ].join(" ")
        );

        return searchTerms.every((term) =>
            searchableText.includes(term)
        );
    });
}

export function sortProjects(
    projects: StudioProject[],
    option: ProjectSortOption
): StudioProject[] {
    return [...projects].sort((a, b) => {
        let result = 0;

        switch (option) {
            case "recent":
                result =
                    Date.parse(b.updatedAt) -
                    Date.parse(a.updatedAt);
                break;

            case "oldest":
                result =
                    Date.parse(a.createdAt) -
                    Date.parse(b.createdAt);
                break;

            case "created-newest":
                result =
                    Date.parse(b.createdAt) -
                    Date.parse(a.createdAt);
                break;

            case "name-asc":
                result = a.name.localeCompare(
                    b.name,
                    undefined,
                    { sensitivity: "base" }
                );
                break;

            case "name-desc":
                result = b.name.localeCompare(
                    a.name,
                    undefined,
                    { sensitivity: "base" }
                );
                break;

            case "duration-asc":
                result =
                    getProjectDuration(a) -
                    getProjectDuration(b);
                break;

            case "duration-desc":
                result =
                    getProjectDuration(b) -
                    getProjectDuration(a);
                break;
        }

        return (
            result ||
            a.name.localeCompare(b.name) ||
            a.id.localeCompare(b.id)
        );
    });
}

export function getVisibleProjects(
    projects: StudioProject[],
    query: string,
    sortOption: ProjectSortOption
): StudioProject[] {
    return sortProjects(
        filterProjects(projects, query),
        sortOption
    );
}