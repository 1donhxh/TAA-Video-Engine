
import type {
    SceneElement,
    ElementPosition,
} from "@engine/types/scene";

export type {
    SceneElement,
    ElementPosition,
};

// =====================================================
// ELEMENT CATEGORIES
// =====================================================

export type ElementCategory =
    | "basic"
    | "technology"
    | "finance"
    | "data"
    | "media"
    | "branding";

// =====================================================
// ELEMENT IDENTIFIERS
// =====================================================

export type BasicElementId =
    | "text"
    | "rectangle"
    | "circle"
    | "line"
    | "arrow"
    | "triangle"
    | "star";

export type TechnologyElementId =
    | "phone"
    | "laptop"
    | "monitor"
    | "tablet"
    | "controller"
    | "air-conditioner"
    | "battery"
    | "router"
    | "headphones"
    | "smartwatch"
    | "television";

export type FinanceElementId =
    | "credit-card"
    | "banknote"
    | "coin"
    | "wallet"
    | "bank";

export type DataElementId =
    | "counter"
    | "bar-chart"
    | "pie-chart"
    | "line-chart"
    | "progress-bar";

export type MediaElementId =
    | "image"
    | "video"
    | "custom-svg";

export type BrandingElementId =
    | "mascot"
    | "lightbulb"
    | "logo";

export type ElementLibraryId =
    | BasicElementId
    | TechnologyElementId
    | FinanceElementId
    | DataElementId
    | MediaElementId
    | BrandingElementId;

// =====================================================
// IMPLEMENTATION STATUS
// =====================================================

export type ElementAvailability =
    | "available"
    | "planned";

// =====================================================
// ELEMENT CAPABILITIES
// =====================================================

export type ElementCapability =
    | "position"
    | "resize"
    | "rotation"
    | "opacity"
    | "layer-order"
    | "fill-color"
    | "stroke-color"
    | "stroke-width"
    | "border-radius"
    | "text"
    | "font-size"
    | "font-weight"
    | "text-alignment"
    | "animation"
    | "timing"
    | "image-source"
    | "video-source"
    | "data"
    | "mascot-pose"
    | "device-screen";

// =====================================================
// ELEMENT LIBRARY DEFINITION
// =====================================================

export interface ElementDefinition {
    id: ElementLibraryId;

    name: string;

    description: string;

    category: ElementCategory;

    icon: string;

    keywords: readonly string[];

    availability: ElementAvailability;

    capabilities: readonly ElementCapability[];
}

// =====================================================
// CATEGORY DEFINITION
// =====================================================

export interface ElementCategoryDefinition {
    id: ElementCategory;

    name: string;

    description: string;

    icon: string;
}

// =====================================================
// ELEMENT LIBRARY FILTERS
// =====================================================

export type ElementCategoryFilter =
    | "all"
    | ElementCategory;

export type ElementAvailabilityFilter =
    | "all"
    | ElementAvailability;

export interface ElementLibraryFilters {
    searchQuery: string;

    category: ElementCategoryFilter;

    availability: ElementAvailabilityFilter;
}

// =====================================================
// ELEMENT CREATION
// =====================================================

export interface CreateElementOptions {
    position?: ElementPosition;

    start?: number;

    zIndex?: number;

    width?: number;
}

export type ElementFactory = (
    options?: CreateElementOptions
) => SceneElement;

// =====================================================
// ELEMENT SELECTION
// =====================================================

export interface ElementSelection {
    projectId: string;

    sceneId: string;

    elementId: string;
}

// =====================================================
// ELEMENT UPDATES
// =====================================================

export type ElementUpdate<
    T extends SceneElement = SceneElement
> = T extends SceneElement
    ? Partial<Omit<T, "id" | "type">>
    : never;

// =====================================================
// ELEMENT LAYER OPERATIONS
// =====================================================

export type ElementLayerOperation =
    | "bring-forward"
    | "send-backward"
    | "bring-to-front"
    | "send-to-back";
