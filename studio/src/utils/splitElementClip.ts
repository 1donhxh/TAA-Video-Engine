import type { SceneElement } from "@engine/types/scene";

export function canSplitClip(element: SceneElement, frame: number, sceneFrames: number) {
    return !element.locked && Number.isSafeInteger(frame) && frame > (element.start ?? 0) &&
        frame < Math.min(element.end ?? sceneFrames, sceneFrames);
}

export function splitElementClip(element: SceneElement, frame: number, sceneFrames: number) {
    if (!canSplitClip(element, frame, sceneFrames)) return null;
    const left = { ...element, end: frame };
    const right = {
        ...structuredClone(element),
        id: `element-${crypto.randomUUID()}`,
        start: frame,
        animationOffset: (element.animationOffset ?? 0) + frame - (element.start ?? 0),
    };
    return { left, right };
}
