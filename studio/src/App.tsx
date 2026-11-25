import {
    Clapperboard,
    Lightbulb,
    Layers,
    Film,
    AudioLines,
    Settings,
    CheckCircle2,
} from "lucide-react";

const features = [
    {
        icon: Layers,
        title: "Scene Editor",
        description: "Build and organize animated scenes.",
    },
    {
        icon: Film,
        title: "Live Preview",
        description: "Preview your videos in real time.",
    },
    {
        icon: AudioLines,
        title: "Audio Engine",
        description: "Manage narration, captions and sound.",
    },
    {
        icon: Settings,
        title: "Production Engine",
        description: "Render and export finished videos.",
    },
];

export default function App() {
    return (
        <div className="app">
            <header className="app-header">
                <div className="brand">
                    <div className="brand-icon">
                        <Lightbulb size={24} />
                    </div>

                    <div>
                        <h1>TAA Studio</h1>
                        <span>The Animated Answer</span>
                    </div>
                </div>

                <span className="version">
                    v0.1.0 Alpha
                </span>
            </header>

            <main className="welcome">
                <div className="welcome-icon">
                    <Clapperboard size={48} />
                </div>

                <h2>Ideas into Animation.</h2>

                <p className="welcome-description">
                    Your workspace for creating educational
                    motion graphics and animated videos.
                </p>

                <div className="status">
                    <CheckCircle2 size={16} />
                    Application foundation initialized
                </div>

                <div className="feature-grid">
                    {features.map((feature) => {
                        const Icon = feature.icon;

                        return (
                            <article
                                className="feature-card"
                                key={feature.title}
                            >
                                <Icon size={26} />

                                <h3>{feature.title}</h3>

                                <p>{feature.description}</p>

                                <span className="feature-status">
                                    Coming soon
                                </span>
                            </article>
                        );
                    })}
                </div>
            </main>

            <footer className="app-footer">
                <span>The Animated Answer Video Engine</span>
                <span>Development Build</span>
            </footer>
        </div>
    );
}