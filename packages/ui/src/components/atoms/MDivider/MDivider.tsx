import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type * as React from "react";
import type { Size } from "../../../lib/size";
import { Separator } from "../../primitives/separator";

const dividerVariants = cva("", {
	variants: {
		orientation: {
			horizontal: "",
			vertical: "",
		},
		spacing: {
			none: "",
			xs: "",
			sm: "",
			md: "",
			lg: "",
			xl: "",
		} satisfies Record<"none" | Size, string>,
		tone: {
			default: "bg-border",
			soft: "bg-border-soft",
		},
	},
	compoundVariants: [
		{ orientation: "horizontal", spacing: "xs", className: "my-1" },
		{ orientation: "horizontal", spacing: "sm", className: "my-2" },
		{ orientation: "horizontal", spacing: "md", className: "my-4" },
		{ orientation: "horizontal", spacing: "lg", className: "my-6" },
		{ orientation: "horizontal", spacing: "xl", className: "my-8" },
		{ orientation: "vertical", spacing: "xs", className: "mx-1" },
		{ orientation: "vertical", spacing: "sm", className: "mx-2" },
		{ orientation: "vertical", spacing: "md", className: "mx-4" },
		{ orientation: "vertical", spacing: "lg", className: "mx-6" },
		{ orientation: "vertical", spacing: "xl", className: "mx-8" },
	],
	defaultVariants: {
		orientation: "horizontal",
		spacing: "none",
		tone: "default",
	},
});

type DividerVariants = VariantProps<typeof dividerVariants>;

export type MDividerProps = Omit<
	React.ComponentProps<typeof Separator>,
	"orientation"
> & {
	orientation?: NonNullable<DividerVariants["orientation"]>;
	spacing?: NonNullable<DividerVariants["spacing"]>;
	tone?: NonNullable<DividerVariants["tone"]>;
	/** Text shown in the middle of a horizontal divider, e.g. "or". */
	label?: React.ReactNode;
};

export const MDivider = ({
	orientation = "horizontal",
	spacing = "none",
	tone = "default",
	label,
	className,
	...props
}: MDividerProps) => {
	if (label && orientation === "horizontal") {
		const line = cn("flex-1", dividerVariants({ tone }));
		return (
			<div
				className={cn(
					"flex items-center gap-3",
					dividerVariants({ orientation, spacing, tone: null }),
					className,
				)}
			>
				<Separator className={line} {...props} />
				<span className="shrink-0 text-xs font-medium text-muted-foreground">
					{label}
				</span>
				<Separator className={line} />
			</div>
		);
	}

	return (
		<Separator
			orientation={orientation}
			className={cn(dividerVariants({ orientation, spacing, tone }), className)}
			{...props}
		/>
	);
};
