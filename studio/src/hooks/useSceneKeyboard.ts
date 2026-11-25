import { useEffect } from "react";

type SceneKeyboardOptions = {
    sceneIds: string[];
    selectedSceneId: string | null;
    onSelectScene: (id: string) => void;
    enabled?: boolean;
};

export function useSceneKeyboard({
    sceneIds,
    selectedSceneId,
    onSelectScene,
    enabled = true,
}: SceneKeyboardOptions) {
    useEffect(() => {
        if (!enabled || sceneIds.length === 0) {
            return;
        }

        const handleKeyDown = (
            event: KeyboardEvent
        ) => {
            if (
                event.defaultPrevented ||
                event.ctrlKey ||
                event.metaKey ||
                event.altKey ||
                event.shiftKey ||
                event.isComposing
            ) {
                return;
            }

            const target = event.target;

            if (
                target instanceof HTMLElement &&
                (
                    target.isContentEditable ||
                    target.closest(
                        "input, textarea, select, button, [contenteditable='true']"
                    )
                )
            ) {
                return;
            }

            if (
                document.querySelector(
                    "dialog[open], .scene-action-dropdown"
                )
            ) {
                return;
            }

            const currentIndex = sceneIds.indexOf(
                selectedSceneId ?? ""
            );

            let nextIndex: number;

            switch (event.key) {
                case "ArrowUp":
                    nextIndex = Math.max(
                        0,
                        currentIndex - 1
                    );
                    break;

                case "ArrowDown":
                    nextIndex = Math.min(
                        sceneIds.length - 1,
                        currentIndex + 1
                    );
                    break;

                case "Home":
                    nextIndex = 0;
                    break;

                case "End":
                    nextIndex = sceneIds.length - 1;
                    break;

                default:
                    return;
            }

            event.preventDefault();

            const nextSceneId = sceneIds[nextIndex];

            if (
                nextSceneId &&
                nextSceneId !== selectedSceneId
            ) {
                onSelectScene(nextSceneId);
            }
        };

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [
        sceneIds,
        selectedSceneId,
        onSelectScene,
        enabled,
    ]);
}