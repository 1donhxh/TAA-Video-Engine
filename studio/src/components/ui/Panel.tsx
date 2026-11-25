import type { ReactNode } from "react";

type PanelProps = {
    title: string;
    children: ReactNode;
    actions?: ReactNode;
    className?: string;
};

export default function Panel({
    title,
    children,
    actions,
    className = "",
}: PanelProps) {
    return (
        <section className={`ui-panel ${className}`}>
            <header className="ui-panel-header">
                <h2>{title}</h2>

                {actions && (
                    <div className="ui-panel-actions">
                        {actions}
                    </div>
                )}
            </header>

            <div className="ui-panel-content">
                {children}
            </div>
        </section>
    );
}