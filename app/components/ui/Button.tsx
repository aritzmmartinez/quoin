import type { ButtonHTMLAttributes, Ref } from "react";

const BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full transition-colors disabled:pointer-events-none disabled:opacity-30";

const VARIANTS = {
  default:
    "border border-border text-body hover:bg-surface-2 hover:text-text",
  primary:
    "border border-accent bg-accent font-medium text-on-accent hover:border-accent/85 hover:bg-accent/85",
  ghost: "text-muted hover:bg-surface-2 hover:text-text",
  danger:
    "border border-negative bg-negative font-medium text-bg hover:bg-negative/85",
  dangerOutline:
    "border border-negative/45 text-negative hover:bg-negative/10",
} as const;

const SIZES = {
  lg: "h-11 px-5 text-[13px]",
  md: "h-9 px-4 text-[13px]",
  sm: "h-8 px-3 text-[12px]",
  icon: "size-9",
} as const;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  ref?: Ref<HTMLButtonElement>;
}

export function buttonClass(
  variant: keyof typeof VARIANTS = "default",
  size: keyof typeof SIZES = "md",
): string {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
}

export function Button({
  variant = "default",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${buttonClass(variant, size)} ${className}`}
      {...props}
    />
  );
}
