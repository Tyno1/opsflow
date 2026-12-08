import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";

export type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
export type HeadingContext = "page" | "card";

const headingScale: Record<HeadingContext, Record<HeadingLevel, string>> = {
	page: {
		h1: "text-4xl md:text-5xl",
		h2: "text-3xl md:text-4xl",
		h3: "text-2xl md:text-3xl",
		h4: "text-xl md:text-2xl",
		h5: "text-lg",
		h6: "text-base",
	},
	card: {
		h1: "text-2xl",
		h2: "text-xl",
		h3: "text-lg",
		h4: "text-base",
		h5: "text-sm",
		h6: "text-xs",
	},
};

const headingVariants = cva("m-0 tracking-tight text-balance", {
	variants: {
		weight: {
			regular: "font-normal",
			medium: "font-medium",
			semibold: "font-semibold",
			bold: "font-bold",
		},
		font: {
			display: "font-display",
			sans: "font-sans",
		},
		tone: {
			default: "text-foreground",
			muted: "text-muted-foreground",
			primary: "text-primary",
		},
		align: {
			start: "text-start",
			center: "text-center",
			end: "text-end",
		},
	},
	defaultVariants: {
		weight: "semibold",
		font: "display",
		tone: "default",
	},
});

export type MHeadingProps = ComponentProps<"h2"> &
	VariantProps<typeof headingVariants> & {
		as?: HeadingLevel;
		size?: HeadingLevel;
		context?: HeadingContext;
	};

export const MHeading = ({
	as: Component = "h2",
	size,
	context = "page",
	weight,
	font,
	tone,
	align,
	className,
	...props
}: MHeadingProps) => (
	<Component
		className={cn(
			headingScale[context][size ?? Component],
			headingVariants({ weight, font, tone, align }),
			className,
		)}
		{...props}
	/>
);
