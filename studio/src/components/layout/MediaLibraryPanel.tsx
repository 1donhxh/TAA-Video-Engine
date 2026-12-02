
import { useRef, useState } from "react";

import {
    FileImage,
    Image as ImageIcon,
    Pencil,
    Plus,
    Search,
    Trash2,
    Upload,
    X,
} from "lucide-react";

import type {
    MediaAsset,
    MediaAssetKind,
} from "@engine/types/asset";

import type {
    DynamicVideoConfig,
} from "@engine/types/scene";

import {
    MEDIA_ASSET_LIMITS,
} from "@engine/config/mediaAssets";

import {
    formatAssetSize,
    getAssetUsageCount,
    getProjectAssets,
    getProjectAssetBytes,
} from "../../utils/mediaAssets";

import "../../styles/elements.css";
import "../../styles/media.css";

type MediaFilter = "all" | MediaAssetKind;

type Props = {
    config: DynamicVideoConfig;
    sceneName?: string;
    importing: boolean;
    status: string;
    onImport: (file: File) => void;
    onRename: (assetId: string, name: string) => void;
    onRemove: (assetId: string) => void;
    onAdd?: (assetId: string) => void;
};

const formatNames: Record<string, string> = {
    "image/png": "PNG",
    "image/jpeg": "JPEG",
    "image/webp": "WebP",
    "image/svg+xml": "SVG",
    "video/mp4": "MP4",
    "video/webm": "WebM",
};

export default function MediaLibraryPanel({
    config,
    sceneName,
    importing,
    status,
    onImport,
    onRename,
    onRemove,
    onAdd,
}: Props) {
    const [query, setQuery] = useState("");
    const [filter, setFilter] =
        useState<MediaFilter>("all");

    const [editingId, setEditingId] =
        useState<string | null>(null);

    const [draftName, setDraftName] = useState("");

    const fileInput = useRef<HTMLInputElement>(null);
    const searchInput = useRef<HTMLInputElement>(null);

    const pendingImport =
        useRef<Props["onImport"] | null>(null);

    const assets = getProjectAssets(config);
    const usedBytes = getProjectAssetBytes(config);

    const storagePercent = Math.min(
        100,
        (usedBytes / MEDIA_ASSET_LIMITS.project) * 100
    );

    const atLimit =
        assets.length >= MEDIA_ASSET_LIMITS.maximumAssets ||
        usedBytes >= MEDIA_ASSET_LIMITS.project;

    const normalizedQuery = query.trim().toLowerCase();

    const filteredAssets = assets.filter((asset) => {
        const matchesType =
            filter === "all" || asset.type === filter;

        const matchesQuery = [
            asset.name,
            asset.type,
            asset.mimeType,
        ].some((value) =>
            value.toLowerCase().includes(normalizedQuery)
        );

        return matchesType && matchesQuery;
    });

    const beginRename = (asset: MediaAsset) => {
        setEditingId(asset.id);
        setDraftName(asset.name);
    };

    const cancelRename = () => {
        setEditingId(null);
        setDraftName("");
    };

    const saveRename = () => {
        if (!editingId || !draftName.trim()) return;

        onRename(editingId, draftName.trim());
        cancelRename();
    };

    return (
        <section
            className="element-library media-library"
            aria-label="Project media library"
        >
            <div className="element-library-controls">
                <h2 className="media-library-heading">
                    Project Media
                </h2>

                <p
                    className="element-library-target"
                    title={sceneName}
                >
                    {sceneName
                        ? `Add to ${sceneName}`
                        : "Select a scene to add media."}
                </p>

                <button
                    type="button"
                    className="media-import-button"
                    disabled={importing || atLimit}
                    onClick={() => {
                        pendingImport.current = onImport;
                        fileInput.current?.click();
                    }}
                >
                    <Upload size={15} aria-hidden="true" />
                    {importing
                        ? "Importing..."
                        : "Import Media"}
                </button>

                <input
                    ref={fileInput}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg,video/mp4,video/webm"
                    hidden
                    onChange={(event) => {
                        const file =
                            event.currentTarget.files?.[0];

                        event.currentTarget.value = "";

                        const handler = pendingImport.current;
                        pendingImport.current = null;

                        if (file) handler?.(file);
                    }}
                />

                <p className="media-library-note">
                    PNG, JPEG, WebP, SVG, MP4 and WebM. Videos can be up to 20 MiB and 60 seconds.
                </p>

                <div className="element-search">
                    <Search size={15} aria-hidden="true" />

                    <input
                        ref={searchInput}
                        type="search"
                        aria-label="Search media"
                        placeholder="Search media"
                        value={query}
                        onChange={(event) =>
                            setQuery(event.target.value)
                        }
                    />

                    {query && (
                        <button
                            type="button"
                            aria-label="Clear media search"
                            onClick={() => {
                                setQuery("");
                                searchInput.current?.focus();
                            }}
                        >
                            <X size={15} aria-hidden="true" />
                        </button>
                    )}
                </div>

                <div className="media-filter">
                    <select
                        aria-label="Media type"
                        value={filter}
                        onChange={(event) =>
                            setFilter(
                                event.target.value as MediaFilter
                            )
                        }
                    >
                        <option value="all">All media</option>
                        <option value="image">Images</option>
                        <option value="svg">SVG graphics</option>
                        <option value="video">Videos</option>
                    </select>
                </div>
            </div>

            <div className="element-library-results">
                {filteredAssets.length === 0 ? (
                    <div className="media-empty">
                        <ImageIcon
                            size={28}
                            aria-hidden="true"
                        />

                        <strong>
                            {assets.length === 0
                                ? "No media yet"
                                : "No matching media"}
                        </strong>

                        <span>
                            {assets.length === 0
                                ? "Import images, SVG graphics or videos into your project."
                                : "Try changing your search or filter."}
                        </span>
                    </div>
                ) : (
                    <ul className="element-library-cards">
                        {filteredAssets.map((asset) => {
                            const usage = getAssetUsageCount(
                                config,
                                asset.id
                            );

                            const canAdd =
                                Boolean(sceneName) &&
                                Boolean(onAdd);

                            return (
                                <li
                                    key={asset.id}
                                    className="media-asset-card"
                                >
                                    <div className="media-asset-summary">
                                        <div className="media-thumbnail">
                                            {(asset.type === "image" || asset.type === "svg") ? (
                                                <img
                                                    src={asset.src}
                                                    alt=""
                                                    loading="lazy"
                                                    decoding="async"
                                                    draggable={false}
                                                />
                                            ) : asset.type === "video" ? (
                                                <video muted playsInline preload="metadata" aria-hidden="true"
                                                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                                    src={asset.src + "#t=0.001"} />
                                            ) : (
                                                <FileImage
                                                    size={22}
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </div>

                                        <div className="media-asset-details">
                                            <strong title={asset.name}>
                                                {asset.name}
                                            </strong>

                                            <span>
                                                {formatNames[asset.mimeType] ??
                                                    asset.type}
                                                {" · "}
                                                {formatAssetSize(
                                                    asset.sizeBytes
                                                )}
                                            </span>

                                            <span>
                                                {asset.width} × {asset.height}
                                            </span>

                                            {asset.type === "video" && (
                                                <span>
                                                    {asset.durationInSeconds.toFixed(1)}s
                                                </span>
                                            )}

                                            <span>
                                                Used in {usage}{" "}
                                                {usage === 1
                                                    ? "element"
                                                    : "elements"}
                                            </span>
                                        </div>
                                    </div>

                                    {editingId === asset.id ? (
                                        <form
                                            className="media-rename-form"
                                            onSubmit={(event) => {
                                                event.preventDefault();
                                                saveRename();
                                            }}
                                        >
                                            <input
                                                aria-label="Asset name"
                                                value={draftName}
                                                maxLength={
                                                    MEDIA_ASSET_LIMITS.maximumNameLength
                                                }
                                                onChange={(event) =>
                                                    setDraftName(
                                                        event.target.value
                                                    )
                                                }
                                                onKeyDown={(event) => {
                                                    if (event.key === "Escape") {
                                                        event.preventDefault();
                                                        cancelRename();
                                                    }
                                                }}
                                            />

                                            <div className="media-asset-actions">
                                                <button
                                                    type="submit"
                                                    disabled={!draftName.trim()}
                                                >
                                                    Save
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={cancelRename}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <div className="media-asset-actions">
                                            <button
                                                type="button"
                                                aria-label={`Rename ${asset.name}`}
                                                onClick={() =>
                                                    beginRename(asset)
                                                }
                                            >
                                                <Pencil
                                                    size={13}
                                                    aria-hidden="true"
                                                />
                                                Rename
                                            </button>

                                            <button
                                                type="button"
                                                className="media-delete-button"
                                                aria-label={`Delete ${asset.name}`}
                                                disabled={usage > 0}
                                                title={
                                                    usage > 0
                                                        ? "This asset is used in a scene."
                                                        : "Delete unused asset"
                                                }
                                                onClick={() =>
                                                    onRemove(asset.id)
                                                }
                                            >
                                                <Trash2
                                                    size={13}
                                                    aria-hidden="true"
                                                />
                                                Delete
                                            </button>
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        className="media-add-button"
                                        disabled={!canAdd}
                                        title={
                                            canAdd
                                                ? "Add media to selected scene"
                                                : "Scene insertion is unavailable"
                                        }
                                        onClick={() =>
                                            onAdd?.(asset.id)
                                        }
                                    >
                                        <Plus
                                            size={14}
                                            aria-hidden="true"
                                        />
                                        Add to scene
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <footer className="media-storage">
                <div className="media-storage-heading">
                    <strong>Media storage</strong>
                    <span>
                        {assets.length}/
                        {MEDIA_ASSET_LIMITS.maximumAssets}
                    </span>
                </div>

                <progress
                    aria-label="Project media storage"
                    max={100}
                    value={storagePercent}
                />

                <span>
                    {formatAssetSize(usedBytes)}
                    {" / "}
                    {formatAssetSize(MEDIA_ASSET_LIMITS.project)}
                </span>

                {atLimit && (
                    <span className="media-storage-warning">
                        Project media limit reached.
                    </span>
                )}
            </footer>

            <div
                className="element-library-status"
                role="status"
                aria-live="polite"
            >
                {status}
            </div>
        </section>
    );
}
