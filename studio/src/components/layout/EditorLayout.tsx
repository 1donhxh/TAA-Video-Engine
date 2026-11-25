import type { ReactNode } from "react";

type EditorLayoutProps = {
    toolbar: ReactNode;
    sidebar: ReactNode;
    preview: ReactNode;
    inspector: ReactNode;
    timeline: ReactNode;
};

export default function EditorLayout({
    toolbar,
    sidebar,
    preview,
    inspector,
    timeline,
}: EditorLayoutProps) {
    return (
        <div className="editor-layout">
            <header className="editor-toolbar">
                {toolbar}
            </header>

            <aside className="editor-sidebar">
                {sidebar}
            </aside>

            <main className="editor-preview">
                {preview}
            </main>

            <aside className="editor-inspector">
                {inspector}
            </aside>

            <section className="editor-timeline">
                {timeline}
            </section>
        </div>
    );
}