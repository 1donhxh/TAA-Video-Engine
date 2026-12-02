
import { isVectorShape, vectorShapes } from "@engine/config/vectorShapes";
import type {
    SceneElement,
    ElementLibraryId,
    CreateElementOptions,
} from "../types/element";

import {
    ELEMENT_CONFIG,
} from "../config/elements";

import {
    getElementDefinition,
    isElementAvailable,
} from "../config/elementRegistry";

// =====================================================
// FACTORY OPTIONS
// =====================================================

export interface ElementCreationOptions
    extends CreateElementOptions {

    imageSource?: string;
    imageAssetId?: string;
}

// =====================================================
// VALIDATION
// =====================================================

function validateNumber(
    value: number,
    minimum: number,
    maximum: number,
    label: string
): number {
    if (
        !Number.isFinite(value) ||
        value < minimum ||
        value > maximum
    ) {
        throw new Error(
            `${label} must be between ` +
            `${minimum} and ${maximum}.`
        );
    }

    return value;
}

// =====================================================
// COMMON ELEMENT PROPERTIES
// =====================================================

function createBaseProperties(
    options: ElementCreationOptions,
    defaultWidth?: number
) {
    const position =
        options.position ??
        ELEMENT_CONFIG.defaultPosition;

    const start = options.start ??
        ELEMENT_CONFIG.defaultStartFrame;

    const zIndex = options.zIndex ??
        ELEMENT_CONFIG.defaultZIndex;

    const width = options.width ?? defaultWidth;

    if (!Number.isSafeInteger(start) || start < 0) {
        throw new Error(
            "Start frame must be a non-negative integer."
        );
    }

    if (!Number.isSafeInteger(zIndex) || zIndex < 0) {
        throw new Error(
            "Layer order must be a non-negative integer."
        );
    }

    return {
        id: `element-${crypto.randomUUID()}`,

        position: {
            x: validateNumber(
                position.x,
                ELEMENT_CONFIG.minimumPosition,
                ELEMENT_CONFIG.maximumPosition,
                "Horizontal position"
            ),

            y: validateNumber(
                position.y,
                ELEMENT_CONFIG.minimumPosition,
                ELEMENT_CONFIG.maximumPosition,
                "Vertical position"
            ),
        },

        start,

        zIndex,

        ...(width !== undefined
            ? {
                width: validateNumber(
                    width,
                    ELEMENT_CONFIG.minimumDimension,
                    ELEMENT_CONFIG.maximumDimension,
                    "Width"
                ),
            }
            : {}),
    };
}

// =====================================================
// ELEMENT FACTORY
// =====================================================

export function createElement(
    id: ElementLibraryId,
    options: ElementCreationOptions = {}
): SceneElement {

    const definition = getElementDefinition(id);

    if (!isElementAvailable(id)) {
        throw new Error(
            `${definition.name} is not implemented yet.`
        );
    }

    if (isVectorShape(id)) {
        const { width, height } = vectorShapes[id];
        const base = createBaseProperties(options, width);
        return { ...base, type: "shape", shape: id, height: height * (base.width ?? width) / width,
            color: "#FBC32E", rotation: 0 };
    }

    switch (id) {

        // TEXT

        case "text":
            return {
                ...createBaseProperties(options, 580),

                type: "text",

                text: "Your text here",

                fontSize: 48,

                fontWeight: 700,

                color: "#222222",

                align: "center",

                animation: "fade",

                duration: 20,
            };

        // RECTANGLE

        case "rectangle":
            return {
                ...createBaseProperties(options, 240),

                type: "shape",

                shape: "rectangle",

                height: 140,

                color: "#FBC32E",

                borderRadius: 12,

                rotation: 0,
            };

        // CIRCLE

        case "circle": {
            const base = createBaseProperties(
                options,
                180
            );

            return {
                ...base,

                type: "shape",

                shape: "circle",

                height: base.width ?? 180,

                color: "#FBC32E",

                rotation: 0,
            };
        }

        // LINE

        case "line":
            return {
                ...createBaseProperties(options, 280),

                type: "shape",

                shape: "line",

                height: 6,

                color: "#222222",

                rotation: 0,
            };

        // CREDIT CARD

        case "credit-card":
            return {
                ...createBaseProperties(options, 340),

                type: "credit-card",

                bankName: "TAA BANK",

                cardholder: "CARDHOLDER",

                lastFour: "1234",

                color: "#101827",

                accentColor: "#FBC32E",

                rotation: 0,
            };

        // ANIMATED COUNTER

        case "counter":
            return {
                ...createBaseProperties(options),

                type: "counter",

                from: 0,

                to: 100,

                prefix: "",

                suffix: "",

                decimals: 0,

                fontSize: 64,

                color: "#222222",

                duration: 30,
            };

        // BAR CHART

        case "bar-chart":
            return {
                ...createBaseProperties(options, 560),

                type: "bar-chart",

                title: "Comparison",

                height: 320,

                data: [
                    {
                        label: "A",
                        value: 40,
                        color: "#94A3B8",
                    },
                    {
                        label: "B",
                        value: 70,
                        color: "#FBC32E",
                    },
                    {
                        label: "C",
                        value: 90,
                        color: "#22C55E",
                    },
                ],

                duration: 30,
            };

        // PIE CHART

        case "pie-chart":
            return {
                ...createBaseProperties(options, 560),

                type: "pie-chart",
                title: "Distribution",
                height: 480,

                data: [
                    { label: "A", value: 50, color: "#FBC32E" },
                    { label: "B", value: 30, color: "#22C55E" },
                    { label: "C", value: 20, color: "#94A3B8" },
                ],

                duration: 30,
                backgroundColor: "#101827",
                textColor: "#FFFFFF",
                showLabels: true,
                showLegend: true,
                showPercentages: true,
                innerRadius: 0,
            };

        // LINE CHART

        case "line-chart":
            return {
                ...createBaseProperties(options, 560),

                type: "line-chart",
                title: "Monthly Growth",
                height: 360,

                data: [
                    { label: "Jan", value: 20 },
                    { label: "Feb", value: 45 },
                    { label: "Mar", value: 30 },
                    { label: "Apr", value: 65 },
                    { label: "May", value: 85 },
                ],

                duration: 30,
                color: "#FBC32E",
                backgroundColor: "#101827",
                textColor: "#FFFFFF",
                strokeWidth: 4,
                showPoints: true,
                showGrid: true,
                showLabels: true,
                showValues: true,
                prefix: "",
                suffix: "",
            };

        // PROGRESS BAR

        case "progress-bar":
            return {
                ...createBaseProperties(options, 520),

                type: "progress-bar",
                label: "Progress",
                from: 0,
                value: 75,
                height: 40,
                duration: 30,
                color: "#FBC32E",
                trackColor: "#94A3B8",
                textColor: "#222222",
                fontSize: 48,
                borderRadius: 20,
                showValue: true,
                decimals: 0,
            };

        // IMAGE

        case "image": {
            const source = options.imageSource?.trim();
            const assetId = options.imageAssetId?.trim();

            if (source && assetId) {
                throw new Error(
                    "An image cannot contain both source types."
                );
            }

            if (!source && !assetId) {
                throw new Error(
                    "An image source or asset reference is required."
                );
            }

            const base = {
                ...createBaseProperties(options, 320),
                type: "image" as const,
                opacity: 1,
                rotation: 0,
            };

            if (assetId) {
                return {
                    ...base,
                    assetId,
                };
            }

            if (!source) {
                throw new Error("Image source is missing.");
            }

            return {
                ...base,
                src: source,
            };
        }

        // MASCOT

        case "mascot":
            return {
                ...createBaseProperties(options),

                type: "mascot",

                pose: "idle",

                animation: "idle",

                size: options.width ?? 180,

                glasses: true,

                lightbulb: false,

                facing: "right",
            };

        default:
            throw new Error(
                `No factory exists for ${id}.`
            );
    }
}

// =====================================================
// IDENTIFY EXISTING SCENE ELEMENTS
// =====================================================

export function getElementLibraryId(
    element: SceneElement
): ElementLibraryId {

    switch (element.type) {

        case "shape":
            return element.shape;

        case "text":
            return "text";

        case "counter":
            return "counter";

        case "mascot":
            return "mascot";

        case "video":
            return "video";
        case "image":
            return "image";

        case "credit-card":
            return "credit-card";

        case "bar-chart":
            return "bar-chart";

        case "pie-chart":
            return "pie-chart";

        case "line-chart":
            return "line-chart";

        case "progress-bar":
            return "progress-bar";

        default:
            throw new Error(
                "Unsupported scene element type."
            );
    }
}

// =====================================================
// ELEMENT DUPLICATION
// =====================================================

export function cloneElement(
    element: SceneElement
): SceneElement {

    const cloned = structuredClone(element);

    return {
        ...cloned,

        id: `element-${crypto.randomUUID()}`,

        position: {
            x: Math.min(
                100,
                cloned.position.x + 3
            ),

            y: Math.min(
                100,
                cloned.position.y + 3
            ),
        },
    };
}

// =====================================================
// LAYER ORDER
// =====================================================

export function getNextElementZIndex(
    elements: readonly SceneElement[]
): number {

    return Math.max(
        0,
        ...elements.map(
            (element) => element.zIndex ?? 1
        )
    ) + 1;
}

// =====================================================
// DISPLAY NAME
// =====================================================

export function getElementDisplayName(
    element: SceneElement
): string {

    return getElementDefinition(
        getElementLibraryId(element)
    ).name;
}
