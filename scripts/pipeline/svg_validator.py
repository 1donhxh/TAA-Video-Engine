
"""Restricted SVG validation for reusable project media."""

import base64
import math
import re
from xml.parsers import expat


SVG_NAMESPACE = "http://www.w3.org/2000/svg"

MAXIMUM_BYTES = 1024 * 1024
MAXIMUM_NODES = 5000
MAXIMUM_DEPTH = 64
MAXIMUM_DIMENSION = 4096
MAXIMUM_PIXELS = 16_777_216

ALLOWED_ELEMENTS = {
    "svg",
    "g",
    "path",
    "rect",
    "circle",
    "ellipse",
    "line",
    "polyline",
    "polygon",
}

ALLOWED_ATTRIBUTES = {
    "xmlns",
    "width",
    "height",
    "viewBox",
    "preserveAspectRatio",
    "x",
    "y",
    "x1",
    "y1",
    "x2",
    "y2",
    "cx",
    "cy",
    "r",
    "rx",
    "ry",
    "d",
    "points",
    "fill",
    "fill-opacity",
    "fill-rule",
    "stroke",
    "stroke-width",
    "stroke-opacity",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-miterlimit",
    "stroke-dasharray",
    "stroke-dashoffset",
    "opacity",
    "transform",
    "vector-effect",
}

FORBIDDEN_SOURCE = re.compile(
    r"<!|<\?|&|[\x00-\x08\x0b\x0c\x0e-\x1f]"
)

FORBIDDEN_ATTRIBUTE = re.compile(
    r"url\s*\(|javascript\s*:|data\s*:|https?\s*:|[\\;{}]",
    re.IGNORECASE,
)

NUMBER_PATTERN = re.compile(
    r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)"
    r"(?:[eE][+-]?[0-9]+)?"
)


def reject(message: str) -> None:
    raise ValueError(
        f"Unsafe or unsupported SVG: {message}"
    )


def read_dimension(value: str | None) -> float | None:
    if value is None:
        return None

    value = value.strip()

    if not re.fullmatch(
        r"[0-9]+(?:\.[0-9]+)?(?:px)?",
        value,
    ):
        reject("Dimensions must use positive pixel values.")

    number = float(value.removesuffix("px"))

    if not math.isfinite(number) or number <= 0:
        reject("Invalid dimensions.")

    return number


def validate_paint(value: str) -> None:
    paint = value.strip()

    valid = (
        re.fullmatch(
            r"(?:none|transparent|currentColor)",
            paint,
            re.IGNORECASE,
        )
        or re.fullmatch(
            r"#(?:[0-9a-f]{3}|[0-9a-f]{4}|"
            r"[0-9a-f]{6}|[0-9a-f]{8})",
            paint,
            re.IGNORECASE,
        )
        or re.fullmatch(r"[a-zA-Z]+", paint)
        or re.fullmatch(
            r"rgba?\([0-9.,%\s]+\)",
            paint,
            re.IGNORECASE,
        )
    )

    if not valid:
        reject("Unsupported paint value.")


def validate_svg(source: str) -> tuple[int, int]:
    if not isinstance(source, str):
        reject("Expected SVG text.")

    try:
        encoded = source.encode("utf-8")
    except UnicodeError:
        reject("Invalid SVG UTF-8 encoding.")

    if not encoded or len(encoded) > MAXIMUM_BYTES:
        reject("File must be between 1 byte and 1 MiB.")

    if FORBIDDEN_SOURCE.search(source):
        reject(
            "Declarations, entities and control "
            "characters are not supported."
        )

    count = 0
    depth = 0
    root_seen = False
    root_attributes: dict[str, str] = {}

    parser = expat.ParserCreate()

    def start_element(
        name: str,
        attributes: dict[str, str],
    ) -> None:
        nonlocal count, depth, root_seen

        count += 1
        depth += 1

        if count > MAXIMUM_NODES or depth > MAXIMUM_DEPTH:
            reject("Graphic complexity limit exceeded.")

        if name not in ALLOWED_ELEMENTS:
            reject(f'Element "{name}" is not allowed.')

        is_root = depth == 1

        if is_root:
            if root_seen or name != "svg":
                reject("A valid SVG root is required.")

            if attributes.get("xmlns") != SVG_NAMESPACE:
                reject("Invalid namespace declaration.")

            root_seen = True

        elif name == "svg":
            reject("Nested SVG documents are not supported.")

        for attribute, value in attributes.items():
            if attribute not in ALLOWED_ATTRIBUTES:
                reject(
                    f'Attribute "{attribute}" is not allowed.'
                )

            if attribute == "xmlns":
                if not is_root or value != SVG_NAMESPACE:
                    reject("Invalid namespace declaration.")

                continue

            if FORBIDDEN_ATTRIBUTE.search(value):
                reject(
                    "External or executable references "
                    "are not allowed."
                )

            if attribute in {"fill", "stroke"}:
                validate_paint(value)

        if is_root:
            root_attributes.update(attributes)

    def end_element(_name: str) -> None:
        nonlocal depth
        depth -= 1

    def character_data(value: str) -> None:
        if value.strip():
            reject("Unsupported SVG text content.")

    def forbidden_markup(*_args) -> None:
        reject("Unsupported XML markup.")

    parser.StartElementHandler = start_element
    parser.EndElementHandler = end_element
    parser.CharacterDataHandler = character_data

    parser.StartDoctypeDeclHandler = forbidden_markup
    parser.EntityDeclHandler = forbidden_markup
    parser.ExternalEntityRefHandler = forbidden_markup
    parser.ProcessingInstructionHandler = forbidden_markup
    parser.CommentHandler = forbidden_markup
    parser.StartCdataSectionHandler = forbidden_markup
    parser.XmlDeclHandler = forbidden_markup

    parser.SetParamEntityParsing(
        expat.XML_PARAM_ENTITY_PARSING_NEVER
    )

    try:
        parser.Parse(encoded, True)
    except expat.ExpatError as error:
        reject(f"Invalid XML: {error}")

    if not root_seen or depth != 0:
        reject("Invalid SVG document.")

    width = read_dimension(root_attributes.get("width"))
    height = read_dimension(root_attributes.get("height"))

    view_box = root_attributes.get("viewBox")

    if view_box is not None:
        parts = re.split(r"[\s,]+", view_box.strip())

        if len(parts) != 4 or any(
            NUMBER_PATTERN.fullmatch(part) is None
            for part in parts
        ):
            reject("Invalid viewBox.")

        values = [float(part) for part in parts]

        if (
            not all(math.isfinite(value) for value in values)
            or values[2] <= 0
            or values[3] <= 0
        ):
            reject("Invalid viewBox.")

        if width is None and height is None:
            width = values[2]
            height = values[3]

        elif width is None and height is not None:
            width = height * values[2] / values[3]

        elif height is None and width is not None:
            height = width * values[3] / values[2]

    if width is None or height is None:
        reject(
            "Explicit dimensions or a viewBox are required."
        )

    if not math.isfinite(width) or not math.isfinite(height):
        reject("Invalid graphic dimensions.")

    width = math.ceil(width)
    height = math.ceil(height)

    if (
        width <= 0
        or height <= 0
        or width > MAXIMUM_DIMENSION
        or height > MAXIMUM_DIMENSION
        or width * height > MAXIMUM_PIXELS
    ):
        reject("Graphic dimensions exceed supported limits.")

    return width, height


def validate_embedded_svg(
    source: str,
    size_bytes: int,
    expected_width: int,
    expected_height: int,
) -> None:
    prefix = "data:image/svg+xml;base64,"

    if (
        type(size_bytes) is not int
        or not 1 <= size_bytes <= MAXIMUM_BYTES
    ):
        reject("Invalid embedded SVG size.")

    if (
        not isinstance(source, str)
        or not source.startswith(prefix)
    ):
        reject("Invalid embedded SVG source.")

    payload = source[len(prefix):]

    if len(payload) != 4 * ((size_bytes + 2) // 3):
        reject("Invalid SVG encoding length.")

    try:
        decoded = base64.b64decode(
            payload,
            validate=True,
        )
    except ValueError:
        reject("Invalid SVG base64 encoding.")

    if (
        len(decoded) != size_bytes
        or base64.b64encode(decoded).decode("ascii")
        != payload
    ):
        reject("SVG size or encoding mismatch.")

    try:
        svg = decoded.decode("utf-8-sig", errors="strict")
    except UnicodeError:
        reject("Invalid SVG UTF-8 encoding.")

    dimensions = validate_svg(svg)

    if (
        type(expected_width) is not int
        or type(expected_height) is not int
        or dimensions != (expected_width, expected_height)
    ):
        reject(
            "Declared SVG dimensions do not match its source."
        )
