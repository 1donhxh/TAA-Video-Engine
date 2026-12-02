import type { StudioProject } from "../types/project";
import { isObject, validateImportedConfig } from "./importProject";

const format = "taa-studio-project-backup";
const version = 1;
export const backupLimitMB = 128;
const maxBytes = backupLimitMB * 1024 * 1024;
const statuses = new Set(["draft", "ready", "rendering", "completed", "failed"]);

export function parseProjectBackup(json: string): StudioProject {
    let backup: unknown;
    try {
        backup = JSON.parse(json.replace(/^\uFEFF/, ""));
    } catch {
        throw new Error("This backup contains invalid JSON.");
    }
    if (!isObject(backup) || backup.format !== format) {
        throw new Error("Select a TAA Studio project backup.");
    }
    if (backup.version !== version) {
        throw new Error("This backup version is unsupported.");
    }
    const project = backup.project;
    if (!isObject(project) || typeof project.id !== "string" || !project.id.trim() ||
        typeof project.name !== "string" || !project.name.trim() ||
        typeof project.description !== "string" ||
        typeof project.createdAt !== "string" || !Number.isFinite(Date.parse(project.createdAt)) ||
        typeof project.updatedAt !== "string" || !Number.isFinite(Date.parse(project.updatedAt)) ||
        typeof project.status !== "string" || !statuses.has(project.status) ||
        (project.thumbnail !== null && typeof project.thumbnail !== "string")) {
        throw new Error("This backup contains invalid project details.");
    }
    validateImportedConfig(project.config);
    if (project.id !== project.config.id || project.name !== project.config.title) {
        throw new Error("The backup's project details do not match its configuration.");
    }
    if (project.config.scenes.some(({ soundEffects }) => soundEffects !== undefined &&
        (!Array.isArray(soundEffects) || soundEffects.some((effect) => !isObject(effect) ||
            typeof effect.id !== "string" || typeof effect.src !== "string" || !effect.src.trim() ||
            (effect.start !== undefined && (!Number.isSafeInteger(effect.start) || effect.start < 0)) ||
            (effect.volume !== undefined && !Number.isFinite(effect.volume)))))) {
        throw new Error("The backup contains invalid sound effects.");
    }
    return project as StudioProject;
}

export async function readProjectBackup(file: File): Promise<StudioProject> {
    if (file.size > maxBytes) throw new Error(`Backups are limited to ${backupLimitMB} MB.`);
    const project = parseProjectBackup(await file.text());

    const { validateImportedMedia } =
        await import("./validateImportedMedia");

    await validateImportedMedia(project.config);

    return project;
}

export function downloadProjectBackup(project: StudioProject): void {
    const data = new Blob([JSON.stringify({ format, version, project })], { type: "application/json" });
    if (data.size > maxBytes) throw new Error(`Backups are limited to ${backupLimitMB} MB.`);
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${project.name.replace(/[^a-z0-9_-]+/gi, "-").slice(0, 80)}.taa-backup.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function availableProjectCopy(
    project: StudioProject,
    existing: StudioProject[],
    recovery = false,
): StudioProject {
    const names = new Set(existing.map(({ name }) => name.trim().toLowerCase()));
    const idTaken = existing.some(({ id }) => id === project.id);
    if (!recovery && !idTaken && !names.has(project.name.trim().toLowerCase())) return project;

    const id = recovery || idTaken ? `taa-${crypto.randomUUID()}` : project.id;
    const base = `${project.name} (${recovery ? "Recovered" : "Restored"})`;
    let name = base;
    for (let suffix = 2; names.has(name.toLowerCase()); suffix++) name = `${base} ${suffix}`;
    return { ...project, id, name, config: { ...project.config, id, title: name } };
}
