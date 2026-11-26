export type ExportStatus = {
    id: string;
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
