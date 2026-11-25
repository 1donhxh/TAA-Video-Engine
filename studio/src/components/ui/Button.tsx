import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "ghost" | "danger";
    size?: "sm" | "md" | "lg";
};

export default function Button({
    variant = "secondary",
    size = "md",
    className = "",
    children,
    type = "button",
    ...props
}: ButtonProps) {
    return (
        <button
            {...props}
            type={type}
            className={`ui-button ui-button--${variant} ui-button--${size} ${className}`}
        >
            {children}
        </button>
    );
}