import type { StudioProject } from "../types/project";

type Snapshot = { revision: number; projects: StudioProject[] };
const key = "workspace";

export class ProjectSaveConflict extends Error {}

export function openProjectDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("taa-studio", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("projects");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

export function loadProjectSnapshot(database: IDBDatabase): Promise<Snapshot> {
    return new Promise((resolve, reject) => {
        const request = database.transaction("projects").objectStore("projects").get(key);
        request.onsuccess = () => resolve(request.result ?? { revision: 0, projects: [] });
        request.onerror = () => reject(request.error);
    });
}

export function saveProjectSnapshot(database: IDBDatabase, snapshot: Snapshot): Promise<number> {
    return new Promise((resolve, reject) => {
        const transaction = database.transaction("projects", "readwrite");
        const store = transaction.objectStore("projects");
        const read = store.get(key);
        const revision = snapshot.revision + 1;
        let conflict = false;
        read.onsuccess = () => {
            if ((read.result?.revision ?? 0) !== snapshot.revision) {
                conflict = true;
                transaction.abort();
                return;
            }
            store.put({ ...snapshot, revision }, key);
        };
        transaction.oncomplete = () => resolve(revision);
        transaction.onabort = () => reject(conflict
            ? new ProjectSaveConflict("Another Studio tab saved newer changes. This tab's edits are still in memory.")
            : transaction.error ?? new Error("The save was interrupted."));
    });
}
