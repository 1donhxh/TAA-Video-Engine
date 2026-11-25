import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { SceneElement, TimelineScene } from "@engine/types/scene";
import { getElementDisplayName } from "../../utils/elementFactory";

export type ClipTiming = { start: number; end?: number };
type EditMode = "move" | "start" | "end";
type Props = {
    element: SceneElement;
    entry: TimelineScene;
    pixelsPerFrame: number;
    selected: boolean;
    onSelect: (frame: number) => void;
    onChange: (timing: ClipTiming) => void;
};

export function changeClipTiming(timing: ClipTiming, delta: number, mode: EditMode, sceneFrames: number): ClipTiming {
    const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
    const start = clamp(timing.start, 0, sceneFrames - 1);
    const end = clamp(timing.end ?? sceneFrames, start + 1, sceneFrames);
    if (mode === "start") return { start: clamp(start + delta, 0, end - 1), end: timing.end };
    if (mode === "end") return { start, end: clamp(end + delta, start + 1, sceneFrames) };

    const duration = end - start;
    const maxStart = timing.end === undefined ? sceneFrames - 1 : sceneFrames - duration;
    const nextStart = clamp(start + delta, 0, maxStart);
    return { start: nextStart, end: timing.end === undefined ? undefined : nextStart + duration };
}

export default function ElementClip({ element, entry, pixelsPerFrame, selected, onSelect, onChange }: Props) {
    const [draft, setDraft] = useState<ClipTiming | null>(null);
    const drag = useRef<{ id: number; x: number; timing: ClipTiming; mode: EditMode } | null>(null);
    const timing = { start: element.start ?? 0, end: element.end };
    const { durationInFrames: sceneFrames, startFrame } = entry;
    const visible = changeClipTiming(draft ?? timing, 0, "start", sceneFrames);
    const name = element.name || getElementDisplayName(element);
    const seek = () => onSelect(startFrame + visible.start);
    const startDrag = (event: PointerEvent<HTMLButtonElement>, mode: EditMode) => {
        if (element.locked || event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, timing, mode };
    };
    const changeFromPointer = (event: PointerEvent<HTMLButtonElement>) => {
        const active = drag.current;
        if (!active || active.id !== event.pointerId) return;
        const delta = Math.round((event.clientX - active.x) / pixelsPerFrame);
        return delta === 0 ? active.timing : changeClipTiming(active.timing, delta, active.mode, sceneFrames);
    };
    const clearDrag = () => { drag.current = null; setDraft(null); };
    const control = (mode: EditMode, label: string) => (
        <button type="button" className={`timeline-clip-control timeline-clip-control--${mode}`}
            aria-label={label} aria-pressed={mode === "move" ? selected : undefined}
            disabled={mode !== "move" && element.locked}
            onPointerDown={(event) => startDrag(event, mode)}
            onPointerMove={(event) => { const next = changeFromPointer(event); if (next) setDraft(next); }}
            onPointerCancel={clearDrag}
            onLostPointerCapture={clearDrag}
            onPointerUp={(event) => {
                const next = changeFromPointer(event);
                if (!next) return;
                clearDrag();
                if (next.start !== timing.start || next.end !== timing.end) onChange(next);
                onSelect(startFrame + Math.min(sceneFrames - 1, next.start));
            }}
            onClick={(event) => { if (event.detail === 0 || element.locked) seek(); }}
            onKeyDown={(event) => {
                if (element.locked || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
                event.preventDefault();
                const next = changeClipTiming(timing, event.key === "ArrowLeft" ? -1 : 1, mode, sceneFrames);
                if (next.start !== timing.start || next.end !== timing.end) onChange(next);
                onSelect(startFrame + next.start);
            }}>
            {mode === "move" && <span>{name}</span>}
        </button>
    );
    return <div className="timeline-track">
        <div className={`timeline-element-clip${selected ? " is-selected" : ""}${element.hidden ? " is-hidden" : ""}`}
            title={`${name} · frames ${visible.start}–${Math.min(visible.end ?? sceneFrames, sceneFrames) - 1}${element.locked ? " · Locked" : ""}`}
            style={{
                left: (startFrame + visible.start) * pixelsPerFrame,
                width: Math.max(2, (Math.min(visible.end ?? sceneFrames, sceneFrames) - visible.start) * pixelsPerFrame),
            }}>
            {control("move", `Select or move ${name}`)}
            {!element.locked && control("start", `Trim start of ${name}`)}
            {!element.locked && control("end", `Trim end of ${name}`)}
        </div>
    </div>;
}
