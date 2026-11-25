import { useEffect, useRef, useState } from "react";

import {
    MoreHorizontal,
    Copy,
    Trash2,
    ArrowUp,
    ArrowDown,
} from "lucide-react";

import IconButton from "../ui/IconButton";

type SceneActionMenuProps = {
    sceneName: string;
    onDuplicate?: () => void;
    onDelete?: () => void;
    onMoveUp?: () => void;
    onMoveDown?: () => void;
};

export default function SceneActionMenu({
    sceneName,
    onDuplicate,
    onDelete,
    onMoveUp,
    onMoveDown,
}: SceneActionMenuProps) {
    const [open, setOpen] = useState(false);

    const menuRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        const handleOutsideClick = (
            event: PointerEvent
        ) => {
            if (
                event.target instanceof Node &&
                !menuRef.current?.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        const handleKeyDown = (
            event: KeyboardEvent
        ) => {
            if (event.key === "Escape") {
                setOpen(false);

                triggerRef.current
                    ?.querySelector("button")
                    ?.focus();
            }
        };

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [open]);

    const runAction = (
        action?: () => void
    ) => {
        if (!action) return;

        setOpen(false);
        action();
    };

    return (
        <div
            ref={menuRef}
            className="scene-action-menu"
        >
            <div ref={triggerRef}>
                <IconButton
                    icon={<MoreHorizontal size={16} />}
                    label={`Options for ${sceneName}`}
                    active={open}
                    aria-expanded={open}
                    onClick={() =>
                        setOpen((current) => !current)
                    }
                />
            </div>

            {open && (
                <div className="scene-action-dropdown">
                    <button
                        type="button"
                        disabled={!onDuplicate}
                        onClick={() =>
                            runAction(onDuplicate)
                        }
                    >
                        <Copy size={15} />
                        Duplicate
                    </button>

                    <div className="scene-action-divider" />

                    <button
                        type="button"
                        disabled={!onMoveUp}
                        onClick={() =>
                            runAction(onMoveUp)
                        }
                    >
                        <ArrowUp size={15} />
                        Move up
                    </button>

                    <button
                        type="button"
                        disabled={!onMoveDown}
                        onClick={() =>
                            runAction(onMoveDown)
                        }
                    >
                        <ArrowDown size={15} />
                        Move down
                    </button>

                    <div className="scene-action-divider" />

                    <button
                        type="button"
                        className="scene-action-danger"
                        disabled={!onDelete}
                        onClick={() =>
                            runAction(onDelete)
                        }
                    >
                        <Trash2 size={15} />
                        Delete
                    </button>
                </div>
            )}
        </div>
    );
}