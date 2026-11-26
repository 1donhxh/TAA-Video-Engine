export const exportPresets = {
    compact: { label: "Compact", crf: 28 },
    balanced: { label: "Balanced", crf: null },
    high: { label: "High Quality", crf: 16 },
} as const;

export type ExportPreset = keyof typeof exportPresets;
export type ProductionQualityReport = {
    checks: { name: string; passed: boolean }[];
};
export type ExportVerification =
    | { passed: true; width: number; height: number; fps: number; frames: number;
        durationSeconds: number; sizeBytes: number; videoCodec: "h264"; audioCodec: "aac" | null }
    | { passed: false; issues: string[]; action: string };
export const defaultExportPreset: ExportPreset = "balanced";
export const exportPresetHeader = "x-taa-export-preset";
export const productionProfileHeader = "x-taa-production-profile";

export function isExportPreset(value: unknown): value is ExportPreset {
    return typeof value === "string" && Object.hasOwn(exportPresets, value);
}

export type ExportStatus = {
    id: string;
    preset: ExportPreset;
    productionProfile?: string;
    productionQuality?: ProductionQualityReport;
    state: "queued" | "preparing" | "rendering" | "encoding" | "verifying" | "completed" | "failed" | "cancelled";
    frames?: number;
    total?: number;
    error?: string;
    cancelling?: boolean;
    verification?: ExportVerification;
};

export function exportIsActive(job?: ExportStatus) {
    return job?.state === "queued" || job?.state === "preparing" ||
        job?.state === "rendering" || job?.state === "encoding" || job?.state === "verifying";
}
