import type { SceneElement } from "../types/element";

export function elementsByLayer(elements: readonly SceneElement[]) {
    return [...elements].sort((a, b) => (a.zIndex ?? 1) - (b.zIndex ?? 1));
}
