
import type {
    ElementDefinition,
    ElementLibraryId,
    ElementCategory,
    ElementCapability,
} from "../types/element";

// =====================================================
// REGISTRY HELPERS
// =====================================================

const BASE: readonly ElementCapability[] = [
    "position",
    "layer-order",
    "timing",
];

const VECTOR_CAPABILITIES: readonly ElementCapability[] = [...BASE, "resize", "rotation", "fill-color"];

function defineElement(
    id: ElementLibraryId,
    name: string,
    category: ElementCategory,
    icon: string,
    description: string,
    keywords: readonly string[],
    available = false,
    capabilities: readonly ElementCapability[] = []
): ElementDefinition {
    return {
        id,
        name,
        category,
        icon,
        description,
        keywords,
        availability: available
            ? "available"
            : "planned",
        capabilities,
    };
}

// =====================================================
// ELEMENT REGISTRY
// =====================================================

export const ELEMENT_REGISTRY = {

    // BASIC ELEMENTS

    text: defineElement(
        "text",
        "Text",
        "basic",
        "type",
        "Add animated text and headings.",
        ["title", "heading", "label", "words"],
        true,
        [
            ...BASE,
            "resize",
            "text",
            "font-size",
            "font-weight",
            "text-alignment",
            "fill-color",
            "animation",
        ]
    ),

    rectangle: defineElement(
        "rectangle",
        "Rectangle",
        "basic",
        "square",
        "Add a rectangular visual element.",
        ["square", "box", "panel", "shape"],
        true,
        [
            ...BASE,
            "resize",
            "rotation",
            "fill-color",
            "border-radius",
        ]
    ),

    circle: defineElement(
        "circle",
        "Circle",
        "basic",
        "circle",
        "Add a circular visual element.",
        ["round", "ellipse", "dot", "shape"],
        true,
        [
            ...BASE,
            "resize",
            "fill-color",
            "rotation",
        ]
    ),

    line: defineElement(
        "line",
        "Line",
        "basic",
        "minus",
        "Add a line or visual divider.",
        ["divider", "separator", "stroke"],
        true,
        [
            ...BASE,
            "resize",
            "rotation",
            "fill-color",
        ]
    ),

    arrow: defineElement(
        "arrow",
        "Arrow",
        "basic",
        "arrow-right",
        "Point toward important information.",
        ["direction", "pointer", "connector"], true, VECTOR_CAPABILITIES
    ),

    triangle: defineElement(
        "triangle",
        "Triangle",
        "basic",
        "triangle",
        "Add a triangular shape.",
        ["polygon", "shape", "warning"], true, VECTOR_CAPABILITIES
    ),

    star: defineElement(
        "star",
        "Star",
        "basic",
        "star",
        "Highlight important information.",
        ["rating", "favorite", "highlight"], true, VECTOR_CAPABILITIES
    ),

    // TECHNOLOGY ELEMENTS

    phone: defineElement(
        "phone",
        "Smartphone",
        "technology",
        "smartphone",
        "Customizable smartphone illustration.",
        ["mobile", "iphone", "android", "screen"], true, VECTOR_CAPABILITIES
    ),

    laptop: defineElement(
        "laptop",
        "Laptop",
        "technology",
        "laptop",
        "Customizable laptop illustration.",
        ["computer", "notebook", "pc", "screen"], true, VECTOR_CAPABILITIES
    ),

    monitor: defineElement(
        "monitor",
        "Monitor",
        "technology",
        "monitor",
        "Desktop computer display.",
        ["desktop", "display", "screen", "pc"], true, VECTOR_CAPABILITIES
    ),

    tablet: defineElement(
        "tablet",
        "Tablet",
        "technology",
        "tablet",
        "Touchscreen tablet illustration.",
        ["ipad", "touchscreen", "display"], true, VECTOR_CAPABILITIES
    ),

    controller: defineElement(
        "controller",
        "Game Controller",
        "technology",
        "gamepad-2",
        "Gaming controller illustration.",
        ["gaming", "console", "playstation", "xbox"], true, VECTOR_CAPABILITIES
    ),

    "air-conditioner": defineElement(
        "air-conditioner",
        "Air Conditioner",
        "technology",
        "air-vent",
        "Air conditioning unit illustration.",
        ["ac", "cooling", "air", "appliance"], true, VECTOR_CAPABILITIES
    ),

    battery: defineElement(
        "battery",
        "Battery",
        "technology",
        "battery-charging",
        "Battery and charging illustration.",
        ["power", "energy", "charge", "health"], true, VECTOR_CAPABILITIES
    ),

    router: defineElement(
        "router",
        "Wi-Fi Router",
        "technology",
        "router",
        "Wireless networking device.",
        ["wifi", "internet", "network", "modem"], true, VECTOR_CAPABILITIES
    ),

    headphones: defineElement(
        "headphones",
        "Headphones",
        "technology",
        "headphones",
        "Headphone illustration.",
        ["audio", "music", "sound", "headset"], true, VECTOR_CAPABILITIES
    ),

    smartwatch: defineElement(
        "smartwatch",
        "Smartwatch",
        "technology",
        "watch",
        "Wearable smartwatch illustration.",
        ["watch", "wearable", "fitness"], true, VECTOR_CAPABILITIES
    ),

    television: defineElement(
        "television",
        "Television",
        "technology",
        "tv",
        "Television display illustration.",
        ["tv", "screen", "display"], true, VECTOR_CAPABILITIES
    ),

    // FINANCE ELEMENTS

    "credit-card": defineElement(
        "credit-card",
        "Credit Card",
        "finance",
        "credit-card",
        "Customizable bank card illustration.",
        ["debit", "payment", "banking", "money"],
        true,
        [
            ...BASE,
            "resize",
            "rotation",
            "fill-color",
            "animation",
        ]
    ),

    banknote: defineElement(
        "banknote",
        "Banknote",
        "finance",
        "banknote",
        "Paper money illustration.",
        ["cash", "dollar", "currency", "money"], true, VECTOR_CAPABILITIES
    ),

    coin: defineElement(
        "coin",
        "Coin",
        "finance",
        "coins",
        "Coin and currency illustration.",
        ["money", "currency", "change"], true, VECTOR_CAPABILITIES
    ),

    wallet: defineElement(
        "wallet",
        "Wallet",
        "finance",
        "wallet",
        "Personal wallet illustration.",
        ["money", "cash", "payment"], true, VECTOR_CAPABILITIES
    ),

    bank: defineElement(
        "bank",
        "Bank",
        "finance",
        "landmark",
        "Bank building illustration.",
        ["finance", "institution", "savings"], true, VECTOR_CAPABILITIES
    ),

    // DATA ELEMENTS

    counter: defineElement(
        "counter",
        "Animated Counter",
        "data",
        "calculator",
        "Animate numerical values.",
        ["number", "count", "percentage", "price"],
        true,
        [
            ...BASE,
            "data",
            "font-size",
            "fill-color",
            "animation",
        ]
    ),

    "bar-chart": defineElement(
        "bar-chart",
        "Bar Chart",
        "data",
        "chart-column",
        "Display animated data comparisons.",
        ["graph", "statistics", "comparison"],
        true,
        [
            ...BASE,
            "resize",
            "data",
            "animation",
        ]
    ),

    "pie-chart": defineElement(
        "pie-chart",
        "Pie Chart",
        "data",
        "chart-pie",
        "Visualize proportions and percentages.",
        ["statistics", "distribution", "graph", "doughnut", "percentage"],
        true,
        [
            ...BASE,
            "resize",
            "rotation",
            "data",
            "fill-color",
            "animation",
        ]
    ),

    "line-chart": defineElement(
        "line-chart",
        "Line Chart",
        "data",
        "chart-line",
        "Visualize trends over time.",
        ["graph", "growth", "statistics", "trend"],
        true,
        [
            ...BASE,
            "resize",
            "rotation",
            "data",
            "fill-color",
            "animation",
        ]
    ),

    "progress-bar": defineElement(
        "progress-bar",
        "Progress Bar",
        "data",
        "list-minus",
        "Visualize progress and completion.",
        ["loading", "percentage", "meter", "completion", "battery"],
        true,
        [
            ...BASE,
            "resize",
            "rotation",
            "data",
            "fill-color",
            "font-size",
            "border-radius",
            "animation",
        ]
    ),

    // MEDIA ELEMENTS

    image: defineElement(
        "image",
        "Image",
        "media",
        "image",
        "Display an existing image asset.",
        ["photo", "picture", "png", "jpg", "webp"],
        true,
        [
            ...BASE,
            "resize",
            "rotation",
            "opacity",
            "image-source",
        ]
    ),

    video: defineElement(
        "video",
        "Video Clip",
        "media",
        "video",
        "Embed video footage.",
        ["mp4", "footage", "movie", "clip"]
    ),

    "custom-svg": defineElement(
        "custom-svg",
        "SVG Illustration",
        "media",
        "file-image",
        "Import scalable vector illustrations.",
        ["vector", "svg", "graphic"]
    ),

    // BRANDING ELEMENTS

    mascot: defineElement(
        "mascot",
        "TAA Mascot",
        "branding",
        "user-round",
        "The Animated Answer signature character.",
        ["character", "avatar", "brand", "person"],
        true,
        [
            ...BASE,
            "resize",
            "mascot-pose",
            "animation",
        ]
    ),

    lightbulb: defineElement(
        "lightbulb",
        "Lightbulb",
        "branding",
        "lightbulb",
        "Represent ideas and discoveries.",
        ["idea", "eureka", "thinking", "brand", "bulb", "discovery"], true, VECTOR_CAPABILITIES
    ),

    logo: defineElement(
        "logo",
        "Brand Logo",
        "branding",
        "badge",
        "Display The Animated Answer branding.",
        ["logo", "watermark", "identity"]
    ),

} satisfies Record<ElementLibraryId, ElementDefinition>;

// =====================================================
// REGISTRY ACCESS
// =====================================================

export const ELEMENT_DEFINITIONS:
    readonly ElementDefinition[] =
    Object.values(ELEMENT_REGISTRY);

export function getElementDefinition(
    id: ElementLibraryId
): ElementDefinition {
    return ELEMENT_REGISTRY[id];
}

export function getAvailableElements():
    ElementDefinition[] {
    return ELEMENT_DEFINITIONS.filter(
        (element) =>
            element.availability === "available"
    );
}

export function getPlannedElements():
    ElementDefinition[] {
    return ELEMENT_DEFINITIONS.filter(
        (element) =>
            element.availability === "planned"
    );
}

export function getElementsByCategory(
    category: ElementCategory
): ElementDefinition[] {
    return ELEMENT_DEFINITIONS.filter(
        (element) =>
            element.category === category
    );
}

export function isElementAvailable(
    id: ElementLibraryId
): boolean {
    return (
        getElementDefinition(id).availability
        === "available"
    );
}

export function hasElementCapability(
    id: ElementLibraryId,
    capability: ElementCapability
): boolean {
    return getElementDefinition(id)
        .capabilities.includes(capability);
}
