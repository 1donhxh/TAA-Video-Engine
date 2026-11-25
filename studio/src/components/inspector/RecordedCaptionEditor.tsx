import { useState } from "react";
import type { CaptionCue, RecordedNarration } from "@engine/types/audio";

type Draft = { index: number | null; start: string; end: string; text: string };

export default function RecordedCaptionEditor({ recording, getSourceTime, onChange }: {
    recording: RecordedNarration;
    getSourceTime: () => number | null;
    onChange: (cues: CaptionCue[]) => void;
}) {
    const [draft, setDraft] = useState<Draft | null>(null);
    const [error, setError] = useState("");
    const [session, setSession] = useState(recording);
    const cues = recording.captions ?? [];

    if (session.src !== recording.src || session.captions !== recording.captions) {
        setSession(recording);
        setDraft(null);
        setError("");
    }

    const edit = (index: number | null) => {
        const cue = index === null ? undefined : cues[index];
        const start = cue?.start ?? getSourceTime();
        if (start === null) {
            setError("Move the playhead inside the narration clip to add a caption.");
            return;
        }
        const end = cue?.end ?? Math.min(recording.durationInSeconds, start + 2);
        setError("");
        setDraft({ index, start: String(start), end: String(end), text: cue?.text ?? "" });
    };

    return <div className="recorded-caption-editor">
        <label><span>Caption to edit</span>
            <select value={draft?.index ?? ""} onChange={(event) => {
                if (event.target.value === "") { setDraft(null); setError(""); }
                else edit(Number(event.target.value));
            }}>
                <option value="">Choose a caption</option>
                {cues.map((cue, index) =>
                    <option key={index} value={index}>{cue.start.toFixed(2)} s · {cue.text.slice(0, 60)}</option>)}
            </select>
        </label>
        <button type="button" className="inspector-scene-button" onClick={() => edit(null)}>Add caption at playhead</button>
        {error && <p role="alert">{error}</p>}
        {draft && <form onSubmit={(event) => {
            event.preventDefault();
            const start = Number(draft.start);
            const end = Number(draft.end);
            const text = draft.text.trim();
            if (!text || !draft.start.trim() || !draft.end.trim() ||
                !Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
                setError("Enter caption text and an end time after its start.");
                return;
            }
            const cue = { start, end, text };
            const next = draft.index === null ? [...cues, cue] :
                cues.map((item, index) => index === draft.index ? cue : item);
            onChange(next.sort((a, b) => a.start - b.start));
            setDraft(null);
            setError("");
        }}>
            <label><span>Caption text</span><textarea value={draft.text} onChange={(event) =>
                setDraft({ ...draft, text: event.target.value })} /></label>
            <label><span>Source start (seconds)</span><input type="number" min="0" step="any" value={draft.start}
                onChange={(event) => setDraft({ ...draft, start: event.target.value })} /></label>
            <label><span>Source end (seconds)</span><input type="number" min="0" step="any" value={draft.end}
                onChange={(event) => setDraft({ ...draft, end: event.target.value })} /></label>
            <button type="submit" className="inspector-scene-button">Save caption</button>
            <button type="button" className="inspector-scene-button" onClick={() => { setDraft(null); setError(""); }}>Cancel</button>
            {draft.index !== null && <button type="button" className="inspector-scene-button" onClick={() => {
                onChange(cues.filter((_, index) => index !== draft.index));
                setDraft(null);
            }}>Delete caption</button>}
        </form>}
    </div>;
}
