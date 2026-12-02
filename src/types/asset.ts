
export type MediaAssetKind =
    | "image"
    | "svg"
    | "video";

export type RasterMimeType =
    | "image/png"
    | "image/jpeg"
    | "image/webp";

export type SvgMimeType =
    "image/svg+xml";

export type VideoMimeType =
    | "video/mp4"
    | "video/webm";

export type MediaMimeType =
    | RasterMimeType
    | SvgMimeType
    | VideoMimeType;

interface BaseMediaAsset {
    id: string;
    name: string;
    src: string;
    sizeBytes: number;
    width: number;
    height: number;
    createdAt: string;
}

export interface RasterMediaAsset
    extends BaseMediaAsset {
    type: "image";
    mimeType: RasterMimeType;
}

export interface SvgMediaAsset
    extends BaseMediaAsset {
    type: "svg";
    mimeType: SvgMimeType;
}

export interface VideoMediaAsset
    extends BaseMediaAsset {
    type: "video";
    mimeType: VideoMimeType;
    durationInSeconds: number;
}

export type MediaAsset =
    | RasterMediaAsset
    | SvgMediaAsset
    | VideoMediaAsset;
