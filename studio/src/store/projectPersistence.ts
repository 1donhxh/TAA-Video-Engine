import { create } from "zustand";
import { useProjectStore } from "./projectStore";
import { loadProjectSnapshot, openProjectDatabase, ProjectSaveConflict, saveProjectSnapshot } from "./projectDatabase";
import { availableProjectCopy } from "../utils/projectBackup";
import { validateImportedConfig } from "../utils/importProject";

async function loadVerifiedSnapshot(connection: IDBDatabase) {
    const snapshot = await loadProjectSnapshot(connection);
    for (const project of snapshot.projects) {
        if (!project.config.assets?.some((asset) => asset.type === "video")) continue;
        const { validateImportedMedia } = await import("../utils/validateImportedMedia");
        validateImportedConfig(project.config);
        await validateImportedMedia(project.config);
    }
    return snapshot;
}

type SaveStatus = "loading" | "saved" | "pending" | "saving" | "error" | "conflict" | "recovering";
export const useProjectSaveStatus = create<{ status: SaveStatus; message: string }>(() => ({
    status: "loading", message: "",
}));

let started = false;
let database: IDBDatabase | undefined;
let revision = 0;
let savedProjects = useProjectStore.getState().projects;
let scheduled: number | undefined;
let inFlight: Promise<void> | undefined;

const setStatus = (status: SaveStatus, message = "") => {
    const current = useProjectSaveStatus.getState();
    if (current.status !== status || current.message !== message) {
        useProjectSaveStatus.setState({ status, message });
    }
};

export async function saveProjects(): Promise<void> {
    window.clearTimeout(scheduled);
    if (!database || recoveryRequired()) return;
    if (inFlight) await inFlight;
    if (recoveryRequired()) return;
    if (inFlight) return saveProjects();

    const projects = useProjectStore.getState().projects;
    if (projects === savedProjects) return;
    const store = database;
    setStatus("saving");
    inFlight = saveProjectSnapshot(store, { projects, revision }).then((nextRevision) => {
        revision = nextRevision;
        savedProjects = projects;
        setStatus(useProjectStore.getState().projects === projects ? "saved" : "pending");
    }).catch((error: unknown) => {
        setStatus(error instanceof ProjectSaveConflict ? "conflict" : "error",
            error instanceof Error ? error.message : "Unable to save Studio projects.");
    }).finally(() => { inFlight = undefined; });
    await inFlight;
}

function recoveryRequired(): boolean {
    const { status } = useProjectSaveStatus.getState();
    return status === "conflict" || status === "recovering";
}

export function projectsWithLocalChanges(projects: typeof savedProjects): typeof savedProjects {
    const baseline = new Set(savedProjects);
    return projects.filter((project) => !baseline.has(project));
}

export async function recoverConflictingProjects(): Promise<void> {
    if (!database || useProjectSaveStatus.getState().status !== "conflict") return;
    setStatus("recovering");
    const local = useProjectStore.getState().projects;
    try {
        const latest = await loadVerifiedSnapshot(database);
        const recovered = [...latest.projects];
        for (const project of projectsWithLocalChanges(local)) {
            recovered.push(availableProjectCopy(project, recovered, true));
        }
        const nextRevision = recovered.length === latest.projects.length
            ? latest.revision
            : await saveProjectSnapshot(database, { revision: latest.revision, projects: recovered });

        if (useProjectStore.getState().projects !== local) {
            setStatus("conflict", "More edits arrived during recovery. Recover again to save those edits.");
            return;
        }
        revision = nextRevision;
        savedProjects = recovered;
        useProjectStore.setState({ projects: recovered, activeProjectId: null });
        setStatus("saved", recovered.length === latest.projects.length
            ? "Loaded the latest saved workspace."
            : "Recovered this tab's edits as separate projects. The latest saved originals are in your workspace.");
    } catch (error) {
        setStatus("conflict", error instanceof Error ? error.message : "Recovery failed. Your local edits remain available.");
    }
}

export async function startProjectPersistence(): Promise<void> {
    if (started) return;
    started = true;
    try {
        const connection = await openProjectDatabase();
        const snapshot = await loadVerifiedSnapshot(connection);
        database = connection;
        revision = snapshot.revision;
        savedProjects = snapshot.projects;
        const inMemory = useProjectStore.getState().projects;
        if (inMemory.length) {
            const merged = new Map(savedProjects.map((project) => [project.id, project]));
            for (const project of inMemory) merged.set(project.id, project);
            useProjectStore.setState({ projects: [...merged.values()] });
            void saveProjects();
        } else {
            useProjectStore.setState({ projects: savedProjects });
            setStatus("saved");
        }
    } catch (error) {
        setStatus("error", error instanceof Error ? error.message : "Unable to load Studio projects.");
    }

    useProjectStore.subscribe((state, previous) => {
        if (state.projects === previous.projects) return;
        if (!database || recoveryRequired()) return;
        setStatus("pending");
        window.clearTimeout(scheduled);
        scheduled = window.setTimeout(() => void saveProjects(), 500);
    });

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") void saveProjects();
    });
    window.addEventListener("beforeunload", (event) => {
        if (useProjectStore.getState().projects === savedProjects) return;
        event.preventDefault();
        event.returnValue = "";
    });
}
