export const exportPresets = {
    compact: { label: "Compact", crf: 28 },
    balanced: { label: "Balanced", crf: null },
    high: { label: "High Quality", crf: 16 },
} as const;

export type ExportPreset = keyof typeof exportPresets;
export const defaultExportPreset: ExportPreset = "balanced";
export const exportPresetHeader = "x-taa-export-preset";

export function isExportPreset(value: unknown): value is ExportPreset {
    return typeof value === "string" && Object.hasOwn(exportPresets, value);
}

export type ExportStatus = {
    id: string;
    preset: ExportPreset;
    state: "queued" | "preparing" | "rendering" | "encoding" | "completed" | "failed" | "cancelled";
    frames?: number;
    total?: number;
    error?: string;
    cancelling?: boolean;
};

export function exportIsActive(job?: ExportStatus) {
    return job?.state === "queued" || job?.state === "preparing" ||
        job?.state === "rendering" || job?.state === "encoding";
}
