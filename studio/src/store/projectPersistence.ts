import { create } from "zustand";
import { useProjectStore } from "./projectStore";
import { loadProjectSnapshot, openProjectDatabase, saveProjectSnapshot } from "./projectDatabase";

type SaveStatus = "loading" | "saved" | "pending" | "saving" | "error";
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
    if (!database) return;
    if (inFlight) await inFlight;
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
        setStatus("error", error instanceof Error ? error.message : "Unable to save Studio projects.");
    }).finally(() => { inFlight = undefined; });
    await inFlight;
}

export async function startProjectPersistence(): Promise<void> {
    if (started) return;
    started = true;
    try {
        const connection = await openProjectDatabase();
        const snapshot = await loadProjectSnapshot(connection);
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
        if (!database) return;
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
