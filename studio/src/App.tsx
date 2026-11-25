import DashboardPage from "./pages/DashboardPage";
import EditorPage from "./pages/EditorPage";

import { useProjectStore } from "./store/projectStore";

export default function App() {
    const activeProjectId = useProjectStore(
        (state) => state.activeProjectId
    );

    return activeProjectId
        ? <EditorPage key={activeProjectId} />
        : <DashboardPage />;
}