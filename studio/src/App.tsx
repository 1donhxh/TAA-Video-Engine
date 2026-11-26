import { useEffect, useState } from "react";
import DashboardPage from "./pages/DashboardPage";
import EditorPage from "./pages/EditorPage";

import { useProjectStore } from "./store/projectStore";
import { projectsWithLocalChanges, recoverConflictingProjects, startProjectPersistence, useProjectSaveStatus } from "./store/projectPersistence";
import { downloadProjectBackup } from "./utils/projectBackup";
import Button from "./components/ui/Button";
import { useStudioExport } from "./hooks/useStudioExport";

export default function App() {
    const studioExport = useStudioExport();
    const loading = useProjectSaveStatus((state) => state.status === "loading");
    const status = useProjectSaveStatus((state) => state.status);
    const projects = useProjectStore((state) => state.projects);
    const [backupError, setBackupError] = useState("");
    const message = useProjectSaveStatus((state) => state.message);
    useEffect(() => { void startProjectPersistence(); }, []);
    const activeProjectId = useProjectStore(
        (state) => state.activeProjectId
    );

    if (loading) return <p className="project-storage-notice" role="status">Loading Studio projects…</p>;
    return <>
        {message && status !== "conflict" && status !== "recovering" &&
            <p className="project-storage-notice" role={status === "saved" ? "status" : "alert"}>{message}</p>}
        {(status === "conflict" || status === "recovering") && <section className="project-storage-notice" aria-label="Project save conflict">
            {message && <p role="alert">{message}</p>}
            <p>Recover to load the latest workspace and keep your new or edited projects as separate copies. Deletions from this tab are skipped.</p>
            <Button disabled={status === "recovering"} onClick={() => {
                setBackupError("");
                void recoverConflictingProjects();
            }}>{status === "recovering" ? "Recovering…" : "Recover this tab’s edits"}</Button>
            {projectsWithLocalChanges(projects).map((project) => <Button key={project.id} onClick={() => {
                setBackupError("");
                try {
                    downloadProjectBackup(project);
                } catch (error) {
                    setBackupError(error instanceof Error ? error.message : "Unable to download backup.");
                }
            }}>Back up {project.name}</Button>)}
            {backupError && <p role="alert">{backupError}</p>}
        </section>}
        <div style={{ display: "contents" }} inert={status === "recovering"}>
            {activeProjectId ? <EditorPage key={activeProjectId} studioExport={studioExport} /> : <DashboardPage />}
        </div>
    </>;
}
