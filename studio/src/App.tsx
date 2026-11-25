import { useEffect } from "react";
import DashboardPage from "./pages/DashboardPage";
import EditorPage from "./pages/EditorPage";

import { useProjectStore } from "./store/projectStore";
import { startProjectPersistence, useProjectSaveStatus } from "./store/projectPersistence";

export default function App() {
    const loading = useProjectSaveStatus((state) => state.status === "loading");
    const message = useProjectSaveStatus((state) => state.message);
    useEffect(() => { void startProjectPersistence(); }, []);
    const activeProjectId = useProjectStore(
        (state) => state.activeProjectId
    );

    if (loading) return <p className="project-storage-notice" role="status">Loading Studio projects…</p>;
    return <>
        {message && <p className="project-storage-notice" role="alert">{message}</p>}
        {activeProjectId ? <EditorPage key={activeProjectId} /> : <DashboardPage />}
    </>;
}
