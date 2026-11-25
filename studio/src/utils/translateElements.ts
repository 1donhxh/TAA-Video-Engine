import type { ElementPosition } from "@engine/types/scene";

export function translateElements(
    positions: ReadonlyMap<string, ElementPosition>,
    delta: ElementPosition
): Map<string, ElementPosition> {
    const starts = [...positions.values()];
    if (!starts.length) return new Map();
    const clampAxis = (axis: keyof ElementPosition) => Math.max(
        -Math.min(...starts.map((position) => position[axis])),
        Math.min(100 - Math.max(...starts.map((position) => position[axis])), delta[axis])
    );
    const x = clampAxis("x");
    const y = clampAxis("y");
    return new Map([...positions].map(([id, position]) => [
        id, { x: position.x + x, y: position.y + y },
    ]));
}
