
import type {
    ElementCategoryDefinition,
    ElementLibraryFilters,
    ElementCapability,
    CreateElementOptions,
} from "../types/element";

// =====================================================
// ELEMENT LIBRARY CONFIGURATION
// =====================================================

export const ELEMENT_CONFIG = {
    maximumElementsPerScene: 100,

    maximumElementNameLength: 80,

    defaultPosition: {
        x: 50,
        y: 50,
    },

    defaultWidth: 200,

    defaultHeight: 200,

    defaultRotation: 0,

    defaultOpacity: 1,

    defaultZIndex: 1,

    defaultStartFrame: 0,

    defaultAnimationDuration: 20,

    defaultColor: "#222222",

    defaultAccentColor: "#FBC32E",

    defaultTextColor: "#222222",

    defaultFontSize: 48,

    defaultFontWeight: 700,

    minimumDimension: 1,

    maximumDimension: 4096,

    minimumPosition: 0,

    maximumPosition: 100,

    minimumOpacity: 0,

    maximumOpacity: 1,

    minimumRotation: -360,

    maximumRotation: 360,
} as const;

// =====================================================
// DEFAULT CREATION OPTIONS
// =====================================================

export const DEFAULT_ELEMENT_OPTIONS: CreateElementOptions = {
    position: {
        x: ELEMENT_CONFIG.defaultPosition.x,
        y: ELEMENT_CONFIG.defaultPosition.y,
    },

    start: ELEMENT_CONFIG.defaultStartFrame,

    zIndex: ELEMENT_CONFIG.defaultZIndex,

    width: ELEMENT_CONFIG.defaultWidth,
};

// =====================================================
// ELEMENT CATEGORIES
// =====================================================

export const ELEMENT_CATEGORIES:
    readonly ElementCategoryDefinition[] = [
    {
        id: "basic",
        name: "Basic",
        description:
            "Text, shapes, arrows and simple visual elements.",
        icon: "shapes",
    },

    {
        id: "technology",
        name: "Technology",
        description:
            "Phones, computers, electronics and appliances.",
        icon: "smartphone",
    },

    {
        id: "finance",
        name: "Finance",
        description:
            "Money, banking and financial illustrations.",
        icon: "wallet",
    },

    {
        id: "data",
        name: "Data",
        description:
            "Charts, counters and animated data visualizations.",
        icon: "chart-column",
    },

    {
        id: "media",
        name: "Media",
        description:
            "Images, videos and imported visual assets.",
        icon: "image",
    },

    {
        id: "branding",
        name: "Branding",
        description:
            "The Animated Answer mascot and brand assets.",
        icon: "lightbulb",
    },
];

// =====================================================
// DEFAULT LIBRARY FILTERS
// =====================================================

export const DEFAULT_ELEMENT_FILTERS:
    ElementLibraryFilters = {
    searchQuery: "",

    category: "all",

    availability: "all",
};

// =====================================================
// CAPABILITY GROUPS
// =====================================================

export const BASE_ELEMENT_CAPABILITIES:
    readonly ElementCapability[] = [
    "position",
    "layer-order",
    "timing",
];

export const TRANSFORM_CAPABILITIES:
    readonly ElementCapability[] = [
    ...BASE_ELEMENT_CAPABILITIES,

    "resize",
    "rotation",
    "opacity",
];

export const SHAPE_CAPABILITIES:
    readonly ElementCapability[] = [
    ...TRANSFORM_CAPABILITIES,

    "fill-color",
    "stroke-color",
    "stroke-width",
    "border-radius",
    "animation",
];

export const TEXT_CAPABILITIES:
    readonly ElementCapability[] = [
    ...TRANSFORM_CAPABILITIES,

    "text",
    "fill-color",
    "font-size",
    "font-weight",
    "text-alignment",
    "animation",
];

export const IMAGE_CAPABILITIES:
    readonly ElementCapability[] = [
    ...TRANSFORM_CAPABILITIES,

    "image-source",
    "animation",
];

export const VIDEO_CAPABILITIES:
    readonly ElementCapability[] = [
    ...TRANSFORM_CAPABILITIES,

    "video-source",
];

export const DEVICE_CAPABILITIES:
    readonly ElementCapability[] = [
    ...TRANSFORM_CAPABILITIES,

    "fill-color",
    "stroke-color",
    "device-screen",
    "animation",
];

export const DATA_CAPABILITIES:
    readonly ElementCapability[] = [
    ...TRANSFORM_CAPABILITIES,

    "data",
    "fill-color",
    "animation",
];

export const MASCOT_CAPABILITIES:
    readonly ElementCapability[] = [
    ...TRANSFORM_CAPABILITIES,

    "mascot-pose",
    "animation",
];
