
"""Combined metadata and decode validation for Studio."""

if __package__:
    from .video_validator import validate_video_bytes
    from .video_decode_validator import decode_verified_video
else:
    from video_validator import validate_video_bytes
    from video_decode_validator import decode_verified_video


def validate_full_video(
    media: bytes,
    mime_type: str,
) -> dict:

    metadata = validate_video_bytes(
        media,
        mime_type,
    )

    decode_verified_video(
        media,
        mime_type,
        metadata,
    )

    return metadata
