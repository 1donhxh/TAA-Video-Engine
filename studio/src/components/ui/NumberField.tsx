import { useEffect, useState } from "react";

type NumberFieldProps = {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    onChange: (value: number) => void;
    disabled?: boolean;
};

export default function NumberField({
    label,
    value,
    min,
    max,
    step = 1,
    onChange,
    disabled = false,
}: NumberFieldProps) {
    const [draft, setDraft] = useState(
        String(value)
    );

    const [error, setError] = useState("");

    useEffect(() => {
        setDraft(String(value));
        setError("");
    }, [value]);

    const commit = () => {
        const nextValue = Number(draft);

        if (
            draft.trim() === "" ||
            !Number.isFinite(nextValue) ||
            nextValue < min ||
            nextValue > max
        ) {
            setError(
                `Enter a value between ${min} and ${max}.`
            );

            return;
        }

        setError("");
        onChange(nextValue);
    };

    return (
        <label className="number-field">
            <span>{label}</span>

            <input
                type="number"
                value={draft}
                min={min}
                max={max}
                step={step}
                disabled={disabled}
                aria-invalid={Boolean(error)}
                onChange={(event) => {
                    setDraft(event.target.value);
                    setError("");
                }}
                onBlur={commit}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        event.preventDefault();
                        event.currentTarget.blur();
                    }

                    if (event.key === "Escape") {
                        event.preventDefault();
                        setDraft(String(value));
                        setError("");
                    }
                }}
            />

            {error && (
                <span
                    className="number-field-error"
                    role="alert"
                >
                    {error}
                </span>
            )}
        </label>
    );
}