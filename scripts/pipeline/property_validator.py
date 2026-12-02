
import math
import re
from typing import Any


VALID_ANIMATIONS = {"fade", "slide", "scale"}

VALID_MASCOT_POSES = {
    "idle",
    "thinking",
    "surprised",
    "eureka",
    "explaining",
    "pointing",
}

VALID_MASCOT_ANIMATIONS = {
    "none",
    "idle",
    "bounce",
    "entrance",
}

VALID_SHAPES = {
    "rectangle",
    "circle",
    "line",
    "arrow",
    "phone",
    "laptop",
    "triangle",
    "star",
    "monitor",
    "tablet",
    "controller",
    "headphones",
    "smartwatch",
    "air-conditioner",
    "battery",
    "router",
    "television",
    "banknote",
    "coin",
    "wallet",
    "bank",
    "lightbulb",
}

VALID_ALIGNMENTS = {
    "left",
    "center",
    "right",
}

COLOR_PATTERN = re.compile(
    r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|"
    r"[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$"
)


def is_number(value: Any) -> bool:
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
    )


def validate_number(
    data: dict,
    field: str,
    label: str,
    minimum: float | None = None,
    maximum: float | None = None,
    integer: bool = False,
) -> list[str]:

    if field not in data:
        return []

    value = data[field]

    if not is_number(value):
        return [f"{label}: {field} must be a number."]

    if integer and type(value) is not int:
        return [f"{label}: {field} must be an integer."]

    if minimum is not None and value < minimum:
        return [
            f"{label}: {field} must be at least {minimum}."
        ]

    if maximum is not None and value > maximum:
        return [
            f"{label}: {field} must not exceed {maximum}."
        ]

    return []


def validate_choice(
    data: dict,
    field: str,
    choices: set[str],
    label: str,
) -> list[str]:

    if field not in data:
        return []

    value = data[field]

    if not isinstance(value, str) or value not in choices:
        allowed = ", ".join(sorted(choices))

        return [
            f"{label}: Invalid {field}. "
            f"Allowed values: {allowed}."
        ]

    return []


def validate_boolean(
    data: dict,
    field: str,
    label: str,
) -> list[str]:

    if field in data and type(data[field]) is not bool:
        return [f"{label}: {field} must be true or false."]

    return []


def validate_colors(
    data: dict,
    fields: list[str],
    label: str,
) -> list[str]:

    errors = []

    for field in fields:

        if field not in data:
            continue

        value = data[field]

        if (
            not isinstance(value, str)
            or not COLOR_PATTERN.fullmatch(value)
        ):
            errors.append(
                f"{label}: {field} must be a valid HEX color."
            )

    return errors


def validate_background(
    background: Any,
    label: str,
) -> list[str]:

    if not isinstance(background, dict):
        return [f"{label}: Background must be an object."]

    errors = []

    if background.get("type") not in ("grid", "solid"):
        errors.append(
            f"{label}: Invalid background type."
        )

    if "color" not in background:
        errors.append(
            f"{label}: Background color is required."
        )

    errors.extend(
        validate_colors(
            background,
            ["color", "gridColor"],
            label,
        )
    )

    errors.extend(
        validate_number(
            background, "gridSize", label, minimum=1
        )
    )

    errors.extend(
        validate_number(
            background, "opacity", label, 0, 1
        )
    )

    return errors


def validate_captions(
    captions: Any,
    label: str,
) -> list[str]:

    if not isinstance(captions, dict):
        return [f"{label}: Captions must be an object."]

    errors = []

    errors.extend(
        validate_boolean(captions, "enabled", label)
    )

    errors.extend(
        validate_number(
            captions, "fontSize", label, 1
        )
    )

    errors.extend(
        validate_number(
            captions, "bottom", label, 0
        )
    )

    errors.extend(
        validate_number(
            captions,
            "maxWords",
            label,
            minimum=1,
            integer=True,
        )
    )

    errors.extend(
        validate_colors(
            captions,
            ["color", "highlightColor"],
            label,
        )
    )

    return errors


def validate_data_element(
    element: dict,
    label: str,
) -> list[str]:

    errors = []
    kind = element.get("type")

    if kind not in ("pie-chart", "line-chart", "progress-bar"):
        return errors

    def numbers(fields):
        for field, minimum, maximum, integer in fields:
            errors.extend(
                validate_number(
                    element, field, label,
                    minimum, maximum, integer
                )
            )

    def strings(fields):
        for field in fields:
            if field in element and not isinstance(element[field], str):
                errors.append(
                    f"{label}: {field} must be a string."
                )

    def booleans(fields):
        for field in fields:
            errors.extend(
                validate_boolean(element, field, label)
            )

    def colors(fields):
        errors.extend(
            validate_colors(element, fields, label)
        )

    minimum_size = 1 if kind == "progress-bar" else 150

    numbers([
        ("width", minimum_size, 4096, False),
        ("height", minimum_size, 4096, False),
        ("duration", 1, 3600, True),
    ])

    if kind == "progress-bar":

        if "value" not in element:
            errors.append(f"{label}: value is required.")

        numbers([
            ("value", 0, 100, False),
            ("from", 0, 100, False),
            ("decimals", 0, 2, True),
            ("fontSize", 1, 300, False),
            ("borderRadius", 0, 999, False),
        ])

        strings(["label"])
        colors(["color", "trackColor", "textColor"])
        booleans(["showValue"])

        return errors

    strings(["title"])
    colors(["backgroundColor", "textColor"])
    booleans(["showLabels"])

    data = element.get("data")

    if not isinstance(data, list) or not 1 <= len(data) <= 8:
        errors.append(
            f"{label}: Chart data must contain 1 to 8 items."
        )
    else:
        has_positive_value = False

        for index, item in enumerate(data, start=1):

            item_label = f"{label}, item {index}"

            if not isinstance(item, dict):
                errors.append(
                    f"{item_label}: Must be an object."
                )
                continue

            if not isinstance(item.get("label"), str):
                errors.append(
                    f"{item_label}: label must be a string."
                )

            value = item.get("value")
            minimum = 0 if kind == "pie-chart" else -1e9

            if not is_number(value) or not minimum <= value <= 1e9:
                errors.append(
                    f"{item_label}: Invalid chart value."
                )
            elif value > 0:
                has_positive_value = True

            if kind == "pie-chart":
                errors.extend(
                    validate_colors(item, ["color"], item_label)
                )

        if kind == "pie-chart" and not has_positive_value:
            errors.append(
                f"{label}: Pie chart total must be greater than zero."
            )

    if kind == "pie-chart":

        numbers([
            ("innerRadius", 0, 0.8, False),
        ])

        booleans([
            "showLegend",
            "showPercentages",
        ])

    else:

        numbers([
            ("strokeWidth", 1, 20, False),
        ])

        colors(["color"])
        strings(["prefix", "suffix"])

        booleans([
            "showPoints",
            "showGrid",
            "showValues",
        ])

    return errors

def validate_element(
    element: dict,
    label: str,
) -> list[str]:

    errors = []

    element_type = element.get("type")

    if element_type not in ("image", "video") and "assetId" in element:
        errors.append(
            f"{label}: Unsupported media asset reference."
        )

    # Shared properties
    errors.extend(
        validate_number(
            element, "start", label, 0, integer=True
        )
    )

    errors.extend(
        validate_number(
            element, "duration", label, 1, integer=True
        )
    )

    errors.extend(
        validate_number(
            element, "width", label, 1
        )
    )

    errors.extend(
        validate_number(
            element, "zIndex", label, integer=True
        )
    )

    errors.extend(
        validate_colors(
            element,
            ["color", "accentColor"],
            label,
        )
    )

    # Data visualization elements
    if element_type in ("pie-chart", "line-chart", "progress-bar"):
        errors.extend(validate_data_element(element, label))
        return errors


    # Text
    if element_type == "text":

        errors.extend(
            validate_choice(
                element,
                "animation",
                VALID_ANIMATIONS,
                label,
            )
        )

        errors.extend(
            validate_choice(
                element,
                "align",
                VALID_ALIGNMENTS,
                label,
            )
        )

        errors.extend(
            validate_number(
                element, "fontSize", label, 1
            )
        )

        errors.extend(
            validate_number(
                element, "fontWeight", label, 100, 900
            )
        )

    # Animated counters
    elif element_type == "counter":

        errors.extend(
            validate_number(element, "from", label)
        )

        errors.extend(
            validate_number(element, "to", label)
        )

        errors.extend(
            validate_number(
                element, "decimals", label, 0, 10,
                integer=True,
            )
        )

        errors.extend(
            validate_number(
                element, "fontSize", label, 1
            )
        )

        for field in ("prefix", "suffix"):

            if field in element and not isinstance(
                element[field], str
            ):
                errors.append(
                    f"{label}: {field} must be a string."
                )

    # Mascot
    elif element_type == "mascot":

        errors.extend(
            validate_choice(
                element,
                "pose",
                VALID_MASCOT_POSES,
                label,
            )
        )

        errors.extend(
            validate_choice(
                element,
                "animation",
                VALID_MASCOT_ANIMATIONS,
                label,
            )
        )

        errors.extend(
            validate_choice(
                element,
                "facing",
                {"left", "right"},
                label,
            )
        )

        errors.extend(
            validate_number(
                element, "size", label, 1
            )
        )

        for field in ("glasses", "lightbulb"):
            errors.extend(
                validate_boolean(element, field, label)
            )

    # Images
    elif element_type == "image":

        errors.extend(
            validate_number(
                element, "height", label, 1
            )
        )

        errors.extend(
            validate_number(
                element, "opacity", label, 0, 1
            )
        )

        errors.extend(
            validate_number(
                element, "rotation", label
            )
        )

    # Shapes
    elif element_type == "shape":

        if "shape" not in element:
            errors.append(
                f"{label}: Shape type is required."
            )

        errors.extend(
            validate_choice(
                element,
                "shape",
                VALID_SHAPES,
                label,
            )
        )

        errors.extend(
            validate_number(
                element, "height", label, 1
            )
        )

        errors.extend(
            validate_number(
                element, "borderRadius", label, 0
            )
        )

        errors.extend(
            validate_number(
                element, "rotation", label
            )
        )

    # Credit cards
    elif element_type == "credit-card":

        errors.extend(
            validate_number(
                element, "rotation", label
            )
        )

        for field in ("bankName", "cardholder"):

            if field in element and not isinstance(
                element[field], str
            ):
                errors.append(
                    f"{label}: {field} must be a string."
                )

        if "lastFour" in element:

            value = element["lastFour"]

            if (
                not isinstance(value, str)
                or not re.fullmatch(r"[0-9]{4}", value)
            ):
                errors.append(
                    f"{label}: lastFour must contain "
                    "exactly four digits."
                )

    # Bar charts
    elif element_type == "bar-chart":

        errors.extend(
            validate_number(
                element, "height", label, 1
            )
        )

        data = element.get("data")

        if not isinstance(data, list) or not data:

            errors.append(
                f"{label}: Chart data must be a non-empty list."
            )

        else:

            for index, item in enumerate(data, start=1):

                item_label = f"{label}, bar {index}"

                if not isinstance(item, dict):

                    errors.append(
                        f"{item_label}: Must be an object."
                    )
                    continue

                if (
                    not isinstance(item.get("label"), str)
                    or not item["label"].strip()
                ):
                    errors.append(
                        f"{item_label}: Missing label."
                    )

                value = item.get("value")

                if not is_number(value) or value < 0:
                    errors.append(
                        f"{item_label}: Invalid chart value."
                    )

                errors.extend(
                    validate_colors(
                        item, ["color"], item_label
                    )
                )

            errors.extend(
                validate_number(
                    element,
                    "highlightIndex",
                    label,
                    0,
                    len(data) - 1,
                    integer=True,
                )
            )

    return errors


def validate_audio(
    audio: Any,
    label: str,
) -> list[str]:

    if not isinstance(audio, dict):
        return [f"{label}: Audio must be an object."]

    errors = []

    for section in ("narration", "music", "soundEffects"):

        if section not in audio:
            continue

        settings = audio[section]

        section_label = f"{label}.{section}"

        if not isinstance(settings, dict):

            errors.append(
                f"{section_label}: Must be an object."
            )
            continue

        errors.extend(
            validate_boolean(
                settings, "enabled", section_label
            )
        )

        errors.extend(
            validate_number(
                settings, "volume", section_label, 0, 1
            )
        )

        if section == "music":

            for field in ("duckingEnabled", "loop"):

                errors.extend(
                    validate_boolean(
                        settings, field, section_label
                    )
                )

            errors.extend(
                validate_number(
                    settings,
                    "duckingVolume",
                    section_label,
                    0,
                    1,
                )
            )

            for field in (
                "fadeInSeconds",
                "fadeOutSeconds",
            ):
                errors.extend(
                    validate_number(
                        settings,
                        field,
                        section_label,
                        0,
                    )
                )

    return errors


def validate_properties(config: dict) -> list[str]:

    errors = []

    settings = config["settings"]

    errors.extend(
        validate_background(
            settings["background"],
            "Global background",
        )
    )

    if "captions" in settings:

        errors.extend(
            validate_captions(
                settings["captions"],
                "Global captions",
            )
        )

    if "audio" in settings:

        errors.extend(
            validate_audio(
                settings["audio"],
                "Global audio",
            )
        )

    for scene in config["scenes"]:

        label = f"Scene {scene['id']}"

        errors.extend(
            validate_choice(
                scene,
                "timingMode",
                {"auto", "fixed"},
                label,
            )
        )

        errors.extend(
            validate_number(
                scene, "minimumDuration", label, 0
            )
        )

        errors.extend(
            validate_number(
                scene, "narrationPadding", label, 0
            )
        )

        if "background" in scene:

            errors.extend(
                validate_background(
                    scene["background"], label
                )
            )

        if "captions" in scene:

            errors.extend(
                validate_captions(
                    scene["captions"], label
                )
            )

        if "recordedNarration" in scene:
            errors.extend(validate_recording(scene["recordedNarration"], label))

        for element in scene["elements"]:

            errors.extend(
                validate_element(
                    element,
                    f"{label}, element {element['id']}",
                )
            )

        effects = scene.get("soundEffects", [])

        if not isinstance(effects, list):

            errors.append(
                f"{label}: Sound effects must be a list."
            )
            continue

        effect_ids = set()

        for effect in effects:

            if not isinstance(effect, dict):

                errors.append(
                    f"{label}: Invalid sound effect."
                )
                continue

            effect_id = effect.get("id")

            if not isinstance(effect_id, str) or not effect_id.strip():

                errors.append(
                    f"{label}: Invalid sound effect ID."
                )

            elif effect_id in effect_ids:

                errors.append(
                    f"{label}: Duplicate sound effect ID "
                    f"'{effect_id}'."
                )

            else:
                effect_ids.add(effect_id)

            effect_label = f"{label}, SFX {effect_id}"

            errors.extend(
                validate_number(
                    effect,
                    "start",
                    effect_label,
                    0,
                    integer=True,
                )
            )

            errors.extend(
                validate_number(
                    effect,
                    "volume",
                    effect_label,
                    0,
                    1,
                )
            )

    return errors


def validate_recording(recording: Any, label: str) -> list[str]:
    if not isinstance(recording, dict):
        return [f"{label}: Recorded narration must be an object."]
    duration = recording.get("durationInSeconds")
    start = recording.get("trimIn", 0)
    end = recording.get("trimOut", duration)
    if not all(map(is_number, (duration, start, end))) or not 0 <= start < end <= duration:
        return [f"{label}: Invalid recorded narration duration or trim."]
    cues = recording.get("captions", [])
    if not isinstance(cues, list) or any(
        not isinstance(cue, dict)
        or not is_number(cue.get("start"))
        or not is_number(cue.get("end"))
        or not 0 <= cue["start"] < cue["end"]
        or not isinstance(cue.get("text"), str)
        or not cue["text"].strip()
        for cue in cues
    ):
        return [f"{label}: Invalid recorded narration captions."]
    return []
