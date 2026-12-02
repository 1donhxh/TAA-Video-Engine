import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { BRAND } from "@engine/config/brand";
import type { SceneElement } from "@engine/types/scene";
import type { MediaAsset, RasterMediaAsset, SvgMediaAsset } from "@engine/types/asset";
import Panel from "../ui/Panel";
import NumberField from "../ui/NumberField";
import type { ElementUpdate } from "../../types/element";
import { getElementDisplayName } from "../../utils/elementFactory";
import { readElementImage } from "../../utils/readElementImage";

type Props = {
    element: SceneElement;
    sceneFrames: number;
    compositionWidth: number;
    fps?: number;
    mediaAssets?: readonly MediaAsset[];
    onChange: (changes: ElementUpdate) => void;
    onBack: () => void;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
    return <section className="inspector-section"><h3>{title}</h3>{children}</section>;
}

export default function ElementInspector({
    element,
    sceneFrames,
    compositionWidth,
    fps = 30,
    mediaAssets = [],
    onChange,
    onBack,
}: Props) {
    const [imageError, setImageError] = useState("");
    const [loadingImage, setLoadingImage] = useState(false);
    const imageRequest = useRef(0);

    const directImageSource =
        element.type === "image" ? element.src : undefined;

    useLayoutEffect(() => {
        setLoadingImage(false);
        setImageError("");

        return () => {
            // Invalidate pending work when the editing context changes.
            imageRequest.current += 1;
        };
    }, [
        element.id,
        element.type,
        element.locked,
        directImageSource,
    ]);
    const scale = element.transform?.scale ?? 1;
    const rotation = element.transform?.rotation ?? 0;
    const legacyRotation = "rotation" in element ? element.rotation ?? 0 : 0;
    const maxStart = Math.min(sceneFrames, element.end ?? sceneFrames) - 1;

    const number = (label: string, value: number, min: number, max: number, commit: (value: number) => void, step = 1) => (
        <NumberField label={label} value={value} min={Math.min(min, value)} max={Math.max(max, value)} step={step}
            disabled={element.locked} onChange={(next) => { if (next !== value) commit(next); }} />
    );
    const text = (label: string, value: string, commit: (value: string) => void) => (
        <label><span>{label}</span><input type="text" value={value}
            onChange={(event) => commit(event.target.value)} /></label>
    );
    const color = (label: string, value: string, commit: (value: string) => void) => (
        <label><span>{label}</span><input type="color"
            value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
            onChange={(event) => commit(event.target.value)} /></label>
    );
    const select = <T extends string>(label: string, value: T, options: readonly T[], commit: (value: T) => void) => (
        <label><span>{label}</span><select value={value} onChange={(event) => {
            const option = options.find((item) => item === event.target.value);
            if (option !== undefined) commit(option);
        }}>
            {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select></label>
    );
    const width = (fallback: number) => number("Width (px)", element.width ?? fallback, 1, 4096, (value) => onChange({ width: value }));
    const timing = (duration: number) => number("Animation duration (frames)", duration, 1, 3600,
        (value) => onChange({ duration: Math.round(value) }));

    const toggle = (
        label: string,
        checked: boolean,
        commit: (value: boolean) => void
    ) => (
        <label>
            <span>{label}</span>
            <input
                type="checkbox"
                checked={checked}
                onChange={(event) => commit(event.target.checked)}
            />
        </label>
    );

    const chartPalette = [
        "#FBC32E",
        "#22C55E",
        "#94A3B8",
        "#3B82F6",
        "#C8103D",
        "#A855F7",
        "#F97316",
        "#14B8A6",
    ];

    const details = () => {
        switch (element.type) {
            case "video": {
                const asset = mediaAssets.find((item) => item.id === element.assetId);
                if (asset?.type !== "video") return null;
                const start = element.sourceStart ?? 0;
                const end = element.sourceEnd ?? asset.durationInSeconds;
                return <Section title="Video">
                    {number("Width (px)", element.width ?? asset.width, 1, 4096, (width) => onChange({ width }))}
                    {number("Opacity (%)", (element.opacity ?? 1) * 100, 0, 100, (value) => onChange({ opacity: value / 100 }))}
                    {number("Source start (s)", start, 0, Math.max(0, end - 1 / fps), (sourceStart) => onChange({ sourceStart }), .01)}
                    {number("Source end (s)", end, Math.min(end, start + 1 / fps), asset.durationInSeconds,
                        (sourceEnd) => onChange({ sourceEnd }), .01)}
                </Section>;
            }
            case "text":
                return <Section title="Text">
                    <label><span>Content</span><textarea value={element.text}
                        onChange={(event) => onChange({ text: event.target.value })} /></label>
                    {width(compositionWidth * 0.85)}
                    {number("Font size (px)", element.fontSize ?? 60, 1, 300, (fontSize) => onChange({ fontSize }))}
                    {number("Font weight", element.fontWeight ?? 800, 100, 900, (fontWeight) => onChange({ fontWeight }), 100)}
                    {color("Text color", element.color ?? BRAND.colors.black, (value) => onChange({ color: value }))}
                    {select("Alignment", element.align ?? "center", ["left", "center", "right"], (align) => onChange({ align }))}
                    {select("Entrance animation", element.animation ?? "slide", ["fade", "slide", "scale"], (animation) => onChange({ animation }))}
                    {timing(element.duration ?? 20)}
                </Section>;
            case "shape":
                return <Section title="Shape">
                    {width(200)}
                    {number("Height (px)", element.height ?? (element.shape === "line" ? 5 : element.width ?? 200),
                        1, 4096, (height) => onChange({ height }))}
                    {(element.shape === "rectangle" || element.shape === "line") && number("Corner radius (px)", element.borderRadius ?? 0, 0, 999,
                        (borderRadius) => onChange({ borderRadius }))}
                    {color("Fill", element.color ?? BRAND.colors.yellow, (value) => onChange({ color: value }))}
                    {timing(element.duration ?? 20)}
                </Section>;
            case "image": {
                const reusable = element.assetId !== undefined;

                const images = mediaAssets.filter(
                    (asset): asset is RasterMediaAsset | SvgMediaAsset =>
                        asset.type === "image" || asset.type === "svg"
                );

                const currentAsset = images.find(
                    (asset) => asset.id === element.assetId
                );

                return <Section title="Image">
                    <label>
                        <span>Source type</span>
                        <span>
                            {reusable ? (currentAsset?.type === "svg" ? "Project SVG" : "Project media") : "Direct image"}
                        </span>
                    </label>

                    {reusable ? (
                        <>
                            <label>
                                <span>Replace media</span>
                                <select
                                    value={element.assetId}
                                    disabled={element.locked}
                                    onChange={(event) => {
                                        const asset = images.find(
                                            (item) => item.id === event.target.value
                                        );

                                        if (
                                            !element.locked &&
                                            asset &&
                                            asset.id !== element.assetId
                                        ) {
                                            onChange({ assetId: asset.id });
                                        }
                                    }}
                                >
                                    {!currentAsset && (
                                        <option value={element.assetId} disabled>
                                            Missing media asset
                                        </option>
                                    )}

                                    {images.map((asset) => (
                                        <option key={asset.id} value={asset.id}>
                                            {asset.name}{asset.type === "svg" ? " (SVG)" : ""}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            {currentAsset ? (
                                <p>
                                    {currentAsset.width} x {currentAsset.height} px.
                                    Replacing media affects only this element.
                                </p>
                            ) : (
                                <p role="alert" className="number-field-error">
                                    Referenced media asset is missing.
                                </p>
                            )}
                        </>
                    ) : (
                        <label>
                            <span>Replace image</span>
                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                disabled={element.locked}
                                onChange={async (event) => {
                                    const file = event.currentTarget.files?.[0];
                                    event.currentTarget.value = "";

                                    if (!file || element.locked) return;

                                    const request = ++imageRequest.current;

                                    setImageError("");
                                    setLoadingImage(true);

                                    try {
                                        const src = await readElementImage(file);

                                        if (request !== imageRequest.current) {
                                            return;
                                        }

                                        onChange({ src });
                                    } catch (error) {
                                        if (request !== imageRequest.current) {
                                            return;
                                        }

                                        setImageError(
                                            error instanceof Error
                                                ? error.message
                                                : "Unable to load the image."
                                        );
                                    } finally {
                                        if (request === imageRequest.current) {
                                            setLoadingImage(false);
                                        }
                                    }
                                }}
                            />
                        </label>
                    )}

                    {loadingImage && (
                        <p role="status">
                            Validating replacement image...
                        </p>
                    )}

                    {imageError && (
                        <p role="alert" className="number-field-error">
                            {imageError}
                        </p>
                    )}

                    {width(300)}
                    {number("Height (px, 0 = auto)", element.height ?? 0, 0, 4096, (height) => onChange({ height: height || undefined }))}
                    {number("Opacity (%)", (element.opacity ?? 1) * 100, 0, 100, (opacity) => onChange({ opacity: opacity / 100 }))}
                    {timing(element.duration ?? 20)}
                </Section>;
            }
            case "counter":
                return <Section title="Counter">
                    {number("From", element.from ?? 0, -1e9, 1e9, (from) => onChange({ from }), 0.01)}
                    {number("To", element.to, -1e9, 1e9, (to) => onChange({ to }), 0.01)}
                    {number("Decimal places", element.decimals ?? 0, 0, 10, (decimals) => onChange({ decimals: Math.round(decimals) }))}
                    {number("Font size (px)", element.fontSize ?? 150, 1, 300, (fontSize) => onChange({ fontSize }))}
                    {text("Prefix", element.prefix ?? "", (prefix) => onChange({ prefix }))}
                    {text("Suffix", element.suffix ?? "", (suffix) => onChange({ suffix }))}
                    {color("Text color", element.color ?? BRAND.colors.red, (value) => onChange({ color: value }))}
                    {timing(element.duration ?? 40)}
                </Section>;
            case "mascot":
                return <Section title="Mascot">
                    {select("Pose", element.pose ?? "idle", ["idle", "thinking", "surprised", "eureka", "explaining", "pointing"],
                        (pose) => onChange({ pose }))}
                    {select("Animation", element.animation ?? "idle", ["none", "idle", "bounce", "entrance"],
                        (animation) => onChange({ animation }))}
                    {select("Facing", element.facing ?? "right", ["left", "right"], (facing) => onChange({ facing }))}
                    {number("Size (px)", element.size ?? 150, 1, 4096, (size) => onChange({ size }))}
                    <label><span>Glasses</span><input type="checkbox" checked={element.glasses ?? true}
                        onChange={(event) => onChange({ glasses: event.target.checked })} /></label>
                    <label><span>Lightbulb</span><input type="checkbox" checked={element.pose === "eureka" || Boolean(element.lightbulb)}
                        disabled={element.pose === "eureka"}
                        onChange={(event) => onChange({ lightbulb: event.target.checked })} /></label>
                </Section>;
            case "credit-card":
                return <Section title="Credit card">
                    {width(520)}
                    {text("Bank name", element.bankName ?? "EXAMPLE BANK", (bankName) => onChange({ bankName }))}
                    {text("Cardholder", element.cardholder ?? "CARDHOLDER", (cardholder) => onChange({ cardholder }))}
                    {text("Last four digits", element.lastFour ?? "2048", (lastFour) => onChange({ lastFour: lastFour.replace(/\D/g, "").slice(0, 4) }))}
                    {color("Card color", element.color ?? BRAND.colors.navy, (value) => onChange({ color: value }))}
                    {color("Accent color", element.accentColor ?? BRAND.colors.yellow, (accentColor) => onChange({ accentColor }))}
                </Section>;
            case "pie-chart": {
                const updateData = (data: typeof element.data) => {
                    if (
                        data.length >= 1 &&
                        data.length <= 8 &&
                        data.every((item) =>
                            Number.isFinite(item.value) &&
                            item.value >= 0 &&
                            item.value <= 1e9
                        ) &&
                        data.some((item) => item.value > 0)
                    ) {
                        onChange({ data });
                    }
                };

                return <Section title="Pie chart">
                    {text("Title", element.title ?? "", (title) =>
                        onChange({ title }))}
                    {width(560)}
                    {number("Height (px)", element.height ?? 480,
                        150, 4096, (height) => onChange({ height }))}
                    {color("Background color",
                        element.backgroundColor ?? BRAND.colors.navy,
                        (backgroundColor) => onChange({ backgroundColor }))}
                    {color("Text color",
                        element.textColor ?? BRAND.colors.white,
                        (textColor) => onChange({ textColor }))}
                    {number("Inner radius (%)",
                        (element.innerRadius ?? 0) * 100,
                        0, 80,
                        (value) => onChange({ innerRadius: value / 100 }))}
                    {toggle("Show labels", element.showLabels ?? true,
                        (showLabels) => onChange({ showLabels }))}
                    {toggle("Show legend", element.showLegend ?? true,
                        (showLegend) => onChange({ showLegend }))}
                    {toggle("Show percentages", element.showPercentages ?? true,
                        (showPercentages) => onChange({ showPercentages }))}
                    {timing(element.duration ?? 30)}

                    <h3>Chart data</h3>

                    {element.data.map((segment, index) => {
                        const editSegment = (changes: Partial<typeof segment>) =>
                            updateData(element.data.map((item, itemIndex) =>
                                itemIndex === index
                                    ? { ...item, ...changes }
                                    : item
                            ));

                        const otherPositive = element.data.some(
                            (item, itemIndex) =>
                                itemIndex !== index && item.value > 0
                        );

                        return <div className="inspector-grid" key={index}>
                            {text(`Segment ${index + 1} label`, segment.label,
                                (label) => editSegment({ label }))}
                            {number(`Segment ${index + 1} value`,
                                segment.value, otherPositive ? 0 : 0.01,
                                1e9, (value) => editSegment({ value }), 0.01)}
                            {color(`Segment ${index + 1} color`,
                                segment.color ?? chartPalette[index % chartPalette.length],
                                (value) => editSegment({ color: value }))}
                            <button
                                type="button"
                                className="inspector-scene-button"
                                disabled={element.data.length <= 1 || !otherPositive}
                                onClick={() => updateData(
                                    element.data.filter((_, itemIndex) =>
                                        itemIndex !== index
                                    )
                                )}
                            >
                                Remove segment {index + 1}
                            </button>
                        </div>;
                    })}

                    <button
                        type="button"
                        className="inspector-scene-button"
                        disabled={element.data.length >= 8}
                        onClick={() => updateData([
                            ...element.data,
                            {
                                label: `Segment ${element.data.length + 1}`,
                                value: 10,
                                color: chartPalette[
                                    element.data.length % chartPalette.length
                                ],
                            },
                        ])}
                    >
                        Add segment
                    </button>
                    <p>Maximum 8 segments. At least one must have a positive value.</p>
                </Section>;
            }

            case "line-chart": {
                const updateData = (data: typeof element.data) => {
                    if (
                        data.length >= 1 &&
                        data.length <= 8 &&
                        data.every((item) =>
                            Number.isFinite(item.value) &&
                            Math.abs(item.value) <= 1e9
                        )
                    ) {
                        onChange({ data });
                    }
                };

                return <Section title="Line chart">
                    {text("Title", element.title ?? "", (title) =>
                        onChange({ title }))}
                    {width(560)}
                    {number("Height (px)", element.height ?? 360,
                        150, 4096, (height) => onChange({ height }))}
                    {color("Line color", element.color ?? BRAND.colors.yellow,
                        (value) => onChange({ color: value }))}
                    {color("Background color",
                        element.backgroundColor ?? BRAND.colors.navy,
                        (backgroundColor) => onChange({ backgroundColor }))}
                    {color("Text color",
                        element.textColor ?? BRAND.colors.white,
                        (textColor) => onChange({ textColor }))}
                    {number("Line thickness (px)", element.strokeWidth ?? 4,
                        1, 20, (strokeWidth) => onChange({ strokeWidth }))}
                    {text("Prefix", element.prefix ?? "",
                        (prefix) => onChange({ prefix }))}
                    {text("Suffix", element.suffix ?? "",
                        (suffix) => onChange({ suffix }))}
                    {toggle("Show data points", element.showPoints ?? true,
                        (showPoints) => onChange({ showPoints }))}
                    {toggle("Show grid", element.showGrid ?? true,
                        (showGrid) => onChange({ showGrid }))}
                    {toggle("Show labels", element.showLabels ?? true,
                        (showLabels) => onChange({ showLabels }))}
                    {toggle("Show values", element.showValues ?? true,
                        (showValues) => onChange({ showValues }))}
                    {timing(element.duration ?? 30)}

                    <h3>Chart data</h3>

                    {element.data.map((point, index) => {
                        const editPoint = (changes: Partial<typeof point>) =>
                            updateData(element.data.map((item, itemIndex) =>
                                itemIndex === index
                                    ? { ...item, ...changes }
                                    : item
                            ));

                        return <div className="inspector-grid" key={index}>
                            {text(`Point ${index + 1} label`, point.label,
                                (label) => editPoint({ label }))}
                            {number(`Point ${index + 1} value`, point.value,
                                -1e9, 1e9,
                                (value) => editPoint({ value }), 0.01)}
                            <button
                                type="button"
                                className="inspector-scene-button"
                                disabled={element.data.length <= 1}
                                onClick={() => updateData(
                                    element.data.filter((_, itemIndex) =>
                                        itemIndex !== index
                                    )
                                )}
                            >
                                Remove point {index + 1}
                            </button>
                        </div>;
                    })}

                    <button
                        type="button"
                        className="inspector-scene-button"
                        disabled={element.data.length >= 8}
                        onClick={() => updateData([
                            ...element.data,
                            {
                                label: `Point ${element.data.length + 1}`,
                                value: 0,
                            },
                        ])}
                    >
                        Add point
                    </button>
                    <p>Maximum 8 data points. Negative values are supported.</p>
                </Section>;
            }

            case "progress-bar":
                return <Section title="Progress bar">
                    {text("Label", element.label ?? "",
                        (label) => onChange({ label }))}
                    {width(520)}
                    {number("Bar height (px)", element.height ?? 40,
                        1, 4096, (height) => onChange({ height }))}
                    {number("Starting percentage", element.from ?? 0,
                        0, 100, (from) => onChange({ from }), 0.01)}
                    {number("Target percentage", element.value,
                        0, 100, (value) => onChange({ value }), 0.01)}
                    {number("Decimal places", element.decimals ?? 0,
                        0, 2, (decimals) =>
                            onChange({ decimals: Math.round(decimals) }))}
                    {number("Font size (px)", element.fontSize ?? 48,
                        1, 300, (fontSize) => onChange({ fontSize }))}
                    {number("Corner radius (px)", element.borderRadius ?? 20,
                        0, 999, (borderRadius) => onChange({ borderRadius }))}
                    {color("Fill color", element.color ?? BRAND.colors.yellow,
                        (value) => onChange({ color: value }))}
                    {color("Track color", element.trackColor ?? "#94A3B8",
                        (trackColor) => onChange({ trackColor }))}
                    {color("Text color", element.textColor ?? BRAND.colors.black,
                        (textColor) => onChange({ textColor }))}
                    {toggle("Show percentage", element.showValue ?? true,
                        (showValue) => onChange({ showValue }))}
                    {timing(element.duration ?? 30)}
                </Section>;

            case "bar-chart":
                return <Section title="Bar chart">
                    {text("Title", element.title ?? "", (title) => onChange({ title }))}
                    {width(620)}
                    {number("Height (px)", element.height ?? 450, 150, 4096, (height) => onChange({ height }))}
                    {text("Prefix", element.prefix ?? "", (prefix) => onChange({ prefix }))}
                    {text("Suffix", element.suffix ?? "", (suffix) => onChange({ suffix }))}
                    {timing(element.duration ?? 40)}
                    {element.data.map((bar, index) => {
                        const editBar = (changes: Partial<typeof bar>) => onChange({
                            data: element.data.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item),
                        });
                        return <div className="inspector-grid" key={index}>
                            {text(`Bar ${index + 1} label`, bar.label, (label) => editBar({ label }))}
                            {number(`Bar ${index + 1} value`, bar.value, 0, 1e9, (value) => editBar({ value }), 0.01)}
                        </div>;
                    })}
                </Section>;
        }
    };

    return <Panel title="Properties" className="properties-inspector">
        <div className="inspector-selection">
            <div><strong>{element.name || getElementDisplayName(element)}</strong>
                <span>{element.locked ? "Layer locked" : "Element properties"}</span></div>
            <button type="button" className="inspector-scene-button" onClick={onBack}>Scene</button>
        </div>
        <fieldset className="element-inspector-fields" disabled={element.locked}>
            <Section title="Transform">
                <div className="inspector-grid">
                    {number("X (%)", element.position.x, 0, 100, (x) => onChange({ position: { ...element.position, x } }), 0.1)}
                    {number("Y (%)", element.position.y, 0, 100, (y) => onChange({ position: { ...element.position, y } }), 0.1)}
                    {number("Scale (%)", scale * 100, 10, 1000, (value) => onChange({ transform: { scale: value / 100, rotation } }))}
                    {number("Rotation (°)", rotation + legacyRotation, -360, 360, (value) =>
                        onChange({ transform: { scale, rotation: value - legacyRotation } }))}
                </div>
            </Section>
            <Section title="Timing and layer">
                {number("Start frame", element.start ?? 0, 0, maxStart, (start) => onChange({ start: Math.round(start) }))}
                {number("End frame (exclusive)", element.end ?? sceneFrames,
                    Math.min((element.start ?? 0) + 1, sceneFrames), sceneFrames,
                    (end) => onChange({ end: Math.round(end) }))}
                {number("Layer order", element.zIndex ?? 1, 0, 1000000, (zIndex) => onChange({ zIndex: Math.round(zIndex) }))}
            </Section>
            {details()}
        </fieldset>
    </Panel>;
}
