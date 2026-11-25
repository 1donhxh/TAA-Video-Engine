import { ELEMENT_CONFIG } from "../../config/elements";
import type { ElementLayerOperation, SceneElement } from "../../types/element";
import { getElementDisplayName } from "../../utils/elementFactory";
import { elementsByLayer } from "../../utils/elementLayers";

type Props = {
    elements: SceneElement[];
    selected?: SceneElement;
    selectedIds: string[];
    canPaste: boolean;
    onSelect: (id: string, toggle: boolean) => void;
    onRename: (name: string) => void;
    onDuplicate: () => void;
    onRemove: () => void;
    onCopy: () => void;
    onPaste: () => void;
    onToggle: (property: "locked" | "hidden") => void;
    onOrder: (operation: ElementLayerOperation) => void;
};

export default function ElementLayers({
    elements, selected, selectedIds, canPaste, onSelect, onRename, onDuplicate, onRemove,
    onCopy, onPaste, onToggle, onOrder,
}: Props) {
    const ordered = elementsByLayer(elements).reverse();
    const index = ordered.findIndex((element) => element === selected);

    return (
        <section className="element-library element-layers" aria-label="Element layers">
            <div className="element-library-results">
                {ordered.length === 0 && <p className="element-library-empty">No elements in this scene.</p>}
                <ul className="element-library-cards">
                    {ordered.map((element) => (
                        <li key={element.id}>
                            <button type="button" className="element-card"
                                aria-pressed={selectedIds.includes(element.id)}
                                onClick={(event) => onSelect(element.id, event.ctrlKey || event.metaKey)}>
                                <span className="element-card-copy">
                                    <strong>{element.name || getElementDisplayName(element)}</strong>
                                    {(element.locked || element.hidden) &&
                                        <span>{[element.locked && "Locked", element.hidden && "Hidden"].filter(Boolean).join(" · ")}</span>}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="element-layer-actions">
                {selected && (
                    <>
                        <label>
                            Layer name
                            <input key={selected.id} defaultValue={selected.name || getElementDisplayName(selected)}
                                maxLength={ELEMENT_CONFIG.maximumElementNameLength} disabled={selected.locked}
                                onBlur={(event) => {
                                    const name = event.currentTarget.value.trim() || getElementDisplayName(selected);
                                    event.currentTarget.value = name;
                                    if (name !== (selected.name || getElementDisplayName(selected))) onRename(name);
                                }}
                                onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
                        </label>
                        <div role="group" aria-label="Layer actions">
                            <button type="button" onClick={onCopy}>Copy</button>
                            <button type="button" onClick={onDuplicate}>Duplicate</button>
                            <button type="button" disabled={selected.locked} onClick={onRemove}>Remove</button>
                            <button type="button" onClick={() => onToggle("locked")}>{selected.locked ? "Unlock" : "Lock"}</button>
                            <button type="button" onClick={() => onToggle("hidden")}>{selected.hidden ? "Show" : "Hide"}</button>
                        </div>
                        <div role="group" aria-label="Layer order">
                            <button type="button" disabled={selected.locked || index === 0} onClick={() => onOrder("bring-to-front")}>To front</button>
                            <button type="button" disabled={selected.locked || index === 0} onClick={() => onOrder("bring-forward")}>Forward</button>
                            <button type="button" disabled={selected.locked || index === ordered.length - 1} onClick={() => onOrder("send-backward")}>Backward</button>
                            <button type="button" disabled={selected.locked || index === ordered.length - 1} onClick={() => onOrder("send-to-back")}>To back</button>
                        </div>
                    </>
                )}
                <button type="button" disabled={!canPaste} onClick={onPaste}>Paste</button>
            </div>
        </section>
    );
}
