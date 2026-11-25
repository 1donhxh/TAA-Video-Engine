import { useRef, useState } from "react";
import {
    AirVent, ArrowRight, Badge, Banknote, BatteryCharging, Calculator, ChartColumn,
    ChartLine, ChartPie, Circle, Coins, CreditCard, FileImage, Gamepad2, Headphones,
    Image as ImageIcon, Landmark, Laptop, Lightbulb, ListMinus, Minus, Monitor, Plus,
    Router, Search, Shapes, Smartphone, Square, Star, Tablet, Triangle, Tv, Type,
    UserRound, Video, Wallet, Watch, X,
} from "lucide-react";
import type { DragEvent } from "react";
import { ELEMENT_DEFINITIONS } from "../../config/elementRegistry";
import { DEFAULT_ELEMENT_FILTERS, ELEMENT_CATEGORIES } from "../../config/elements";
import type {
    ElementAvailabilityFilter, ElementCategoryFilter, ElementDefinition,
    ElementLibraryFilters, ElementLibraryId,
} from "../../types/element";
import "../../styles/elements.css";

const icons = {
    "air-vent": AirVent, "arrow-right": ArrowRight, badge: Badge, banknote: Banknote,
    "battery-charging": BatteryCharging, calculator: Calculator, "chart-column": ChartColumn,
    "chart-line": ChartLine, "chart-pie": ChartPie, circle: Circle, coins: Coins,
    "credit-card": CreditCard, "file-image": FileImage, "gamepad-2": Gamepad2,
    headphones: Headphones, image: ImageIcon, landmark: Landmark, laptop: Laptop,
    lightbulb: Lightbulb, "list-minus": ListMinus, minus: Minus, monitor: Monitor,
    router: Router, smartphone: Smartphone, square: Square, star: Star, tablet: Tablet,
    triangle: Triangle, tv: Tv, type: Type, "user-round": UserRound, video: Video,
    wallet: Wallet, watch: Watch,
};

type Props = {
    sceneName?: string;
    onAdd: (id: ElementLibraryId, image?: File) => void;
    onDragStart: (event: DragEvent, id: ElementLibraryId) => void;
    onDragEnd: () => void;
    status: string;
};

function matchesSearch(element: ElementDefinition, query: string) {
    const fields = [
        element.name, element.id, element.description, element.category, ...element.keywords,
    ].map((field) => field.toLowerCase());
    return query.trim().toLowerCase().split(/\s+/).every((term) =>
        fields.some((field) => term.length > 2
            ? field.includes(term)
            : field.split(/[^a-z0-9]+/).some((word) => word.startsWith(term)))
    );
}

export function filterLibraryElements(filters: ElementLibraryFilters) {
    return ELEMENT_DEFINITIONS.filter((element) =>
        (filters.category === "all" || element.category === filters.category) &&
        (filters.availability === "all" || element.availability === filters.availability) &&
        matchesSearch(element, filters.searchQuery)
    );
}

export default function ElementLibraryPanel({ sceneName, onAdd, onDragStart, onDragEnd, status }: Props) {
    const [filters, setFilters] = useState<ElementLibraryFilters>(DEFAULT_ELEMENT_FILTERS);
    const search = useRef<HTMLInputElement>(null);
    const imageInput = useRef<HTMLInputElement>(null);
    const pendingImage = useRef<Props["onAdd"] | null>(null);
    const elements = filterLibraryElements(filters);

    return (
        <section className="element-library" aria-label="Element library">
            <div className="element-library-controls">
                <p className="element-library-target" title={sceneName}>
                    {sceneName ? `Add to ${sceneName}` : "Add a scene to insert elements."}
                </p>
                <div className="element-search">
                    <Search size={15} aria-hidden="true" />
                    <input
                        ref={search}
                        type="search"
                        aria-label="Search elements"
                        placeholder="Search elements"
                        value={filters.searchQuery}
                        onChange={(event) => setFilters({ ...filters, searchQuery: event.target.value })}
                    />
                    {filters.searchQuery && (
                        <button type="button" aria-label="Clear search" title="Clear search" onClick={() => {
                            setFilters({ ...filters, searchQuery: "" });
                            search.current?.focus();
                        }}>
                            <X size={15} aria-hidden="true" />
                        </button>
                    )}
                </div>
                <div className="element-filters">
                    <select aria-label="Element category" value={filters.category} onChange={(event) =>
                        setFilters({ ...filters, category: event.target.value as ElementCategoryFilter })
                    }>
                        <option value="all">All categories</option>
                        {ELEMENT_CATEGORIES.map((category) => (
                            <option key={category.id} value={category.id}>{category.name}</option>
                        ))}
                    </select>
                    <select aria-label="Element availability" value={filters.availability} onChange={(event) =>
                        setFilters({ ...filters, availability: event.target.value as ElementAvailabilityFilter })
                    }>
                        <option value="all">Any status</option>
                        <option value="available">Available</option>
                        <option value="planned">Coming Soon</option>
                    </select>
                </div>
                <input
                    ref={imageInput}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = "";
                        if (file) pendingImage.current?.("image", file);
                        pendingImage.current = null;
                    }}
                />
            </div>
            <div className="element-library-results">
                {elements.length === 0 ? (
                    <p className="element-library-empty" role="status">No elements match your filters.</p>
                ) : (
                    <ul className="element-library-cards">
                        {elements.map((element) => {
                            const Icon = icons[element.icon as keyof typeof icons] ?? Shapes;
                            const planned = element.availability === "planned";
                            const canAdd = !planned && Boolean(sceneName);
                            const canDrag = canAdd && element.id !== "image";
                            const descriptionId = `element-description-${element.id}`;
                            return (
                                <li key={element.id}>
                                    <button
                                        type="button"
                                        className="element-card"
                                        aria-label={canAdd ? `Add ${element.name}` : element.name}
                                        aria-describedby={descriptionId}
                                        aria-disabled={!canAdd}
                                        title={element.id === "image" && canAdd ? "Choose a PNG, JPEG or WebP image" : undefined}
                                        draggable={canDrag}
                                        onDragStart={canDrag ? (event) => onDragStart(event, element.id) : undefined}
                                        onDragEnd={canDrag ? onDragEnd : undefined}
                                        onClick={() => {
                                            if (!canAdd) return;
                                            if (element.id === "image") {
                                                pendingImage.current = onAdd;
                                                imageInput.current?.click();
                                                return;
                                            }
                                            onAdd(element.id);
                                        }}
                                    >
                                        <span className="element-card-icon"><Icon size={19} aria-hidden="true" /></span>
                                        <span className="element-card-copy">
                                            <strong>{element.name}</strong>
                                            <span id={descriptionId}>
                                                {element.description}
                                                {planned && <small>Coming Soon</small>}
                                                {element.id === "image" && canAdd && <small>PNG, JPEG or WebP</small>}
                                            </span>
                                        </span>
                                        {canAdd && <Plus size={15} className="element-card-add" aria-hidden="true" />}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
            <div className="element-library-status" role="status">{status}</div>
        </section>
    );
}
