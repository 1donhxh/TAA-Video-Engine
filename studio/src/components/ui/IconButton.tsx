import type {
    ButtonHTMLAttributes,
    ReactNode,
} from "react";

type IconButtonProps =
    ButtonHTMLAttributes<HTMLButtonElement> & {
        icon: ReactNode;
        label: string;
        active?: boolean;
    };

export default function IconButton({
    icon,
    label,
    active = false,
    className = "",
    type = "button",
    ...props
}: IconButtonProps) {
    return (
        <button
            {...props}
            type={type}
            title={label}
            aria-label={label}
            className={`ui-icon-button ${
                active ? "ui-icon-button--active" : ""
            } ${className}`}
        >
            {icon}
        </button>
    );
}