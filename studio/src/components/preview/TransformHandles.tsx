import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import type { ElementTransform } from "@engine/types/scene";
import { playerController } from "../../store/playerController";

const DEFAULT_TRANSFORM = { scale: 1, rotation: 0 };
const clampScale = (value: number) => Math.max(0.1, Math.min(10, value));
const normalizeAngle = (value: number) => ((value % 360 + 540) % 360) - 180;

type Mode = "resize" | "rotate";
type Props = {
    element: HTMLElement;
    compositionWidth: number;
    transform?: ElementTransform;
    onChange: (transform: ElementTransform) => void;
};

export default function TransformHandles({ element, compositionWidth, transform = DEFAULT_TRANSFORM, onChange }: Props) {
    const [previewScale, setPreviewScale] = useState(1);
    useLayoutEffect(() => {
        const canvas = element.closest(".workspace-canvas");
        if (!canvas) return;
        const measure = () => {
            const width = canvas.getBoundingClientRect().width;
            if (width > 0) setPreviewScale(width / compositionWidth);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(canvas);
        return () => observer.disconnect();
    }, [element, compositionWidth]);
    const size = 16 / (previewScale * transform.scale);
    const drag = useRef<{
        pointerId: number;
        mode: Mode;
        centerX: number;
        centerY: number;
        distance: number;
        angle: number;
        transform: ElementTransform;
    } | null>(null);

    const start = (event: PointerEvent<HTMLButtonElement>, mode: Mode) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.stopPropagation();
        playerController.pause();
        const bounds = element.getBoundingClientRect();
        const centerX = bounds.left + bounds.width / 2;
        const centerY = bounds.top + bounds.height / 2;
        const dx = event.clientX - centerX;
        const dy = event.clientY - centerY;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
            pointerId: event.pointerId, mode, centerX, centerY,
            distance: Math.max(1, Math.hypot(dx, dy)),
            angle: Math.atan2(dy, dx),
            transform,
        };
    };

    const move = (event: PointerEvent<HTMLButtonElement>) => {
        const gesture = drag.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;
        event.stopPropagation();
        const dx = event.clientX - gesture.centerX;
        const dy = event.clientY - gesture.centerY;
        if (gesture.mode === "resize") {
            const scale = clampScale(gesture.transform.scale * Math.hypot(dx, dy) / gesture.distance);
            onChange({ ...gesture.transform, scale });
        } else if (Math.hypot(dx, dy) > 1) {
            const delta = (Math.atan2(dy, dx) - gesture.angle) * 180 / Math.PI;
            const angle = gesture.transform.rotation + delta;
            onChange({ ...gesture.transform, rotation: normalizeAngle(event.shiftKey ? Math.round(angle / 15) * 15 : angle) });
        }
    };

    const nudge = (event: KeyboardEvent<HTMLButtonElement>, mode: Mode) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        event.stopPropagation();
        playerController.pause();
        const direction = event.key === "ArrowRight" ? 1 : -1;
        onChange(mode === "resize"
            ? { ...transform, scale: clampScale(transform.scale + direction * 0.05) }
            : { ...transform, rotation: normalizeAngle(transform.rotation + direction * (event.shiftKey ? 15 : 1)) });
    };

    return (
        <>
            {(["resize", "rotate"] as const).map((mode) => (
                <button key={mode}
                    className={`canvas-transform-handle canvas-transform-handle--${mode}`}
                    type="button"
                    style={{ width: size, height: size, borderWidth: size / 8, top: mode === "rotate" ? -size * 1.4 : undefined }}
                    aria-label={mode === "resize" ? "Resize selected element" : "Rotate selected element"}
                    title={mode === "resize" ? "Drag to resize" : "Drag to rotate"}
                    onPointerDown={(event) => start(event, mode)}
                    onPointerMove={move}
                    onPointerUp={move}
                    onLostPointerCapture={(event) => {
                        if (drag.current?.pointerId === event.pointerId) drag.current = null;
                    }}
                    onKeyDown={(event) => nudge(event, mode)} />
            ))}
        </>
    );
}
