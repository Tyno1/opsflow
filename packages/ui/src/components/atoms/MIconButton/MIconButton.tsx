import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type * as React from "react";
import { Button } from "../../primitives/button";

type IconSize = "icon" | "icon-xs" | "icon-sm" | "icon-lg";

const iconButtonVariants = cva("cursor-pointer", {
	variants: {
		variant: {
			ghost: "",
			soft: "",
			solid: "",
			outline: "border",
		},
		tone: {
			neutral: "",
			primary: "",
			destructive:
				"focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
		},
	},
	compoundVariants: [
		{
			variant: "ghost",
			tone: "neutral",
			className:
				"hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
		},
		{
			variant: "ghost",
			tone: "primary",
			className: "text-primary hover:bg-primary/10 aria-expanded:bg-primary/10",
		},
		{
			variant: "ghost",
			tone: "destructive",
			className:
				"text-destructive hover:bg-destructive/10 aria-expanded:bg-destructive/10 dark:hover:bg-destructive/20",
		},
		{
			variant: "soft",
			tone: "neutral",
			className: "bg-muted text-foreground hover:bg-muted/70",
		},
		{
			variant: "soft",
			tone: "primary",
			className: "bg-primary/10 text-primary hover:bg-primary/20",
		},
		{
			variant: "soft",
			tone: "destructive",
			className:
				"bg-destructive/10 text-destructive hover:bg-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30",
		},
		{
			variant: "solid",
			tone: "neutral",
			className: "bg-foreground text-background hover:bg-foreground/80",
		},
		{
			variant: "solid",
			tone: "primary",
			className: "bg-primary text-primary-foreground hover:bg-primary/80",
		},
		{
			variant: "solid",
			tone: "destructive",
			className: "bg-destructive text-white hover:bg-destructive/90",
		},
		{
			variant: "outline",
			tone: "neutral",
			className:
				"border-border bg-background hover:bg-muted hover:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
		},
		{
			variant: "outline",
			tone: "primary",
			className: "border-primary/40 text-primary hover:bg-primary/10",
		},
		{
			variant: "outline",
			tone: "destructive",
			className:
				"border-destructive/40 text-destructive hover:bg-destructive/10",
		},
	],
	defaultVariants: {
		variant: "ghost",
		tone: "neutral",
	},
});

type IconButtonVariants = VariantProps<typeof iconButtonVariants>;

export type MIconButtonProps = Omit<
	React.ComponentProps<typeof Button>,
	"size" | "variant" | "children"
> & {
	/** The icon to render. */
	icon: React.ReactNode;
	/** Accessible name; icon-only buttons have no visible text. */
	label: string;
	size?: IconSize;
	/** How filled the button is. */
	variant?: NonNullable<IconButtonVariants["variant"]>;
	/** Which colour it uses. */
	tone?: NonNullable<IconButtonVariants["tone"]>;
};

export const MIconButton = ({
	icon,
	label,
	size = "icon",
	variant = "ghost",
	tone = "primary",
	className,
	...props
}: MIconButtonProps) => {
	return (
		<Button
			size={size}
			variant={null}
			aria-label={label}
			title={label}
			className={cn(iconButtonVariants({ variant, tone }), className)}
			{...props}
		>
			{icon}
		</Button>
	);
};
