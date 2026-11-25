import {
    Search,
    X,
    LayoutGrid,
    List,
} from "lucide-react";

import IconButton from "../ui/IconButton";

import { useProjectStore } from "../../store/projectStore";

import type {
    ProjectSortOption,
} from "../../types/project";

const sortOptions: {
    value: ProjectSortOption;
    label: string;
}[] = [
    {
        value: "recent",
        label: "Recently updated",
    },
    {
        value: "created-newest",
        label: "Newest created",
    },
    {
        value: "oldest",
        label: "Oldest created",
    },
    {
        value: "name-asc",
        label: "Name A–Z",
    },
    {
        value: "name-desc",
        label: "Name Z–A",
    },
    {
        value: "duration-asc",
        label: "Shortest duration",
    },
    {
        value: "duration-desc",
        label: "Longest duration",
    },
];

export default function DashboardFilters() {
    const searchQuery = useProjectStore(
        (state) => state.searchQuery
    );

    const sortOption = useProjectStore(
        (state) => state.sortOption
    );

    const viewMode = useProjectStore(
        (state) => state.viewMode
    );

    const setSearchQuery = useProjectStore(
        (state) => state.setSearchQuery
    );

    const setSortOption = useProjectStore(
        (state) => state.setSortOption
    );

    const setViewMode = useProjectStore(
        (state) => state.setViewMode
    );

    return (
        <div className="dashboard-filters">
            <div className="dashboard-search">
                <Search size={16} />

                <input
                    type="search"
                    placeholder="Search projects..."
                    aria-label="Search projects"
                    value={searchQuery}
                    onChange={(event) =>
                        setSearchQuery(event.target.value)
                    }
                    onKeyDown={(event) => {
                        if (event.key === "Escape") {
                            setSearchQuery("");
                        }
                    }}
                />

                {searchQuery && (
                    <button
                        type="button"
                        className="dashboard-clear-search"
                        aria-label="Clear search"
                        title="Clear search"
                        onClick={() => setSearchQuery("")}
                    >
                        <X size={15} />
                    </button>
                )}
            </div>

            <select
                aria-label="Sort projects"
                value={sortOption}
                onChange={(event) =>
                    setSortOption(
                        event.target.value as ProjectSortOption
                    )
                }
            >
                {sortOptions.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>

            <div className="dashboard-view-controls">
                <IconButton
                    icon={<LayoutGrid size={17} />}
                    label="Grid view"
                    active={viewMode === "grid"}
                    aria-pressed={viewMode === "grid"}
                    onClick={() => setViewMode("grid")}
                />

                <IconButton
                    icon={<List size={17} />}
                    label="List view"
                    active={viewMode === "list"}
                    aria-pressed={viewMode === "list"}
                    onClick={() => setViewMode("list")}
                />
            </div>
        </div>
    );
}