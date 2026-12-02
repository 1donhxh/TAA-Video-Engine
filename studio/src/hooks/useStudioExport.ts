import { useEffect, useRef, useState } from "react";
import type { DynamicVideoConfig } from "@engine/types/scene";
import { serializeExportRequest } from "../../../src/config/exportLimits";
import { exportIsActive, exportPresetHeader, productionProfileHeader, type ExportPreset, type ExportStatus } from "../types/exportJob";

const jobs = "/__taa/export/jobs";

async function request(path: string, options?: RequestInit) {
    const response = await fetch(path, options);
    if (!response.ok) {
        const body = await response.json().catch(() => null);
        if (response.status === 404) throw new JobUnavailable(body?.error ?? "The export job is unavailable.");
        throw new Error(body?.error ?? "Studio could not contact the export server.");
    }
    return response;
}

class JobUnavailable extends Error {}

export function useStudioExport() {
    const [job, setJob] = useState<ExportStatus>();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const submitting = useRef(false);
    const fileName = useRef("");
    const reportedDownload = useRef<string | undefined>(undefined);
    const activeId = exportIsActive(job) ? job?.id : undefined;

    function report(error: unknown) {
        setError(error instanceof Error ? error.message : "Studio could not export the video.");
    }

    useEffect(() => {
        if (!activeId) return;
        const controller = new AbortController();
        let timer: number;
        async function poll() {
            try {
                const response = await request(jobs + "/" + activeId, { signal: controller.signal });
                const status: ExportStatus = await response.json();
                if (controller.signal.aborted) return;
                setError("");
                setJob((current) => current?.state === status.state && current.frames === status.frames &&
                    current.total === status.total && current.cancelling === status.cancelling &&
                    current.error === status.error ? current : status);
                if (!exportIsActive(status)) return;
            } catch (error) {
                if (controller.signal.aborted) return;
                report(error);
                if (error instanceof JobUnavailable) {
                    setJob(undefined);
                    return;
                }
            }
            timer = window.setTimeout(poll, 300);
        }
        timer = window.setTimeout(poll, 300);
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [activeId]);

    useEffect(() => {
        if (job?.state !== "completed" || reportedDownload.current === job.id) return;
        reportedDownload.current = job.id;
        submitting.current = true;
        setPending(true);
        void (async () => {
            try {
                const response = await request(jobs + "/" + job.id + "/download");
                const url = URL.createObjectURL(await response.blob());
                const link = document.createElement("a");
                link.href = url;
                link.download = fileName.current + ".mp4";
                link.click();
                window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
            } catch (error) {
                report(error);
            } finally {
                submitting.current = false;
                setPending(false);
            }
        })();
    }, [job]);

    async function submit(path: string, options: RequestInit) {
        if (submitting.current || exportIsActive(job)) return;
        submitting.current = true;
        setPending(true);
        setError("");
        try {
            const response = await request(path, options);
            setJob(await response.json());
        } catch (error) {
            report(error);
        } finally {
            submitting.current = false;
            setPending(false);
        }
    }

    function start(config: DynamicVideoConfig, name: string, preset: ExportPreset | { productionProfile: string }) {
        if (submitting.current || exportIsActive(job)) return;
        fileName.current = name.replace(/[^\p{L}\p{N} _-]/gu, "_").trim().slice(0, 100) || "TAA Studio";
        setJob(undefined);
        setError("");

        let body: string;

        try {
            body = serializeExportRequest(config);
        } catch (error) {
            report(error);
            return;
        }

        const production = typeof preset !== "string";
        void submit(production ? "/__taa/export/production" : jobs, {
            method: "POST",
            headers: { "Content-Type": "application/json",
                [production ? productionProfileHeader : exportPresetHeader]: production ? preset.productionProfile : preset },
            body,
        });
    }

    async function cancel() {
        if (!job || job.cancelling) return;
        try {
            const response = await request(jobs + "/" + job.id, { method: "DELETE" });
            const status: ExportStatus = await response.json();
            setJob((current) => current?.id === job.id && exportIsActive(current) ? status : current);
        } catch (error) {
            report(error);
        }
    }

    function retry() {
        if (job) void submit(jobs + "/" + job.id + "/retry", { method: "POST" });
    }

    return { job, pending, error, start, cancel, retry };
}
